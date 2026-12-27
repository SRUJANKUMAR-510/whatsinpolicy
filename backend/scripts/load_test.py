"""Async concurrency & latency load benchmark for WhatsInPolicy FastAPI backend.

Runs a realistic mixed consumer workload (liveness, catalog reads, underwriting
recommendations, and Policy X-Ray text audits) with distinct simulated client IPs
and prints throughput + p50/p95/p99 latency stats.

Usage:
    # Fast in-process ASGI benchmark (zero server startup needed)
    python backend/scripts/load_test.py --in-process --concurrency 25 --requests 100

    # Benchmark local Uvicorn server
    python backend/scripts/load_test.py --base-url http://127.0.0.1:8000 --concurrency 25 --requests 100

    # Polite production check (keep concurrency modest on free-tier Render)
    python backend/scripts/load_test.py --base-url https://whatsinpolicy-api.onrender.com --concurrency 8 --requests 24
"""

from __future__ import annotations

import argparse
import asyncio
import statistics
import sys
import time
from pathlib import Path
from typing import Any

import httpx

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


WORKLOAD: list[tuple[str, str, dict[str, Any] | None]] = [
    ("GET", "/healthz", None),
    ("GET", "/api/v1/insurers", None),
    ("GET", "/api/v1/govt-schemes?scheme_group=state_govt&state_code=KA", None),
    ("GET", "/api/v1/legal/rulings?category=health", None),
    (
        "POST",
        "/api/v1/recommend/health",
        {
            "category": "health",
            "age": 31,
            "family_size": 2,
            "city_tier": "metro",
            "target_sum_insured_lakhs": 15,
            "annual_budget_inr": 25000,
            "top_n": 5,
        },
    ),
    (
        "POST",
        "/api/v1/audit/text",
        {
            "policy_text": (
                "Insurer: HDFC ERGO. Plan Name: Optima Secure. Sum Insured Rs. 15,00,000. "
                "No room rent limit. Zero mandatory co-pay. Consumables covered."
            ),
            "category_hint": "health",
        },
    ),
]


def _percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int(round((pct / 100.0) * (len(sorted_vals) - 1)))))
    return sorted_vals[idx]


async def run_benchmark(
    *,
    base_url: str,
    in_process: bool,
    concurrency: int,
    total_requests: int,
    max_p95_ms: float,
) -> int:
    transport: httpx.AsyncBaseTransport | None = None
    if in_process:
        from app.main import app

        transport = httpx.ASGITransport(app=app)
        base_url = "http://in-process.test"

    sem = asyncio.Semaphore(concurrency)
    latencies_ms: list[float] = []
    status_counts: dict[int, int] = {}
    errors: list[str] = []
    gzip_hits = 0

    async with httpx.AsyncClient(
        base_url=base_url,
        transport=transport,
        timeout=25.0,
        headers={"Accept-Encoding": "gzip"},
    ) as client:
        # Warm-up 1 call so lazy SQLite/graph init isn't counted in steady-state p95
        await client.get("/healthz")

        async def _one(i: int) -> None:
            nonlocal gzip_hits
            method, path, body = WORKLOAD[i % len(WORKLOAD)]
            headers = {"X-Forwarded-For": f"198.51.100.{(i % 200) + 1}"}
            async with sem:
                t0 = time.perf_counter()
                try:
                    if method == "GET":
                        resp = await client.get(path, headers=headers)
                    else:
                        resp = await client.post(path, json=body, headers=headers)
                    elapsed_ms = (time.perf_counter() - t0) * 1000.0
                    latencies_ms.append(elapsed_ms)
                    status_counts[resp.status_code] = status_counts.get(resp.status_code, 0) + 1
                    if resp.headers.get("content-encoding") == "gzip":
                        gzip_hits += 1
                    if resp.status_code >= 400:
                        errors.append(f"{method} {path} -> HTTP {resp.status_code}")
                except Exception as exc:
                    elapsed_ms = (time.perf_counter() - t0) * 1000.0
                    latencies_ms.append(elapsed_ms)
                    errors.append(f"{method} {path} -> {type(exc).__name__}: {exc}")

        wall_start = time.perf_counter()
        await asyncio.gather(*(_one(i) for i in range(total_requests)))
        wall_sec = max(time.perf_counter() - wall_start, 0.001)

    latencies_ms.sort()
    p50 = _percentile(latencies_ms, 50)
    p95 = _percentile(latencies_ms, 95)
    p99 = _percentile(latencies_ms, 99)
    mean_ms = statistics.fmean(latencies_ms) if latencies_ms else 0.0
    rps = total_requests / wall_sec

    print("=" * 64)
    print(f"WhatsInPolicy Load Benchmark ({'in-process ASGI' if in_process else base_url})")
    print("=" * 64)
    print(f"Requests: {total_requests} | Concurrency: {concurrency} | Wall Time: {wall_sec:.2f}s")
    print(f"Throughput: {rps:.1f} req/s | GZip Compressed Responses: {gzip_hits}/{total_requests}")
    print(f"Latency (ms): mean={mean_ms:.1f} | p50={p50:.1f} | p95={p95:.1f} | p99={p99:.1f}")
    print(f"Status Codes: {dict(sorted(status_counts.items()))}")
    if errors:
        print(f"Errors ({len(errors)}): {errors[:5]}")

    if errors:
        return 1
    if max_p95_ms > 0 and p95 > max_p95_ms:
        print(f"FAIL: p95 latency {p95:.1f}ms exceeded threshold {max_p95_ms:.1f}ms")
        return 1
    print("PASS: 0 errors and latency within threshold.")
    return 0


def main() -> None:
    parser = argparse.ArgumentParser(description="Run WhatsInPolicy API concurrency benchmark.")
    parser.add_argument("--base-url", default="http://127.0.0.1:8000", help="Target API base URL")
    parser.add_argument("--in-process", action="store_true", help="Run directly against FastAPI ASGI app")
    parser.add_argument("--concurrency", type=int, default=25, help="Concurrent in-flight requests")
    parser.add_argument("--requests", type=int, default=100, help="Total requests to issue")
    parser.add_argument("--max-p95-ms", type=float, default=2500.0, help="Fail if p95 exceeds this (0 disables)")
    args = parser.parse_args()

    rc = asyncio.run(
        run_benchmark(
            base_url=args.base_url.rstrip("/"),
            in_process=args.in_process,
            concurrency=max(1, args.concurrency),
            total_requests=max(1, args.requests),
            max_p95_ms=args.max_p95_ms,
        )
    )
    sys.exit(rc)


if __name__ == "__main__":
    main()
