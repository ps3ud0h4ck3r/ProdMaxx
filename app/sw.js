// Lets the installed app open without a connection. Holds the app's own files only, never planner data.
const CACHE = 'prodmaxx-app-%VERSION%';
const FILES = %FILES%;

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('prodmaxx-app-') && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/') || u.pathname.startsWith('/cdn-cgi/')) return;
  if (e.request.mode === 'navigate') {
    // The network goes first, so that a new version or the sign-in page can show.
    if (u.pathname === '/') e.respondWith(fetch(e.request).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});
