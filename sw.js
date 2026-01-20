const CACHE_NAME = 'hanzi-trainer-v1';
const URLS_TO_CACHE = [
  '/',
  '/index.html',
  '/manifest.json'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => cache.addAll(URLS_TO_CACHE))
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - return response
        if (response) {
          return response;
        }
        // Network request
        return fetch(event.request).then(
          response => {
            if(!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            // Clone response to cache
            const responseToCache = response.clone();
            caches.open(CACHE_NAME)
              .then(cache => {
                // Don't cache API calls in static cache usually, but here specific logic:
                if (!event.request.url.includes('script.google.com')) {
                   cache.put(event.request, responseToCache);
                }
              });
            return response;
          }
        );
      })
  );
});