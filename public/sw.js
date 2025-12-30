
// This is a custom service worker that extends the default next-pwa worker.
// It's used to handle caching of PDF files for offline use.

// Import the workbox libraries
importScripts('https://storage.googleapis.com/workbox-cdn/releases/6.4.1/workbox-sw.js');

const CACHE_NAME = 'pdf-cache-v1';

// This is the default next-pwa service worker.
// It handles caching of static assets and pages.
self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
});

// Custom fetch handler to intercept requests for PDFs
self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Check if the request is for a PDF file from your storage.
  // Customize this URL pattern to match where you store your PDFs.
  const isPdfRequest = request.url.includes('supabase.co') && request.url.endsWith('.pdf');

  if (isPdfRequest) {
    event.respondWith(
      caches.open(CACHE_NAME).then(async (cache) => {
        // Try to find the response in the cache first.
        const cachedResponse = await cache.match(request);
        if (cachedResponse) {
          // If found in cache, return it.
          return cachedResponse;
        }

        // If not in cache, fetch from the network.
        // next-pwa's default worker will handle network requests for other assets.
        // We are only concerned with PDFs here.
        try {
            const networkResponse = await fetch(request);
            // next-pwa might cache this anyway, but we do it explicitly
            // to ensure it's in our designated PDF cache.
            if (networkResponse.ok) {
                 cache.put(request, networkResponse.clone());
            }
            return networkResponse;
        } catch (error) {
            console.error('Service Worker: Fetching PDF failed:', error);
            // Optionally, return a custom offline fallback page/response for PDFs
            return new Response('Failed to fetch PDF.', {
                status: 404,
                statusText: 'Not Found'
            });
        }
      })
    );
  } else {
    // For non-PDF requests, let next-pwa handle it.
    // This is important! If you don't do this, your app's pages and assets won't load.
     // The `workbox-webpack-plugin` generates the precache manifest.
     // We can let Workbox handle the routing for precached assets.
    if (self.__WB_MANIFEST) {
        const precacheController = new workbox.precaching.PrecacheController();
        precacheController.addToCacheList(self.__WB_MANIFEST);

        const precacheRoute = new workbox.precaching.PrecacheRoute(precacheController, {
            ignoreURLParametersMatching: [/.*/],
            cleanURLs: false,
        });

        const router = new workbox.routing.Router();
        router.registerRoute(precacheRoute);

        const response = router.handleRequest({event});
        if (response) {
            event.respondWith(response);
            return;
        }
    }
    // Let the browser handle the request if it's not a PDF and not precached.
    return;
  }
});
