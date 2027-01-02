// The book: a length, a finish date, and a daily target that is worked out again every day from what is left.
// Saved as one item of kind "book". The words of each day sit in that day, under wrote[book id].
const bookDraftBy = b => addDays(b.due, -(b.rev || 0));
const bookDay = (b, k) => k >= b.from && k <= bookDraftBy(b) && (!b.days?.length || b.days.includes(dow(k)));
function bookDays(b, a, z) { let n = 0; for (let k = a < b.from ? b.from : a; k <= z; k = addDays(k, 1)) if (bookDay(b, k)) n++; return n; }
const bookStep = (b, left, days) => { const r = b.unit === 'pages' ? 1 : 10; return Math.min(left, Math.ceil(left / days / r) * r); };

/* Where the book stands on day k. t is the real today, wrote is {day: amount}.
   A day's target is set by what was written before that day, so it holds still while they write. */
function bookStand(b, wrote, k, t) {
  const end = bookDraftBy(b), sum = f => Object.entries(wrote).reduce((a, [d, n]) => f(d) ? a + n : a, b.have || 0);
  const ahead = k > t, before = sum(d => ahead ? d <= t : d < k), done = wrote[k] || 0, total = before + (ahead ? 0 : done);
  const left = Math.max(0, b.goal - before), all = bookDays(b, b.from, end), base = all ? bookStep(b, Math.max(0, b.goal - (b.have || 0)), all) : 0;
  const start = ahead ? addDays(t, 1) : k, days = bookDays(b, start, end);
  const target = bookDay(b, k) && left ? bookStep(b, left, days) : 0;
  // What tomorrow and later will ask for, once this day is over.
  const rest = Math.max(0, b.goal - total), after = bookDays(b, addDays(ahead ? t : k, 1), end), next = rest && after ? bookStep(b, rest, after) : 0;
  const per = all ? (b.goal - (b.have || 0)) / all : 0, gone = bookDays(b, b.from, addDays(start, -1) < end ? addDays(start, -1) : end);
  const lead = per > 0 ? (before - (b.have || 0)) / per - gone : 0; // writing days ahead (or behind, below zero)
  return { before, done, total, left: rest, base, target, next, days, lead, end,
    state: total >= b.goal ? 'written' : k > end ? 'late' : k < b.from ? 'soon' : target ? 'on' : 'off' };
}
// The day they would finish if they keep writing as in the last two weeks. Needs three days to go on.
function bookFinish(b, wrote, t) {
  const from = b.from > addDays(t, -14) ? b.from : addDays(t, -14), n = daysBetween(from, t); if (n < 3) return null;
  let s = 0; for (let k = from; k < t; k = addDays(k, 1)) s += wrote[k] || 0;
  const left = b.goal - (b.have || 0) - Object.values(wrote).reduce((x, y) => x + y, 0);
  if (s <= 0 || left <= 0) return null;
  const d = Math.ceil(left / (s / n)); return d > 1500 ? null : addDays(t, d - (wrote[t] ? 0 : 1));
}

const Book = app => {
  const { Store, esc, ic, A, card, F, Sel, form, act, uid, today, D, viewed, dowPick, dlg, draw, toast } = app;
  const num = n => Math.round(n).toLocaleString(), unit = (b, n) => b.unit === 'pages' ? (n === 1 ? 'page' : 'pages') : (n === 1 ? 'word' : 'words');
  const short = k => fmtDay(k).replace(/^\w+, /, ''), pct = (a, b) => Math.max(0, Math.min(100, a / b * 100));
  const active = () => Store.all('book').filter(b => !b.shut).sort((a, b) => b.at - a.at)[0];
  const wroteIn = b => { const o = {}; for (const d of Store.all('day')) { const n = d.wrote?.[b.id]; if (n) o[d.id.slice(4)] = n; } return o; };
  const count = n => `${num(n)} day${Math.round(n) === 1 ? '' : 's'}`;
  const chapter = (b, s) => { if (!b.ch) return ''; const n = Math.min(b.ch, Math.floor(Math.max(0, s.total) / b.goal * b.ch) + 1); return `About chapter ${n} of ${b.ch}`; };

  function pace(b, s) {
    const n = Math.abs(s.lead), late = s.lead < 0;
    if (n < .5) return 'Right on plan.';
    return late ? `About ${count(n)} behind, so a day is now ${num(s.target || s.next)} instead of ${num(s.base)}.` : `About ${count(n)} ahead.`;
  }
  function line(b, s, k) {
    const T = today(), U = unit(b, 2), by = short(s.end);
    if (s.state === 'written') { const r = daysBetween(k, b.due); return `The draft is written.${r > 0 ? ` You have ${count(r)} left until ${short(b.due)} to revise it.` : ''}`; }
    if (s.state === 'late') return `The date has passed with ${num(s.left)} ${U} to go. Pick a new one and the days fill in again.`;
    if (s.state === 'soon') return k === T ? `Starts ${short(b.from)}. ${num(s.base)} ${U} a day gets you there by ${by}.` : `Writing starts ${short(b.from)}.`;
    if (k > T) return s.target ? `Planned: ${num(s.target)} ${U}, if you finish today’s.` : 'A day off from writing.';
    if (s.state === 'off') return `A day off. Anything you write still counts. ${s.next ? `Next: ${num(s.next)} a day.` : ''}`;
    if (s.done >= s.target) return `Done for ${k === T ? 'today' : 'this day'}.${s.next ? ` ${num(s.next)} a day from here.` : ''}`;
    return pace(b, s) + (s.target > 2 * s.base ? ' That is a lot for one day. Moving the date may help.' : '');
  }

  const intro = cls => card('edit', 'Your book', '', `<div class="row wrap"><p class="grow" style="flex-basis:260px">Say how long it will be and when it should be done. You get a target for each day, and it adjusts when you miss a day or get ahead.</p><button class="btn go" ${A('bookset')}>Set up my book</button></div>`, cls);

  function onToday(k) {
    const b = active(); if (!b) return Store.all('book').length ? '' : intro('c-book o3');
    const s = bookStand(b, wroteIn(b), k, today()), U = unit(b, 2), goal = s.target, past = k <= today();
    const left = `<div class="grow bk-l"><p class="row" style="align-items:baseline;gap:8px;flex-wrap:wrap"><span class="big" data-n="${s.done}">${num(s.done)}</span><span class="mono">${goal ? `/ ${num(goal)} ${U} ${k === today() ? 'today' : 'this day'}` : `${U} ${k === today() ? 'today' : 'this day'}`}</span></p>${goal ? `<div class="bar"><i style="width:${pct(s.done, goal)}%"></i></div>` : ''}<p>${line(b, s, k)}</p></div>`;
    const steps = b.unit === 'pages' ? [1, 2, 5] : [100, 250, 500];
    const right = `<div class="grow bk-r"><div class="row mono"><span class="grow">${num(s.total)} of ${num(b.goal)}</span><span>${Math.floor(pct(s.total, b.goal))}%</span></div><div class="bar"><i style="width:${pct(s.total, b.goal)}%"></i></div>${b.ch && s.state !== 'written' ? `<p class="mono">${chapter(b, s)}</p>` : ''}${past ? `<div class="row wrap" style="gap:7px">${steps.map(n => `<button class="chip" style="padding:0 13px" aria-label="Add ${n} ${U}" ${A('bookadd', n)}>+${n}</button>`).join('')}<button class="btn go" ${A('booklog')}>Log my writing</button><button class="btn" ${A('bookset', b.id)}>Plan</button></div>` : ''}</div>`;
    const more = s.state === 'written' && k >= b.due ? `<button class="btn" ${A('bookshut', b.id)}>Put this book away</button>` : '';
    return card('edit', b.t ? esc(b.t) : 'Your book', `draft by ${short(s.end)}`, `<div class="bk">${left}${right}</div>${more ? `<div>${more}</div>` : ''}`, 'c-book o3');
  }

  /* ---------- the whole way there, on the Year page ---------- */
  function track(b, wrote) {
    const T = today(), end = bookDraftBy(b), n = Math.max(1, daysBetween(b.from, end) + 1), all = bookDays(b, b.from, end) || 1, out = [];
    let w = b.have || 0, p = 0; for (const k in wrote) if (k < b.from) w += wrote[k];
    for (let i = 0; i < n; i++) { const k = addDays(b.from, i); w += wrote[k] || 0; if (bookDay(b, k)) p++; out.push({ k, w: k <= T ? w : null, p: (b.have || 0) + (b.goal - (b.have || 0)) * p / all }); }
    return out;
  }
  function chart(b, wrote) {
    const l = track(b, wrote), n = l.length, top = Math.max(b.goal, ...l.map(x => x.w || 0)), X = i => (i / n * 100).toFixed(2), Y = v => (100 - Math.max(0, v) / top * 100).toFixed(2);
    const real = l.filter(x => x.w != null), h = b.have || 0, before = real.length ? real[0].w - (wrote[real[0].k] || 0) : h;
    const path = (v, a) => `0,${Y(v)} ` + a.map(([i, y]) => `${X(i + 1)},${Y(y)}`).join(' ');
    const last = real.at(-1), months = l.map((x, i) => [x.k, i]).filter(([k, i]) => i === 0 || (k.endsWith('-01') && i > n * .08 && i < n * .92));
    const key = `<div class="row wrap mono" style="gap:6px 16px"><span class="row" style="gap:7px"><i class="bk-k"></i>Written</span><span class="row" style="gap:7px"><i class="bk-k p"></i>Even pace</span></div>`;
    return `${key}<div class="bk-c" id="bookchart" data-bk="${esc(b.id)}"><span class="mono bk-top">${num(top)}</span><svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="${num(last ? last.w : h)} of ${num(b.goal)} ${unit(b, 2)} written">${[0, 50, 100].map(y => `<line class="g" x1="0" x2="100" y1="${y}" y2="${y}"/>`).join('')}<polyline class="p" points="${path(h, l.map((x, i) => [i, x.p]))}"/>${last ? `<polyline class="w" points="${path(before, real.map((x, i) => [i, x.w]))}"/>` : ''}</svg>${last ? `<i class="bk-d" style="left:${X(real.length)}%;top:${Y(last.w)}%"></i>` : ''}<i class="bk-x" id="bookx" ${tip ? `style="left:${tip.x}%"` : 'hidden'}></i></div>
      <div class="bk-m mono">${months.map(([k, i]) => `<span style="left:${X(i)}%">${short(k)}</span>`).join('')}</div><p class="mono" id="booktip" aria-live="polite">${esc(tip?.text ?? 'Touch the chart to see a day.')}</p>`;
  }
  let tip = null;
  function point(e) {
    const c = e.target.closest?.('#bookchart'); if (!c) { if (tip) { tip = null; draw(); } return; }
    const b = Store.get(c.dataset.bk), r = c.getBoundingClientRect(); if (!b) return;
    const l = track(b, wroteIn({ ...b, id: c.dataset.bk })), i = Math.max(0, Math.min(l.length - 1, Math.floor((e.clientX - r.left) / r.width * l.length))), x = l[i];
    tip = { x: (i + 1) / l.length * 100, text: `${short(x.k)}: ${x.w == null ? '' : num(x.w) + ' written, '}even pace ${num(x.p)}` }; draw();
  }
  document.addEventListener('pointermove', point); document.addEventListener('pointerdown', point);

  // The stops on the way: quarters of the book, then the draft, then the days for revising.
  function stops(b, wrote) {
    const l = track(b, wrote), T = today(), have = b.have || 0, out = [], U = unit(b, 2);
    const add = (name, want, last) => {
      const hit = have >= want ? b.from : l.find(x => x.w != null && x.w >= want)?.k, by = last || l.find(x => x.p >= want - .01)?.k || bookDraftBy(b);
      out.push({ name, want, hit, by });
    };
    [['A quarter', .25], ['Halfway', .5], ['Three quarters', .75]].forEach(([n, q]) => add(n, b.goal * q)); add('Draft finished', b.goal, bookDraftBy(b));
    const now = l.filter(x => x.w != null).at(-1)?.w ?? have, next = out.findIndex(x => !x.hit);
    const li = (cls, name, small) => `<li class="${cls}"><i>${cls === 'y' ? ic('check') : ''}</i><div><b>${name}</b><small>${small}</small></div></li>`;
    return `<ol class="way4">${out.map((x, i) => li(x.hit ? 'y' : i === next ? 'next' : '', x.name, x.hit ? `${num(x.want)} ${U}` : i === next ? `${num(x.want - now)} ${unit(b, Math.ceil(x.want - now))} to go, ${x.by < T ? `planned for ${short(x.by)}` : `by ${short(x.by)}`}` : `${num(x.want)} ${U} by ${short(x.by)}`)).join('')}${b.rev ? li(next < 0 && T > b.due ? 'y' : next < 0 ? 'next' : '', 'Revised', `by ${short(b.due)}`) : ''}</ol>`;
  }

  function onYear(y) {
    const b = active(), T = today();
    if (!b) return y === Math.max(2027, +T.slice(0, 4)) ? `<section class="card cv-card cv-wide">${Cover.view(app, { id: 'book', title: 'Your book', over: '<span class="tag">Book</span>', pct: 0, steps: 4, book: true, fixed: true })}<div class="cv-body"><div class="row wrap"><p class="grow" style="flex-basis:260px">Say how long it will be and when it should be done. You get a target for each day, and the road lights up as you write.</p><button class="btn go" ${A('bookset')}>Set up my book</button></div></div></section>` : '';
    if (y < +b.from.slice(0, 4) || y > +b.due.slice(0, 4)) return '';
    const wrote = wroteIn(b), s = bookStand(b, wrote, T, T), fin = s.state === 'on' || s.state === 'off' ? bookFinish(b, wrote, T) : null, U = unit(b, 2);
    const facts = [['Written', num(s.total)], ['To go', num(s.left)], ['Writing days left', num(bookDays(b, T, s.end))]];
    return `<section class="card cv-card cv-wide">${Cover.view(app, { id: b.id, title: b.t || 'Your book', over: `<span class="tag">Book</span><span class="mono">draft by ${short(s.end)}</span>`, pct: pct(s.total, b.goal), steps: 4, book: true })}<div class="cv-body cv-two">${stops(b, wrote)}<div class="cv-rest"><div class="bk-f">${facts.map(([l, v]) => `<div><b class="disp">${v}</b><span class="mono">${l}</span></div>`).join('')}</div>${chart(b, wrote)}<p>${line(b, s, T)}</p>${fin ? `<p class="mute">At the pace of your last two weeks, the draft is done around ${fmtDay(fin, T)}.</p>` : ''}<p class="mute">${num(b.goal)} ${U}, draft by ${short(s.end)}${b.rev ? `, then ${count(b.rev)} to revise until ${short(b.due)}` : ', with no days set aside for revising'}.${b.ch ? ` ${chapter(b, s)}.` : ''}</p><div class="row wrap"><button class="btn" ${A('bookset', b.id)}>Change the plan</button></div></div></div></section>`;
  }

  /* ---------- forms ---------- */
  function read(f) {
    const n = (k, d = 0) => Math.max(0, Math.round(+f.get(k)) || d), days = f.getAll('dow').map(Number);
    return { t: f.get('t').trim(), goal: n('goal'), have: n('have'), unit: f.get('unit'), ch: n('ch') || null, from: f.get('from'), due: f.get('due'), rev: n('rev'), days: days.length === 7 ? [] : days };
  }
  function edit(id) {
    const T = today(), b = (id && Store.get(id)) || { t: '', goal: '', have: '', unit: 'words', ch: null, from: T > '2027-01-01' ? T : '2027-01-01', due: T < '2027-03-01' ? '2027-03-31' : addDays(T, 90), rev: 0, days: [] };
    form(id ? 'Your book plan' : 'Your book', `${F('t', 'Title (optional)', b.t, 'text', 'maxlength="80"')}
      <div class="fields">${F('goal', 'Full length', b.goal, 'number', 'min="1" max="5000000" inputmode="numeric" required placeholder="50000"')}${Sel('unit', 'Counted in', b.unit, [['words', 'Words'], ['pages', 'Pages']])}</div>
      <div class="fields">${F('have', id ? 'Written before you started here' : 'Written so far', b.have, 'number', 'min="0" max="5000000" inputmode="numeric" placeholder="0"')}${F('due', 'Finished by', b.due, 'date', 'required')}</div>
      <details><summary>Revising, chapters and days off</summary><div style="display:grid;gap:14px"><div class="fields">${F('rev', 'Days kept at the end for revising', b.rev, 'number', 'min="0" max="365" inputmode="numeric"')}${F('ch', 'Chapters (optional)', b.ch || '', 'number', 'min="1" max="200" inputmode="numeric"')}${F('from', 'Start writing on', b.from, 'date', 'required')}</div><p class="mute">Which days do you write? Leave all off for every day.</p>${dowPick(b.days)}</div></details>
      <p class="hint" id="bookhint" aria-live="polite"></p>`, f => {
      const v = read(f); act(id ? 'Book plan updated' : 'Your book is set up', () => id ? Store.patch(id, v) : Store.set(uid('book'), { k: 'book', at: Date.now(), ...v }));
    }, id && (() => act('Book tracker deleted', () => { Store.del(id); if (Store.get('pic-' + id)) Store.del('pic-' + id); })));
    const f = dlg.querySelector('form'), hint = f.querySelector('#bookhint');
    const check = () => {
      const v = read(new FormData(f)), wrote = id ? wroteIn({ id }) : {}; let bad = '', text = 'Not sure of the length? A rough guess is fine. You can change it any time.';
      if (v.due && v.from) {
        const n = bookDays(v, v.from, bookDraftBy(v));
        if (!n) bad = 'That leaves no days to write. Choose a later finish date or fewer days for revising.';
        else if (v.goal) { const s = bookStand(v, wrote, T > v.from ? T : v.from, T), a = s.target || s.next; text = a ? `<b>${num(a)} ${unit(v, a)} a day</b>, draft done by ${short(bookDraftBy(v))}${v.rev ? '' : '. No days set aside for revising'}.` : s.state === 'late' ? 'That date has already passed.' : 'That is already written.'; }
      }
      // A message on a field inside the closed part would be invisible, so it always sits on the finish date.
      f.elements.due.setCustomValidity(bad); hint.innerHTML = bad || text;
    };
    f.addEventListener('input', check); f.addEventListener('change', check); f.addEventListener('invalid', e => { const d = e.target.closest('details'); if (d) d.open = true; }, true); check();
  }
  const save = (b, k, n) => D(k, { wrote: { [b.id]: n } });
  function add(n, k = today()) { const b = active(); if (!b) return null; save(b, k, (wroteIn(b)[k] || 0) + n); return b; }
  function log() {
    const b = active(), k = viewed(); if (!b || k > today()) return;
    const w = wroteIn(b), all = (b.have || 0) + Object.values(w).reduce((x, y) => x + y, 0), was = w[k] || 0, U = unit(b, 2), T = k === today();
    form('Log my writing', `${F('total', `Whole book now, in ${U}`, all, 'number', 'min="0" max="5000000" inputmode="numeric" required')}<p class="mute">Copy the count your writing app shows. ${T ? 'Today’s' : 'That day’s'} part is worked out for you.</p>${F('n', `Or just ${T ? 'today’s' : 'that day’s'} ${U}`, was || '', 'number', 'min="-5000000" max="5000000" placeholder="0"')}`, f => {
      const n = Math.round(+f.get('n')) || 0; if (n !== was) act(`${num(n)} ${unit(b, n)} ${T ? 'today' : 'on ' + short(k)}`, () => save(b, k, n));
    });
    const f = dlg.querySelector('form'), { total, n } = f.elements;
    total.addEventListener('input', () => { n.value = total.value === '' ? was : Math.round(+total.value) - all + was; });
    n.addEventListener('input', () => { total.value = Math.max(0, all - was + (Math.round(+n.value) || 0)); });
    total.select();
  }
  // For the Daily 4 and the day score: written and asked for on a day. The words of all days are gathered once per redraw.
  let seen = null;
  const words = b => { if (seen?.id !== b.id) { seen = { id: b.id, w: wroteIn(b) }; queueMicrotask(() => { seen = null; }); } return seen.w; };
  function part(k) { const b = active(); if (!b || k < b.from || k > bookDraftBy(b)) return null; const w = words(b), s = bookStand(b, w, k, today()); return s.target ? [s.done, s.target] : null; }

  const whole = () => { const b = active(); return b ? ((b.have || 0) + Object.values(words(b)).reduce((x, y) => x + y, 0)) / b.goal : 0; };
  return {
    part, active, whole, wrote: k => { const b = active(); return b ? words(b)[k] || 0 : 0; },
    onToday, onYear, add,
    unit: () => unit(active() || {}, 2),
    DO: {
      bookset: edit, booklog: log,
      bookadd(x) { const k = viewed(), b = active(); if (!b || k > today()) return; act(`${x} ${unit(b, +x)} added`, () => add(+x, k)); },
      bookshut(x) { act('Put away. Its history stays in your backup.', () => Store.patch(x, { shut: true })); },
    },
  };
};
if (typeof module !== 'undefined') module.exports = { bookStand, bookFinish, bookDays };
