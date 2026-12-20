/* Service worker for the installable web/PWA version of Mi Bitácora. */
/* The cache version and precache list are injected at build time by Vite. */
const CACHE_NAME = 'mybitacora-shell-__VERSION__';
const PRECACHE_ASSETS = __PRECACHE_ASSETS__;
const CORE_ASSETS = [
  './',
  './index.html',
  './icon.svg',
  './manifest.webmanifest',
  './icons/pwa-192.png',
  './icons/pwa-512.png',
  './icons/maskable-512.png',
  './icons/apple-touch-icon.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => cache.addAll([...new Set([...CORE_ASSETS, ...PRECACHE_ASSETS])]))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  if (request.mode === 'navigate') {
    // Network first so a new deployment is picked up on reload; offline falls back to the cached shell.
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put('./index.html', copy));
          }
          return response;
        })
        .catch(() =>
          caches
            .match('./index.html')
            .then((cached) => cached || caches.match('./')),
        ),
    );
    return;
  }

  // Hashed static assets are precached and cached on first use; cache-first keeps the app fast and offline-capable.
  event.respondWith(
    caches.match(request).then(
      (cached) =>
        cached ||
        fetch(request).then((response) => {
          if (response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        }),
    ),
  );
});
