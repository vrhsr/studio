// This service worker is intentionally left blank.
// The `next-pwa` package will automatically generate the necessary service worker code
// to precache the application's assets. The caching for PDF files is handled
// explicitly via the `caches` API in the `SaveOfflineButton.tsx` component.
//
// When a user clicks "Save Offline", the PDF is fetched and stored in a specific cache
// named 'pdf-cache-v1'. When the user is offline, the application can then retrieve
// the PDF from this cache. This explicit caching strategy was chosen (Strategy B)
// to give users control over what is stored for offline use.

const CACHE_NAME = 'pdf-cache-v1';

// This event listener is for serving cached PDFs when offline.
self.addEventListener('fetch', (event) => {
  const url = new URL(event.request.url);

  // Intercept only PDF requests
  if (url.pathname.endsWith('.pdf')) {
    event.respondWith(
      caches.open(CACHE_NAME).then((cache) => {
        // Try to find the response in the cache.
        return cache.match(event.request).then((cachedResponse) => {
          // If we have a cached response, return it.
          if (cachedResponse) {
            return cachedResponse;
          }
          
          // If not in cache, we try to fetch it from the network.
          // This will only work if the user is online.
          return fetch(event.request).then((networkResponse) => {
            // We don't automatically cache on first view, only on explicit save.
            // So we just return the network response.
            return networkResponse;
          }).catch(() => {
            // If the fetch fails (because we're offline), return a basic error response.
            // This case should ideally be handled by the UI before even attempting the fetch.
            return new Response('This PDF is not available offline.', {
              status: 404,
              statusText: 'Not Found',
            });
          });
        });
      })
    );
  }
});
