/* eslint-disable no-restricted-globals */
// Service Worker — оффлайн-кеш статики «Тапать голубя»
// Стратегия: «cache-first» для оболочки + «stale-while-revalidate» для гифки голубя.

const CACHE_VERSION = "pigeon-tap-v5";
const APP_SHELL = [
  "./",
  "./index.html",
  "./styles.css",
  "./script.js",
  "./manifest.webmanifest",
  "./assets/pigeon-flap.gif",
  "./assets/pigeon.png",
  // Скины — кешируются по требованию через cache-first ниже,
  // но шеллу это не нужно перечислять явно (~17 файлов по ~1MB).
];

self.addEventListener("install", (event) => {
  event.waitUntil(
    caches
      .open(CACHE_VERSION)
      .then((cache) => cache.addAll(APP_SHELL).catch(() => {}))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((k) => k !== CACHE_VERSION).map((k) => caches.delete(k))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (event) => {
  const request = event.request;
  if (request.method !== "GET") return;

  const url = new URL(request.url);
  // Только same-origin
  if (url.origin !== self.location.origin) return;

  // HTML — network-first, fallback в кэш (для оффлайна)
  if (request.mode === "navigate" || request.headers.get("accept")?.includes("text/html")) {
    event.respondWith(
      fetch(request)
        .then((res) => {
          const copy = res.clone();
          caches.open(CACHE_VERSION).then((c) => c.put(request, copy)).catch(() => {});
          return res;
        })
        .catch(() => caches.match(request).then((m) => m || caches.match("./index.html"))),
    );
    return;
  }

  // Остальное — cache-first c фоновым обновлением
  event.respondWith(
    caches.match(request).then((cached) => {
      const network = fetch(request)
        .then((res) => {
          if (res && res.status === 200) {
            const copy = res.clone();
            caches.open(CACHE_VERSION).then((c) => c.put(request, copy)).catch(() => {});
          }
          return res;
        })
        .catch(() => cached);
      return cached || network;
    }),
  );
});
