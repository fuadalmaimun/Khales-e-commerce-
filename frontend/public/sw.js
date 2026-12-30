/* Khales PWA service worker — Workbox-style runtime caching strategies
   (precache app shell, NetworkFirst pages/API, CacheFirst images,
   StaleWhileRevalidate catalog). Registered via workbox-window. */
const VERSION = "khales-v4";
const SHELL = `${VERSION}-shell`;
const PAGES = `${VERSION}-pages`;
const IMAGES = `${VERSION}-images`;
const API = `${VERSION}-api`;
const PRECACHE = [
  "/", "/offline", "/manifest.webmanifest",
  "/icon-192.png", "/icon-512.png", "/icon-maskable-512.png",
  "/apple-touch-icon.png", "/favicon.ico",
  "/images/logo-transparent.png", "/images/banner-oils.jpg",
];

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(SHELL).then((c) => c.addAll(PRECACHE)).catch(() => {}));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => !k.startsWith(VERSION)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener("message", (e) => {
  if (e.data && e.data.type === "SKIP_WAITING") self.skipWaiting();
});

async function networkFirst(req, cacheName, fallbackUrl) {
  const cache = await caches.open(cacheName);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (fallbackUrl) {
      const fb = await caches.match(fallbackUrl);
      if (fb) return fb;
    }
    return new Response("Offline", { status: 503, headers: { "Content-Type": "text/plain" } });
  }
}

async function cacheFirst(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  if (hit) return hit;
  const res = await fetch(req);
  if (res.ok || res.type === "opaque") cache.put(req, res.clone());
  return res;
}

async function staleWhileRevalidate(req, cacheName) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req);
  const network = fetch(req)
    .then((res) => { if (res.ok) cache.put(req, res.clone()); return res; })
    .catch(() => hit);
  return hit || network;
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);

  // Catalog API (cross-origin backend): stale-while-revalidate so the
  // shop opens instantly and works offline with the last catalog.
  if (/\/api\/(products|categories|banners|settings|coupons)/.test(url.pathname)) {
    e.respondWith(staleWhileRevalidate(req, API));
    return;
  }
  if (url.origin !== self.location.origin) return;

  if (req.mode === "navigate") {
    e.respondWith(networkFirst(req, PAGES, "/offline"));
    return;
  }
  if (/\.(png|jpe?g|webp|svg|ico)$/i.test(url.pathname) || url.pathname.startsWith("/images/")) {
    e.respondWith(cacheFirst(req, IMAGES));
    return;
  }
  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(cacheFirst(req, SHELL));
  }
});

// Push notifications (order updates / offers) — needs VAPID keys on server.
self.addEventListener("push", (e) => {
  let data = {};
  try { data = e.data ? e.data.json() : {}; } catch { data = { body: e.data && e.data.text() }; }
  const title = data.title || "খালেস প্রোডাক্ট";
  e.waitUntil(self.registration.showNotification(title, {
    body: data.body || "নতুন অফার দেখুন!",
    icon: "/icon-192.png",
    badge: "/icon-192.png",
    data: { url: data.url || "/" },
    tag: data.type || "khales",
    vibrate: [100, 50, 100],
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  const url = (e.notification.data && e.notification.data.url) || "/";
  e.waitUntil(clients.matchAll({ type: "window" }).then((list) => {
    for (const c of list) if ("focus" in c) { c.navigate(url); return c.focus(); }
    return clients.openWindow(url);
  }));
});
