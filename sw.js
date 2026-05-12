const CACHE_NAME = 'supersnow-client-v1';
const urlsToCache = [
  './cliente.html',
  './css/variables.css',
  './css/base.css',
  './css/layout.css',
  './css/profile.css',
  './css/feed.css',
  './css/reels.css',
  './css/modals.css',
  './css/stories.css',
  './js/supabase-client.js',
  './js/utils.js',
  './js/app.js',
  './js/feed.js',
  './js/profile.js',
  './js/reels.js',
  './js/stories.js'
];

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        return cache.addAll(urlsToCache);
      })
  );
});

self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        if (response) {
          return response; // Return from cache
        }
        return fetch(event.request); // Fetch from network
      })
  );
});
