const cachePrefix = 'c-study-offline:' + self.registration.scope + ':';
const cacheName = cachePrefix + '2';
const files = [
  './',
  './index.html',
  './manifest.webmanifest',
  './favicon-32.png',
  './apple-touch-icon.png',
  './icon-192.png',
  './icon-512.png',
];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(cacheName)
      .then((cache) => cache.addAll(files))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys
          .filter((key) => key.startsWith(cachePrefix) && key !== cacheName)
          .map((key) => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

const localUrls = new Set(files.map((file) => new URL(file, self.registration.scope).href));

async function refreshIndex(response) {
  if (!response.ok) return;
  const cache = await caches.open(cacheName);
  await cache.put('./index.html', response.clone());
}

self.addEventListener('fetch', (event) => {
  const request = event.request;
  if (request.method !== 'GET' || !request.url.startsWith(self.registration.scope)) return;

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then(async (response) => {
          await refreshIndex(response);
          return response;
        })
        .catch(async () => {
          const cache = await caches.open(cacheName);
          return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
        })
    );
  } else if (localUrls.has(request.url)) {
    event.respondWith(
      caches.open(cacheName).then(async (cache) => (await cache.match(request)) || fetch(request))
    );
  }
});
