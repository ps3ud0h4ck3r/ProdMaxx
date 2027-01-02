{
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const ICON = {
  today: '<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.400M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M8 3v4M16 3v4"/>',
  year: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r=".6"/>',
  maps: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="m8.3 11 7.4-4M8.3 13l7.4 4"/>',
  notes: '<path d="M6 3.500h8l4.5 4.500v12.500h-12.500zM9 12h6M9 16h4"/>',
  setup: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  check: '<path d="m5 13 4 4L19 7"/>', plus: '<path d="M12 5v14M5 12h14"/>', minus: '<path d="M5 12h14"/>', left: '<path d="m14.5 6-6 6 6 6"/>', right: '<path d="m9.5 6 6 6-6 6"/>',
  star: '<path d="m12 4 2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>', flag: '<path d="M6 21V4h11l-2.5 4L17 12H6"/>',
  mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.500a6.5 6.5 0 0 0 13 0M12 18v3"/>', repeat: '<path d="M5 10a7.5 7.5 0 0 1 13-2.500L20 10M20 5v5h-5M19 14a7.5 7.5 0 0 1-13 2.500L4 14M4 19v-5h5"/>',
  pin: '<path d="M9 4h6l-1 6 3 3H7l3-3zM12 13v7"/>', bin: '<path d="M5 7h14M10 4h4M7 7l1 13h8l1-13"/>', edit: '<path d="m5 19 1-4L16 5l3 3L9 18z"/>', x: '<path d="m7 7 10 10M17 7 7 17"/>', clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/>', list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>', drop: '<path d="M12 3.500q6 7 6 11a6 6 0 0 1-12 0q0-4 6-11z"/>', moon: '<path d="M19 14.500A8 8 0 1 1 9.5 5a6.5 6.5 0 0 0 9.5 9.500z"/>', pulse: '<path d="m4 16 4-5 4 3 6-8M14.5 6H18v3.5"/>', book: '<path d="M12 7q-3-2.5-8-2v13q5-.5 8 2 3-2.5 8-2V5q-5-.5-8 2zM12 7v13"/>', spiral: '<path d="M12 12a1.5 1.5 0 0 1 1.5 1.500M12 8.500a5 5 0 1 0 5 5M12 4.500a9 9 0 1 0 8.5 6"/>', leaf: '<path d="M5 19Q4 6 19 5q1 14-10 13M5 19l7-7"/>', wheel: '<path d="m12 3.5 7.5 5.5-3 9h-9l-3-9z"/><circle cx="12" cy="12" r="1.5"/>', cycle: '<circle cx="12" cy="13" r="7"/><path d="m10 3 2.5 3L10 9"/>', palette: '<path d="M12 3.500a8.5 8.5 0 1 0 0 17c2 0 2-1.5 1.5-2.5-.6-1.3.3-2.5 1.8-2.500H18a2.5 2.5 0 0 0 2.5-2.500c0-5-3.8-9.5-8.5-9.500z"/><circle cx="8" cy="11" r=".8"/><circle cx="12" cy="7.5" r=".8"/><circle cx="16" cy="10" r=".8"/>', loop: '<path d="M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3"/>',
  route: '<circle cx="6" cy="18" r="2.5"/><circle cx="18" cy="6" r="2.5"/><path d="M8.500 18H15a3 3 0 0 0 0-6H9a3 3 0 0 1 0-6h6.500"/>',
  photo: '<rect x="3.500" y="5" width="17" height="14" rx="3"/><circle cx="9" cy="10" r="1.600"/><path d="m5 17 5-4 3 2 3.500-4 3.500 4"/>',
  send: '<path d="M4 12h15M13 6l6 6-6 6"/>',
};
const ic = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
const NAV = [['today', 'Today'], ['calendar', 'Calendar'], ['year', 'Year'], ['maps', 'Maps'], ['notes', 'Notes'], ['setup', 'Setup']];
const CATS = [['work', 'Work', '#5b93ff'], ['health', 'Health', '#3ecf85'], ['family', 'Family', '#ffb938'], ['friends', 'Friends', '#b184ff'], ['personal', 'Personal', '#ff6f61']];
const LOOKS = [['ember', 'Ember', '#0b0705', '#ff4d00'], ['sand', 'Sand', '#0e0c0a', '#dccab0'], ['cobalt', 'Cobalt', '#070a14', '#5b82ff'], ['mint', 'Mint', '#050d08', '#3df07f'], ['rose', 'Rose', '#14060e', '#f7479f'], ['violet', 'Violet', '#0b0616', '#a259ff'], ['paper', 'Paper', '#f3ece4', '#f04400'], ['sky', 'Sky', '#f3f7fc', '#1284f5']];
const AREAS = ['Body', 'Mind', 'Work', 'Money', 'Love', 'Family', 'Fun', 'Growth'];
const LIGHT = ['Drink a glass of water', 'Step outside for five minutes', 'Tidy one small thing'];
const IDEAS = ['Move for 30 minutes', 'Read 10 pages', 'No phone in bed', 'Plan tomorrow'];
const MOVES = ['Walk', 'Run', 'Gym', 'Yoga', 'Cycle', 'Sport'];
const DEF = { name: '', look: 'ember', ...POUR, sleep: 8, moves: 4, steps: 8000, pages: 10, h24: false, first: 1, km: 5, cats: {}, book: '', reelFrom: '2027-01-01', reelBank: 3, reelBy: '19:00' };

const today = () => key(new Date());
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const phone = () => innerWidth <= 700;
const mic = Device.mic; let listening = null;
const ui = { view: 'today', day: null, cur: today(), mode: null, hide: {}, note: null, map: null, node: null, q: '', draft: {}, week: false };
const setup = () => ({ ...DEF, ...Store.get('settings') });
const S = p => Store.patch('settings', { k: 'settings', ...p });
const day = k => Store.get('day-' + k) || {};
const D = (k, p, wait) => Store.patch('day-' + k, { k: 'day', ...p }, wait);
const cat = id => { const c = CATS.find(c => c[0] === id) || CATS[4]; return { id: c[0], name: setup().cats[c[0]] || c[1], c: c[2] }; };
const metres = k => Store.all('walk').reduce((n, w) => w.d === k ? n + (w.m || 0) : n, 0);
const watered = k => ({ ...day(k), km: metres(k) / 1000 }); // a long walk raises the water goal
const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
const nudge = Nudge({ toast: m => toast(m), draw: () => draw() });
const time = m => fmtTime(m, setup().h24);
const viewed = () => ui.day || today();

/* ---------- numbers ---------- */
const eventsOn = k => Store.all('ev').filter(e => occurs(e, k)).sort((a, b) => (a.s ?? -1) - (b.s ?? -1));
const plansOn = k => eventsOn(k).filter(e => e.s != null);
const habitsOn = k => Store.all('hb').filter(h => (h.from || '') <= k && (!h.end || k < h.end) && (!h.days?.length || h.days.includes(dow(k)))).sort((a, b) => a.at - b.at);
const topOn = k => Store.all('td').filter(t => t.top === k).sort((a, b) => a.at - b.at);
function progress(k) {
  const d = day(k), s = setup();
  if (d.light) { const n = LIGHT.filter((_, i) => d.lt?.[i]).length; return { light: true, score: Math.round(n / 3 * 100) }; }
  const pl = plansOn(k), tp = topOn(k), hb = habitsOn(k);
  const plans = [pl.filter(e => d.ev?.[e.id]).length + tp.filter(t => t.done).length, pl.length + tp.length];
  const habits = [hb.filter(h => d.hab?.[h.id]).length, hb.length], water = [drunk(d, s), goalOf(watered(k), s)], reel = reels.part(k);
  const parts = [plans, water, habits, reel, book.part(k), walks.part(k)].filter(p => p?.[1]).map(p => Math.min(1, p[0] / p[1]));
  return { plans, water, habits, reel, score: Math.round(parts.reduce((a, b) => a + b, 0) / (parts.length || 1) * 100) };
}
function streak(h) {
  let n = 0, k = today();
  if (!day(k).hab?.[h.id]) k = addDays(k, -1);
  for (let i = 0; i < 800 && k >= (h.from || '0'); i++, k = addDays(k, -1)) {
    if (day(k).hab?.[h.id]) n++;
    else if (!day(k).light && (!h.days?.length || h.days.includes(dow(k)))) break;
  }
  return n;
}
const last7 = k => Array.from({ length: 7 }, (_, i) => addDays(k, i - 6));

/* ---------- pieces ---------- */
const A = (a, x) => `data-a="${a}"${x == null ? '' : ` data-x="${esc(x)}"`}`;
const tick = (on, label, a, x) => `<button class="tick" role="checkbox" aria-checked="${!!on}" aria-label="${esc(label)}" ${A(a, x)}><i>${ic('check')}</i></button>`;
const card = (icon, title, right, body, cls = '') => `<section class="card ${cls}"><div class="top"><span class="tile i-${icon}">${ic(icon)}</span><h2>${title}</h2>${right ? `<span class="mono">${right}</span>` : ''}</div>${body}</section>`;
const adder = (id, ph, a) => `<form data-f="${a}"><div class="add"><input id="${id}" autocomplete="off" maxlength="200" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(ui.draft[id])}">${mic ? `<button type="button" class="ib ${listening === id ? 'on' : ''}" aria-label="Speak" ${A('mic', id)}>${ic('mic')}</button>` : ''}<button class="ib" aria-label="Add">${ic('plus')}</button></div></form>`;
const C = r => 2 * Math.PI * r;
const arc = (r, w, v, col, track = 'var(--line)') => `<circle cx="60" cy="60" r="${r}" fill="none" stroke="${track}" stroke-width="${w}"/><circle class="arc lit" cx="60" cy="60" r="${r}" stroke="${v > 0 ? col : 'none'}" stroke-width="${w}" stroke-dasharray="${C(r)}" stroke-dashoffset="${C(r) * (1 - Math.min(1, v))}" transform="rotate(-90 60 60)"/>`;
const caps = s => s.toLowerCase().replace(/\b(mon|tue|wed|thu|fri|sat|sun|jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\b/g, x => x[0].toUpperCase() + x.slice(1));
function guessText(v, base, force) {
  if (!v?.trim()) return '';
  const p = parse(v, base, today());
  if (!force && p.s == null && !p.rep) return p.dated ? `Goes on your list for <b>${fmtDay(p.d, today())}</b>` : 'Goes on your list';
  return `<b>${esc(p.title || 'Untitled')}</b>, ${fmtDay(p.d, today())}${p.s == null ? ', all day' : `, ${time(p.s)} to ${time((p.s + p.m) % 1440)}`}${p.rep ? `, ${caps(repText(p.rep))}` : ''}`;
}
const guessLine = (id, base, force) => { const t = guessText(ui.draft[id], base, force); return t ? `<p class="hint">${t}</p>` : ''; };

/* ---------- Today ---------- */
const DIAL = 12; // hours in a full sleep dial
const hours = v => `${Math.floor(v)}h${v % 1 ? pad(Math.round(v % 1 * 60)) : ''}`;
function viewToday() {
  const k = viewed(), t = today(), d = day(k), s = setup(), p = progress(k), dt = toDate(k), isT = k === t;
  const y = k.slice(0, 4), n = dayOfYear(k), L = yearLen(+y), h = new Date().getHours(), wk = last7(k);
  const lighter = `<button class="btn" ${A('light')}>${d.light ? 'Back to a full day' : 'Make it lighter'}</button>`, now = four.hero(k, lighter);
  const hello = `Good ${h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening'}${s.name ? ', ' + esc(s.name) : ''}.`;
  const hero = `<section class="card hero o1"><div class="beam" aria-hidden="true"><i></i></div><div class="embers" aria-hidden="true">${FX.embers(5 + Math.round(p.score / 14))}</div><div class="row" style="align-items:flex-start"><div class="grow" style="display:grid;gap:8px"><span class="mono">${DAYS[dt.getDay()]}</span><h1>${MONTHS[dt.getMonth()].slice(0, 3)} <span>${dt.getDate()}</span></h1><div class="row" style="gap:0;margin:6px 0 0 -13px"><button class="ib" aria-label="Previous day" ${A('day', -1)}>${ic('left')}</button><button class="ib" aria-label="Next day" ${A('day', 1)}>${ic('right')}</button>${isT ? '' : `<button class="btn" ${A('goto', '')}>Today</button>`}</div></div>
    <div class="ringbox"><svg viewBox="0 0 120 120" role="img" aria-label="Day score ${p.score} percent">${arc(50, 11, p.score / 100, 'var(--acc)')}<text x="58" y="68" style="font:800 40px var(--h)" data-n="${p.score}">${p.score}</text><text x="${p.score > 99 ? 90 : 84}" y="60" style="font:500 11px var(--m);fill:var(--mute)">%</text><text x="60" y="84" style="font:500 11px var(--m);fill:var(--mute)">${isT ? 'today' : 'done'}</text></svg><i class="spark"></i></div></div>
    <div class="end" style="display:grid;gap:6px"><p class="${now ? 'mute' : 'hi'}">${isT ? hello : k < t ? 'Looking back.' : 'Planning ahead.'}</p>${now ? `<p class="now-do">${esc(now.head)}</p>` : ''}<p class="mute">${now ? esc(now.why || '') : k < t ? 'You can still log this day.' : 'Add what you already know.'}</p></div>
    <div class="row wrap">${now ? now.btns : `<button class="btn go" ${A('quick')}>${ic('plus')}Add to ${fmtDay(k, t)}</button>` + lighter}</div>
    <div><div class="row mono" style="margin-bottom:9px"><span class="grow">Day ${n} of ${L}</span><span>${y === '2026' ? `2027 in ${daysBetween(k, '2027-01-01')} days` : `${Math.floor(n / L * 100)}% of ${y}`}</span></div><div class="bar"><i style="width:${n / L * 100}%"></i></div></div></section>`;

  const evs = eventsOn(k), parts = [['All day', e => e.s == null], ['Morning', e => e.s != null && e.s < 720], ['Afternoon', e => e.s >= 720 && e.s < 1020], ['Evening', e => e.s >= 1020]];
  const timed = evs.filter(e => e.s != null);
  const plan = card('clock', isT ? 'Today’s plan' : 'Plan', timed.length ? `${timed.filter(e => d.ev?.[e.id]).length} of ${timed.length}` : '',
    (evs.length ? parts.map(([name, f]) => { const l = evs.filter(f); return l.length ? `<div><p class="mono">${name}</p><ul class="items line">${l.map(e => `<li data-id="${esc(e.id)}" class="${d.ev?.[e.id] ? 'done' : isT && e.s != null && e.s <= nowMin() && nowMin() < e.s + e.m ? 'live' : ''}" style="--c:${cat(e.cat).c}"><span class="when">${e.s == null ? '' : time(e.s)}</span><i class="pt"></i><button class="t" ${A('ev', e.id + '|' + k)}><span>${esc(e.t)}</span>${e.s == null ? '' : `<small>${fmtDur(e.m)}</small>`}</button>${e.s == null ? '' : tick(d.ev?.[e.id], 'Done: ' + e.t, 'evdone', e.id)}</li>`).join('')}</ul></div>` : ''; }).join('') : '<p class="empty">Nothing planned yet.</p>')
    + `<div class="end" style="display:grid;gap:8px">${adder('q-plan', 'Add: lunch with Sam 1pm', 'plan') + guessLine('q-plan', k, true)}</div>`, 'c-plan o3');

  /* list */
  const all = Store.all('td'), open = all.filter(x => !x.done && x.top !== k && (!x.due || x.due <= t)).sort((a, b) => !!b.flag - !!a.flag || a.at - b.at);
  const later = all.filter(x => !x.done && x.top !== k && x.due > t).sort((a, b) => a.due < b.due ? -1 : 1), done = all.filter(x => x.done === t && x.top !== k);
  const li = x => `<li data-id="${esc(x.id)}" class="${x.done ? 'done' : ''}">${tick(x.done, 'Done: ' + x.t, 'td', x.id)}<button class="t" ${A('tdedit', x.id)}><span>${esc(x.t)}</span>${x.due && x.due !== t && !x.done ? `<small>${x.due < t ? 'From ' : ''}${fmtDay(x.due, t)}</small>` : ''}</button>${x.done ? '' : `<button class="ib sm ${x.flag ? 'on' : ''}" aria-label="Flag" aria-pressed="${!!x.flag}" ${A('flag', x.id)}>${ic('flag')}</button><button class="ib sm" aria-label="Put in top 3" ${A('top', x.id)}>${ic('star')}</button>`}</li>`;
  const list = d.light && isT
    ? card('leaf', 'Light day', 'streaks are safe', `<p class="mute">Three small things today. Your list has ${open.length} waiting and it keeps until tomorrow.</p><ul class="items">${LIGHT.map((x, i) => `<li class="${d.lt?.[i] ? 'done' : ''}">${tick(d.lt?.[i], x, 'lt', i)}<span class="t"><span>${x}</span></span></li>`).join('')}</ul><div class="end"><button class="btn" ${A('light')}>Back to a full day</button></div>`, 'c-light o2')
    : card('list', 'The list', `${open.length} open${later.length ? ` · ${later.length} later` : ''}`, `<div style="display:grid;gap:8px">${adder('q-list', 'Add a thing, or a time to plan it', 'list') + guessLine('q-list', t)}</div>`
      + (open.length ? `<ul class="items">${open.map(li).join('')}</ul>` : `<p class="empty">All clear. Things without a time land here.</p>`)
      + (later.length ? `<details id="later"><summary>${later.length} later</summary><ul class="items">${later.map(li).join('')}</ul></details>` : '')
      + (done.length ? `<details id="donelist"><summary>${done.length} done today</summary><ul class="items">${done.map(li).join('')}</ul></details>` : ''), 'c-list o4');
  const tp = topOn(k);
  const top = card('year', 'Top 3', `${tp.filter(x => x.done).length}/3`, (tp.length ? `<ul class="items">${tp.map(x => `<li data-id="${esc(x.id)}" class="${x.done ? 'done' : ''}">${tick(x.done, 'Done: ' + x.t, 'td', x.id)}<button class="t" ${A('tdedit', x.id)}><span>${esc(x.t)}</span></button></li>`).join('')}</ul>` : '<p class="empty">Star things on your list, or add them here.</p>') + (tp.length < 3 ? `<div class="end">${adder('q-top', tp.length ? 'And this' : 'First thing', 'top')}</div>` : ''), 'c-top o5');

  const hb = habitsOn(k), ws = weekStart(k, s.first), W7 = Array.from({ length: 7 }, (_, i) => addDays(ws, i));
  const habits = card('repeat', 'Habits', hb.length ? `${hb.filter(x => d.hab?.[x.id]).length}/${hb.length} ${isT ? 'today' : 'done'}` : '', (hb.length ? `<ul class="items">${hb.map(x => { const st = streak(x); return `<li data-id="${esc(x.id)}">${tick(d.hab?.[x.id], x.t, 'hab', x.id)}<button class="t" ${A('hbedit', x.id)}><span>${esc(x.t)}</span></button><span class="dots" aria-hidden="true">${W7.map(q => `<i class="${day(q).hab?.[x.id] ? 'y' : (x.from || '') > q || (x.days?.length && !x.days.includes(dow(q))) ? 'n' : ''} ${q === k ? 'now' : ''}"></i>`).join('')}</span><span class="run" aria-label="${st} day streak">${st ? st + 'd' : ''}</span></li>`; }).join('')}</ul>`
    : `<p class="empty">Pick one to start, or write your own.</p><div class="row wrap">${IDEAS.map(x => `<button class="chip" ${A('hbidea', x)}>${ic('plus')}${x}</button>`).join('')}</div>`) + `<div class="end">${adder('q-hab', 'New habit', 'habit')}</div>`, 'c-habits o6');

  const pc = v => v[1] ? Math.min(100, Math.round(v[0] / v[1] * 100)) : 0;
  const rings = p.light ? [['Small things', [LIGHT.filter((_, i) => d.lt?.[i]).length, 3], 'var(--acc)', 'done']] : [['Plans', p.plans, 'var(--acc)', 'done'], ['Water', p.water, 'var(--mid)', 'L'], ['Habits', p.habits, 'var(--acc2)', 'done'], ...(p.reel ? [['Reel', p.reel, 'var(--ink)', 'posted']] : [])], gap = Math.min(15, 48 / rings.length);
  const sofar = card('spiral', 'The day so far', '', `<div class="row" style="gap:16px;flex:1"><svg style="width:min(38%,150px);flex:none;overflow:visible" viewBox="0 0 120 120" aria-hidden="true">${rings.map(([, v, c], i) => arc(53 - i * gap, gap - 4, pc(v) / 100, c)).join('')}</svg><div class="legend">${rings.map(([n, v, c, u]) => `<div><i class="dot" style="--c:${c}"></i><b>${n.toUpperCase()}</b><strong><span data-n="${pc(v)}">${pc(v)}</span><small>%</small></strong><span class="mono">${u === 'L' ? `${litres(v[0])} of ${litres(v[1])}` : `${v[0]} of ${v[1]}`} ${u}</span></div>`).join('')}</div></div>`, 'c-sofar o2');

  const water = drinks.card(k);

  const sl = d.sleep, S7 = wk.map(x => day(x).sleep || 0), sn = S7.filter(Boolean), DA = C(50) * .75;
  const dial = (v, col, cls = '') => `<circle cx="60" cy="60" r="50" fill="none" stroke="${col}" stroke-width="12" stroke-linecap="round" class="arc ${cls}" stroke-dasharray="${DA} ${C(50)}" stroke-dashoffset="${DA * (1 - v)}" transform="rotate(135 60 60)"/>`;
  const fr = Math.min(1, (sl || 0) / DIAL);
  const sleep = card('moon', 'Sleep', sn.length ? `avg ${(sn.reduce((a, b) => a + b, 0) / sn.length).toFixed(1)}h` : '', `<div class="row" style="gap:12px"><svg class="dial ${ui.drag === 'sleep' ? 'drag' : ''}" data-drag="sleep" viewBox="0 0 120 112" role="slider" tabindex="0" aria-label="Hours slept" aria-valuemin="0" aria-valuemax="${DIAL}" aria-valuenow="${sl || 0}">${dial(1, 'var(--line)')}<line x1="60" y1="3" x2="60" y2="17" stroke="var(--mute)" stroke-width="1.5" transform="rotate(${-135 + Math.min(1, s.sleep / DIAL) * 270} 60 60)"/>${dial(fr, sl ? 'var(--acc)' : 'none', 'lit')}<g class="spin" style="transform:rotate(${-135 + fr * 270}deg)"><circle cx="60" cy="10" r="7.5" fill="#fff" style="filter:drop-shadow(0 0 5px var(--acc))"/><circle class="hit" cx="60" cy="10" r="20"/></g><text x="60" y="70" style="font:800 36px var(--h)">${sl == null ? '–' : hours(sl)}</text><text x="60" y="86" style="font:500 9px var(--m);fill:var(--mute)">${isT ? 'last night' : 'that night'}</text></svg><div style="display:grid;gap:10px;justify-items:start"><div><p class="disp">${sl == null ? 'Drag to log' : sl >= s.sleep ? 'On target' : sl >= s.sleep - 1.5 ? 'Almost' : 'Short one'}</p><p class="mono">goal ${s.sleep} h</p></div><div class="row"><button class="ib fill" aria-label="Half an hour less" ${A('sleep', -.5)}>${ic('minus')}</button><button class="ib go" aria-label="Half an hour more" ${A('sleep', .5)}>${ic('plus')}</button></div><button class="btn" style="padding:0 12px;font-size:15px;gap:6px;white-space:nowrap" ${A('times')}>${ic('clock')}Exact times</button></div></div><div class="week end" style="height:82px"><hr style="top:${(1 - Math.min(1, s.sleep / DIAL)) * 59}px">${wk.map((x, i) => `<button class="${x === k ? 'now' : ''}" aria-label="${fmtDay(x)}, ${S7[i]} hours" ${A('goto', x)}><span style="height:${Math.max(6, S7[i] / DIAL * 100)}%"></span>${DAYS[dow(x)][0]}</button>`).join('')}</div><div class="row mono"><span class="grow">${DAYS[dow(addDays(k, -1))]} night</span>${sl == null ? '' : `<button style="min-height:44px;padding:0 8px" ${A('sleepclear')}>Clear</button>`}</div>`, 'c-sleep o8');

  const cnt = W7.reduce((a, x) => a + (day(x).moves?.length || 0), 0), steps = d.steps || 0;
  const move = card('pulse', 'Move', '', `<p><b>${cnt}</b> of ${s.moves} workouts this week</p><div class="drops" aria-hidden="true">${Array.from({ length: Math.min(21, Math.max(s.moves, cnt)) }, (_, i) => `<i style="border-radius:50%;width:16px" class="${i < cnt ? 'y' : ''}"></i>`).join('')}</div><div class="row wrap" style="gap:7px">${MOVES.map(m => `<button class="chip" style="padding:0 13px" ${A('move', m)}>${m}</button>`).join('')}</div>${d.moves?.length ? `<ul class="items">${d.moves.map((m, i) => `<li><span class="t">${esc(m.t)}</span><button class="btn" aria-label="${m.m} minutes, tap to change" ${A('movemin', i)}>${m.m} min</button><button class="ib sm" aria-label="Remove ${esc(m.t)}" ${A('movedel', i)}>${ic('bin')}</button></li>`).join('')}</ul>` : ''}<div class="end" style="display:grid;gap:10px"><button class="row" style="align-items:baseline" aria-label="${steps} steps, tap to type" ${A('steps')}><span class="big" style="font-size:52px" data-n="${steps}">${steps.toLocaleString()}</span><span class="mono">/ ${s.steps.toLocaleString()} steps</span></button><div class="bar"><i style="width:${Math.min(100, steps / (s.steps || 1) * 100)}%"></i></div><div class="row"><button class="btn" ${A('stepadd', -1000)}>−1,000</button><button class="btn go" ${A('stepadd', 1000)}>+1,000</button></div></div>`, 'c-move o9');

  const rd = d.read || 0, R7 = wk.map(x => day(x).read || 0), rm = Math.max(s.pages, ...R7);
  const read = card('book', 'Reading', '', `<button class="t" style="flex:none" ${A('book')}><span>${esc(s.book) || 'What are you reading?'}</span></button><p class="row" style="align-items:baseline;gap:6px"><span class="big" data-n="${rd}">${rd}</span><span class="mono">/ ${s.pages} pages</span></p><div class="week" style="height:60px;gap:5px" aria-hidden="true">${wk.map((x, i) => `<button tabindex="-1" class="${x === k ? 'now' : ''}" ${A('goto', x)}><span style="height:${Math.max(7, R7[i] / rm * 100)}%"></span></button>`).join('')}</div><p class="mono">${rd >= s.pages ? 'Goal reached' : `${s.pages - rd} to go`} · ${R7.reduce((a, b) => a + b, 0)} in 7 days</p><div class="row wrap end" style="gap:7px">${[-5, -1, 1, 5].map(q => `<button class="ib ${q > 0 ? 'go' : 'fill'}" style="font-weight:700;font-size:15px" aria-label="${Math.abs(q)} pages ${q > 0 ? 'more' : 'less'}" ${A('read', q)}>${q > 0 ? '+' : '−'}${Math.abs(q)}</button>`).join('')}</div>`, 'c-read o5');

  const sc = wk.map(x => progress(x).score);
  const week = card('pulse', 'Last 7 days', `avg ${Math.round(sc.reduce((a, b) => a + b, 0) / 7)}%`, `<div class="week" style="flex:1;min-height:120px">${wk.map((x, i) => `<button class="${x === k ? 'now' : ''}" aria-label="${fmtDay(x)}, ${sc[i]} percent" ${A('goto', x)}><span style="height:${Math.max(5, sc[i])}%"></span>${DAYS[dow(x)][0]}</button>`).join('')}</div>`, 'c-week o11');
  const fold = `<button class="btn f4-fold" aria-expanded="${four.more}" ${A('fourmore')}><span>${four.more ? 'Fewer trackers' : 'Sleep, workouts, reading and more'}</span>${ic('right')}</button>`;
  return `<div class="bento" data-four="${four.open || ''}" ${four.more ? 'data-more' : ''}>${hero}${list}${top}${four.onToday(k)}${fold}${book.onToday(k)}${plan}${water}${sleep}${move}${habits}${sofar}${read}${reels.todayCard(k)}${walks.view(k)}${week}${cycleCard(k)}</div>`;
}

/* ---------- Cycle: off until turned on, and kept only in this browser ---------- */
let cyc = { on: false, len: 28, days: 5, starts: [] };
try { cyc = { ...cyc, ...JSON.parse(localStorage.getItem('prodmaxx-cycle')) }; } catch {}
const saveCyc = p => { cyc = { ...cyc, ...p }; try { localStorage.setItem('prodmaxx-cycle', JSON.stringify(cyc)); } catch { toast('This browser would not keep that.'); } };
const PHASES = { Period: ['#f7479f', 'Energy is often lower now. Rest counts, and light plans are fine.'], Follicular: ['#ffb3d6', 'Energy often rises. Many people find starting things easier.'], Ovulation: ['#ffd479', 'Often a high-energy few days, good for calls and people.'], Luteal: ['#c8a5ee', 'Energy often tapers. Finishing can feel better than starting.'] };
function phase(k) {
  const st = [...cyc.starts].sort().filter(x => x <= k).pop(); if (!cyc.on || !st) return null;
  let n = daysBetween(st, k), t = today(); const due = addDays(st, cyc.len);
  if (n >= cyc.len) { if (k <= t || due < t) return k <= t ? { n: n + 1, name: 'Luteal', due } : null; n %= cyc.len; }
  const o = cyc.len - 14;
  return { n: n + 1, due, name: n < cyc.days ? 'Period' : n < o - 1 ? 'Follicular' : n < o + 2 ? 'Ovulation' : 'Luteal' };
}
function cycleCard(k) {
  if (!cyc.on) return '';
  const p = phase(k), o = cyc.len - 14, seg = [['Period', cyc.days], ['Follicular', o - 1 - cyc.days], ['Ovulation', 3], ['Luteal', cyc.len - o - 2]];
  return card('cycle', 'Cycle', p ? p.name.toLowerCase() : '', (p ? `<div class="row" style="gap:18px"><div><p class="big" style="color:${PHASES[p.name][0]}">${p.n}</p><p class="mono" style="margin-top:8px">day</p></div><div class="grow"><b>${p.name} phase</b><p class="mute">${PHASES[p.name][1]}</p><p class="mono">Next period around ${fmtDay(p.due, today())}</p></div></div><div class="cbar">${seg.map(([n, l]) => `<i class="${n === p.name ? 'y' : ''}" style="flex:${Math.max(1, l)};--p:${PHASES[n][0]}"></i>`).join('')}<u style="left:${Math.min(100, (p.n - .5) / cyc.len * 100)}%"></u></div>` : '<p class="empty">Tap below on the first day of your period and the phases fill in.</p>') + `<div class="row wrap"><button class="btn" ${A('cstart', k)}>${cyc.starts.includes(k) ? 'Remove this start day' : 'Period started ' + (k === today() ? 'today' : 'this day')}</button><button class="btn" ${A('light')}>${day(k).light ? 'Back to a full day' : 'Make it lighter'}</button></div><small>An estimate from your usual length. Not medical advice or birth control. Kept only in this browser.</small>`, 'c-cycle o3');
}

/* ---------- Calendar ---------- */
const mode = () => ui.mode || (phone() ? '3' : 'week');
const evBtn = (e, k, style = '') => `<button class="ev ${day(k).ev?.[e.id] ? 'done' : ''}" data-id="${esc(e.id)}" style="--c:${cat(e.cat).c};${style}" ${A('ev', e.id + '|' + k)}>${esc(e.t)}${e.s == null ? '' : `<small>${time(e.s)}${e.rep ? ic('loop') : ''}</small>`}</button>`;
function phaseStrip(k, ks) {
  const p = phase(k); if (!p) return '';
  const at = ks.indexOf(k), a = at === 0 || phase(ks[at - 1])?.name !== p.name, z = at === ks.length - 1 || phase(ks[at + 1])?.name !== p.name;
  return `<button class="phase ${a ? 'a' : ''} ${z ? 'z' : ''}" style="--p:${PHASES[p.name][0]}" aria-label="${p.name} phase" ${A('phase', p.name)}>${a ? p.name : ''}</button>`;
}
function viewCalendar() {
  const m = mode(), t = today(), s = setup(), cur = ui.cur, show = k => eventsOn(k).filter(e => !ui.hide[cat(e.cat).id]);
  const [y, mo] = ymd(cur);
  let title = `${MONTHS[mo]} ${y}`, body;
  if (m === 'month') {
    const a = weekStart(`${y}-${pad(mo + 1)}-01`, s.first), rows = Math.ceil((daysBetween(a, `${y}-${pad(mo + 1)}-01`) + monthLen(y, mo)) / 7);
    body = `<div class="month">${Array.from({ length: 7 }, (_, i) => `<b>${DAYS[(s.first + i) % 7].slice(0, phone() ? 1 : 3)}</b>`).join('')}${Array.from({ length: rows * 7 }, (_, i) => { const k = addDays(a, i), l = show(k), p = phase(k); return `<button class="${+k.slice(5, 7) !== mo + 1 ? 'out' : ''} ${k === t ? 'today' : ''}" aria-label="${fmtDay(k)}, ${l.length} plans" ${A('open', k)}><span class="num"${p ? ` style="box-shadow:0 2px 0 ${PHASES[p.name][0]}"` : ''}>${+k.slice(8)}</span><div style="display:${phone() ? 'flex' : 'grid'};gap:3px">${l.slice(0, 3).map(e => `<span class="pill" data-id="${esc(e.id)}" style="--c:${cat(e.cat).c}">${esc(e.t)}</span>`).join('')}</div>${l.length > 3 ? `<small class="more">${l.length - 3} more</small>` : ''}</button>`; }).join('')}</div>`;
  } else if (m === 'list') {
    const out = []; for (let i = 0; i < 60; i++) { const k = addDays(cur, i), l = show(k); if (l.length) out.push(`<section><h3>${fmtDay(k, t)}</h3><div>${l.map(e => evBtn(e, k, '')).join('')}</div></section>`); }
    title = `From ${fmtDay(cur, t)}`;
    body = `<div class="card agenda">${out.join('') || '<p class="empty">Nothing in the next 60 days. Type a plan above.</p>'}</div>`;
  } else {
    const n = m === 'week' ? 7 : +m, a = m === 'week' ? weekStart(cur, s.first) : cur, ks = Array.from({ length: n }, (_, i) => addDays(a, i));
    if (n === 1) title = `${DAYS[dow(cur)].slice(0, 3)}, ${MONTHS[mo].slice(0, 3)} ${+cur.slice(8)}`;
    else if (ks[0].slice(0, 7) !== ks[n - 1].slice(0, 7)) title = `${MONTHS[+ks[0].slice(5, 7) - 1].slice(0, 3)} to ${MONTHS[+ks[n - 1].slice(5, 7) - 1].slice(0, 3)} ${ks[n - 1].slice(0, 4)}`;
    body = `<div class="grid" id="grid" tabindex="0" aria-label="Time grid"><div class="gin w${n}" style="--n:${n}"><div class="gh corner"></div>${ks.map(k => `<div class="gh ${k === t ? 'today' : ''}"><div data-day="${k}">${DAYS[dow(k)].slice(0, 3)}<b>${+k.slice(8)}</b>${phaseStrip(k, ks)}${show(k).filter(e => e.s == null).map(e => evBtn(e, k)).join('')}</div></div>`).join('')}
      <div class="hours">${Array.from({ length: 23 }, (_, i) => `<span style="top:${(i + 1) * 56}px">${time((i + 1) * 60)}</span>`).join('')}</div>${ks.map(k => `<div class="lane ${k === t ? 'today' : ''}" ${A('slot', k)}>${lanes(show(k).filter(e => e.s != null)).map(g => evBtn(g.i, k, `top:${g.a / 1440 * 100}%;height:calc(${(g.b - g.a) / 1440 * 100}% - 2px);left:calc(${g.col / g.cols * 100}% + 2px);width:calc(${100 / g.cols}% - 4px)`)).join('')}${k === t ? `<i class="nowline" style="top:${nowMin() / 14.4}%"></i>` : ''}</div>`).join('')}</div></div>`;
  }
  return `<div class="calbar"><h1>${title}</h1><div class="seg" role="group" aria-label="View">${[['month', 'Month'], ['week', 'Week'], ['3', '3 days'], ['1', 'Day'], ['list', 'List']].map(([v, n]) => `<button aria-pressed="${m === v}" ${A('mode', v)}>${n}</button>`).join('')}</div><div class="row" style="gap:4px"><button class="ib fill" aria-label="Back" ${A('move-cal', -1)}>${ic('left')}</button><button class="btn" ${A('cal-today')}>Today</button><button class="ib fill" aria-label="Forward" ${A('move-cal', 1)}>${ic('right')}</button></div><button class="btn" ${A('newev')}>${ic('plus')}New</button></div>
    <div style="display:grid;gap:12px;margin-bottom:14px">${adder('q-cal', 'Say it your way: gym every mon 7am', 'cal')}${guessLine('q-cal', cur < t ? t : cur, true)}<div class="chips" role="group" aria-label="Show or hide">${CATS.map(c => { const q = cat(c[0]); return `<button class="chip cat ${ui.hide[q.id] ? 'off' : ''}" style="--c:${q.c}" aria-label="${esc(q.name)}, ${ui.hide[q.id] ? 'hidden' : 'shown'}" ${A('hide', q.id)}><i class="dot"></i>${esc(q.name)}</button>`; }).join('')}</div></div>${body}`;
}

/* ---------- Year ---------- */
const planYear = () => Math.max(2027, +(ui.year || today().slice(0, 4)));
const wheelPt = (i, r) => { const a = i / 8 * 2 * Math.PI - Math.PI / 2; return [(170 + Math.cos(a) * r).toFixed(1), (150 + Math.sin(a) * r).toFixed(1)]; };
function viewYear() {
  const y = planYear(), w = Store.get('wheel-' + y)?.r || {}, rated = AREAS.filter(a => w[a]), t = today();
  const low = rated.length === 8 && AREAS.reduce((a, b) => w[b] < w[a] ? b : a), act = ui.drag?.startsWith('wheel') ? ui.drag.slice(6) : null, val = a => w[a] || 5;
  const wheel = card('wheel', 'Life wheel', rated.length ? `avg ${(rated.reduce((a, b) => a + w[b], 0) / rated.length).toFixed(1)}` : '', `<svg class="wheel" id="wheel" viewBox="0 0 340 300"><defs><radialGradient id="rg" gradientUnits="userSpaceOnUse" cx="170" cy="150" r="115"><stop stop-color="var(--acc)" stop-opacity=".25"/><stop offset="1" stop-color="var(--acc)" stop-opacity=".62"/></radialGradient></defs>${[2, 4, 6, 8, 10].map(r => `<polygon points="${AREAS.map((_, i) => wheelPt(i, r * 11)).join(' ')}" fill="none" stroke="var(--line)"/>`).join('')}${AREAS.map((a, i) => `<line x1="170" y1="150" x2="${wheelPt(i, 110)[0]}" y2="${wheelPt(i, 110)[1]}" stroke="${act === a ? 'var(--acc)' : 'var(--line)'}" stroke-width="${act === a ? 2 : 1}"/>`).join('')}<g ${rated.length ? '' : 'opacity=".5"'}><polygon class="lit" points="${AREAS.map((a, i) => wheelPt(i, val(a) * 11)).join(' ')}" fill="url(#rg)" stroke="var(--acc)" stroke-width="2.2" stroke-linejoin="round"/>${AREAS.map((a, i) => { const [x, z] = wheelPt(i, val(a) * 11); return `<circle cx="${x}" cy="${z}" r="${act === a ? 7 : 4.5}" fill="#fff" stroke="var(--acc)" stroke-width="2"/>`; }).join('')}</g>${AREAS.map((a, i) => { const [x, z] = wheelPt(i, 128), an = [1, 2, 3].includes(i) ? 'start' : [5, 6, 7].includes(i) ? 'end' : 'middle'; return `<text class="${act === a ? 'act' : ''}" x="${x}" y="${+z + 5}" style="text-anchor:${an}">${a.toUpperCase()} <tspan>${w[a] || '–'}</tspan></text>`; }).join('')}${AREAS.map((a, i) => { const [x, z] = wheelPt(i, val(a) * 11); return `<circle class="hit" data-drag="wheel-${a}" cx="${x}" cy="${z}" r="19"/>`; }).join('')}</svg>
    <p style="text-align:center;color:var(--mute)">${low ? `Lowest right now: <b style="color:var(--ink)">${low}</b>. Start there.` : 'Drag the dots to show how each part of life feels.'}</p>`);
  const rate = card('pulse', 'Rate each area', '1 to 10', `<div class="rates">${AREAS.map(a => `<div><div class="row"><span class="grow">${a}</span><b>${w[a] || '–'}</b></div><div class="segs" role="group" aria-label="${a}">${Array.from({ length: 10 }, (_, i) => `<button class="${i + 1 < (w[a] || 0) ? 'y' : i + 1 === w[a] ? 'y z' : ''}" aria-label="${a} ${i + 1}" aria-pressed="${w[a] === i + 1}" ${A('rate', a + '|' + (i + 1))}><i></i></button>`).join('')}</div></div>`).join('')}</div>`);
  const goals = Store.all('goal').filter(g => g.y === y).sort((a, b) => a.at - b.at);
  const gl = goals.map(g => { const n = g.steps.filter(x => x.done).length, pc = g.steps.length ? Math.round(n / g.steps.length * 100) : 0; const next = g.steps.find(x => !x.done); return `<section class="card goal cv-card" id="g-${esc(g.id)}" data-id="${esc(g.id)}">${Cover.view(CV, { id: g.id, title: g.t, over: `<span class="tag">${esc(g.area)}</span>`, pct: pc, steps: g.steps.length, tools: `<button class="ib sm" aria-label="Edit goal" title="Edit goal" ${A('goaledit', g.id)}>${ic('edit')}</button><button class="ib sm" aria-label="Delete goal" title="Delete goal" ${A('goaldel', g.id)}>${ic('bin')}</button>` })}<div class="cv-body"><ul class="items way5">${g.steps.map(x => `<li class="${x.done ? 'done' : x === next ? 'next' : ''}" data-id="${esc(x.id)}">${tick(x.done, x.t, 'step', g.id + '|' + x.id)}<button class="t" ${A('stepedit', g.id + '|' + x.id)}><span>${esc(x.t)}</span></button>${x.done ? '' : Store.all('td').some(q => q.step === g.id + '|' + x.id && !q.done) ? '<span class="mono">on your list</span>' : `<button class="ib sm" aria-label="Put this step on my list" title="Put on my list" ${A('steplist', g.id + '|' + x.id)}>${ic('send')}</button>`}<button class="ib sm" aria-label="Remove step" ${A('stepdel', g.id + '|' + x.id)}>${ic('x')}</button></li>`).join('')}</ul>${adder('q-step-' + g.id, 'Add the next step', 'step')}</div></section>`; }).join('') || `<section class="card"><p class="empty">Name one thing you want by December, then split it into steps small enough for a day.</p></section>`;
  const cells = MONTHS.map((M, m) => `<span>${M.slice(0, 3)}</span>` + Array.from({ length: 31 }, (_, i) => { if (i >= monthLen(y, m)) return '<i class="x"></i>'; const k = `${y}-${pad(m + 1)}-${pad(i + 1)}`, v = Store.get('day-' + k) ? progress(k).score : 0; return `<i class="${k === t ? 'tod' : ''}" title="${fmtDay(k)}${v ? `, ${v}%` : ''}" ${v ? `style="background:color-mix(in srgb,var(--acc) ${15 + v * .85}%,var(--lift))"` : ''} ${A('goday', k)}></i>`; }).join('')).join('');
  const heat = card('calendar', `${y} in days`, '', `<div class="heat">${cells}</div><p class="mute">Each square is a day. The fuller the day, the brighter it glows.</p>`);
  return `<div class="head"><h1>Your ${y}</h1>${+t.slice(0, 4) >= 2027 ? `<div class="row"><button class="ib fill" aria-label="Earlier year" ${A('yr', -1)}>${ic('left')}</button><button class="ib fill" aria-label="Later year" ${A('yr', 1)}>${ic('right')}</button></div>` : `<p class="mono">starts in ${daysBetween(t, '2027-01-01')} days</p>`}</div>${book.onYear(y)}<div class="pair"><div class="col">${wheel}${rate}</div><div class="col"><div class="row"><h2 class="disp grow" style="font-size:38px">Goals for ${y}</h2><button class="btn go" ${A('newgoal')}>${ic('plus')}New goal</button></div>${gl}${heat}</div></div>`;
}

/* ---------- Notes ---------- */
function viewNotes() {
  const all = Store.all('note').sort((a, b) => !!b.pin - !!a.pin || b.at - a.at), q = ui.q.toLowerCase();
  const l = all.filter(n => (n.t + ' ' + n.b).toLowerCase().includes(q));
  if (!phone() && (!ui.note || !Store.get(ui.note))) ui.note = all[0]?.id || null;
  const n = ui.note && Store.get(ui.note);
  const list = `<div class="card"><input id="n-q" type="search" placeholder="Search notes" aria-label="Search notes" value="${esc(ui.q)}"><div class="pick">${l.map(x => `<button ${x.id === ui.note ? 'aria-current="true"' : ''} ${A('note', x.id)}><span>${x.pin ? 'Pinned: ' : ''}${esc(x.t || 'Untitled')}</span><small>${fmtDay(key(new Date(x.at)), today())}</small></button>`).join('') || `<p class="empty">${all.length ? 'No note matches.' : 'No notes yet.'}</p>`}</div></div>`;
  const ed = n ? `<div class="card" id="ed-${esc(ui.note)}"><div class="row">${phone() ? `<button class="ib" aria-label="All notes" ${A('note', '')}>${ic('left')}</button>` : ''}<input id="n-title" class="grow" placeholder="Title" aria-label="Title" maxlength="200" value="${esc(n.t)}"><button class="ib ${n.pin ? 'on' : ''}" aria-label="Pin" aria-pressed="${!!n.pin}" ${A('pin')}>${ic('pin')}</button><button class="ib" aria-label="Delete note" ${A('notedel')}>${ic('bin')}</button></div><textarea id="n-body" placeholder="Start writing. Lines that begin with - can become to-dos." aria-label="Note" maxlength="60000">${esc(n.b)}</textarea><div class="row wrap"><button class="btn" ${A('notetd')}>Send “-” lines to my list</button>${mic ? `<button class="btn" ${A('mic', 'n-body')}>${ic('mic')}${listening === 'n-body' ? 'Stop' : 'Speak'}</button>` : ''}</div></div>` : `<div class="card"><p class="empty">Ideas, lists, meeting notes. They save as you type.</p><div><button class="btn go" ${A('notenew')}>${ic('plus')}Write a note</button></div></div>`;
  return `<div class="head"><h1>Notes</h1><button class="btn go" ${A('notenew')}>${ic('plus')}New note</button></div><div class="side">${phone() && n ? ed : phone() ? (all.length ? list : ed) : list + ed}</div>`;
}

/* ---------- Mind maps ---------- */
const kidsOf = (m, p) => Object.entries(m.n).filter(([, v]) => v && v.p === p).map(([id, v]) => ({ id, ...v })).sort((a, b) => a.o - b.o);
function viewMaps() {
  const all = Store.all('map').sort((a, b) => b.at - a.at);
  if (!ui.map || !Store.get(ui.map)) { ui.map = all[0]?.id || null; ui.idea = null; }
  const m = ui.map && Store.get(ui.map);
  if (!m) return `<div class="head"><h1>Mind maps</h1></div><section class="card stage"><div style="display:grid;gap:22px;justify-items:center"><div class="orb sun" style="position:relative;translate:none;width:190px">One big idea</div><p class="empty">Put one thing in the middle, then branch out from it.</p><div style="width:min(420px,100%)">${adder('q-map', 'My 2027', 'map')}</div></div></section>`;
  if (ui.idea && !m.n[ui.idea]) ui.idea = null;
  const head = `<div class="head"><h1>Mind maps</h1><div style="width:min(340px,100%)">${adder('q-map', 'Start another map', 'map')}</div></div><div class="chips" style="margin-bottom:14px">${all.map(x => `<button class="chip" aria-pressed="${x.id === ui.map}" ${A('map', x.id)}>${esc(x.t)}</button>`).join('')}</div>`;
  if (!ui.idea) {
    const l = kidsOf(m, 'root'), n = l.length, size = n <= 5 ? 27 : n === 6 ? 25 : n <= 8 ? 20 : 15, R = 50 - size / 2 - 2;
    const pos = i => { const a = i / n * 2 * Math.PI - Math.PI / 2; return [50 + Math.cos(a) * R, 50 + Math.sin(a) * R]; };
    const words = ['no ideas yet', 'one idea', 'two ideas', 'three ideas', 'four ideas', 'five ideas'];
    return head + `<section class="card stage"><div class="hub" id="hub-${esc(ui.map)}"><svg viewBox="0 0 100 100" aria-hidden="true">${l.map((_, i) => { const [x, y] = pos(i); return `<line x1="50" y1="50" x2="${x}" y2="${y}"/>`; }).join('')}</svg>${l.map((x, i) => { const [a, b] = pos(i), c = kidsOf(m, x.id).length; return `<button class="orb" data-id="${esc(x.id)}" style="left:${a}%;top:${b}%;width:${size}%" ${A('idea', x.id)}>${esc(x.t)}<small>${c}<span> ${c === 1 ? 'branch' : 'branches'}</span></small><em>${i + 1}</em>${Array.from({ length: Math.min(c, 6) }, (_, j) => { const q = (-90 + (j % 2 ? 1 : -1) * (26 + (j >> 1) * 15)) * Math.PI / 180; return `<u style="left:${50 + Math.cos(q) * 58}%;top:${50 + Math.sin(q) * 58}%"></u>`; }).join('')}</button>`; }).join('')}<button class="orb sun" style="left:50%;top:50%;width:${n > 8 ? 26 : 32}%" ${A('mapedit')}>${esc(m.t)}<small>${words[n] || n + ' ideas'}</small></button></div><div style="width:min(420px,100%);margin:18px auto 0">${adder('q-idea', n ? 'Add another idea' : 'First idea around it', 'idea')}</div></section>`;
  }
  const plus = (p, cls = '') => `<button class="plus ${cls}" aria-label="Add a branch" ${A('branch', p)}><span>${ic('plus')}</span></button>`;
  const field = v => `<form data-f="node" class="row" style="gap:2px"><input id="node-in" class="node" maxlength="60" autocomplete="off" placeholder="Type, then Enter" aria-label="Branch name" value="${esc(v)}">${ui.edit.isNew ? '' : `<button type="button" data-keep class="ib sm" aria-label="Put on my list" title="Put on my list" ${A('nodelist')}>${ic('send')}</button><button type="button" data-keep class="ib sm" aria-label="Delete branch" ${A('nodedel')}>${ic('bin')}</button>`}</form>`;
  const branch = (p, l) => { const k = kidsOf(m, p), add = ui.edit?.isNew && ui.edit.p === p; return k.length || add ? `<ul>${k.map(x => `<li data-id="${esc(x.id)}">${ui.edit?.id === x.id ? field(x.t) : `<div class="row" style="gap:0"><button class="node l${l}" ${A('nodeedit', x.id)}>${esc(x.t)}</button>${plus(x.id)}</div>`}${branch(x.id, l + 1)}</li>`).join('')}${add ? `<li id="new-li">${field('')}</li>` : ''}</ul>` : ''; };
  return head + `<section class="card stage tree"><div id="tree-${esc(ui.idea)}"><div class="row" style="align-items:flex-start"><div class="orb sun lead" id="lead"><button style="text-align:center;min-height:60px" ${A('ideaedit')}>${esc(m.n[ui.idea].t)}</button>${plus(ui.idea, 'white')}</div><span class="grow"></span><button class="btn" ${A('idea', '')}>${ic('left')}Whole map</button></div>${branch(ui.idea, 1)}</div></section>`;
}

/* ---------- Setup ---------- */
function viewSetup() {
  const s = setup(), num = (id, l, min, max, step = 1) => `<label class="f">${l}<input id="s-${id}" type="number" inputmode="decimal" min="${min}" max="${max}" step="${step}" data-s="${id}" value="${s[id]}"></label>`, clockIn = (id, l) => `<label class="f">${l}<input id="s-${id}" type="time" data-s="${id}" value="${esc(s[id])}"></label>`;
  return `<div class="head"><h1>Setup</h1></div><div class="two">
  ${card('edit', 'You', '', `<label class="f">Your name<input id="s-name" maxlength="40" data-s="name" value="${esc(s.name)}"></label><div class="fields"><label class="f">Clock<select id="s-h24" data-s="h24"><option value="" ${s.h24 ? '' : 'selected'}>1:30pm</option><option value="1" ${s.h24 ? 'selected' : ''}>13:30</option></select></label><label class="f">Week starts on<select id="s-first" data-s="first"><option value="1" ${s.first ? 'selected' : ''}>Monday</option><option value="0" ${s.first ? '' : 'selected'}>Sunday</option></select></label></div>`)}
  ${card('palette', 'Colors', '', `<p class="mute">One tap changes the whole planner.</p><div class="sw">${swatches()}</div><label class="check"><input type="checkbox" id="s-moving" ${FX.moving() ? 'checked' : ''}><span>Live background and icons<br><small class="mute">Only on this device. Turn off to save battery.</small></span></label>`)}
  ${card('year', 'Daily goals', '', `<div class="fields">${num('sleep', 'Hours of sleep', 1, 14, .5)}${num('steps', 'Steps', 0, 100000, 500)}${num('pages', 'Pages to read', 1, 500)}${num('moves', 'Workouts a week', 1, 21)}${num('km', 'Kilometres to walk', .5, 60, .5)}</div>`)}
  ${card('drop', 'Water', '', `<div class="fields">${num('waterL', 'Litres a day', .5, 6, .25)}${num('ml', 'Glass, ml', 50, 2000, 10)}${num('bottle', 'Bottle, ml', 50, 3000, 10)}${clockIn('up', 'Usually awake from')}${clockIn('down', 'Usually in bed by')}</div><p class="mute">The pace runs from waking up until an hour and a half before bed. Logging your exact wake-up time moves that day’s start.</p>`)}
  ${card('clock', 'Nudges', { on: 'on for this device', blocked: 'blocked' }[nudge.state] || 'off', `<p>Notifications that come only when something is still left to do.</p>${{ no: '<p class="mute">This browser cannot show notifications. On an iPhone, add ProdMaxx to the Home Screen first.</p>', blocked: '<p class="mute">Notifications are blocked. Allow them for ProdMaxx in your phone or browser settings, then come back.</p>', off: `<div class="row"><button class="btn go" ${A('nudgeon')}>${nudge.busy ? 'Turning on' : 'Turn on for this device'}</button></div>`, on: `<div class="row wrap"><button class="btn" ${A('nudgetest')}>Send a test</button><button class="btn" ${A('nudgeoff')}>Turn off here</button></div>` }[nudge.state]}${nudge.topics.map(t => `<label class="check"><input type="checkbox" id="s-n-${esc(t.id)}" data-n="${esc(t.id)}" ${s.nudges?.[t.id] === false ? '' : 'checked'}><span>${esc(t.name)}<br><small class="mute">${esc(t.about)}</small></span></label>`).join('')}`)}
  ${card('list', 'Calendar categories', '', `<div class="fields">${CATS.map(c => `<label class="f"><span class="row mute"><i class="dot" style="--c:${c[2]}"></i>${c[1]}</span><input id="s-cat-${c[0]}" maxlength="24" data-cat="${c[0]}" value="${esc(cat(c[0]).name)}"></label>`).join('')}</div>`)}
  ${card('calendar', 'Bring in your calendar', '', `<p>Export a calendar file (.ics) from Google, Apple or Outlook and choose it here. Choosing a newer export later updates the same events.</p><label class="f">Calendar file<input id="ics" type="file" accept=".ics,text/calendar"></label><p class="mute">This copies events in. It does not stay linked to the other calendar.</p>`)}
  ${card('cycle', 'Cycle tracking', cyc.on ? 'on' : 'off', `<p>Shows your phase on Today and on the calendar. It stays in this browser only, so it does not sync or go into backups.</p><div class="row wrap"><button class="btn ${cyc.on ? '' : 'go'}" ${A('ctoggle')}>${cyc.on ? 'Turn off' : 'Turn on'}</button>${cyc.on && cyc.starts.length ? `<button class="btn" ${A('cclear')}>Erase its history</button>` : ''}</div>${cyc.on ? `<div class="fields"><label class="f">Usual cycle, days<input id="s-clen" type="number" min="20" max="45" data-y="len" value="${cyc.len}"></label><label class="f">Usual period, days<input id="s-cday" type="number" min="1" max="10" data-y="days" value="${cyc.days}"></label></div>` : ''}`)}
  ${card('notes', 'Your data', '', `<p>Everything is saved to your own database and shows up wherever you sign in to this planner.</p><p class="mute">When you use Talk, what you say and a short list of what is in your planner go to Cloudflare’s AI in your own account. Cloudflare does not keep them or train on them.</p><div class="row wrap"><button class="btn" ${A('backup')}>Download a backup</button><button class="btn" ${A('signout')}>Sign out</button></div><label class="f">Restore from a backup file<input id="restore" type="file" accept=".json,application/json"></label>`)}</div>`;
}

/* ---------- drawing: update the page in place so typing and motion survive ---------- */
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || (a.id || '') !== (b.id || '')) { a.replaceWith(b); return; }
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  const live = a === document.activeElement;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'data-away' && !(name === 'open' && a.nodeName === 'DETAILS')) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  if (a.nodeName === 'TEXTAREA') { if (!live && a.value !== b.value) a.value = b.value; return; }
  if (a.nodeName === 'INPUT') { if (!live && a.type !== 'file' && a.value !== b.value) a.value = b.value; return; }
  kids(a, b);
  if (a.nodeName === 'SELECT' && !live) a.value = b.value;
}
function kids(a, b) {
  let x = a.firstChild;
  for (const n of [...b.childNodes]) {
    if (n.id && x && x.id !== n.id) { let q = x; while (q && q.id !== n.id) q = q.nextSibling; if (q) while (x !== q) { const z = x.nextSibling; x.remove(); x = z; } }
    if (!x) { a.append(n); continue; }
    const next = x.nextSibling; morph(x, n); x = next;
  }
  while (x) { const z = x.nextSibling; x.remove(); x = z; }
}
const VIEWS = { today: viewToday, calendar: viewCalendar, year: viewYear, maps: viewMaps, notes: viewNotes, setup: viewSetup, reels: () => reels.view(), week: () => four.view(), walks: () => diary.view() };
const UNDER = { reels: 'today', week: 'today', walks: 'today' }; // pages without a tab of their own, and the tab they belong to
let queued = false, drawn = null, fx = [];
const after = fn => { fx.push(fn); draw(); }; // runs once the page shows the change
function draw() { if (!queued) { queued = true; requestAnimationFrame(() => { queued = false; paint(); }); } }
const lookNow = () => LOOKS.some(l => l[0] === setup().look) ? setup().look : 'ember';
const swatches = () => LOOKS.map(([id, n, a, b]) => `<button aria-label="${n}" title="${n}" aria-pressed="${lookNow() === id}" ${A('look', id)}><i style="--k:${a};--v:${b}"></i></button>`).join('');
function put(el, html) { const b = document.createElement('div'); b.innerHTML = html; kids(el, b); }
// The opening stays until the page is complete: the newest data, or the copy on this device when the server is slow, and the fonts.
let settling = null;
function settle(st) {
  if (st === 'opening') { settling ||= setTimeout(() => Opening.ready(), 5000); return; }
  clearTimeout(settling); Promise.race([document.fonts?.ready, new Promise(r => setTimeout(r, 3000))]).then(() => requestAnimationFrame(() => Opening.ready()));
}
Opening.show = () => { drawn = null; draw(); };
function paint() {
  if (Store.shown && Store.status !== 'opening' || Store.get('settings')) { document.documentElement.dataset.look = lookNow(); Opening.keep(lookNow()); } FX.tint(document.documentElement.dataset.look || 'ember');
  const st = Store.status, d = new Date();
  $('#status').textContent = st === 'device' ? 'This device' : st === 'opening' ? '' : st === 'late' ? 'Offline' : st === 'signin' ? 'Signed out' : Store.saving ? 'Saving' : 'Saved';
  $('#clock').textContent = time(nowMin()); $('#date').textContent = `${DAYS[d.getDay()].slice(0, 3)} ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}`;
  put($('#links'), NAV.map(([v, n]) => `<a href="#${v}" ${v === (UNDER[ui.view] || ui.view) ? 'aria-current="page"' : ''} aria-label="${n}">${ic(v)}<span>${v === 'year' ? planYear() : n}</span></a>`).join('') + `<button class="addtab" aria-label="Add something" ${A('quick')}>${ic('plus')}</button><button class="addtab say" aria-label="Talk to plan" ${A('talk')}>${ic('mic')}</button>`);
  const a = $('#links [aria-current]'), pill = $('#pill'); pill.style.width = a.offsetWidth + 'px'; pill.style.transform = `translateX(${a.offsetLeft + 5}px)`;
  $('#looks').hidden = !ui.looks; if (ui.looks) put($('#looks'), swatches());
  if (!Store.shown) return;
  // Nudges follow the clock where the person is.
  if (st === 'live' && nudge.state === 'on' && setup().tz !== zone()) S({ tz: zone() });
  const sig = ui.view + '|' + (ui.view === 'calendar' ? mode() + (mode() === 'month' ? ui.cur.slice(0, 7) : ui.cur) : ui.view === 'today' ? viewed() : ui.view === 'maps' ? (ui.map || '') + (ui.idea || '') : '');
  put($('#app'), (st === 'late' ? '<p class="note" id="offline">You’re offline. Changes are kept on this device and sent when it connects.</p>' : st === 'signin' ? `<p class="note row wrap" id="offline"><span class="grow">Sign in again to save. Your changes are kept on this device until then.</span><button class="btn go" ${A('signin')}>Sign in</button></p>` : '') + `<div id="v-${ui.view}">${VIEWS[ui.view]()}</div>`);
  const newView = drawn?.split('|')[0] !== ui.view, g = $('#grid');
  if (g && drawn !== sig && (newView || !ui.kept)) g.scrollTop = Math.max(390, Math.min(nowMin() - 90, 840)) / 60 * 56;
  ui.kept = !!g;
  if (drawn && newView) scrollTo(0, 0);
  if (Opening.on) { settle(st); return; } // the page arrives once the opening has left
  if (newView || (drawn !== sig && ui.view !== 'maps')) FX.enter($('#app'));
  if (drawn !== sig && ui.view === 'maps') { const t = $('.tree>div'); t ? FX.unfold(t.querySelectorAll('li>.row')) : FX.unfold(document.querySelectorAll('.hub .orb'), 45); }
  drawn = sig; FX.count($('#app')); FX.watch($('#app'), ui.view === 'today' && viewed() === today() ? progress(today()).score : null);
  const run = fx; fx = []; run.forEach(f => f());
}

/* ---------- messages and undo ---------- */
let toastT, undo = null;
function toast(msg, u) {
  undo = u || null; const t = $('#toast'); t.hidden = false;
  t.innerHTML = `<span>${esc(msg)}</span>${u ? `<button ${A('undo')}>Undo</button>` : ''}`;
  clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; undo = null; }, u ? 7000 : 4500);
}
const act = (msg, fn) => toast(msg, Store.track(fn));
const CV = { Store, esc, ic, A, act, form: (...a) => form(...a), toast: (...a) => toast(...a) };
const dropGoal = x => { Store.del(x); if (Store.get('pic-' + x)) Store.del('pic-' + x); };

/* ---------- dialogs ---------- */
const dlg = $('#dlg'); let onSave = null;
function form(title, html, save, del) {
  onSave = save; dlg.innerHTML = `<form method="dialog"><h2>${title}</h2>${html}<div class="row">${del ? `<button type="button" class="btn" ${A('dlg-del')}>Delete</button>` : ''}<span class="grow"></span><button type="button" class="btn" ${A('dlg-x')}>Cancel</button><button class="btn go">Save</button></div></form>`;
  dlg.del = del; if (!dlg.open) dlg.showModal();
}
const F = (id, l, v, type = 'text', more = '') => `<label class="f">${l}<input id="f-${id}" name="${id}" type="${type}" value="${esc(v)}" ${more}></label>`;
const Sel = (id, l, v, opts) => `<label class="f">${l}<select id="f-${id}" name="${id}">${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(a) === String(v) ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select></label>`;
const dowPick = days => `<div class="dow" role="group" aria-label="Days">${[1, 2, 3, 4, 5, 6, 0].map(i => `<label><input type="checkbox" name="dow" value="${i}" ${days?.includes(i) ? 'checked' : ''} aria-label="${DAYS[i]}"><span>${DAYS[i].slice(0, 2)}</span></label>`).join('')}</div>`;
const hm = m => `${pad(Math.floor(m / 60) % 24)}:${pad(m % 60)}`, mh = v => { const [a, b] = v.split(':').map(Number); return a * 60 + b; };
function editEvent(id, k, preset) {
  const e = id ? Store.get(id) : { t: '', d: k, s: 540, m: 60, cat: 'personal', note: '', rep: null, ...preset };
  if (!e) return;
  const r = e.rep;
  form(id ? 'Edit plan' : 'New plan', `${F('t', 'What', e.t, 'text', 'required maxlength="200"')}
    <label class="check"><input type="checkbox" name="all" id="f-all" ${e.s == null ? 'checked' : ''}>All day</label>
    <div class="fields">${F('d', 'Date', e.d, 'date', 'required')}<div data-if="timed" class="fields" style="grid-column:1/-1">${F('s', 'Starts', hm(e.s ?? 540), 'time')}${F('e', 'Ends', hm((e.s ?? 540) + e.m), 'time')}</div><div data-if="all">${F('d2', 'Last day', e.d2 || e.d, 'date')}</div></div>
    <div class="fields">${Sel('cat', 'Category', cat(e.cat).id, CATS.map(c => [c[0], cat(c[0]).name]))}${Sel('rep', 'Repeat', r?.f || '', [['', 'Does not repeat'], ['day', 'Daily'], ['week', 'Weekly'], ['month', 'Monthly'], ['year', 'Yearly']])}</div>
    <div data-if="rep" class="fields">${F('n', 'Every how many', r?.n || 1, 'number', 'min="1" max="99"')}${F('until', 'Until (optional)', r?.until || '', 'date')}</div><div data-if="week">${dowPick(r?.days?.length ? r.days : [dow(e.d)])}</div>
    <label class="f">Notes<textarea id="f-note" name="note" rows="2" maxlength="2000">${esc(e.note)}</textarea></label>${id && r ? `<button type="button" class="btn" ${A('skip', id + '|' + k)}>Remove only ${fmtDay(k, today())}</button>` : ''}`,
  f => {
    const all = f.has('all'), d = f.get('d'), s = all ? null : mh(f.get('s') || '09:00'); let m = 60;
    if (!all && f.get('e')) { m = mh(f.get('e')) - s; if (m <= 0) m += 1440; if (id && e.m > 1440 && f.get('e') === hm(e.s + e.m)) m = e.m; }
    const rf = f.get('rep'), days = f.getAll('dow').map(Number); let start = d;
    const rep = rf ? { f: rf, n: Math.max(1, +f.get('n') || 1), days: rf === 'week' ? days : null, until: f.get('until') || null } : null;
    if (rf === 'week' && days.length) while (!days.includes(dow(start))) start = addDays(start, 1);
    const v = { k: 'ev', t: f.get('t').trim() || 'Untitled', d: start, s, m, d2: all && !rf && f.get('d2') > d ? f.get('d2') : null, cat: f.get('cat'), rep, note: f.get('note') };
    act(id ? 'Plan updated' : `Added for ${fmtDay(start, today())}`, () => Store.set(id || uid('ev'), { ...(id ? e : {}), ...v }));
  }, id && (() => act('Plan deleted', () => Store.del(id))));
  syncForm();
}
function syncForm() {
  const f = dlg.querySelector('form'); if (!f?.elements.rep) return;
  const all = f.elements.all.checked, rep = f.elements.rep.value;
  for (const [n, on] of Object.entries({ timed: !all, all: all && !rep, rep: !!rep, week: rep === 'week' })) dlg.querySelector(`[data-if=${n}]`).hidden = !on;
}

/* ---------- actions ---------- */
let from = null; // where the typed text sat, so it can fly from there
const flyTo = (id, label, color) => { const f = from; from = null; after(() => { let l = [...document.querySelectorAll(`#app [data-id="${id}"]`)]; const g = $('#grid'); if (g && l[0]?.closest('.lane')) g.scrollTop = Math.max(0, l[0].offsetTop - 130); FX.fly(f, l, label, color, l.map(e => { const x = e.dataset.x?.split('|')[1]; return x && $(`[data-day="${x}"]`); })); }); };
function addEvent(p, extra = {}) {
  const id = uid('ev');
  const c = CATS.find(c => p.cat && [c[0], cat(c[0]).name.toLowerCase()].includes(p.cat))?.[0] || guessCat(p.title);
  flyTo(id, p.title || 'Untitled', cat(c).c);
  act(`${p.title || 'Plan'} added for ${fmtDay(p.d, today())}${p.s == null ? '' : ' at ' + time(p.s)}`, () => Store.set(id, { k: 'ev', t: p.title || 'Untitled', d: p.d, s: p.s, m: p.m, rep: p.rep, cat: c, note: '', ...extra }));
}
const newTodo = (t, o = {}) => { const id = uid('td'); if (from) flyTo(id, t, 'var(--acc)'); Store.set(id, { k: 'td', t, at: Date.now(), done: null, flag: false, due: null, top: null, ...o }); };
function setStep(ref, done) { const [g, s] = ref.split('|'), G = Store.get(g); if (G) Store.patch(g, { steps: G.steps.map(x => x.id === s ? { ...x, done } : x) }); }
const FORMS = {
  list(v) { const p = parse(v, today(), today()); if (p.s != null || p.rep) addEvent(p); else newTodo(p.dated ? p.title || v : v, { due: p.dated ? p.d : null }); },
  plan(v) { addEvent(parse(v, viewed(), today())); },
  cal(v) { const t = today(), p = parse(v, ui.cur < t ? t : ui.cur, t); addEvent(p); if (p.dated) ui.cur = p.d; },
  top(v) { newTodo(v, { top: viewed() }); },
  habit(v) { const id = uid('hb'); flyTo(id, v, 'var(--acc)'); Store.set(id, { k: 'hb', t: v, at: Date.now(), from: today() < viewed() ? today() : viewed(), days: [] }); },
  step(v, id) { const g = id.slice(7), G = Store.get(g), n = uid('s'); flyTo(n, v, 'var(--acc)'); Store.patch(g, { steps: [...G.steps, { id: n, t: v, done: false }] }); },
  map(v) { ui.map = uid('map'); ui.idea = null; Store.set(ui.map, { k: 'map', t: v.slice(0, 60), at: Date.now(), n: {} }); },
  idea(v) { const id = uid('n'); flyTo(id, v.slice(0, 60), 'var(--acc)'); Store.patch(ui.map, { n: { [id]: { t: v.slice(0, 60), p: 'root', o: Date.now() } } }); },
  node() { commitNode(); },
};
function commitNode() {
  const e = ui.edit, i = $('#node-in'); if (!e || !i) return; ui.edit = null;
  const v = i.value.trim().slice(0, 60);
  if (e.isNew && v) { const id = uid('n'); Store.patch(ui.map, { n: { [id]: { t: v, p: e.p, o: Date.now() } } }); after(() => FX.pop($(`#app [data-id="${id}"]>.row`), 1.06)); }
  else if (v) Store.patch(ui.map, { n: { [e.id]: { t: v } } });
  draw();
}
const editNode = e => { commitNode(); ui.edit = e; paint(); const i = $('#node-in'); i?.focus(); if (e.isNew) FX.unfold([$('#new-li')]); else i?.select(); };
const removeNode = n => { const id = ui.map, m = Store.get(id).n, gone = {}, cut = q => { gone[q] = null; Object.keys(m).forEach(c => m[c]?.p === q && cut(c)); }; cut(n); act('Branch removed', () => Store.patch(id, { n: gone })); };
const DO = {
  looks() { ui.looks = !ui.looks; },
  talk() { talk.open(); },
  quick() { const k = viewed(), v = ui.view === 'calendar'; form('What’s next?', `<div class="add"><input id="f-q" name="q" autocomplete="off" maxlength="200" required placeholder="Lunch with Sam 1pm" aria-label="What to add"></div><p class="hint" id="qhint">With a time it goes on your calendar. Without one it goes on your list.</p>`, f => { const q = f.get('q'), p = parse(q, k, today()); if (p.s != null || p.rep) addEvent(p); else if (v && p.dated) addEvent(p); else { FORMS.list(q); toast('On your list'); } }); },
  steps() { const k = viewed(); form('Steps', F('n', 'How many', day(k).steps || '', 'number', 'min="0" max="200000" inputmode="numeric" required'), f => D(k, { steps: Math.max(0, Math.round(+f.get('n')) || 0) })); },
  stepadd(x) { const k = viewed(); D(k, { steps: Math.max(0, (day(k).steps || 0) + +x) }); },
  book() { form('Your book', F('b', 'Title', setup().book, 'text', 'maxlength="120"'), f => S({ book: f.get('b').trim() })); },
  sleepclear() { const k = viewed(); act('Sleep cleared', () => D(k, { sleep: null, bed: null, wake: null })); },
  rate(x) { const [a, n] = x.split('|'), y = planYear(); Store.patch('wheel-' + y, { k: 'wheel', y, r: { [a]: +n } }, 400); },
  newgoal() { form('New goal', F('t', 'What do you want by December?', '', 'text', 'required maxlength="200"') + Sel('area', 'Part of life', 'Body', AREAS.map(a => [a, a])), f => { const id = uid('goal'); after(() => { const c = $(`#app [data-id="${id}"]`); c?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); FX.unfold(c ? [c] : []); }); Store.set(id, { k: 'goal', t: f.get('t').trim() || 'Untitled', y: planYear(), area: f.get('area'), at: Date.now(), steps: [] }); }); },
  goaldel(x) { act('Goal deleted', () => dropGoal(x)); },
  cover(x) { Cover.form(CV, x); },
  stepdel(x) { const [g, s] = x.split('|'); act('Step removed', () => Store.patch(g, { steps: Store.get(g).steps.filter(q => q.id !== s) })); },
  idea(x, el) { commitNode(); const r = el.getBoundingClientRect(); ui.idea = x || null; if (x) after(() => FX.zoom($('#lead'), r)); },
  mapedit() { const id = ui.map; form('This map', F('t', 'In the middle', Store.get(id).t, 'text', 'required maxlength="60"'), f => Store.patch(id, { t: f.get('t').trim() || 'Untitled' }), () => { ui.map = null; act('Map deleted', () => Store.del(id)); }); },
  ideaedit() { const n = ui.idea, id = ui.map; form('This idea', F('t', 'Idea', Store.get(id).n[n].t, 'text', 'required maxlength="60"'), f => Store.patch(id, { n: { [n]: { t: f.get('t').trim() || 'Untitled' } } }), () => { ui.idea = null; removeNode(n); }); },
  nodeedit(x) { editNode({ id: x }); },
  ctoggle() { saveCyc({ on: !cyc.on }); }, cclear() { const was = cyc.starts; saveCyc({ starts: [] }); toast('Cycle history erased', () => saveCyc({ starts: was })); },
  cstart(x) { const was = cyc.starts; if (x > today()) return toast('Pick a day that has already come.'); saveCyc({ starts: was.includes(x) ? was.filter(q => q !== x) : [...was, x] }); toast(was.includes(x) ? 'Start day removed' : 'Noted', () => saveCyc({ starts: was })); },
  phase(x) { onSave = null; dlg.innerHTML = `<form method="dialog"><h2>${x} phase</h2><p>${PHASES[x][1]}</p><p class="mute">An estimate from your usual length. Not medical advice or birth control.</p><div class="row"><span class="grow"></span><button class="btn go">Close</button></div></form>`; dlg.showModal(); },
  undo() { undo?.(); $('#toast').hidden = true; },
  day(x) { const k = addDays(viewed(), +x); ui.day = k === today() ? null : k; },
  goto(x) { ui.day = !x || x === today() ? null : x; },
  goday(x) { DO.goto(x); location.hash = 'today'; },
  light() { const k = viewed(), on = !day(k).light; act(on ? 'Three small things today' : 'Back to a full day', () => D(k, { light: on })); },
  lt(x) { const k = viewed(); D(k, { lt: { [x]: !day(k).lt?.[x] } }); },
  evdone(x) { const k = viewed(); D(k, { ev: { [x]: !day(k).ev?.[x] } }); },
  ev(x) { const [id, k] = x.split('|'); editEvent(id, k); },
  td(x) { const t = Store.get(x), on = !t.done, fn = () => { Store.patch(x, { done: on ? today() : null }); if (t.step) setStep(t.step, on); }; on ? act('Done', fn) : fn(); },
  flag(x) { Store.patch(x, { flag: !Store.get(x).flag }); },
  top(x) { const k = viewed(), t = Store.get(x); if (t.top === k) Store.patch(x, { top: null }); else if (topOn(k).length >= 3) toast('Your top 3 is full. Take one out first.'); else Store.patch(x, { top: k }); },
  tdedit(x) { const t = Store.get(x); form('Edit to-do', F('t', 'What', t.t, 'text', 'required maxlength="200"') + F('due', 'Show from (optional)', t.due || '', 'date') + (t.top === viewed() ? `<button type="button" class="btn" ${A('untop', x)}>Take out of top 3</button>` : ''), f => Store.patch(x, { t: f.get('t').trim() || t.t, due: f.get('due') || null }), () => act('To-do deleted', () => Store.del(x))); },
  untop(x) { dlg.close(); Store.patch(x, { top: null }); },
  hab(x) { const k = viewed(); D(k, { hab: { [x]: !day(k).hab?.[x] } }); },
  hbidea(x) { FORMS.habit(x); },
  hbedit(x) { const h = Store.get(x); form('Edit habit', F('t', 'Habit', h.t, 'text', 'required maxlength="200"') + `<p class="mute">Which days? Leave all off for every day.</p>${dowPick(h.days)}<button type="button" class="btn" ${A('hbstop', x)}>Stop from today, keep its history</button>`, f => Store.patch(x, { t: f.get('t').trim() || h.t, days: f.getAll('dow').map(Number) }), () => act('Habit deleted', () => Store.del(x))); },
  hbstop(x) { dlg.close(); act('Habit stopped', () => Store.patch(x, { end: today() })); },
  nudgeon() { S({ tz: zone() }); nudge.on(); }, nudgeoff() { nudge.off(); }, nudgetest() { nudge.test(); },
  sleep(x) { const k = viewed(), v = day(k).sleep; D(k, { sleep: v == null ? setup().sleep : Math.min(16, Math.max(0, v + +x)) }); },
  times() { const k = viewed(), d = day(k); form('Last night', `<div class="fields">${F('bed', 'Fell asleep', d.bed || '23:00', 'time', 'required')}${F('wake', 'Woke up', d.wake || '07:00', 'time', 'required')}</div>`, f => { let m = mh(f.get('wake')) - mh(f.get('bed')); if (m <= 0) m += 1440; D(k, { bed: f.get('bed'), wake: f.get('wake'), sleep: m / 60 }); }, d.sleep != null && (() => act('Sleep cleared', () => D(k, { sleep: null, bed: null, wake: null })))); },
  move(x) { const k = viewed(); act(`${x} logged, 30 min`, () => D(k, { moves: [...(day(k).moves || []), { t: x, m: 30 }] })); },
  movemin(x) { const k = viewed(), l = day(k).moves; form(esc(l[x].t), F('m', 'Minutes', l[x].m, 'number', 'min="1" max="1000" required'), f => D(k, { moves: l.map((m, i) => i === +x ? { ...m, m: +f.get('m') || m.m } : m) })); },
  movedel(x) { const k = viewed(); act('Workout removed', () => D(k, { moves: day(k).moves.filter((_, i) => i !== +x) })); },
  read(x) { const k = viewed(); D(k, { read: Math.max(0, (day(k).read || 0) + +x) }); },
  mode(x) { ui.mode = x; }, open(x) { ui.cur = x; ui.mode = '1'; }, 'cal-today'() { ui.cur = today(); }, hide(x) { ui.hide[x] = !ui.hide[x]; },
  'move-cal'(x) { const m = mode(); if (m === 'month') { const [y, mo] = ymd(ui.cur); ui.cur = key(new Date(y, mo + +x, 1)); } else ui.cur = addDays(ui.cur, x * ({ week: 7, 3: 3, 1: 1, list: 30 })[m]); },
  newev() { editEvent(null, ui.cur < today() && mode() !== '1' ? today() : ui.cur); },
  slot(x, el, e) { const b = el.getBoundingClientRect(); editEvent(null, x, { s: Math.min(1410, Math.floor((e.clientY - b.top) / b.height * 48) * 30) }); },
  skip(x) { const [id, k] = x.split('|'); dlg.close(); act(`Removed for ${fmtDay(k, today())}`, () => Store.patch(id, { skip: { [k]: true } })); },
  yr(x) { ui.year = Math.max(2027, planYear() + +x); },
  goaledit(x) { const g = Store.get(x); form('Edit goal', F('t', 'Goal', g.t, 'text', 'required maxlength="200"') + Sel('area', 'Part of life', g.area, AREAS.map(a => [a, a])), f => Store.patch(x, { t: f.get('t').trim() || g.t, area: f.get('area') }), () => act('Goal deleted', () => dropGoal(x))); },
  step(x) { const [g, s] = x.split('|'), on = !Store.get(g).steps.find(q => q.id === s).done; setStep(x, on); Store.all('td').filter(t => t.step === x).forEach(t => Store.patch(t.id, { done: on ? today() : null })); },
  stepedit(x) { const [g, s] = x.split('|'), G = Store.get(g), st = G.steps.find(q => q.id === s); form('Edit step', F('t', 'Step', st.t, 'text', 'required maxlength="200"'), f => Store.patch(g, { steps: Store.get(g).steps.map(q => q.id === s ? { ...q, t: f.get('t').trim() || q.t } : q) }), () => act('Step deleted', () => Store.patch(g, { steps: Store.get(g).steps.filter(q => q.id !== s) }))); },
  steplist(x) { const [g, s] = x.split('|'); act('On your list', () => newTodo(Store.get(g).steps.find(q => q.id === s).t, { step: x })); },
  note(x) { Store.flush(); ui.note = x || null; }, notenew() { ui.note = uid('note'); ui.q = ''; Store.set(ui.note, { k: 'note', t: '', b: '', at: Date.now(), pin: false }); setTimeout(() => $('#n-title')?.focus(), 60); },
  pin() { Store.patch(ui.note, { pin: !Store.get(ui.note).pin }); }, notedel() { const id = ui.note; ui.note = null; act('Note deleted', () => Store.del(id)); },
  notetd() { const l = Store.get(ui.note).b.split('\n').map(x => x.match(/^\s*[-*•]\s*(?:\[ ?\]\s*)?(\S.*)$/)?.[1]).filter(Boolean); if (!l.length) return toast('No lines start with - in this note.'); act(`${l.length} added to your list`, () => l.forEach(x => newTodo(x.slice(0, 200)))); },
  map(x) { commitNode(); ui.map = x; ui.idea = null; },
  branch(x) { editNode({ isNew: true, p: x }); },
  nodedel() { const n = ui.edit.id; ui.edit = null; removeNode(n); },
  nodelist() { const t = $('#node-in').value.trim(); commitNode(); if (t) act('On your list', () => newTodo(t)); },
  look(x, el, e) { const r = el.getBoundingClientRect(); FX.reveal(e.clientX || r.left + 22, e.clientY || r.top + 22, () => { S({ look: x }); paint(); }); },
  'dlg-x'() { dlg.close(); }, 'dlg-del'() { const d = dlg.del; dlg.close(); d(); },
  mic(x) { if (listening) { mic.stop(); return; } const p = mic.start(); listening = x; p.catch(e => { listening = null; draw(); toast(e?.code === 'not_granted' ? 'The microphone is off for this page. Typing still works.' : 'Could not start listening. Try again.'); }); },
  async backup() { try { if (await Device.save(`prodmaxx-backup-${today()}.json`, JSON.stringify(Store.everything()))) toast('Backup ready'); } catch { toast('Backup was not saved.'); } },
  async signout() {
    Store.flush();
    if (Store.saving) return toast('Some changes are still waiting to be saved. Sign out once it says Saved.');
    try { if (!(await fetch('/logout', { method: 'POST' })).ok) throw 0; } catch { return toast('Could not sign out. Check your connection and try again.'); }
    await Store.forget(); location.replace('/');
  },
  signin() { location.reload(); },
};
const walks = Walks({ Store, esc, ic, A, toast, act, form, F, draw, today, time, setup, card, done: k => diary.soon(k) });
const diary = Diary({ Store, walks, esc, ic, A, toast, draw, today, time, card });
Object.assign(DO, diary.DO);
for (const n in walks.DO) DO[n] = (x, el, e) => walks.DO[n](x, el, e, viewed());

/* ---------- events ---------- */
document.addEventListener('pointerdown', e => {
  if (e.target.closest('[data-keep]')) e.preventDefault();
  if (ui.looks && !e.target.closest('#looks,#palette')) { ui.looks = false; draw(); }
  const h = e.target.closest('[data-drag]'); if (!h) return;
  if (h.dataset.drag === 'sleep' && !e.target.closest('.hit,.arc')) return;
  ui.drag = h.dataset.drag; dragTo(e); e.preventDefault();
});
function dragTo(e) {
  const svg = ui.drag === 'sleep' ? $('.dial') : $('#wheel'); if (!svg) return;
  const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  if (ui.drag === 'sleep') {
    let a = Math.atan2(p.y - 60, p.x - 60) * 180 / Math.PI - 135; a = (a + 720) % 360;
    if (a > 270) a = a > 315 ? 0 : 270;
    const k = viewed(), v = Math.round(a / 270 * DIAL * 2) / 2, was = day(k).sleep ?? 0;
    if (Math.abs(v - was) > 9) return; // do not jump across the gap
    if (v !== day(k).sleep) D(k, { sleep: v }, 500);
  } else {
    const a = ui.drag.slice(6), q = AREAS.indexOf(a) / 8 * 2 * Math.PI - Math.PI / 2, y = planYear();
    const v = Math.max(1, Math.min(10, Math.round(((p.x - 170) * Math.cos(q) + (p.y - 150) * Math.sin(q)) / 11)));
    if (v !== Store.get('wheel-' + y)?.r?.[a]) Store.patch('wheel-' + y, { k: 'wheel', y, r: { [a]: v } }, 500);
  }
  draw();
}
document.addEventListener('pointermove', e => { if (ui.drag) dragTo(e); });
for (const x of ['pointerup', 'pointercancel']) document.addEventListener(x, () => { if (ui.drag) { ui.drag = null; draw(); } });
document.addEventListener('focusout', e => { if (e.target.id === 'node-in') setTimeout(() => { if (ui.edit && document.activeElement?.id !== 'node-in' && !document.hidden) commitNode(); }, 0); });
document.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  if (b.matches('.tick') && b.getAttribute('aria-checked') === 'false') { FX.burst(b); FX.pop(b.firstElementChild); }
  else if (b.matches('.ib.go,.ib.sm:not(.on)') && !b.matches('[type=submit]')) FX.pop(b, 1.1);
  DO[b.dataset.a]?.(b.dataset.x, b, e); draw();
});
document.addEventListener('submit', e => {
  e.preventDefault(); const f = e.target;
  if (dlg.contains(f)) { const d = new FormData(f), s = onSave, q = $('#f-q'); if (q) from = q.closest('.add').getBoundingClientRect(); dlg.close(); s?.(d); from = null; draw(); return; }
  const i = f.querySelector('input'), v = i.value.trim(); if (f.dataset.f === 'node') { commitNode(); return; } if (!v) return;
  from = i.closest('.add').getBoundingClientRect();
  i.value = ''; delete ui.draft[i.id]; FORMS[f.dataset.f](v, i.id); from = null; draw();
});
document.addEventListener('input', e => {
  const i = e.target, now = Date.now();
  if (i.id === 'f-q') { $('#qhint').innerHTML = guessText(i.value, viewed()) || 'With a time it goes on your calendar. Without one it goes on your list.'; return; }
  if (dlg.contains(i)) return syncForm();
  if (i.id.startsWith('q-')) { ui.draft[i.id] = i.value; draw(); }
  else if (i.id === 'n-title') Store.patch(ui.note, { t: i.value, at: now }, 700);
  else if (i.id === 'n-body') Store.patch(ui.note, { b: i.value, at: now }, 700);
  else if (i.id === 'n-q') { ui.q = i.value; draw(); }
});
document.addEventListener('change', async e => {
  const i = e.target, d = i.dataset;
  if (dlg.contains(i)) return syncForm();
  if (d.y) { const v = Math.min(+i.max, Math.max(+i.min, Math.round(+i.value) || cyc[d.y])); i.value = v; saveCyc({ [d.y]: v }); draw(); }
  else if (i.id === 's-moving') FX.moving(i.checked);
  else if (d.n) S({ nudges: { [d.n]: i.checked } });
  else if (d.cat) S({ cats: { [d.cat]: i.value.trim() } });
  else if (d.s) {
    let v = i.value.trim();
    if (d.s === 'h24') v = !!v; else if (i.type === 'time') i.value = v ||= DEF[d.s]; else if (d.s === 'first') v = +v;
    else if (i.type === 'number') { v = Math.min(+i.max, Math.max(+i.min, +v || DEF[d.s])); i.value = v; }
    S({ [d.s]: v });
  }
  else if (i.id === 'ics' && i.files[0]) {
    const f = i.files[0]; i.value = '';
    const r = parseIcs(await f.text(), addDays(today(), -31));
    if (!r.events.length) return toast('No current events in that file.');
    if (r.events.length > 2000) return toast(`That file has ${r.events.length} events. The limit is 2,000, so export a smaller calendar.`);
    act(`${r.events.length} events brought in${r.simplified ? `. ${r.simplified} with unusual repeats show once` : ''}`, () => r.events.forEach(({ id, ...v }) => Store.set(id, { ...v, cat: Store.get(id)?.cat || v.cat })));
  }
  else if (i.id === 'restore' && i.files[0]) {
    const f = i.files[0]; i.value = ''; let o; try { o = JSON.parse(await f.text()); } catch {}
    const l = Object.entries(o && typeof o === 'object' ? o : {}).filter(([id, v]) => /^[\w-]{3,80}$/.test(id) && v && ['ev', 'td', 'hb', 'goal', 'note', 'map', 'day', 'wheel', 'settings', 'reel', 'book', 'review', 'walk', 'pic'].includes(v.k));
    if (!l.length) return toast('That is not a planner backup.');
    act(`${l.length} items restored`, () => l.forEach(([id, v]) => Store.set(id, v)));
  }
});
document.addEventListener('keydown', e => {
  if (e.target.matches?.('.dial') && /^Arrow/.test(e.key)) { e.preventDefault(); DO.sleep(/Up|Right/.test(e.key) ? .5 : -.5); return draw(); }
  if (e.target.id === 'node-in' && e.key === 'Escape') { ui.edit = null; return draw(); }
  // Single keys on a computer: N adds, T talks, 1 to 6 open the pages.
  if (!e.ctrlKey && !e.metaKey && !e.altKey && !/INPUT|TEXTAREA|SELECT/.test(e.target.nodeName) && !document.querySelector('dialog[open]')) {
    const v = NAV[e.key - 1]?.[0]; if (v) location.hash = v; else if (/^[nt]$/i.test(e.key)) { e.preventDefault(); DO[/n/i.test(e.key) ? 'quick' : 'talk'](); draw(); }
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && undo && !/INPUT|TEXTAREA/.test(document.activeElement.nodeName)) { e.preventDefault(); DO.undo(); } });
dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); });
dlg.addEventListener('cancel', () => { onSave = null; });
function route() { walks.route(); ui.looks = false; commitNode(); const v = location.hash.slice(1); ui.view = VIEWS[v] ? v : 'today'; draw(); }
addEventListener('hashchange', route); addEventListener('resize', draw);
document.addEventListener('visibilitychange', () => { if (document.hidden) Store.flush(); else draw(); });
setInterval(draw, 30000);

Store.events({ change: draw, fail: c => toast(c === 'too_big' ? 'That is too long to save. Make it shorter and try again.' : c === 'retrying' ? 'Still trying to save. Your changes are kept on this device.' : 'That change could not be saved.') });
$('#palette').innerHTML = ic('palette'); $('#gear').innerHTML = ic('setup'); $('#fab').innerHTML = ic('plus'); $('#talkfab').innerHTML = ic('mic') + '<span>Talk</span>';
const book = Book({ toast, Store, esc, ic, A, card, F, Sel, form, act, uid, today, D, viewed, dowPick, dlg, draw });
Object.assign(DO, book.DO);
const drinks = Water({ Store, ic, A, card, setup, day: watered, D, act, form, F, FX, after, time, today, nowMin, viewed, uid, nudge });
Object.assign(DO, drinks.actions);
const reels = Reels({ D, Store, ICON, FX, esc, ic, uid, today, nowMin, viewed, setup, day, A, tick, card, adder, form, F, Sel, act, toast, flyTo, after, editEvent });
Object.assign(DO, reels.DO); Object.assign(FORMS, reels.FORMS);
// Until the walk screen is there, a walk is added by hand.
DO.walkadd ??= () => { const k = viewed(); form('Add a walk', F('km', 'Kilometres', '', 'number', 'min="0.1" max="100" step="0.01" inputmode="decimal" required'), f => { const m = Math.round(+f.get('km') * 1000), a = Date.now(); if (m > 0) act(`${+(m / 1000).toFixed(2)} km added`, () => Store.set('walk-' + a.toString(36), { k: 'walk', d: k, a, z: a, m, p: '', hand: true })); }); };
const four = Four({ Store, ICON, FX, esc, ic, uid, A, card, form, F, act, today, nowMin, viewed, setup, day, D, S, time, watered, plansOn, topOn, metres, book, reels, DO, draw, after });
Object.assign(DO, four.DO);
const talk = Talk({ Store, esc, ic, uid, toast, draw, today, time, cat, day, D, setStep, setup, nowMin, reels, book });
if (mic) {
  mic.onFinal = text => { const i = document.getElementById(listening); if (!i) return; i.value = (i.value ? i.value.trimEnd() + ' ' : '') + text.trim(); i.dispatchEvent(new Event('input', { bubbles: true })); };
  mic.onStop = () => { listening = null; draw(); };
}
navigator.serviceWorker?.addEventListener('message', e => { if (e.data === 'saved') Store.read(); });
route(); Store.open(); nudge.start(); document.fonts?.ready.then(draw);
navigator.serviceWorker?.register('/sw.js').catch(() => {});
}
