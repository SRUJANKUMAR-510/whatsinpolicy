/**
 * End-to-End Route, Security Header, SEO & PWA Smoke Suite for WhatsInPolicy.
 *
 * - When E2E_BASE_URL is set (e.g. https://whatsinpolicy.vercel.app), runs directly against it.
 * - Otherwise spawns `next start` on an ephemeral local port against the compiled `.next` build,
 *   verifies every workspace route, SSR HTML integrity, security headers, PWA assets, and SEO feeds,
 *   then tears down cleanly.
 */

import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const FRONTEND_DIR = path.resolve(__dirname, "..");
const EXTERNAL_URL = (process.env.E2E_BASE_URL || "").trim().replace(/\/+$/, "");
const LOCAL_PORT = Number(process.env.E2E_PORT || 3107);

let serverProc = null;
let baseUrl = EXTERNAL_URL || `http://127.0.0.1:${LOCAL_PORT}`;

async function waitForServer(url, timeoutMs = 20000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const resp = await fetch(`${url}/`, { redirect: "manual" });
      if (resp.status >= 200 && resp.status < 500) return;
    } catch {
      // Server still booting
    }
    await new Promise((r) => setTimeout(r, 350));
  }
  throw new Error(`Timed out waiting for Next.js server at ${url}`);
}

test.before(async () => {
  if (EXTERNAL_URL) return;
  const nextBin = path.join(FRONTEND_DIR, "node_modules", "next", "dist", "bin", "next");
  serverProc = spawn(process.execPath, [nextBin, "start", "-p", String(LOCAL_PORT), "-H", "127.0.0.1"], {
    cwd: FRONTEND_DIR,
    stdio: "pipe",
    env: { ...process.env, NODE_ENV: "production" },
  });
  await waitForServer(baseUrl);
});

test.after(() => {
  if (serverProc && !serverProc.killed) {
    serverProc.kill("SIGTERM");
  }
});

const APP_ROUTES = [
  { path: "/", mustContain: ["WhatsInPolicy", "Compare", "Policy X-Ray"] },
  { path: "/tools/recommend", mustContain: ["WhatsInPolicy", "Compare"] },
  { path: "/tools/recommend?category=jewellery", mustContain: ["WhatsInPolicy"] },
  { path: "/tools/xray", mustContain: ["Policy X-Ray", "WhatsInPolicy"] },
  { path: "/tools/simulators", mustContain: ["WhatsInPolicy"] },
  { path: "/tools/insurers", mustContain: ["WhatsInPolicy"] },
  { path: "/tools/schemes", mustContain: ["WhatsInPolicy"] },
  { path: "/tools/legal", mustContain: ["WhatsInPolicy"] },
];

async function safeFetch(url) {
  return fetch(url, { headers: { Connection: "close" } });
}

test("All primary app routes render 200 OK with clean SSR HTML and security headers", async () => {
  for (const route of APP_ROUTES) {
    const resp = await safeFetch(`${baseUrl}${route.path}`);
    assert.equal(resp.status, 200, `Expected HTTP 200 for ${route.path}, got ${resp.status}`);

    // Security headers from next.config.ts
    assert.equal(resp.headers.get("x-frame-options"), "DENY", `Missing X-Frame-Options on ${route.path}`);
    assert.equal(
      resp.headers.get("x-content-type-options"),
      "nosniff",
      `Missing X-Content-Type-Options on ${route.path}`
    );
    assert.equal(
      resp.headers.get("referrer-policy"),
      "no-referrer",
      `Missing Referrer-Policy on ${route.path}`
    );
    assert.match(
      resp.headers.get("strict-transport-security") || "",
      /max-age=\d+/,
      `Missing HSTS header on ${route.path}`
    );

    const html = await resp.text();
    assert.ok(!html.includes("__next_error__"), `SSR error boundary found on ${route.path}`);
    assert.ok(
      !html.includes("Application error: a client-side exception"),
      `Client error fallback found on ${route.path}`
    );
    for (const token of route.mustContain) {
      assert.ok(html.includes(token), `Route ${route.path} missing expected content "${token}"`);
    }
  }
});

test("SEO, OpenGraph, and PWA assets are served cleanly", async () => {
  const manifestResp = await safeFetch(`${baseUrl}/manifest.json`);
  assert.equal(manifestResp.status, 200);
  const manifest = await manifestResp.json();
  assert.equal(manifest.short_name, "WhatsInPolicy");
  assert.equal(manifest.display, "standalone");

  const swResp = await safeFetch(`${baseUrl}/sw.js`);
  assert.equal(swResp.status, 200);
  const swText = await swResp.text();
  assert.ok(swText.includes("fetch"), "Service worker should intercept fetch events");

  const robotsResp = await safeFetch(`${baseUrl}/robots.txt`);
  assert.equal(robotsResp.status, 200);
  const robotsText = await robotsResp.text();
  assert.match(robotsText, /Sitemap:/i);

  const sitemapResp = await safeFetch(`${baseUrl}/sitemap.xml`);
  assert.equal(sitemapResp.status, 200);
  const sitemapText = await sitemapResp.text();
  assert.ok(sitemapText.includes("/tools/recommend"));
  assert.ok(sitemapText.includes("/tools/schemes"));

  const ogResp = await safeFetch(`${baseUrl}/opengraph-image`);
  assert.equal(ogResp.status, 200);
  assert.match(ogResp.headers.get("content-type") || "", /image\/png/);
  const ogBytes = await ogResp.arrayBuffer();
  assert.ok(ogBytes.byteLength > 1000, "OpenGraph PNG should be non-empty");
});

test("Bundled JSON catalogs match production counts (58 insurers, 170 plans, 76 schemes, 32 rulings)", async () => {
  const { readFile } = await import("node:fs/promises");
  const loadJson = async (rel) =>
    JSON.parse(await readFile(path.join(FRONTEND_DIR, "src", "data", rel), "utf8"));

  const insurers = await loadJson("insurers_nl37.json");
  const plans = await loadJson("public_cis_catalog.json");
  const schemes = await loadJson("govt_schemes.json");
  const rulings = await loadJson("court_rulings.json");

  assert.equal(insurers.insurers.length, 58, "Expected 58 IRDAI insurers in frontend bundle");
  assert.equal(plans.plans.length, 170, "Expected 170 public CIS plans in frontend bundle");
  assert.equal(schemes.schemes.length, 76, "Expected 76 verified schemes in frontend bundle");
  assert.equal(rulings.rulings.length, 32, "Expected 32 court rulings in frontend bundle");
});
