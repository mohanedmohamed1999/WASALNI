/* WASALNI PWA shell cache V10. Supabase/API requests are never cached. */
const CACHE_NAME = 'wasalni-shell-cross-platform-v10';
const APP_SHELL = [
  './',
  './index.html',
  './manifest.webmanifest',
  './أيقونات/icon-192.png',
  './أيقونات/icon-512.png',
  './أيقونات/apple-touch-icon.png',
  './أيقونات/icon.svg'
];
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE_NAME);
    await Promise.all(APP_SHELL.map(async path => {
      try {
        const response = await fetch(path, {cache: 'reload'});
        if (response && response.ok) await cache.put(path, response);
      } catch (_) { /* Installation may complete while offline; online retry will fetch live content. */ }
    }));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(key => key.startsWith('wasalni-shell-') && key !== CACHE_NAME).map(key => caches.delete(key)));
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  // Never intercept API, auth, RPC, or dynamic query URLs.
  if (url.search || /\/rest\/|\/auth\/|\/functions\//.test(url.pathname)) return;
  if (request.mode === 'navigate') {
    event.respondWith((async () => {
      try {
        const response = await fetch(request, {cache: 'no-store'});
        if (response && response.ok) {
          const cache = await caches.open(CACHE_NAME);
          await cache.put('./index.html', response.clone());
        }
        return response;
      } catch (_) {
        return (await caches.match('./index.html')) || Response.error();
      }
    })());
    return;
  }
  const path = url.pathname;
  if (/\/(manifest\.webmanifest|icons\/(icon-(192|512)\.png|apple-touch-icon\.png|icon\.svg))$/.test(path)) {
    event.respondWith((async () => {
      const cached = await caches.match(request);
      if (cached) return cached;
      return fetch(request);
    })());
  }
});
