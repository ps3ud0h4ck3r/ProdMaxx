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
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  if (e.request.mode === 'navigate') {
    // The network goes first, so that a new version or the sign-in page can show.
    if (u.pathname === '/') e.respondWith(fetch(e.request).catch(async () => (await caches.match('/')) || Response.error()));
    return;
  }
  e.respondWith(caches.match(e.request).then(r => r || fetch(e.request)));
});

/* ---------- nudges: src/nudges says what they hold ---------- */
const show = (n, more) => self.registration.showNotification(n.title, { body: n.body, tag: n.topic, icon: '/icon.png', badge: '/badge.png', data: n, ...more });
self.addEventListener('push', e => {
  const n = e.data?.json(); if (!n) return;
  e.waitUntil(show(n, { renotify: true, actions: (n.actions || []).map((a, i) => ({ action: String(i), title: a.title })) }));
});
self.addEventListener('notificationclick', e => {
  const n = e.notification.data, a = e.action !== '' && n?.actions?.[e.action];
  e.notification.close();
  e.waitUntil(a ? save(n, a) : open());
});
async function open() {
  const [w] = await self.clients.matchAll({ type: 'window' });
  return w ? w.focus() : self.clients.openWindow('/');
}
// A button on a nudge saves straight away, without opening the planner.
async function save(n, a) {
  const d = new Date(), now = d.getHours() * 60 + d.getMinutes();
  let ops = JSON.parse(JSON.stringify(a.ops), (_, v) => v === '$now' ? now : v);
  let ok = false;
  for (let go = 0; go < 3 && !ok; go++) {
    if (go) await new Promise(r => setTimeout(r, 1500 * go));
    try {
      const r = await fetch('/api/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ops }) });
      if (r.status === 401) break;
      const failed = r.ok && (await r.json()).results.filter(x => x.error);
      ok = failed && !failed.length;
      // Undoing the first entry of a day deletes that day, so it is written anew.
      if (failed) ops = ops.filter(o => failed.some(x => x.id === o.id)).map(o => ({ ...o, op: o.op === 'patch' && failed.find(x => x.id === o.id).error === 'gone' ? 'set' : o.op }));
    } catch {}
  }
  if (!ok) return show({ topic: n.topic, title: 'That was not saved', body: 'Tap to open ProdMaxx and log it there.' });
  for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage('saved');
  await show({ topic: n.topic, title: a.say, body: 'Saved in ProdMaxx.' }, { silent: true });
  await new Promise(r => setTimeout(r, 4000));
  for (const x of await self.registration.getNotifications({ tag: n.topic })) x.close();
}
