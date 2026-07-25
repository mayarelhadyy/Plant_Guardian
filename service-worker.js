"use strict";

const CACHE_VERSION = "plant-guardian-pwa-v1.0.0";
const CORE_CACHE = `${CACHE_VERSION}-core`;
const RUNTIME_CACHE = `${CACHE_VERSION}-runtime`;

const CORE_ASSETS = [
  "./",
  "./index.html",
  "./ai-lab.html",
  "./offline.html",
  "./styles.css",
  "./mobile-pwa.css",
  "./ai-lab.css",
  "./config.js",
  "./app.js",
  "./ai-lab-entry.js",
  "./ai-lab.bundle.js",
  "./pwa-register.js",
  "./manifest.webmanifest",
  "./assets/plant-guardian-mark.png",
  "./assets/plant-guardian-mark-128.png",
  "./icons/apple-touch-icon.png",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-512-maskable.png",
  "./icons/favicon-32.png",
  "./icons/favicon-16.png"
];

self.addEventListener("install", (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CORE_CACHE);
    await cache.addAll(CORE_ASSETS);

    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(
      keys
        .filter((key) => key.startsWith("plant-guardian-pwa-") && ![CORE_CACHE, RUNTIME_CACHE].includes(key))
        .map((key) => caches.delete(key))
    );
    await self.clients.claim();
  })());
});

async function networkFirst(request) {
  const runtime = await caches.open(RUNTIME_CACHE);
  try {
    const response = await fetch(request);
    if (response && response.ok) await runtime.put(request, response.clone());
    return response;
  } catch (error) {
    return (await runtime.match(request)) || (await caches.match(request)) || (await caches.match("./offline.html"));
  }
}

async function staleWhileRevalidate(request) {
  const cached = await caches.match(request);
  const runtime = await caches.open(RUNTIME_CACHE);
  const networkPromise = fetch(request)
    .then((response) => {
      if (response && (response.ok || response.type === "opaque")) runtime.put(request, response.clone());
      return response;
    })
    .catch(() => null);
  return cached || (await networkPromise) || Response.error();
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  // Weather remains live and must never be replaced by stale cached values.
  if (url.hostname.includes("open-meteo.com")) return;

  if (request.mode === "navigate") {
    event.respondWith(networkFirst(request));
    return;
  }

  // Keep the exact MQTT.js bundle available after the first successful load.
  if (url.hostname === "unpkg.com" && url.pathname.includes("/mqtt@5.14.1/dist/mqtt.min.js")) {
    event.respondWith(staleWhileRevalidate(request));
    return;
  }

  if (url.origin === self.location.origin) {
    event.respondWith(staleWhileRevalidate(request));
  }
});

self.addEventListener("message", (event) => {
  if (event.data?.type === "SKIP_WAITING") self.skipWaiting();
});
