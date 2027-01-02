// Walks: measures the path walked, shows it on a map, and keeps the day's kilometres.
// The Android app shows the same map screen from this file, but measures with WalkTrack.java so it works with the phone locked.
const WalkMath = (() => {
  const RAD = Math.PI / 180;
  function far(a, b) { // metres between two [lat, lng] points
    const s = Math.sin((b[0] - a[0]) * RAD / 2) ** 2 + Math.cos(a[0] * RAD) * Math.cos(b[0] * RAD) * Math.sin((b[1] - a[1]) * RAD / 2) ** 2;
    return 12742000 * Math.asin(Math.min(1, Math.sqrt(s)));
  }
  /* A track is {a: start time, segs: [[[lat, lng, time], ...], ...], m: metres}. Keep these rules the same as WalkTrack.java:
     unsure positions are ignored, standing still adds nothing, and a jump faster than FAST is a ride or an error, so it adds nothing. */
  const UNSURE = 35, STEP = 12, FAST = 6, SETTLE = 10;
  const begin = a => ({ a, segs: [], m: 0, raw: null, bad: 0 });
  const speed = (p, q) => far(p, q) / Math.max(1, (q[2] - p[2]) / 1000);
  const tip = t => t.segs.at(-1)?.at(-1);
  function add(t, [lat, lng, acc, time]) {
    if (!(acc <= UNSURE)) return false;
    const f = [lat, lng, time], prev = t.raw, last = tip(t); t.raw = f;
    if (!last) { t.segs.push([f]); return true; }
    if (speed(last, f) > FAST) {
      t.bad = prev && speed(prev, f) <= FAST ? t.bad + 1 : 0;
      if (t.bad < SETTLE) return false;
      t.bad = 0; t.segs.push([f]); return true;
    }
    t.bad = 0;
    const d = far(last, f);
    if (d < Math.max(STEP, acc)) return false;
    t.segs.at(-1).push(f); t.m += d; return true;
  }
  // The last good position is where the walk ended, even if it is only a few steps on.
  function finish(t) {
    const last = tip(t), f = t.raw;
    if (last && f && speed(last, f) <= FAST) { const d = far(last, f); if (d >= 3) { t.segs.at(-1).push(f); t.m += d; } }
    return t;
  }
  // The common "encoded polyline" form, with a space between separate stretches.
  function code(d) {
    let out = '';
    for (d = d < 0 ? ~(d << 1) : d << 1; d >= 32; d >>= 5) out += String.fromCharCode((32 | d & 31) + 63);
    return out + String.fromCharCode(d + 63);
  }
  function pack(segs) {
    return segs.map(s => {
      let out = '', was = [0, 0];
      for (const p of s) for (const i of [0, 1]) { const v = Math.round(p[i] * 1e5); out += code(v - was[i]); was[i] = v; }
      return out;
    }).join(' ');
  }
  // When each point was reached, in the same form: seconds since the point before, and for the first one since the start.
  const packTimes = (segs, a) => { let was = 0; return segs.map(s => s.map(p => { const v = Math.max(was, Math.round((p[2] - a) / 1000)), d = v - was; was = v; return code(d); }).join('')).join(' '); };
  function unpackTimes(text) {
    let at = 0;
    return String(text || '').split(' ').filter(Boolean).map(s => {
      const out = []; let i = 0;
      while (i < s.length) { let b, n = 0, sh = 0; do { b = s.charCodeAt(i++) - 63; n |= (b & 31) << sh; sh += 5; } while (b >= 32 && i < s.length); out.push(at += n >> 1); }
      return out;
    });
  }
  // Milliseconds for the fastest kilometre inside one stretch, or null. Walks from before times were kept have none.
  function fastest(w) {
    const segs = unpack(w.p), times = unpackTimes(w.t); let best = null;
    if (segs.length !== times.length || segs.some((s, i) => s.length !== times[i].length)) return null;
    segs.forEach((s, n) => {
      const d = [0], t = times[n]; for (let i = 1; i < s.length; i++) d.push(d[i - 1] + far(s[i - 1], s[i]));
      for (let i = 0, j = 1; j < s.length; j++) {
        while (d[j] - d[i + 1] >= 1000) i++;
        if (d[j] - d[i] >= 1000) { const ms = (t[j] - t[i]) * 1e6 / (d[j] - d[i]); if (ms > 0 && (best == null || ms < best)) best = ms; }
      }
    });
    return best;
  }
  function unpack(text) {
    return String(text || '').split(' ').filter(Boolean).map(s => {
      const out = [], at = [0, 0]; let i = 0;
      while (i < s.length) {
        for (const j of [0, 1]) { let b, n = 0, sh = 0; do { b = s.charCodeAt(i++) - 63; n |= (b & 31) << sh; sh += 5; } while (b >= 32 && i < s.length); at[j] += n & 1 ? ~(n >> 1) : n >> 1; }
        out.push([at[0] / 1e5, at[1] / 1e5]);
      }
      return out;
    });
  }
  // What the Android app puts in the address when a walk ends. Anything odd is refused.
  const toLink = w => '#walk=' + encodeURIComponent(JSON.stringify(w));
  function fromLink(hash) {
    let w; try { w = JSON.parse(decodeURIComponent(hash.slice(6))); } catch { return null; }
    const ok = w && [w.a, w.z, w.m].every(Number.isFinite) && w.a > 1.7e12 && w.z >= w.a && w.z < Date.now() + 864e5 && w.z - w.a < 2 * 864e5 && w.m >= 0 && w.m < 3e5 && typeof w.p === 'string' && w.p.length < 2e5 && /^[?-~ ]*$/.test(w.p);
    if (!ok) return null;
    const out = { a: Math.round(w.a), z: Math.round(w.z), m: Math.round(w.m), p: w.p };
    if (typeof w.t === 'string' && w.t.length < 2e5 && /^[?-~ ]+$/.test(w.t)) out.t = w.t;
    if (Number.isInteger(w.s) && w.s > 0 && w.s < 3e5) out.s = w.s; // steps, counted by the phone
    return out;
  }
  const km = m => (Math.floor(m / 10) / 100).toFixed(2); // rounds down, so 5.00 really is 5 km
  const clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), two = n => String(n).padStart(2, '0'); return `${h ? h + ':' : ''}${h ? two(Math.floor(s / 60) % 60) : Math.floor(s / 60)}:${two(s % 60)}`; };
  const pace = (ms, m) => m < 50 ? '–' : clock(ms / (m / 1000));
  return { far, begin, add, finish, pack, unpack, packTimes, unpackTimes, fastest, toLink, fromLink, km, clock, pace };
})();

/* ---------- the map screen, shared with the Android app ---------- */
const WalkScreen = (() => {
  const { km, clock, pace } = WalkMath;
  let libs;
  // The map code is only fetched when a map is opened.
  const load = (base, v) => libs ||= new Promise((ok, no) => {
    if (window.L) return ok();
    const c = document.createElement('link'); c.rel = 'stylesheet'; c.href = base + 'leaflet.css' + v; document.head.append(c);
    const s = document.createElement('script'); s.src = base + 'leaflet.js' + v; s.onload = ok; s.onerror = () => { libs = null; s.remove(); no(); }; document.head.append(s);
  });
  function map(el) {
    const m = L.map(el, { zoomControl: false, attributionControl: true }).setView([20.6, 78.9], 4);
    m.attributionControl.setPrefix(false);
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' }).addTo(m);
    const line = L.polyline([], { className: 'wk-line', weight: 6 }).addTo(m);
    const pin = (p, cls, text) => L.marker(p, { interactive: false, keyboard: false, icon: L.divIcon({ className: 'wk-pin ' + cls, html: text ? `<b>${text}</b>` : '', iconSize: [18, 18] }) }).addTo(m);
    return { m, line, pin };
  }
  const bar = (m, goal) => `<div class="bar"><i style="width:${Math.min(100, m / goal * 100)}%"></i></div>`;
  const shell = body => `<div class="wk"><div class="wk-map"></div><button class="ib fill wk-x" aria-label="Close"><svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 6-6 6 6 6"/></svg></button><div class="wk-panel">${body}</div></div>`;
  const facts = l => `<div class="wk-facts">${l.map(([n, v]) => `<div><b>${v}</b><span class="mono">${n}</span></div>`).join('')}</div>`;

  /* source: { state() -> {on, a, m, segs, steps, here: [lat, lng, acc], note}, start(), end(), again? }
     goal and before are metres: the day's goal, and what was already walked today. */
  function open(el, { source, goal, before, base = '', v = '', close }) {
    el.innerHTML = shell('<div class="wk-live"></div><button class="btn go wk-go"></button><button class="btn wk-again" hidden>Send my last walk to the planner again</button>');
    const $ = s => el.querySelector(s); let view = null, me = null, start = null, drawn = -1, follow = true, timer, gone = false;
    function tick() {
      const s = source.state(), all = before + (s.on ? s.m : 0), ms = s.on ? Date.now() - s.a : 0, left = goal - all;
      const live = `<p class="row wk-km"><span class="big">${km(s.on ? s.m : 0)}</span><span class="mono">km</span><span class="grow"></span><span class="mono wk-today">${before ? `${km(all)} of ${km(goal)} km today` : `of ${+(goal / 1000).toFixed(2)} km`}</span></p>${bar(all, goal)}`
        + (s.on ? facts([['time', clock(ms)], ['min per km', pace(ms, s.m)], [left > 0 ? 'km to go' : 'goal', left > 0 ? (Math.ceil(left / 10) / 100).toFixed(2) : 'done'], ...(s.steps ? [['steps', s.steps.toLocaleString()]] : [])]) : '') + `<p class="mute wk-note" role="status">${s.note || ''}</p>`;
      if ($('.wk-live').innerHTML !== live) $('.wk-live').innerHTML = live;
      $('.wk-go').textContent = s.on ? 'End walk' : 'Start walk'; $('.wk-go').classList.toggle('end-it', s.on);
      $('.wk-again').hidden = s.on || !source.again;
      if (!view) return;
      const here = s.here && [s.here[0], s.here[1]], n = s.segs.reduce((a, x) => a + x.length, 0);
      if (here) { if (me) me.setLatLng(here); else { me = view.pin(here, 'me'); view.m.setView(here, 17); } }
      if (n !== drawn) { drawn = n; view.line.setLatLngs(s.segs); }
      if (s.on && s.segs[0]?.[0] && !start) start = view.pin(s.segs[0][0], 'a', 'Start');
      if (here && follow) view.m.panTo(here, { animate: true });
    }
    $('.wk-x').onclick = () => close();
    $('.wk-again').onclick = () => source.again();
    $('.wk-go').onclick = async e => { const b = e.currentTarget; b.disabled = true; try { await (source.state().on ? source.end() : source.start()); } finally { b.disabled = false; if (!gone) tick(); } };
    tick(); timer = setInterval(tick, 1000);
    load(base, v).then(() => {
      if (gone) return;
      view = map($('.wk-map')); view.m.on('dragstart', () => { follow = false; $('.wk-me').hidden = false; });
      const b = document.createElement('button'); b.className = 'ib fill wk-me'; b.hidden = true; b.setAttribute('aria-label', 'Back to where I am');
      b.innerHTML = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.500v4M12 17.500v4M2.500 12h4M17.500 12h4"/></svg>';
      b.onclick = () => { follow = true; b.hidden = true; tick(); }; $('.wk').append(b);
      tick();
    }, () => { $('.wk-map').innerHTML = '<p class="mute">The map could not load. Your walk is still measured.</p>'; });
    return () => { gone = true; clearInterval(timer); view?.m.remove(); el.innerHTML = ''; };
  }

  return { open, load, map, shell, facts };
})();

/* ---------- the planner's side ---------- */
function Walks({ Store, esc, ic, A, toast, act, form, F, draw, today, time, setup, card, done }) {
  const { far, km } = WalkMath, NOW = 'prodmaxx-walk-now', IN = 'prodmaxx-walk-in', APP = 'dev.workers.superakash.prodmaxx';
  const FROM = '2027-01-01'; // the first day the walk counts toward the day score
  const dlg = document.getElementById('walk'), v = new URL(document.querySelector('script[src*="walk.js"]').src).search;
  let shut = null;

  let byDay = null; // worked out once per redraw, because the week and the streak read many days
  const days = () => { if (!byDay) { byDay = {}; for (const w of Store.all('walk')) (byDay[w.d] ||= []).push(w); Promise.resolve().then(() => { byDay = null; }); } return byDay; };
  const on = k => (days()[k] || []).sort((a, b) => a.a - b.a);
  const metres = k => on(k).reduce((n, w) => n + w.m, 0);
  const goal = () => setup().km * 1000;
  const part = k => k >= FROM ? [metres(k), goal()] : [0, 0];
  function streak() { let k = today(), n = 0; if (metres(k) < goal()) k = addDays(k, -1); while (metres(k) >= goal()) { n++; k = addDays(k, -1); } return n; }

  const keep = w => { const id = 'walk-' + w.a.toString(36), d = key(new Date(w.a)); if (!Store.get(id)) act(`${km(w.m)} km walk saved`, () => Store.set(id, { k: 'walk', d, ...w })); done(d); };
  // Takes in a walk that the Android app handed over. Returns true if the address was about walks.
  function route() {
    const h = location.hash; let was; try { was = localStorage.getItem(IN); localStorage.removeItem(IN); } catch {}
    for (const x of new Set([h, was])) if (x?.startsWith('#walk=')) { const w = WalkMath.fromLink(x); if (w) keep(w); else toast('That walk could not be read.'); }
    if (!/^#walk(=|map$)/.test(h)) return;
    history.replaceState(null, '', '#today');
    if (h === '#walkmap') openHere();
  }

  /* measuring in the browser, for a phone without the Android app */
  let t = null, watch = null, lock = null, here = null, trouble = '';
  try { const s = JSON.parse(localStorage.getItem(NOW)); if (s?.a && Date.now() - s.a < 864e5) t = s; } catch {}
  const hold = () => { try { t ? localStorage.setItem(NOW, JSON.stringify(t)) : localStorage.removeItem(NOW); } catch {} };
  const awake = async () => { try { if (t && !document.hidden) lock = await navigator.wakeLock?.request('screen'); } catch {} };
  function listen() {
    if (watch != null) return;
    if (!navigator.geolocation) { trouble = 'This browser cannot tell where you are.'; return; }
    watch = navigator.geolocation.watchPosition(p => {
      const c = p.coords; trouble = c.accuracy > 35 ? 'Finding you. Step outside for a clear signal.' : ''; here = [c.latitude, c.longitude, c.accuracy];
      if (t && WalkMath.add(t, [...here, p.timestamp])) hold();
    }, e => { trouble = e.code === 1 ? 'Location is off for this site. Allow it in the browser’s site settings, then open this again.' : 'Finding you. Step outside for a clear signal.'; if (e.code === 1) { navigator.geolocation.clearWatch(watch); watch = null; } }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
  }
  const quiet = () => { if (t || watch == null) return; navigator.geolocation.clearWatch(watch); watch = null; here = null; };
  document.addEventListener('visibilitychange', awake);
  if (t) { listen(); awake(); }
  const source = {
    state: () => ({ on: !!t, a: t?.a, m: t?.m || 0, segs: t?.segs || [], here, note: trouble || (t ? 'Keep this screen open. The path is not followed while the phone is locked.' : here ? 'Ready when you are.' : 'Finding you.') }),
    start() { t = WalkMath.begin(Date.now()); listen(); if (here && here[2] <= 35) WalkMath.add(t, [...here, Date.now()]); hold(); awake(); draw(); },
    end() {
      const w = WalkMath.finish(t), z = Date.now(); t = null; hold(); lock?.release().catch(() => {}); lock = null; close();
      if (w.m < 20) toast('That walk was too short to save.'); else keep({ a: w.a, z, m: Math.round(w.m), p: WalkMath.pack(w.segs), t: WalkMath.packTimes(w.segs, w.a) });
    },
  };
  function close() { dlg.close(); }
  dlg.addEventListener('close', () => { shut?.(); shut = null; quiet(); draw(); });
  function openHere() { if (dlg.open) return; listen(); dlg.showModal(); shut = WalkScreen.open(dlg, { source, goal: goal(), before: metres(today()), v, close }); }

  // The path as a small drawing, without a map behind it.
  function sketch(walks) {
    const segs = walks.flatMap(w => WalkMath.unpack(w.p)).filter(s => s.length > 1); if (!segs.length) return '';
    const all = segs.flat(), la = all.map(p => p[0]), a0 = Math.min(...la), a1 = Math.max(...la), c = Math.cos((a0 + a1) / 2 * Math.PI / 180), lo = all.map(p => p[1] * c), o0 = Math.min(...lo), o1 = Math.max(...lo);
    const z = 88 / Math.max(a1 - a0, o1 - o0, 1e-5), ox = (100 - (o1 - o0) * z) / 2, oy = (100 - (a1 - a0) * z) / 2, xy = p => [((p[1] * c - o0) * z + ox).toFixed(1), ((a1 - p[0]) * z + oy).toFixed(1)];
    const [ax, ay] = xy(segs[0][0]), [zx, zy] = xy(segs.at(-1).at(-1));
    return `<svg class="wk-sketch" viewBox="0 0 100 100" aria-hidden="true">${segs.map(s => `<polyline points="${s.map(p => xy(p).join()).join(' ')}"/>`).join('')}<circle cx="${ax}" cy="${ay}" r="3.5" class="a"/><circle cx="${zx}" cy="${zy}" r="3.500"/></svg>`;
  }
  function view(k) {
    const l = on(k), m = metres(k), g = goal(), isT = k === today(), wk = Array.from({ length: 7 }, (_, i) => addDays(k, i - 6)), M = wk.map(metres), top = Math.max(g, ...M), st = streak(), left = g - m;
    return card('route', 'Walk', st ? `${st} day${st > 1 ? 's' : ''} in a row` : '', `<div class="wk-card"><div class="wk-main"><p class="row" style="align-items:baseline;gap:8px"><span class="big">${km(m)}</span><span class="mono">/ ${+(g / 1000).toFixed(2)} km</span></p><div class="bar"><i style="width:${Math.min(100, m / g * 100)}%"></i></div><p>${t && isT ? 'You are on a walk now.' : left <= 0 ? 'Goal reached' : `${(Math.ceil(left / 10) / 100).toFixed(2)} km to go`}</p>
      <div class="row wrap">${isT ? `<button class="btn go" ${A('walk')}>${ic('route')}${t ? 'Back to my walk' : 'Go for a walk'}</button>` : ''}${k <= today() ? `<button class="btn" ${A('walkadd')}>Add by hand</button>` : ''}<a class="btn" href="#walks">All walks</a></div></div>${l.some(w => w.p) ? `<button class="wk-day" ${A('walkday', k)}>${sketch(l)}<span>Day map</span></button>` : ''}
      ${l.length ? `<ul class="items wk-list">${l.map(w => `<li data-id="${esc(w.id)}"><button class="t" ${w.p ? A('walkday', k + '|' + w.id) : 'disabled'}><span>${km(w.m)} km</span><small>${w.hand ? 'Added by hand' : `${time(new Date(w.a).getHours() * 60 + new Date(w.a).getMinutes())}, ${Math.max(1, Math.round((w.z - w.a) / 6e4))} min`}</small></button>${w.p ? `<button class="btn" ${A('walkday', k + '|' + w.id)}>Map</button>` : ''}<button class="ib sm" aria-label="Delete this walk" ${A('walkdel', w.id)}>${ic('bin')}</button></li>`).join('')}</ul>` : ''}
      <div class="week">${wk.map((x, i) => `<button class="${x === k ? 'now' : ''}" aria-label="${fmtDay(x)}, ${km(M[i])} kilometres" ${A('goto', x)}><span style="height:${Math.max(5, M[i] / top * 100)}%"></span>${DAYS[dow(x)][0]}</button>`).join('')}<hr style="top:${(1 - g / top) * 100 * .76}%"></div></div>`, 'c-walk o3');
  }

  const DO = {
    walk() {
      // On Android the ProdMaxx app measures, because a browser stops when the phone locks. Without the app, Android comes back to #walkmap.
      if (t || !/Android/.test(navigator.userAgent)) return openHere();
      const q = new URLSearchParams({ goal: goal(), before: metres(today()), look: document.documentElement.dataset.look });
      location.href = `intent://walk?${q}#Intent;scheme=prodmaxx;package=${APP};S.browser_fallback_url=${encodeURIComponent(location.origin + '/#walkmap')};end`;
    },
    walkadd(x, el, e, k) { form('Add a walk', F('km', 'Kilometres', '', 'number', 'min="0.1" max="100" step="0.01" inputmode="decimal" required'), f => { const m = Math.round(+f.get('km') * 1000); if (m > 0) act(`${km(m)} km added`, () => { const a = Date.now(); Store.set('walk-' + a.toString(36), { k: 'walk', d: k, a, z: a, m, p: '', hand: true }); }); }); },
    walkdel(x) { act('Walk deleted', () => Store.del(x)); },
  };
  return { view, route, part, on, metres, goal, streak, sketch, DO };
}
