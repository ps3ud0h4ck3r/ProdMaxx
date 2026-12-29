// Keeps every planner item in memory, saves changes to /api/items and picks up changes from other devices.
// Changes wait in localStorage until the server has confirmed them, so nothing typed offline is lost.
const Store = (() => {
  const LS = 'prodmaxx-waiting', COPY = 'prodmaxx-data', COPY_URL = '/offline-copy.json';
  const POLL = 30000, MAX_OPS = 40, MAX_SIZE = 1.5e6;
  const server = new Map(), revs = new Map(), cur = new Map(), busy = new Map(), tries = {}, timers = {};
  let waiting = {}, since = 0, ready = false, cached = false, sending = false, reading = null, alone = false, journal = null;
  let onChange = () => {}, onFail = () => {};
  let status = 'opening'; // opening | live | late (cannot reach the server) | signin
  try { waiting = JSON.parse(localStorage.getItem(LS)) || {}; } catch {}

  const isMap = v => v && typeof v === 'object' && !Array.isArray(v);
  function merge(a, b) {
    const o = { ...a };
    for (const k in b) o[k] = isMap(b[k]) && isMap(o[k]) ? merge(o[k], b[k]) : b[k];
    return o;
  }
  // Only the fields a change touched, with their old values, so undo leaves later edits alone.
  const inverse = (was, p) => Object.fromEntries(Object.entries(p).map(([k, v]) => [k, isMap(v) && isMap(was?.[k]) ? inverse(was[k], v) : isMap(v) ? inverse({}, v) : structuredClone(was?.[k] ?? null)]));
  const then = (a, b) => !a || b.op !== 'patch' ? b : { op: a.op === 'patch' ? 'patch' : 'set', p: merge(a.op === 'del' ? {} : a.p, b.p) };
  const apply = (base, o) => !o ? base : o.op === 'del' ? undefined : o.op === 'set' ? o.p : merge(base || {}, o.p);
  const refresh = id => {
    const v = apply(apply(server.get(id), busy.get(id)), waiting[id]);
    if (v) cur.set(id, v); else cur.delete(id);
  };
  const persist = () => {
    const all = { ...waiting };
    for (const [id, o] of busy) all[id] = waiting[id] ? then(o, waiting[id]) : o;
    try { localStorage.setItem(LS, JSON.stringify(all)); } catch {}
  };
  // Adding many items at once writes and sends once, not once per item.
  const soon = fn => { let on = false; return () => { if (!on) { on = true; queueMicrotask(() => { on = false; fn(); }); } }; };
  const persistSoon = soon(persist), pumpSoon = soon(() => pump());

  function put(id, op, wait = 0) {
    if (journal) journal.push([id, !cur.has(id) ? { op: 'del' } : op.op === 'patch' ? { op: 'patch', p: inverse(cur.get(id), op.p) } : { op: 'set', p: structuredClone(cur.get(id)) }]);
    waiting[id] = then(waiting[id], op);
    refresh(id); persistSoon(); onChange();
    clearTimeout(timers[id]); delete timers[id];
    if (wait) later(id, wait); else pumpSoon();
  }
  const later = (id, ms) => { timers[id] = setTimeout(() => { delete timers[id]; pump(); }, ms); };

  /* ---------- server ---------- */
  async function call(path, body) {
    let r;
    try {
      // When the sign-in has run out, Cloudflare answers with a redirect to its login page.
      r = await fetch(path, { redirect: 'manual', cache: 'no-store', signal: AbortSignal.timeout(20000), ...(body && { method: 'POST', headers: { 'content-type': 'application/json' }, body }) });
    } catch { throw 'late'; }
    if (r.type === 'opaqueredirect' || r.status === 401 || r.status === 403) throw 'signin';
    if (!r.ok) throw 'error';
    try { return await r.json(); } catch { throw 'late'; }
  }
  const took = why => { if (why !== 'error') status = why; else if (!ready) status = 'late'; };
  // Answers can arrive out of order, so an older version never replaces a newer one.
  function learn(id, v, rev) {
    if (rev < (revs.get(id) || 0)) return false;
    const changed = rev !== revs.get(id);
    revs.set(id, rev);
    if (v) server.set(id, v); else server.delete(id);
    refresh(id);
    return changed;
  }

  function read() { return reading ||= readAll().finally(() => { reading = null; }); }
  async function readAll() {
    let changed = false; const was = status, first = !ready, seen = new Set();
    try {
      for (let more = true; more;) {
        const d = await call('/api/items?since=' + since);
        for (const [id, v, rev] of d.items) { seen.add(id); changed = learn(id, v, rev) || changed; }
        since = d.rev; more = d.more;
      }
      if (first) { // drop what the offline copy remembers but the server no longer has
        for (const id of [...server.keys()]) if (!seen.has(id)) { server.delete(id); refresh(id); changed = true; }
        ready = true;
      }
      status = 'live';
    } catch (why) { took(why); if (first) { since = 0; } }
    if (changed || first) keepCopy();
    if (changed || first || status !== was) onChange();
    pump();
  }

  async function pump() {
    if (!ready || sending || status === 'signin') return;
    const ids = []; let size = 0;
    for (const id in waiting) {
      if (timers[id]) continue;
      const n = JSON.stringify(waiting[id]).length;
      if (ids.length && size + n > MAX_SIZE) break;
      ids.push(id); size += n;
      if (ids.length === (alone ? 1 : MAX_OPS)) break;
    }
    if (!ids.length) return;
    sending = true;
    for (const id of ids) { busy.set(id, waiting[id]); delete waiting[id]; }
    onChange();
    const back = id => { const o = busy.get(id); waiting[id] = waiting[id] ? then(o, waiting[id]) : o; };
    let ok = true;
    try {
      const d = await call('/api/items', JSON.stringify({ ops: ids.map(id => ({ id, ...busy.get(id) })) }));
      for (const x of d.results) {
        const o = busy.get(x.id);
        delete tries[x.id];
        if (x.error === 'gone') { // deleted on another device while it was being edited here: write it whole
          waiting[x.id] = { op: 'set', p: apply(server.get(x.id), waiting[x.id] ? then(o, waiting[x.id]) : o) };
        } else if (x.error) onFail(x.error);
        busy.delete(x.id);
        if (!x.error) learn(x.id, x.v, x.rev); else refresh(x.id);
      }
      alone = false; status = 'live';
    } catch (why) {
      ok = false; took(why);
      if (why === 'error') alone = true; // find the change it chokes on without holding up the rest
      for (const id of ids) {
        back(id);
        if (why === 'signin') continue;
        tries[id] = (tries[id] || 0) + 1;
        if (tries[id] === 4) onFail('retrying');
        clearTimeout(timers[id]);
        later(id, Math.min(6e4, 1000 * 2 ** tries[id]) + Math.random() * 500);
      }
    }
    ids.forEach(id => { busy.delete(id); refresh(id); });
    sending = false; persist(); if (ok) keepCopy(); onChange(); pump();
  }

  /* ---------- copy for opening offline ---------- */
  let copying = null;
  function keepCopy() {
    clearTimeout(copying);
    copying = setTimeout(async () => {
      try { await (await caches.open(COPY)).put(COPY_URL, new Response(JSON.stringify([...server]))); } catch {}
    }, 500);
  }
  async function useCopy() {
    try {
      const r = await (await caches.open(COPY)).match(COPY_URL), l = r && await r.json();
      if (!l || ready || revs.size) return;
      for (const [id, v] of l) { server.set(id, v); refresh(id); }
      cached = true; onChange();
    } catch {}
  }

  async function open() {
    Object.keys(waiting).forEach(refresh); onChange();
    await useCopy();
    read();
    setInterval(() => { if (!document.hidden) read(); }, POLL);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) read(); });
    addEventListener('online', () => { for (const id in timers) { clearTimeout(timers[id]); delete timers[id]; } read(); });
  }

  return {
    open,
    get: id => cur.get(id),
    all: kind => [...cur].filter(([, v]) => v.k === kind).map(([id, v]) => ({ ...v, id })),
    everything: () => Object.fromEntries(cur),
    patch: (id, p, wait) => put(id, { op: 'patch', p }, wait),
    set: (id, p) => put(id, { op: 'set', p }),
    del: id => put(id, { op: 'del' }),
    // Runs fn and returns a function that reverses what it changed.
    track(fn) {
      journal = []; try { fn(); } finally { var j = journal; journal = null; }
      return () => j.reverse().forEach(([id, op]) => put(id, op));
    },
    flush() { for (const id in timers) { clearTimeout(timers[id]); delete timers[id]; } persist(); pump(); },
    // Removes this device's copy, for signing out.
    async forget() { clearTimeout(copying); localStorage.removeItem(LS); try { await caches.delete(COPY); } catch {} },
    get status() { return status; },
    get saving() { return busy.size + Object.keys(waiting).length; },
    get shown() { return ready || cached || status !== 'opening' || cur.size > 0; },
    events(o) { onChange = o.change; onFail = o.fail; },
  };
})();
