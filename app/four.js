// The Daily 4 on Today, the one next thing to do, closing the day, and the week review at #week.
// The rules for when a day counts are in four-rules.js.
const Four = app => {
  const { Store, ICON, FX, esc, ic, uid, A, card, form, F, act, today, nowMin, viewed, setup, day, D, S, time, watered, plansOn, topOn, metres, book, reels, DO, draw, after } = app;
  Object.assign(ICON, { shoe: '<path d="M4 7v9h16v-2q0-2-3-2.500-4-1-6-5.500l-2 1.500L7 6zM4 19h16M11 10l2-1M13 12l2-1"/>', gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3.500v3M12 17.500v3M3.500 12h3M17.500 12h3M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/>', chain: '<path d="M10 14a4 4 0 0 0 6 .4l2.500-2.500a4 4 0 0 0-5.700-5.700L11.500 7.500M14 10a4 4 0 0 0-6-.4L5.500 12.100a4 4 0 0 0 5.700 5.700l1.300-1.300"/>' });
  const NAME = { write: 'Write', walk: 'Walk', water: 'Water', reel: 'Reel' }, ICONS = { write: 'edit', walk: 'shoe', water: 'drop', reel: 'reel' }, VERB = { write: 'writing', walk: 'walking', water: 'water', reel: 'the reel' };
  const num = n => Math.round(n).toLocaleString(), count = (n, w) => `${num(n)} ${w}${n === 1 ? '' : 's'}`, km = m => (Math.floor(m / 10) / 100).toFixed(2).replace(/\.?0+$/, '') || '0';
  const mins = v => /^\d\d:\d\d$/.test(v || '') ? v.slice(0, 2) * 60 + +v.slice(3) : null;
  const unit = () => book.active()?.unit === 'pages' ? 'pages' : 'words', from = () => FOUR.from;
  const plan = id => id === 'reel' ? { at: setup().reelBy, cue: setup().four?.reel?.cue } : fourPlan(setup(), id, unit());
  const goalKm = () => +setup().km || 5;

  /* ---------- where a day stands ---------- */
  const part = (k, id) => id === 'write' ? book.part(k) : id === 'walk' ? [metres(k) / 1000, goalKm()] : id === 'water' ? [drunk(day(k), setup()) / 1000, goalOf(watered(k), setup()) / 1000] : reels.part(k);
  // For a reel, the small version is moving any reel one step on.
  const markOf = (k, id) => { const p = part(k, id); return id === 'reel' ? (!p ? null : p[0] ? 2 : day(k).rs ? 1 : 0) : fourMark(p, plan(id).min); };
  const marks = k => FOUR_IDS.map(id => markOf(k, id));
  const run = () => { const seen = {}, kept = k => seen[k] ??= fourKept(marks(k)); return fourRun({ kept, light: k => !!day(k).light, before: (k, n) => addDays(k, -n), today: today(), from: from() }); };
  const small = id => id === 'reel' ? 'one step on any reel' : id === 'write' ? (n => `${num(n)} ${n === 1 ? unit().slice(0, -1) : unit()}`)(plan(id).min) : id === 'walk' ? `${plan(id).min} km` : `${plan(id).min} L`;
  const planned = () => ['write', 'walk'].some(id => plan(id).at || plan(id).cue);
  const cueText = id => { const p = plan(id), at = mins(p.at); return [at == null ? '' : time(at), p.cue ? `after ${p.cue}` : ''].filter(Boolean).join(', '); };

  // One picture for a day: four arcs, one for each thing. Thick is done, thin is the small version.
  function stamp(m, size = 34, whole = fourKept(m)) {
    return `<svg class="stamp" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${m.map((v, i) => `<circle class="m${v ?? 'x'}" cx="12" cy="12" r="9" transform="rotate(${i * 90 - 83} 12 12)"/>`).join('')}${whole ? '<path d="m8.500 12.300 2.400 2.400 4.600-5"/>' : ''}</svg>`;
  }
  const sayDay = m => FOUR_IDS.map((id, i) => m[i] == null ? '' : `${NAME[id]} ${['open', 'small version', 'done'][m[i]]}`).filter(Boolean).join(', ');

  /* ---------- the one next thing ---------- */
  const readyReel = () => { const l = Store.all('reel').filter(r => !r.done), rdy = l.filter(r => r.st === 3).sort((a, b) => (a.o ?? a.mv) - (b.o ?? b.mv)); return { ready: rdy[0], near: l.filter(r => r.st !== 3).sort((a, b) => b.st - a.st || a.mv - b.mv)[0] }; };
  const WAS = ['Scripted', 'Shot', 'Edited'], TODO = ['Script', 'Shoot', 'Edit'];
  function action(id, k) {
    if (id === 'write') return book.active() ? ['Log', 'booklog'] : ['Set up', 'bookset'];
    if (id === 'walk') return k === today() && DO.walk ? ['Walk', 'walk'] : ['Log km', 'walkadd'];
    if (id === 'water') return [`${setup().ml} ml`, 'drank', setup().ml];
    const { ready, near } = readyReel();
    return ready ? ['Posted it', 'reelpost', ready.id] : near ? [WAS[near.st] + ' it', 'reelstep', near.id] : ['Add idea', 'reels'];
  }
  function ask(id, k, little) {
    const p = part(k, id), left = p ? p[1] - p[0] : 0, U = unit();
    if (id === 'write') return little ? `Write ${small(id)}` : `Write ${num(left)} ${p[0] ? 'more ' : ''}${left === 1 ? U.slice(0, -1) : U}`;
    if (id === 'walk') return little ? `Walk ${small(id)}` : `Walk ${p[0] ? `the last ${km(Math.ceil(left * 100) * 10)}` : km(left * 1000)} km`;
    if (id === 'water') { const w = pace(watered(k), setup(), nowMin()); return `Drink ${w.sip || setup().ml} ml of water`; }
    const { ready, near } = readyReel(); return ready ? `Post “${ready.t}”` : near ? `${TODO[near.st]} “${near.t}”` : 'Write down one reel idea';
  }
  // What to do now: a plan about to start, then water if it is behind, then whatever is due by the times they chose.
  function next() {
    const k = today(), t = nowMin(), d = day(k), m = marks(k), evs = plansOn(k).filter(e => !d.ev?.[e.id] && e.s + e.m > t);
    if (d.light) return { head: 'Light day. Three small things are enough.' };
    const soon = evs.find(e => e.s - t <= 20); if (soon) return { head: soon.t, why: soon.s <= t ? `Planned until ${time((soon.s + soon.m) % 1440)}` : `Starts at ${time(soon.s)}`, btn: ['Mark done', 'evdone', soon.id] };
    const later = evs[0] ? `Then ${evs[0].t} at ${time(evs[0].s)}.` : '', open = FOUR_IDS.filter((id, i) => m[i] === 0 || m[i] === 1), w = pace(watered(k), setup(), t);
    if (k < from() && planned() && !book.active()) return { head: 'Set up your book.', why: 'Its length and what is written so far give you a target for each day.', btn: ['Set up my book', 'bookset'] };
    if (k < from()) return { head: planned() ? 'You’re set for January 1.' : 'Get ready for January 1.', why: planned() ? later || 'Your times are chosen. Rest up.' : 'Choose when you’ll write and walk, so the first day needs no thinking.', btn: planned() ? null : ['Choose my times', 'fourplan'] };
    if (t >= w.from && w.state === 'behind' && t < w.to) return { head: ask('water', k), why: 'You’re behind today’s pace.', btn: ['Drank it', 'drank', w.sip || setup().ml] };
    const late = t >= w.to - 60, rest = open.filter(id => id !== 'water' && !(late && m[FOUR_IDS.indexOf(id)] === 1));
    const due = id => { const at = mins(plan(id).at); return at == null ? 720 : at; };
    const past = rest.filter(id => due(id) <= t).sort((a, b) => due(a) - due(b)), id = past[0] || rest.sort((a, b) => due(a) - due(b))[0];
    if (id) {
      const [label, a, x] = action(id, k), at = mins(plan(id).at), little = late && id !== 'reel';
      return { head: ask(id, k, little), why: little ? 'It’s late. The small version still counts.' : at != null && at > t ? `Your time for it is ${time(at)}.` : cueText(id) && at == null ? `Your cue: ${cueText(id)}.` : later || (at != null ? `Your time was ${time(at)}.` : 'The hardest one first makes the rest easier.'), btn: [{ write: 'Log my writing', walk: a === 'walk' ? 'Start my walk' : 'Log my walk', reel: x ? (a === 'reelpost' ? 'I posted it' : `Mark ${label.toLowerCase().replace(' it', '')}`) : 'Open reels' }[id], a, x] };
    }
    const td = topOn(k).find(x => !x.done); if (td) return { head: td.t, why: 'From your top 3.', btn: ['Done', 'td', td.id] };
    if (open.includes('water')) return { head: w.state === 'late' ? 'Small sips only now.' : `Next glass by ${time(w.next)}.`, why: later || 'Everything else is done.', btn: w.state === 'late' ? null : [`Drank ${setup().ml} ml`, 'drank', setup().ml] };
    return { head: 'All done. The rest of the day is yours.', why: later };
  }

  /* ---------- the card ---------- */
  // A reel has no amount, so its object shows the steps of the one closest to done.
  const stepsOf = (k, m) => m === 2 ? 4 : k !== today() ? 0 : (({ ready, near }) => ready ? 3 : near ? near.st : 0)(readyReel());
  function object(id, k, m, u = '') {
    const p = part(k, id), fr = p?.[1] ? p[0] / p[1] : 0;
    return id === 'write' ? Objects.book(fr, book.whole(), u) : id === 'walk' ? Objects.route(fr, goalKm(), u) : id === 'water' ? Objects.glass(fr, u) : Objects.reel(stepsOf(k, m), u);
  }
  const reviewDay = () => { const t = today(), ws = weekStart(t, setup().first), last = addDays(ws, 6), prev = addDays(ws, -7); return t === last && nowMin() >= 1020 && ws <= t && last >= from() && !Store.get('review-' + ws) ? ws : t === ws && addDays(prev, 6) >= from() && !Store.get('review-' + prev) ? prev : null; };
  function row(id, k, m) {
    const p = part(k, id), past = k <= today(), fr = p?.[1] ? Math.min(1, p[0] / p[1]) : 0, min = id === 'reel' ? 0 : plan(id).min / (p?.[1] || 1), done = m === 2, U = unit();
    const off = m == null, cue = k === today() && !done ? cueText(id) : '';
    const says = id === 'write' ? (!book.active() ? 'Say how long it will be' : off ? (k < book.active().from ? `Starts ${fmtDay(book.active().from, today())}` : 'Nothing asked for today') : `${num(p[0])} of ${num(p[1])} ${U}`)
      : id === 'walk' ? `${km(p[0] * 1000)} of ${km(p[1] * 1000)} km` : id === 'water' ? `${litres(p[0] * 1000)} of ${litres(p[1] * 1000)} L`
        : off ? `Starts ${fmtDay(setup().reelFrom, today())}` : done ? 'Posted' : k === today() ? (({ ready, near }) => ready ? 'Ready to post' : near ? `${TODO[near.st]} next` : 'No idea lined up')(readyReel()) : 'Not posted';
    const [label, a, x] = action(id, k), on = ui4.open === id;
    return `<li class="${done ? 'full' : m === 1 ? 'some' : ''}" id="four-${id}"><button class="f4" aria-expanded="${on}" aria-label="${NAME[id]}: ${esc(says)}. Show details" ${A('fouropen', id)}>${object(id, k, m)}<i class="f4-ok">${ic('check')}</i><i class="f4-bar"><i style="transform:scaleX(${id === 'reel' ? stepsOf(k, m) / 4 : fr.toFixed(3)})"></i>${min > 0 && min < 1 && !off ? `<u style="left:${(min * 100).toFixed(1)}%"></u>` : ''}</i><span><b>${NAME[id]}</b><small>${esc(says)}</small>${cue ? `<small class="cue">${esc(cue)}</small>` : m === 1 ? '<small class="cue">counts already</small>' : ''}</span></button>${past && !done ? `<button class="btn" aria-label="${NAME[id]}: ${esc(label)}" ${A(a, x)}>${a === 'drank' ? ic('plus') : ''}${esc(label)}</button>` : ''}</li>`;
  }
  const ui4 = { open: null, more: false, week: 0 };
  function say(m, r) {
    const t = today(), kept = fourKept(m), left = m.some(x => x === 0 || x === 1);
    if (t < from()) return planned() ? `Your run starts ${fmtDay(from(), t)}. Anything you log before then is practice.` : `Your run starts ${fmtDay(from(), t)}. Choose your times now, so that morning needs no thinking.`;
    if (day(t).light) return 'Light day. Your run is safe, and anything here is a bonus.';
    if (!left) return r.n > 1 ? `All four done. That’s ${r.n} days that counted.` : 'All four done.';
    if (kept) return 'Today counts already. Finish the rest if you have it in you.';
    if (r.slipped) return `Yesterday slipped, and that’s allowed once a week. Today keeps your ${count(r.n, 'day')}.`;
    return `Hard day? These still count: ${FOUR_IDS.filter((_, i) => m[i] === 0).map(small).join(', ')}.`;
  }
  function onToday(k) {
    const m = marks(k), r = run(), t = today(), isT = k === t, wk = Array.from({ length: 7 }, (_, i) => addDays(k, i - 6)), rv = isT && reviewDay(), ch = Store.get('review-' + addDays(weekStart(k, setup().first), -7))?.change;
    const more = `<div class="row wrap">${rv ? `<button class="btn go" ${A('week', rv)}>Review your week</button>` : `<button class="btn" ${A('week', weekStart(k, setup().first))}>See the week</button>`}${isT && t >= from() && (day(k).shut || nowMin() >= 1020) ? `<button class="btn" ${A('shutday', k)}>${ic('moon')}${day(k).shut ? 'Day closed' : 'Close the day'}</button>` : ''}${isT && allDone(m) ? `<button class="btn" ${A('finish')}>${ic('star')}Play the finish</button>` : ''}</div>`;
    stir(k, m); if (isT) cheer(m);
    return `<section class="card c-four o2" id="four"><div class="top"><span class="tile i-chain">${ic('chain')}</span><h2>Daily 4</h2>${r.n ? `<span class="mono"><span data-n="${r.n}">${r.n}</span> day${r.n === 1 ? '' : 's'} kept</span>` : ''}<button class="ib sm" aria-label="Choose times and small versions" title="Choose times and small versions" ${A('fourplan')}>${ic('setup')}</button></div>
      ${ch ? `<p class="f4-ch"><span class="mono">This week’s change</span>${esc(ch)}</p>` : ''}
      <ul class="f4s">${FOUR_IDS.map((id, i) => row(id, k, m[i])).join('')}</ul>
      <div class="f4-end"><p>${isT ? say(m, r) : k > t ? 'Still ahead.' : day(k).light ? 'A light day. Your run was safe.' : fourKept(m) ? 'This day counted.' : k < from() ? 'Before your start.' : 'This day did not count. You can still log what you did.'}</p><div class="f4-days">${wk.map(x => { const q = x > t || x < from() ? [null, null, null, null] : marks(x); return `<button class="${x === k ? 'now' : ''}" aria-label="${fmtDay(x, t)}: ${sayDay(q) || 'not asked for'}" ${A('goto', x)}>${stamp(q)}${DAYS[dow(x)][0]}</button>`; }).join('')}</div>${more}</div>
      ${isT && t < from() && !planned() ? `<button class="btn go" ${A('fourplan')}>${ic('clock')}Choose my times</button>` : ''}</section>`;
  }
  const show = id => document.querySelector({ write: '.c-book', walk: '.c-walk,.c-move', water: '.c-water', reel: '.c-reel' }[id])?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' });
  // An object answers when its number goes up: a page turns, the reel spins, and a light leaves it.
  let held = null;
  function stir(k, m) {
    const now = Object.fromEntries(FOUR_IDS.map((id, i) => [id, id === 'reel' ? stepsOf(k, m[i]) : part(k, id)?.[0] || 0])), was = held; held = { k, now };
    const up = was?.k === k ? FOUR_IDS.filter(id => now[id] > was.now[id]) : [];
    if (up.length) after(() => up.forEach(id => FX.stir(document.querySelector(`#four-${id} .obj`), id)));
  }

  /* ---------- the finish: when the last of the four is done ---------- */
  const SEEN = 'prodmaxx-finish', fin = document.getElementById('finish');
  const allDone = m => m.filter(x => x === 2).length > 1 && m.every(x => x == null || x === 2);
  const amount = (id, k) => { const p = part(k, id); return id === 'reel' ? '1 reel posted' : id === 'write' ? count(p[0], unit().slice(0, -1)) : id === 'walk' ? `${km(p[0] * 1000)} km` : `${litres(p[0] * 1000)} L`; };
  // Plays once a day on each device. It waits for any open dialog, and for the page to be looked at.
  function cheer(m) {
    const t = today(); let was; try { was = localStorage.getItem(SEEN); } catch {}
    if (!allDone(m) || was === t || cheer.did === t || document.hidden || document.querySelector('dialog[open]')) return;
    after(() => { if (document.querySelector('dialog[open]') || cheer.did === t || !allDone(marks(t))) return; cheer.did = t; try { localStorage.setItem(SEEN, t); } catch {} setTimeout(finish, 450); });
  }
  function finish() {
    const t = today(), m = marks(t), ids = FOUR_IDS.filter((_, i) => m[i] === 2), n = run().n, q = 100 / ids.length;
    if (fin.open || document.querySelector('dialog[open]')) { if (!fin.open) { cheer.did = null; try { localStorage.removeItem(SEEN); } catch {} } return; }
    const at = ids.map((_, i) => (i + .5) / ids.length * 2 * Math.PI - Math.PI / 2), from = ids.map(id => document.querySelector(`#four-${id} .obj`)?.getBoundingClientRect());
    fin.innerHTML = `<div class="embers" aria-hidden="true">${FX.embers(16)}</div><div class="fin" tabindex="-1" autofocus><div class="fin-ring"><i class="fin-wave"></i><i class="fin-wave"></i><svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="56"/>${ids.map((_, i) => { const p = a => `${(60 + 56 * Math.cos(a)).toFixed(2)} ${(60 + 56 * Math.sin(a)).toFixed(2)}`, a = i * q / 50 * Math.PI - Math.PI / 2; return `<path class="seg4" pathLength="100" fill="none" stroke-width="5" d="M${p(a)}A56 56 0 ${q > 50 ? 1 : 0} 1 ${p(a + q / 50 * Math.PI)}"/>`; }).join('')}</svg>
      <div class="fin-n"><b>${n}</b><span class="mono">day${n === 1 ? '' : 's'} kept</span></div>${ids.map((id, i) => `<div class="fin-o" style="left:${(50 + 55 * Math.cos(at[i])).toFixed(1)}%;top:${(50 + 55 * Math.sin(at[i])).toFixed(1)}%">${object(id, t, 2, '-f')}</div>`).join('')}</div>
      <div class="fin-t" style="display:grid;gap:14px;justify-items:center"><h2>${ids.length === 4 ? 'All four done' : 'All done'}</h2><p class="fin-f mono">${ids.map(id => `<span>${amount(id, t)}</span>`).join('')}</p><p>${n === 1 ? 'Your run starts here.' : 'The rest of the day is yours.'}</p><button class="btn go" ${A('finclose')}>Done</button></div></div>`;
    fin.showModal(); FX.finish(fin, from);
  }
  fin.addEventListener('close', () => { fin.innerHTML = ''; draw(); });
  document.addEventListener('close', e => { if (e.target !== fin) draw(); }, true); // a finish may have waited for this dialog

  // The day card's words and buttons.
  function hero(k, usual) {
    const t = today(), d = day(k), n = nowMin(), y = addDays(t, -1);
    if (k !== t) return null;
    if (n < 240 && y >= from() && !day(y).shut) return { head: 'Still up? Close yesterday first.', why: 'One minute, then sleep.', btns: btn(['Close yesterday', 'shutday', y], 1) + usual };
    if (d.shut) return { head: 'Day closed.', why: d.win ? `Worth remembering: ${d.win}` : 'See you tomorrow.', btns: btn(['Change my notes', 'shutday', t]) };
    const x = next(), shutting = n >= 1200 && t >= from();
    return { head: x.head, why: x.why, btns: (x.btn ? btn(x.btn, 1) : '') + (shutting ? btn(['Close the day', 'shutday', t], !x.btn) : '') + usual };
  }
  const btn = ([label, a, x], go) => `<button class="btn ${go ? 'go' : ''}" ${A(a, x)}>${esc(label)}</button>`;

  /* ---------- times and small versions ---------- */
  function planForm() {
    const s = setup(), U = unit(), w = plan('write'), k = plan('walk'), wt = plan('water');
    const T = (id, l, p) => `<fieldset class="f4-set"><legend>${ic(ICONS[id])}${l}</legend><div class="fields">${F(id + '-at', 'At (optional)', p.at || '', 'time')}${F(id + '-cue', 'Right after', p.cue || '', 'text', `maxlength="40" placeholder="${id === 'write' ? 'my first coffee' : 'lunch'}"`)}${F(id + '-min', `Small version, ${id === 'write' ? U : 'km'}`, p.min, 'number', id === 'write' ? 'min="1" max="5000" inputmode="numeric" required' : 'min="0.1" max="50" step="0.1" inputmode="decimal" required')}</div></fieldset>`;
    form('Your Daily 4', `<p>Tie each one to something you already do every day. The small version is for hard days: it still counts, so your run goes on.</p>${T('write', 'Write', w)}${T('walk', 'Walk', k)}<div class="fields">${F('water-min', 'Water, small version, L', wt.min, 'number', 'min="0.25" max="6" step="0.25" inputmode="decimal" required')}${F('reel-at', 'Post the reel by', s.reelBy, 'time', 'required')}</div><p class="mute">For the reel, moving one on a step is the small version. One missed day in any seven is forgiven.</p>`,
      f => { const g = id => ({ at: f.get(id + '-at') || '', cue: f.get(id + '-cue').trim().replace(/^after /i, ''), min: +f.get(id + '-min') || FOUR[id].min }); act('Your Daily 4 is set', () => S({ reelBy: f.get('reel-at') || s.reelBy, four: { write: g('write'), walk: g('walk'), water: { min: +f.get('water-min') || FOUR.water.min } } })); });
  }

  /* ---------- closing the day ---------- */
  function shutForm(k) {
    const m = marks(k), n1 = addDays(k, 1), word = n1 === today() ? 'today' : 'tomorrow', left = Store.all('td').filter(x => !x.done && (x.top === k || x.flag || (x.due && x.due <= k))).sort((a, b) => (b.top === k) - (a.top === k) || !!b.flag - !!a.flag || a.at - b.at).slice(0, 6), tops = topOn(n1).length;
    const facts = FOUR_IDS.map((id, i) => { const p = part(k, id); return m[i] == null ? '' : `<li>${stamp(FOUR_IDS.map((_, j) => j === i ? m[i] : null), 26, false)}<b>${NAME[id]}</b><span class="mono">${id === 'reel' ? (m[i] === 2 ? 'posted' : m[i] ? 'moved on a step' : 'not today') : id === 'write' ? num(p[0]) + ' ' + unit() : id === 'walk' ? km(p[0] * 1000) + ' km' : litres(p[0] * 1000) + ' L'}</span></li>`; }).join('');
    form(k === today() ? 'Close the day' : `Close ${DAYS[dow(k)]}`, `<div class="f4-shut">${stamp(m, 84)}<ul>${facts}</ul></div>
      ${left.length ? `<p class="mono">Still open</p><ul class="f4-left">${left.map(x => `<li><span>${esc(x.t)}</span><select name="td:${esc(x.id)}" id="f-td-${esc(x.id)}" aria-label="What to do with ${esc(x.t)}"><option value="next">${word === 'today' ? 'Today' : 'Tomorrow'}</option><option value="week">Next week</option><option value="drop">Let it go</option></select></li>`).join('')}</ul>` : ''}
      ${tops < 3 ? F('first', `First thing ${word}`, '', 'text', 'maxlength="200" autocomplete="off"') : ''}${F('win', 'One thing worth remembering', day(k).win || '', 'text', 'maxlength="300" autocomplete="off"')}`,
    f => act('Day closed. Sleep well.', () => {
      for (const x of left) { const v = f.get('td:' + x.id); if (v === 'drop') Store.del(x.id); else Store.patch(x.id, { due: v === 'week' ? addDays(k, 7) : n1, top: null }); }
      const first = f.get('first')?.trim(); if (first) Store.set(uid('td'), { k: 'td', t: first, at: Date.now(), done: null, flag: false, due: n1, top: n1 });
      D(k, { shut: Date.now(), win: f.get('win').trim() });
    }));
  }

  /* ---------- the week ---------- */
  const TRY = { write: ['Write before I open any app', 'Write at the same time every day', 'Start with the small version'], walk: ['Walk right after lunch', 'Take calls while walking', 'Put my shoes by the door at night'], water: ['Fill the bottle before bed', 'Drink a glass before each meal', 'Keep the bottle on my desk'], reel: ['Shoot three reels in one sitting', 'Script tomorrow’s reel tonight', 'Fill the bank on Sunday'] };
  function week(ws) {
    const t = today(), ks = Array.from({ length: 7 }, (_, i) => addDays(ws, i)), live = ks.filter(k => k >= from() && k <= t), M = Object.fromEntries(live.map(k => [k, marks(k)]));
    const sum = f => live.reduce((a, k) => a + f(k), 0);
    return { ks, live, M, kept: live.filter(k => fourKept(M[k])).length, light: live.filter(k => day(k).light).length, words: sum(k => book.wrote(k)), m: sum(metres), ml: sum(k => k < t || live.length === 1 ? drunk(day(k), setup()) : 0), wet: Math.max(1, live.filter(k => k < t).length), reels: Store.all('reel').filter(r => live.includes(r.done)).length,
      // Today is not over, so it does not count as missed.
      miss: FOUR_IDS.map((id, i) => ({ id, days: live.filter(k => k < t && M[k][i] === 0 && !day(k).light) })).sort((a, b) => b.days.length - a.days.length) };
  }
  function view() {
    const first = setup().first, t = today(), ws = ui4.week || weekStart(t, first), w = week(ws), p = week(addDays(ws, -7)), id = 'review-' + ws, rv = Store.get(id) || {}, end = addDays(ws, 6), worst = w.miss[0], U = unit();
    const cell = (k, i) => { const v = w.M[k]?.[i], light = day(k).light && !v; return `<td><button class="wk4 ${v == null ? 'x' : 'm' + v}" aria-label="${NAME[FOUR_IDS[i]]}, ${fmtDay(k, t)}: ${v == null ? 'nothing asked for' : light ? 'light day' : ['open', 'small version', 'done'][v]}" ${A('goday', k)}>${v === 2 ? ic('check') : v === 1 ? '<i></i>' : light ? ic('leaf') : ''}</button></td>`; };
    const full = p.live.length === 7, diff = (a, b, f) => !full || !b ? '' : a === b ? 'same as last week' : `${f(Math.abs(a - b))} ${a > b ? 'more' : 'less'} than last week`;
    const facts = [[num(w.words), U + ' written', diff(w.words, p.words, num)], [km(w.m), 'km walked', diff(w.m, p.m, km)], [litres(Math.round(w.ml / w.wet / 10) * 10), 'L of water a day', full && w.live.length ? diff(Math.round(w.ml / w.wet / 10) * 10, Math.round(p.ml / 70) * 10, litres) : ''], [w.reels, w.reels === 1 ? 'reel posted' : 'reels posted', diff(w.reels, p.reels, String)]];
    const names = l => l.map(k => DAYS[dow(k)].slice(0, 3)).join(', '), over = w.live.filter(k => k < t).length;
    const slip = !w.live.length ? 'Nothing to look back on yet.' : !over ? 'The week has just begun.' : !worst.days.length ? 'Nothing was missed. Keep the same plan.' : `${VERB[worst.id][0].toUpperCase() + VERB[worst.id].slice(1)} slipped the most: ${names(worst.days)}.${w.miss[1].days.length ? ` Then ${VERB[w.miss[1].id]}, on ${names(w.miss[1].days)}.` : ''}`;
    const wins = w.live.filter(k => day(k).win);
    const grid = card('chain', `${fmtDay(ws).replace(/^\w+, /, '')} to ${fmtDay(end).replace(/^\w+, /, '')}`, w.live.length ? `${w.kept} of ${count(w.live.length, 'day')} counted` : '', `<table class="wk4s"><thead><tr><th></th>${w.ks.map(k => `<th class="${k === t ? 'now' : ''}" scope="col"><abbr title="${DAYS[dow(k)]}">${DAYS[dow(k)][0]}</abbr></th>`).join('')}</tr></thead><tbody>${FOUR_IDS.map((x, i) => `<tr><th scope="row">${ic(ICONS[x])}<span>${NAME[x]}</span></th>${w.ks.map(k => cell(k, i)).join('')}</tr>`).join('')}</tbody></table><p class="mono wk4-key"><span class="wk4 m2">${ic('check')}</span>done <span class="wk4 m1"><i></i></span>small version <span class="wk4 m0"></span>open</p>`);
    const totals = card('pulse', 'What it adds up to', '', `<div class="wk4-f">${facts.map(([n, l, d]) => `<div><b class="big">${n}</b><span>${l}</span>${d ? `<small>${d}</small>` : ''}</div>`).join('')}</div>`);
    const back = card('spiral', 'What to change', '', `<p>${slip}</p>${over && worst.days.length ? `<p class="mono">Try one of these</p><div class="row wrap f4-try">${TRY[worst.id].map(x => `<button class="chip" aria-pressed="${rv.change === x}" ${A('weektry', ws + '|' + x)}>${x}</button>`).join('')}</div>` : ''}<label class="f">One change for next week<input id="wk-change" data-week="${ws}" maxlength="140" autocomplete="off" value="${esc(rv.change)}"></label><label class="f">What went well<textarea id="wk-keep" data-week="${ws}" rows="3" maxlength="2000">${esc(rv.keep)}</textarea></label><p class="mute">Saved as you type. The change shows on your Daily 4 all next week.</p>`);
    const mem = wins.length ? card('star', 'Worth remembering', '', `<ul class="items">${wins.map(k => `<li><button class="t" ${A('goday', k)}><span>${esc(day(k).win)}</span><small>${DAYS[dow(k)]}</small></button></li>`).join('')}</ul>`) : '';
    return `<div class="head"><h1>${ws === weekStart(t, first) ? 'This week' : ws === addDays(weekStart(t, first), -7) ? 'Last week' : 'Your week'}</h1><div class="row"><a class="btn" href="#today">Today</a><button class="ib fill" aria-label="Earlier week" ${A('weekgo', -7)}>${ic('left')}</button><button class="ib fill" aria-label="Later week" ${A('weekgo', 7)}>${ic('right')}</button></div></div><div class="pair">${`<div class="col">${grid}${totals}</div>`}<div class="col">${back}${mem}</div></div>`;
  }
  const save = (ws, p, wait) => Store.patch('review-' + ws, { k: 'review', w: ws, at: Date.now(), ...p }, wait);
  document.addEventListener('input', e => { const i = e.target, ws = i.dataset?.week; if (ws) save(ws, { [i.id.slice(3)]: i.value }, 700); });

  return {
    onToday, hero, view, marks, run,
    get open() { return ui4.open; }, get more() { return ui4.more; },
    DO: {
      fourplan: planForm, finish, finclose() { fin.close(); }, shutday(x) { shutForm(x || today()); },
      fouropen(x) { if (innerWidth <= 700) { ui4.open = ui4.open === x ? null : x; if (ui4.open) after(() => show(x)); return; } show(x); },
      fourmore() { ui4.more = !ui4.more; },
      week(x) { ui4.week = x === weekStart(today(), setup().first) ? 0 : x; location.hash = 'week'; },
      weekgo(x) { const w = weekStart(today(), setup().first), n = addDays(ui4.week || w, +x); if (n <= w) ui4.week = n === w ? 0 : n; },
      weektry(x) { const i = x.indexOf('|'); save(x.slice(0, i), { change: x.slice(i + 1) }); },
      reels() { location.hash = 'reels'; },
    },
  };
};
