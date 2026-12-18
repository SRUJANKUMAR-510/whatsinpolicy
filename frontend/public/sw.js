/**
 * WhatsInPolicy Offline-First & Low-Internet PWA Service Worker (v6)
 * - Enables native one-tap "Install App" prompts on Android, Chrome & Edge
 * - Pre-caches the core shell & all 6 tool routes gracefully (never fails install)
 * - Network-First with 3.5s low-internet timeout race for HTML navigations so
 *   weak 2G / hospital-basement connections never hang on a blank screen
 * - Stale-While-Revalidate for same-origin static Next.js bundles, fonts & icons
 * - Never intercepts cross-origin APIs or non-GET requests (100% privacy-safe)
 */

const CACHE_NAME = "whatsinpolicy-v6-offline";
const NAV_TIMEOUT_MS = 3500;
const CORE_SHELL_ASSETS = [
  "/",
  "/tools/recommend",
  "/tools/xray",
  "/tools/simulators",
  "/tools/insurers",
  "/tools/schemes",
  "/tools/legal",
  "/manifest.json",
  "/icon.svg",
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          CORE_SHELL_ASSETS.map((asset) =>
            cache.add(new Request(asset, { cache: "reload" }))
          )
        )
      )
      .catch(() => undefined)
      .then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key !== CACHE_NAME)
            .map((oldKey) => caches.delete(oldKey))
        )
      )
      .then(() => self.clients.claim())
  );
});

async function networkFirstWithTimeout(request) {
  const cache = await caches.open(CACHE_NAME);
  const cached = await cache.match(request);

  const networkPromise = fetch(request)
    .then((response) => {
      if (response && response.ok && response.type === "basic") {
        cache.put(request, response.clone()).catch(() => undefined);
      }
      return response;
    })
    .catch(() => null);

  // If we already have a cached copy, race network against a 3.5s low-internet timeout
  if (cached) {
    const timeoutPromise = new Promise((resolve) =>
      setTimeout(() => resolve(null), NAV_TIMEOUT_MS)
    );
    const winner = await Promise.race([networkPromise, timeoutPromise]);
    return winner || cached;
  }

  // First visit (no cached copy yet): wait for network, fallback to cached Home shell
  const fresh = await networkPromise;
  return fresh || (await cache.match("/")) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Only cache same-origin requests; never touch external APIs
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/")) return;

  // 1. Page navigations: Network-First with 3.5s low-internet timeout + offline fallback
  if (request.mode === "navigate") {
    event.respondWith(networkFirstWithTimeout(request));
    return;
  }

  // 2. Static assets (/_next/static/*, icons, manifest): Stale-While-Revalidate
  const isStaticAsset =
    url.pathname.startsWith("/_next/static/") ||
    url.pathname === "/icon.svg" ||
    url.pathname === "/manifest.json";

  if (isStaticAsset) {
    event.respondWith(
      caches.match(request).then((cached) => {
        const networkFetch = fetch(request)
          .then((response) => {
            if (response && response.ok && response.type === "basic") {
              const copy = response.clone();
              caches
                .open(CACHE_NAME)
                .then((cache) => cache.put(request, copy))
                .catch(() => undefined);
            }
            return response;
          })
          .catch(() => cached);
        return cached || networkFetch;
      })
    );
  }
});
