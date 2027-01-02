// A day's walks together on one map, a picture of it to keep, and every day so far at #walks.
// The path and the numbers are the record, in the private database. Pictures are drawn from them on each device and kept there.
const DayWalk = (() => {
  const STRIDE = .74; // metres a step, until the phone has counted enough of your own
  const sum = (l, f) => l.reduce((a, w) => a + f(w), 0);
  // Your own stride, from walks where the phone counted the steps.
  function stride(all) { const l = all.filter(w => w.s > 0 && w.m / w.s > .35 && w.m / w.s < 1.3), m = sum(l, w => w.m); return m >= 2000 ? m / sum(l, w => w.s) : STRIDE; }
  function facts(l, step) {
    const timed = l.filter(w => w.p), ms = sum(timed, w => w.z - w.a), best = timed.map(WalkMath.fastest).filter(Boolean);
    return { m: sum(l, w => w.m), ms, paceM: sum(timed, w => w.m), best: best.length ? Math.min(...best) : null, steps: Math.round(sum(l, w => w.s || w.m / step)), sure: l.length > 0 && l.every(w => w.s > 0) };
  }
  return { stride, facts };
})();

/* ---------- the picture ---------- */
const WalkPicture = (() => {
  const T = 256, rad = Math.PI / 180;
  const world = ([la, lo]) => [(lo + 180) / 360, (1 - Math.asinh(Math.tan(la * rad)) / Math.PI) / 2];
  const css = n => getComputedStyle(document.documentElement).getPropertyValue('--' + n).trim();
  const tile = url => new Promise((ok, no) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = no; i.src = url; });
  // Draws the paths, and the map behind them, into a box of the canvas. Answers false if any of the map is missing.
  async function map(g, walks, W, H, size) {
    const paths = walks.map(w => WalkMath.unpack(w.p).map(s => s.map(world))), all = paths.flat(2), xs = all.map(p => p[0]), ys = all.map(p => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), pad = size * 26;
    const span = Math.min(T * 2 ** 17, (W - 2 * pad) / Math.max(x1 - x0, 1e-9), (H - 2 * pad) / Math.max(y1 - y0, 1e-9)); // pixels across the whole world
    const z = Math.max(2, Math.min(18, Math.round(Math.log2(span / T)))), n = 2 ** z, t = span / n, ox = (x0 + x1) / 2 * span - W / 2, oy = (y0 + y1) / 2 * span - H / 2;
    g.fillStyle = css('lift'); g.fillRect(0, 0, W, H);
    const jobs = [];
    for (let x = Math.floor(ox / t); x * t < ox + W; x++) for (let y = Math.max(0, Math.floor(oy / t)); y < n && y * t < oy + H; y++) jobs.push([x, y, `https://tile.openstreetmap.org/${z}/${(x % n + n) % n}/${y}.png`]);
    const got = await Promise.allSettled(jobs.map(j => tile(j[2]))); let whole = true;
    got.forEach((r, i) => { const a = Math.round(jobs[i][0] * t - ox), b = Math.round(jobs[i][1] * t - oy); if (r.status === 'fulfilled') g.drawImage(r.value, a, b, Math.ceil(t) + 1, Math.ceil(t) + 1); else whole = false; });
    if (!/^(paper|sky)$/.test(document.documentElement.dataset.look) && got.some(r => r.status === 'fulfilled')) { // a dark map for the dark looks
      const wash = (how, color) => { g.globalCompositeOperation = how; g.fillStyle = color; g.fillRect(0, 0, W, H); };
      wash('difference', '#fff'); wash('saturation', '#808080'); wash('screen', '#262626'); g.globalCompositeOperation = 'source-over';
    }
    const at = p => [p[0] * span - ox, p[1] * span - oy]; g.lineJoin = g.lineCap = 'round';
    for (const [color, w] of [[css('bg'), 9], [css('acc'), 5]]) { g.strokeStyle = color; g.lineWidth = w * size; for (const s of paths.flat()) { g.beginPath(); s.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...at(p))); if (s.length === 1) g.lineTo(...at(s[0])); g.stroke(); } }
    const dot = (p, c) => { g.beginPath(); g.arc(...at(p), 7.5 * size, 0, 7); g.fillStyle = css('bg'); g.fill(); g.beginPath(); g.arc(...at(p), 5 * size, 0, 7); g.fillStyle = c; g.fill(); };
    for (const p of paths) { dot(p.at(-1).at(-1), css('acc')); dot(p[0][0], css('ink')); }
    return whole;
  }
  function credit(g, W, H, size) {
    const s = '© OpenStreetMap contributors'; g.font = `500 ${9.5 * size}px "Schibsted Grotesk",sans-serif`; const w = g.measureText(s).width + 12 * size;
    g.globalAlpha = .85; g.fillStyle = css('card'); g.fillRect(W - w, H - 17 * size, w, 17 * size); g.globalAlpha = 1; g.fillStyle = css('ink'); g.textAlign = 'right'; g.textBaseline = 'middle'; g.fillText(s, W - 6 * size, H - 8 * size);
  }
  const sheet = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
  async function small(walks) { const [c, g] = sheet(560, 420), whole = await map(g, walks, 560, 420, 1.7); return whole ? c.toDataURL('image/jpeg', .82) : null; }
  // The picture to save: the map, and the day's numbers under it.
  async function full(walks, { day, km, facts }) {
    const W = 1080, H = 1350, M = 930, [c, g] = sheet(W, H);
    await Promise.all(['800 200px "Big Shoulders Display"', '500 30px "JetBrains Mono"', '600 30px "Schibsted Grotesk"'].map(f => document.fonts.load(f).catch(() => {})));
    const [m, mg] = sheet(W, M), whole = await map(mg, walks, W, M, 2.6); credit(mg, W, M, 2.6);
    g.fillStyle = css('card'); g.fillRect(0, 0, W, H); g.drawImage(m, 0, 0);
    g.textBaseline = 'alphabetic'; const put = (s, x, y, font, color, align = 'left') => { g.font = font; g.fillStyle = color; g.textAlign = align; g.fillText(s, x, y); return g.measureText(s).width; };
    const mono = '500 28px "JetBrains Mono",monospace';
    put(day, 60, 988, mono, css('mute')); put('PRODMAXX', W - 60, 990, '800 38px "Big Shoulders Display",sans-serif', css('ink'), 'right');
    const w = put(km, 56, 1164, '800 180px "Big Shoulders Display",sans-serif', css('ink')); put('km', 56 + w + 18, 1164, mono, css('mute'));
    g.fillStyle = css('acc'); g.fillRect(60, 1194, W - 120, 6);
    facts.forEach(([n, v], i) => { const x = 60 + i * (W - 120) / facts.length; put(v, x, 1268, '800 62px "Big Shoulders Display",sans-serif', css('ink')); put(n, x, 1306, '500 24px "JetBrains Mono",monospace', css('mute')); });
    return { whole, blob: await new Promise(ok => c.toBlob(ok, 'image/png')) };
  }
  return { small, full };
})();

/* ---------- the planner's side ---------- */
function Diary({ Store, walks, esc, ic, A, toast, draw, today, time, card }) {
  const { km, clock, pace } = WalkMath, KEPT = 'prodmaxx-walk-pictures', dlg = document.getElementById('walk'), v = new URL(document.querySelector('script[src*="walk.js"]').src).search;
  const num = n => Math.round(n).toLocaleString(), span = ms => { const m = Math.max(1, Math.round(ms / 6e4)); return m < 60 ? `${m} min` : `${Math.floor(m / 60)}h ${m % 60}m`; };
  const all = () => Store.all('walk'), days = () => [...new Set(all().map(w => w.d))].sort(), pathed = k => walks.on(k).filter(w => w.p);
  const of = k => DayWalk.facts(walks.on(k), DayWalk.stride(all())), steps = f => (f.sure ? '' : '~') + num(f.steps);
  const long = k => { const d = toDate(k); return `${DAYS[d.getDay()]}, ${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`; };
  const numbers = f => [['steps', steps(f)], ...(f.ms ? [['time', clock(f.ms)], ['min per km', pace(f.ms, f.paceM)]] : []), ...(f.best ? [['fastest km', clock(f.best)]] : [])];

  /* small pictures, made when a day comes into view and kept on this device */
  const pics = {}, failed = new Set(); let busy = false;
  const mark = k => `${k}?${document.documentElement.dataset.look}-${pathed(k).map(w => w.id.slice(5) + '.' + w.m).join('-')}`, url = m => '/walk-pictures/' + m;
  async function make(k) {
    const m = mark(k); if (pics[m] || failed.has(m)) return;
    let c = null; try { c = await caches.open(KEPT); pics[m] = await (await c.match(url(m)))?.text(); } catch {}
    if (!pics[m]) {
      const p = await WalkPicture.small(pathed(k)).catch(() => null); if (!p) { failed.add(m); return; }
      pics[m] = p;
      try { for (const r of await c.keys()) if (new URL(r.url).pathname === url(k)) await c.delete(r); await c.put(url(m), new Response(p)); } catch {}
    }
    draw();
  }
  async function look() {
    if (busy) return; busy = true;
    try { for (let el; (el = [...document.querySelectorAll('.dy-pic[data-day]')].find(x => { const r = x.getBoundingClientRect(), k = x.dataset.day; return r.bottom > -100 && r.top < innerHeight + 200 && pathed(k).length && !pics[mark(k)] && !failed.has(mark(k)); }));) await make(el.dataset.day); } finally { busy = false; }
  }
  addEventListener('scroll', look, { passive: true }); addEventListener('online', () => { failed.clear(); look(); });

  /* one day, on the whole screen */
  let open = null, made = null;
  function stop() { open?.m?.remove(); open = null; }
  dlg.addEventListener('close', () => { if (open) { stop(); dlg.innerHTML = ''; } });
  function show(k, only) {
    const l = walks.on(k); if (!l.length) return;
    stop(); const me = open = { k }, f = of(k), list = days(), i = list.indexOf(k), goal = walks.goal(), paths = l.filter(w => w.p), at = w => { const d = new Date(w.a); return time(d.getHours() * 60 + d.getMinutes()); };
    const best = list.every(d => d === k || walks.metres(d) < f.m) && list.length > 1;
    const go = (d, n, icon) => `<button class="ib fill" aria-label="${n}" ${d ? `data-go="${d}"` : 'disabled'}>${ic(icon)}</button>`;
    dlg.innerHTML = WalkScreen.shell(`<div class="row dy-top"><div class="grow"><p class="mono">${long(k)}</p><p class="row wk-km"><span class="big">${km(f.m)}</span><span class="mono">km</span></p></div>${go(list[i - 1], 'The walk day before', 'left')}${go(list[i + 1], 'The next walk day', 'right')}</div>
      ${WalkScreen.facts(numbers(f))}<p class="mute">${[best ? 'Your longest day so far.' : f.m >= goal ? 'Goal reached.' : `${(Math.ceil((goal - f.m) / 10) / 100).toFixed(2)} km short of the goal.`, f.sure ? '' : 'Steps are estimated from the distance.'].filter(Boolean).join(' ')}</p>
      ${l.length > 1 ? `<div class="dy-walks" role="group" aria-label="Walks">${paths.length > 1 ? `<button class="chip" data-walk="" aria-pressed="${!only}">All ${paths.length}</button>` : ''}${l.map(w => w.p ? `<button class="chip" data-walk="${esc(w.id)}" aria-pressed="${only === w.id}">${at(w)}, ${km(w.m)} km</button>` : `<span class="chip">By hand, ${km(w.m)} km</span>`).join('')}</div>` : ''}
      ${paths.length ? `<div class="row"><button class="btn go grow" data-save>Save picture</button>${navigator.canShare ? '<button class="btn" data-share>Share</button>' : ''}</div>` : ''}`);
    dlg.onclick = e => {
      const b = e.target.closest('button'); if (!b || open !== me) return;
      if (b.matches('.wk-x')) dlg.close();
      else if (b.dataset.go) show(b.dataset.go);
      else if (b.dataset.walk != null) { dlg.querySelectorAll('[data-walk]').forEach(x => x.setAttribute('aria-pressed', x === b)); fit(b.dataset.walk); }
      else if (b.matches('[data-save],[data-share]')) picture(b, k, f);
    };
    if (!dlg.open) dlg.showModal();
    const box = dlg.querySelector('.wk-map'); let fit = () => {};
    if (!paths.length) { box.innerHTML = '<p class="mute">Added by hand, so there is no path to show.</p>'; return; }
    WalkScreen.load('', v).then(() => {
      if (open !== me) return;
      const x = WalkScreen.map(box); me.m = x.m; x.line.remove();
      const lines = paths.map(w => { const segs = WalkMath.unpack(w.p), line = L.polyline(segs, { className: 'wk-line', weight: 6 }).addTo(x.m), a = segs[0][0], z = segs.at(-1).at(-1), loop = WalkMath.far(a, z) < 60, many = paths.length > 1; return { id: w.id, line, pins: [x.pin(a, 'a', many ? at(w) : loop ? 'Start and end' : 'Start'), ...(loop ? [] : [x.pin(z, 'z', many ? '' : 'End')])] }; });
      fit = id => { const on = lines.filter(q => !id || q.id === id); lines.forEach(q => { const o = on.includes(q) ? 1 : .25; q.line.getElement()?.style.setProperty('opacity', o); q.pins.forEach(p => p.setOpacity(o)); }); x.m.fitBounds(on.reduce((b, q) => b.extend(q.line.getBounds()), L.latLngBounds([])), { padding: [50, 50], maxZoom: 17 }); };
      fit(only);
    }, () => { if (open === me) box.innerHTML = '<p class="mute">The map could not load. Check your connection.</p>'; });
  }
  async function picture(b, k, f) {
    const m = mark(k), words = b.textContent; b.disabled = true; b.textContent = 'Drawing';
    try {
      if (made?.m !== m) { const p = await WalkPicture.full(pathed(k), { day: long(k), km: km(f.m), facts: numbers(f) }); made = p.whole ? { m, blob: p.blob } : null; if (!made) { b.textContent = 'The map did not load. Try again'; return; } }
      const file = new File([made.blob], `walk-${k}.png`, { type: 'image/png' });
      if (b.matches('[data-share]')) { await navigator.share({ files: [file] }); b.textContent = words; return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); b.textContent = 'Saved to your downloads';
    } catch (e) { b.textContent = e.name === 'NotAllowedError' ? 'Ready. Tap to share' : e.name === 'AbortError' ? words : 'That did not work. Try again'; }
    finally { b.disabled = false; }
  }
  // After a walk ends: its day opens, once the opening is over and the day's other walks are loaded.
  function soon(k) { if (Opening.on || !Store.shown || Store.status === 'opening') return setTimeout(soon, 200, k); if (document.querySelector('dialog[open]:not(#walk)')) return; show(k); make(k).catch(() => {}); }

  /* every day so far */
  let month = null;
  function view() {
    const T = today(), M = month || T.slice(0, 7), list = days().filter(d => d.startsWith(M)).reverse(), first = days()[0]?.slice(0, 7) || M, F = DayWalk.facts(all().filter(w => w.d.startsWith(M)), DayWalk.stride(all())), [y, mo] = M.split('-').map(Number);
    const n = new Date(y, mo, 0).getDate(), ks = Array.from({ length: n }, (_, i) => `${M}-${pad(i + 1)}`), goal = walks.goal(), ms = ks.map(walks.metres), top = Math.max(goal, ...ms), hit = ms.filter(m => m >= goal).length, best = Math.max(...ms);
    queueMicrotask(look);
    const tot = [['km', km(F.m)], ['steps', steps(F)], ['walking', F.ms ? span(F.ms) : '–'], [hit === 1 ? 'day at your goal' : 'days at your goal', hit], ['longest day', best ? km(best) + ' km' : '–'], ['a walk day', list.length ? km(F.m / list.length) + ' km' : '–']];
    return `<div class="head"><h1>Walks</h1><div class="row"><a class="btn" href="#today">${ic('left')}Today</a><button class="ib fill" aria-label="Earlier month" ${M > first ? A('walkmonth', -1) : 'disabled'}>${ic('left')}</button><button class="ib fill" aria-label="Later month" ${M < T.slice(0, 7) ? A('walkmonth', 1) : 'disabled'}>${ic('right')}</button></div></div>
      ${card('route', `${MONTHS[mo - 1]} ${y}`, walks.streak() ? `${walks.streak()} in a row` : '', `<div class="dy-tot">${tot.map(([a, b]) => `<div><b>${b}</b><span class="mono">${a}</span></div>`).join('')}</div>
      <div class="dy-bars">${ks.map((k, i) => `<button ${ms[i] ? A('walkday', k) : 'disabled'} class="${ms[i] >= goal ? 'y' : ''} ${k === T ? 'now' : ''}" aria-label="${fmtDay(k)}, ${km(ms[i])} kilometres"><i style="height:${ms[i] ? Math.max(4, ms[i] / top * 100) : 0}%"></i></button>`).join('')}<hr style="bottom:${goal / top * 100}%"></div><div class="row mono dy-ends"><span class="grow">1</span><span>${n}</span></div>`)}
      ${list.length ? `<div class="dy-grid">${list.map(k => { const f = of(k), p = pathed(k).length && pics[mark(k)]; return `<button class="card dy" id="dy-${k}" ${A('walkday', k)}><span class="dy-pic" data-day="${k}">${p ? `<img src="${p}" alt=""><small>© OpenStreetMap</small>` : pathed(k).length ? walks.sketch(pathed(k)) : ic('route')}</span><span class="dy-in"><span class="mono">${fmtDay(k, T)}</span><b>${km(f.m)} <small>km</small></b><span>${steps(f)} steps</span><span class="mute">${f.ms ? span(f.ms) : 'Added by hand'}</span></span></button>`; }).join('')}</div>` : `<p class="note">No walks in ${MONTHS[mo - 1]} yet. Each day you walk shows up here with its map.</p>`}`;
  }
  const DO = {
    walkday(x) { const [k, id] = x.split('|'); show(k, id); },
    walkmonth(x) { const [y, m] = (month || today().slice(0, 7)).split('-').map(Number), d = new Date(y, m - 1 + +x, 1); month = key(d).slice(0, 7); },
  };
  return { view, soon, DO };
}
