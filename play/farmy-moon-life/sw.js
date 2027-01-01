


const CACHE = 'farmy-moon-round-d935ce36';
const CORE = ['./', 'src/ship/moon.js?v=f38ab6c0', 'src/ship/things.bin?v=165d3a18', 'src/ship/bodies.bin?v=0ea914b7', 'src/ship/LilitaOne.ttf?v=f5b641c4', 'src/ship/folk.bin?v=b3a0c530', 'src/ship/rail.bin?v=59414d60', 'src/ship/paw.webp?v=1496439d'];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(CORE);
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    
    for (const name of await caches.keys()) if (name.startsWith('farmy-moon-') && name !== CACHE) await caches.delete(name);
    await self.clients.claim();
  })());
});

self.addEventListener('fetch', (event) => {
  const { request } = event, url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== self.location.origin || url.pathname.endsWith('version.json')) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE), page = request.mode === 'navigate';
    const fixed = !page && url.searchParams.has('v') && url.href.startsWith(self.registration.scope);
    
    if (fixed) { const kept = await cache.match(request, { ignoreVary: true }); if (kept) return kept; }
    try {
      const fresh = await fetch(request);
      if (fresh.ok && fresh.status === 200) await cache.put(page ? self.registration.scope : request, fresh.clone());
      return fresh;
    } catch (error) {
      const kept = await cache.match(page ? self.registration.scope : request, { ignoreVary: true });
      if (kept) return kept;
      throw error;
    }
  })());
});
