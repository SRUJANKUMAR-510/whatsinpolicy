# Production Container for WhatsInPolicy Backend (Render / Cloud Run / Docker)
FROM python:3.12-slim

# Cap glibc per-thread malloc arenas & trim freed buffers to prevent RSS bloat on 512 MB Linux containers
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PYTHONOPTIMIZE=1 \
    MALLOC_ARENA_MAX=2 \
    MALLOC_TRIM_THRESHOLD_=131072 \
    PORT=8080 \
    WEB_CONCURRENCY=1

WORKDIR /app

COPY backend/pyproject.toml backend/requirements.txt ./backend/
RUN pip install --no-cache-dir --upgrade pip \
    && pip install --no-cache-dir -r backend/requirements.txt

COPY data/ ./data/
COPY backend/ ./backend/
COPY pipelines/ ./pipelines/

RUN groupadd -r appuser && useradd -r -g appuser appuser \
    && mkdir -p /app/backend/data \
    && chown -R appuser:appuser /app/backend/data

USER appuser
WORKDIR /app/backend

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=15s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.getenv(\"PORT\", \"8080\")}/healthz', timeout=4)"

# Honors Render ($PORT=10000) & Cloud Run ($PORT=8080) with proxy headers & bounded concurrency
CMD ["sh", "-c", "uvicorn app.main:app --host 0.0.0.0 --port ${PORT:-8080} --workers ${WEB_CONCURRENCY:-1} --proxy-headers --forwarded-allow-ips='*' --timeout-keep-alive 30 --limit-concurrency 100 --backlog 256"]
