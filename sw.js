// Serve from cache immediately (works offline); refresh the cache in the background when online.
const CACHE = 'ccc-v1';
const EXTRAS = ['./', 'manifest.webmanifest', 'icon-180.png', 'icon-192.png', 'icon-512.png']; // nice to have: './' does not exist on every host
self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.add('index.html').then(() => Promise.allSettled(EXTRAS.map(f => c.add(f))))).then(() => self.skipWaiting()));
});
// Only remove this app's own old caches: other apps share this web address.
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('ccc-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(caches.open(CACHE).then(async cache => {
    const cached = await cache.match(e.request, {ignoreSearch: true}) || (e.request.mode === 'navigate' ? await cache.match('index.html') : undefined);
    const fresh = fetch(e.request).then(async res => {
      // Some hosts show a notice page instead of the app. Never save that over the offline copy.
      const html = (res.headers.get('content-type') || '').includes('text/html');
      if (res.ok && (!html || (await res.clone().text()).includes('const DECKS'))) await cache.put(e.request, res.clone());
      return res;
    }).catch(() => cached);
    e.waitUntil(fresh);
    return cached || fresh;
  }));
});
