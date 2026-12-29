// One reel a day. Reels move through steps, finished ones wait in a bank, and the bank covers the days ahead.
// A reel: {k:'reel', t, at, st: steps finished (0 idea, 1 scripted, 2 shot, 3 edited), mv: when it last moved,
//   o: place in the bank, script, done: day it was posted or null, link, views}

/* ---------- the plan: no page here ---------- */
const ReelPlan = {
  STEPS: ['script', 'shoot', 'edit', 'post'],
  // Everything the page needs to know, worked out from the reels. `light` says if a day was a light one.
  of(reels, { today, from, bank, light = () => false }) {
    const posted = {}, open = [[], [], [], []];
    for (const r of reels) if (r.done) (posted[r.done] ||= []).push(r); else open[Math.min(3, Math.max(0, r.st | 0))].push(r);
    for (const l of open) l.sort((a, b) => (a.mv || a.at) - (b.mv || b.at));
    const ready = open[3]; ready.sort((a, b) => (a.o ?? a.mv) - (b.o ?? b.mv));
    // The bank fills the coming days in order, starting with the first day that still needs a reel.
    const start = today < from ? from : today, first = posted[start] ? addDays(start, 1) : start, slots = {};
    ready.forEach((r, i) => { slots[addDays(first, i)] = r; });
    const until = ready.length ? addDays(first, ready.length - 1) : posted[start] ? start : null;
    // The reel closest to finished is the quickest way to the next post.
    const near = open[2][0] || open[1][0] || open[0][0] || null;
    return { posted, open, ready, slots, until, near, bank, low: ready.length < bank, streak: ReelPlan.streak(posted, today, light) };
  },
  // Days in a row with a reel. Today still has time, and a light day neither adds nor breaks.
  streak(posted, today, light) {
    const days = Object.keys(posted).sort(), first = days[0]; let n = 0, k = posted[today] ? today : addDays(today, -1);
    if (first) for (; k >= first; k = addDays(k, -1)) { if (posted[k]) n++; else if (!light(k)) break; }
    return n;
  },
  // How many days since the start had a reel, today only once it has one.
  kept(posted, today, from) {
    if (today < from) return [0, 0];
    const days = daysBetween(from, today) + (posted[today] ? 1 : 0);
    return [Object.keys(posted).filter(k => k >= from && k <= today).length, days];
  },
  link(v) {
    v = String(v || '').trim(); if (!v) return '';
    try { const u = new URL(/^[a-z][a-z\d+.-]*:/i.test(v) ? v : 'https://' + v); return /^https?:$/.test(u.protocol) && u.hostname.includes('.') ? u.href : ''; } catch { return ''; }
  },
};

/* ---------- the page ---------- */
const Reels = app => {
  const { Store, ICON, FX, esc, ic, uid, today, nowMin, viewed, setup, day, A, tick, card, adder, form, F, Sel, act, toast, flyTo, after, editEvent } = app;
  const { STEPS } = ReelPlan, WAS = ['Scripted', 'Shot', 'Edited', 'Posted'], IDEAS = ['What writing my book taught me today', 'One thought from my 5 km walk', 'A mistake I made, and the fix', 'A question people keep asking me', 'How I plan my day'];
  Object.assign(ICON, { reel: '<rect x="6" y="3" width="12" height="18" rx="3"/><path d="m10.500 9 4 3-4 3z"/>', out: '<path d="M10 6H6v12h12v-4M13 5h6v6M19 5l-8 8"/>' });
  const all = () => Store.all('reel'), from = () => setup().reelFrom || '2027-01-01';
  const plan = () => ReelPlan.of(all(), { today: today(), from: from(), bank: setup().reelBank, light: k => !!day(k).light });
  const set = (id, p) => Store.patch(id, p);
  const fresh = (t, p = {}) => { const id = uid('reel'), at = Date.now(); Store.set(id, { k: 'reel', t: t.slice(0, 200), at, mv: at, st: 0, script: '', done: null, link: '', views: null, ...p }); return id; };
  const count = (n, w = 'reel') => `${n} ${w}${n === 1 ? '' : 's'}`;
  const near = k => fmtDay(k, today()).replace(/^(Today|Tomorrow|Yesterday)$/, x => x.toLowerCase());
  const post = (id, k) => { const r = Store.get(id); act(`Posted for ${near(k)}`, () => set(id, { st: 3, done: k, mv: Date.now() })); return r; };
  const moved = () => app.D(today(), { rs: true }); // the day's small version in the Daily 4
  const left = st => STEPS.slice(st).join(', ');

  /* ---------- pieces ---------- */
  // Past days show what was posted, coming days show what the bank already covers.
  function strip(p, k, back, ahead) {
    const f = from();
    return `<div class="reelrun">${Array.from({ length: back + ahead + 1 }, (_, i) => {
      const d = addDays(k, i - back), on = p.posted[d], s = p.slots[d], c = on ? 'y' : s ? 'r' : d < f ? 'n' : d < today() ? (day(d).light ? 'n' : 'm') : '';
      const say = on ? 'posted' : s ? `ready: ${s.t}` : d < f ? 'before your start' : d < today() ? 'no reel' : 'nothing ready yet';
      return `<button class="${c} ${d === today() ? 'now' : ''}" aria-label="${esc(`${fmtDay(d, today())}, ${say}`)}" title="${esc(say)}" ${A('goday', d)}><i>${on ? ic('check') : s ? ic('reel') : ''}</i>${DAYS[dow(d)][0]}</button>`;
    }).join('')}</div>`;
  }
  const title = (r, cls = 'disp') => `<button class="t reelname ${cls}" ${A('reel', r.id)}>${esc(r.t)}</button>`;
  const covered = p => p.until ? `Covered through ${near(p.until)}.` : 'Nothing is ready for the next day.';
  // The one thing to do next for the bank.
  function nextStep(p) {
    const r = p.near; if (!r) return `<p>Write down one idea to start the next reel.</p>${adder('q-reel', 'A reel about…', 'reel')}`;
    const same = p.open[r.st].length;
    return `<p class="mono">Next for the bank</p>${title(r, '')}<div class="row wrap"><button class="btn" ${A('reelstep', r.id)}>${ic('check')}Mark ${WAS[r.st].toLowerCase()}</button>${same > 1 ? `<button class="btn" ${A('reelblock', r.st)}>${STEPS[r.st][0].toUpperCase() + STEPS[r.st].slice(1)} ${same} in one go</button>` : ''}</div>`;
  }

  function today1(p, k) {
    const f = from(), done = p.posted[k], early = k < f, other = `<button class="btn" ${A('reelother')}>${p.ready.length || p.near ? 'Posted another' : 'I posted one'}</button>`;
    if (done) {
      const r = done[0];
      return `<div><p class="mono">Posted</p>${title(r)}</div><div class="row wrap">${r.link ? `<a class="btn" href="${esc(r.link)}" target="_blank" rel="noopener">${ic('out')}Open it</a>` : `<button class="btn" ${A('reel', r.id)}>Add its link</button>`}</div>`
        + (p.low ? nextStep(p) : `<p class="mute">${covered(p)} Nothing more to make today.</p>`);
    }
    if (early) return `<p class="disp">Starts ${fmtDay(f, today())}</p><p class="mute">${p.ready.length ? `${count(p.ready.length)} ready. ${covered(p)}` : 'Finish one or two before then, and the first days are easy.'}</p>${p.low ? nextStep(p) : ''}`;
    if (p.ready.length) return `<div><p class="mono">Ready for today</p>${title(p.ready[0])}</div><div class="row wrap"><button class="btn go" ${A('reelpost', p.ready[0].id)}>${ic('check')}I posted it</button>${other}</div>`;
    if (p.near) return `<div><p class="mono">Closest to done</p>${title(p.near)}<p class="mute">Left to do: ${left(p.near.st)}</p></div><div class="row wrap"><button class="btn go" ${A('reelstep', p.near.id)}>${ic('check')}Mark ${WAS[p.near.st].toLowerCase()}</button>${other}</div>`;
    return `<p class="disp">No reel lined up</p>${adder('q-reel', 'A reel about…', 'reel')}<div class="row">${other}</div>`;
  }
  function otherDay(p, k) {
    const done = p.posted[k], s = p.slots[k];
    if (done) return `<div><p class="mono">Posted</p>${done.map(r => title(r)).join('')}</div>`;
    if (k > today()) return s ? `<div><p class="mono">Ready for this day</p>${title(s)}</div>` : `<p class="disp">Open</p><p class="mute">No finished reel for this day yet.</p>`;
    return `<p class="disp">${k < from() ? 'Before your start' : 'No reel logged'}</p><div class="row wrap"><button class="btn" ${A('reelother')}>I posted one</button></div>`;
  }
  function todayCard(k) {
    const p = plan(), n = Math.min(14, Math.max(p.bank, p.ready.length));
    return card('reel', 'Reel', p.streak ? `${count(p.streak, 'day')} in a row` : '', `${strip(p, k, 2, 4)}${k === today() ? today1(p, k) : otherDay(p, k)}
      <div class="row end"><div class="grow"><p class="mono">Bank: ${p.ready.length} of ${p.bank} ready</p><div class="drops" aria-hidden="true">${Array.from({ length: n }, (_, i) => `<i class="${i < p.ready.length ? 'y' : ''}"></i>`).join('')}</div></div><a class="btn" href="#reels">All reels</a></div>`, 'c-reel o3');
  }

  const TITLES = ['To script', 'To shoot', 'To edit', 'Ready to post'], EMPTY = ['Ideas you write down wait here.', 'Scripted reels wait here.', 'Shot reels wait here.', 'Finished reels wait here, one for each day.'];
  function column(p, st) {
    const l = p.open[st], t = today(), slot = Object.fromEntries(Object.entries(p.slots).map(([k, r]) => [r.id, k]));
    const rows = l.map((r, i) => {
      const n = Math.floor((Date.now() - (r.mv || r.at)) / 864e5);
      const small = st === 3 ? `For ${near(slot[r.id])}` : n > 2 ? `Here ${n} days` : '';
      return `<li data-id="${esc(r.id)}">${tick(false, `${WAS[st]}: ${r.t}`, st === 3 ? 'reelpost' : 'reelstep', r.id)}<button class="t" ${A('reel', r.id)}><span>${esc(r.t)}</span>${small ? `<small>${small}</small>` : ''}</button>${st === 3 && i ? `<button class="ib sm" aria-label="Post this one next" title="Post this one next" ${A('reelfirst', r.id)}>${ic('star')}</button>` : ''}</li>`;
    }).join('');
    return card(['notes', 'reel', 'edit', 'check'][st], TITLES[st], l.length || '', (st ? '' : adder('q-reel', 'A reel about…', 'reel')) + (l.length ? `<ul class="items">${rows}</ul>` : `<p class="empty">${EMPTY[st]}</p>`)
      + (st === 0 && l.length < 3 ? `<div class="row wrap reelideas">${IDEAS.filter(x => !all().some(r => r.t === x)).slice(0, 3).map(x => `<button class="chip" ${A('reelidea', x)}>${ic('plus')}${x}</button>`).join('')}</div>` : '')
      + (st < 3 && l.length ? `<div class="end"><button class="btn" ${A('reelblock', st)}>${ic('clock')}Plan time to ${STEPS[st]}</button></div>` : ''));
  }
  function view() {
    const p = plan(), t = today(), s = setup(), [n, of] = ReelPlan.kept(p.posted, t, from());
    const past = all().filter(r => r.done).sort((a, b) => a.done < b.done ? 1 : a.done > b.done ? -1 : b.mv - a.mv), seen = past.filter(r => r.views > 0), best = seen.length > 2 ? seen.reduce((a, b) => b.views > a.views ? b : a) : null;
    const run = card('reel', 'The days ahead', p.streak ? `${count(p.streak, 'day')} in a row` : '', `${strip(p, t, innerWidth <= 700 ? 2 : 6, innerWidth <= 700 ? 4 : 7)}<p>${p.ready.length || p.posted[t] ? covered(p) : 'Nothing is ready yet.'} ${p.low ? `${count(p.bank - p.ready.length, 'more finished reel')} ${p.bank - p.ready.length === 1 ? 'fills' : 'fill'} your bank.` : 'Your bank is full.'}${of ? ` <span class="mute">Posted on ${n} of ${count(of, 'day')} since ${near(from())}.</span>` : ''}</p>`);
    const list = card('check', 'Posted', past.length || '', (best ? `<div class="reelbest"><div class="grow"><p class="mono">Most watched, ${best.views.toLocaleString()} views</p><b>${esc(best.t)}</b></div><button class="btn" ${A('reelmore', best.id)}>${ic('plus')}Make a follow-up</button></div>` : '')
      + (past.length ? `<ul class="items">${past.slice(0, 60).map(r => `<li data-id="${esc(r.id)}"><button class="t" ${A('reel', r.id)}><span>${esc(r.t)}</span><small>${fmtDay(r.done, t)}</small></button><button class="btn" aria-label="Views of ${esc(r.t)}" ${A('reelviews', r.id)}>${r.views == null ? 'Add views' : r.views.toLocaleString() + ' views'}</button>${r.link ? `<a class="ib sm" href="${esc(r.link)}" target="_blank" rel="noopener" aria-label="Open ${esc(r.t)}">${ic('out')}</a>` : ''}</li>`).join('')}</ul>` : '<p class="empty">Posted reels are kept here with their link and views.</p>'));
    const rules = card('setup', 'Your rules', '', `<div class="fields"><label class="f">First day<input id="s-reelFrom" type="date" required data-s="reelFrom" value="${esc(from())}"></label><label class="f">Finished reels to keep ready<input id="s-reelBank" type="number" inputmode="numeric" min="1" max="14" data-s="reelBank" value="${s.reelBank}"></label><label class="f">Post by<input id="s-reelBy" type="time" required data-s="reelBy" value="${esc(s.reelBy || '19:00')}"></label></div><p class="mute">One reel a day counts in your day score from the first day on. A light day doesn’t break your run. If nudges are on in Setup, you get one at your post-by time, and one four hours earlier when no reel is finished.</p>`);
    return `<div class="head"><h1>Reels</h1><div class="row"><a class="btn" href="#today">${ic('left')}Today</a><button class="btn go" ${A('reelother')}>${ic('check')}I posted one</button></div></div><div class="reels">${run}<div class="reelcols">${[0, 1, 2, 3].map(st => column(p, st)).join('')}</div><div class="two">${list}${rules}</div></div>`;
  }

  /* ---------- actions ---------- */
  const linkOf = f => { const v = f.get('link')?.trim(), l = ReelPlan.link(v); if (v && !l) toast('That link didn’t look right, so it was left out.'); return l; };
  const DO = {
    reelstep(x) {
      const r = Store.get(x); if (!r || r.done) return; const st = Math.min(3, (r.st | 0) + 1), at = Date.now();
      act(st === 3 ? 'Ready to post. It’s in your bank' : `${WAS[st - 1]}. Next: ${STEPS[st]}`, () => { set(x, { st, mv: at, ...(st === 3 && { o: at }) }); moved(); });
    },
    reelpost(x) { if (Store.get(x)) post(x, viewedDay()); },
    reelother() {
      const k = viewedDay();
      form('What did you post?', F('t', 'Reel', '', 'text', 'required maxlength="200"') + F('link', 'Link (optional)', '', 'text', 'inputmode="url" maxlength="500"') + F('done', 'Posted on', k, 'date', `required max="${today()}"`), f => { const link = linkOf(f), d = f.get('done') > today() ? today() : f.get('done') || k; act(`Posted for ${near(d)}`, () => fresh(f.get('t').trim() || 'Reel', { st: 3, done: d, link })); });
    },
    reelfirst(x) { const l = plan().ready; set(x, { o: Math.min(...l.map(r => r.o ?? r.mv)) - 1 }); },
    reelidea(x) { FORMS.reel(x); },
    reelmore(x) { const r = Store.get(x); act('Added to your ideas', () => fresh(`Follow-up: ${r.t}`, { script: r.script || '' })); },
    reelviews(x) { const r = Store.get(x); form('Views so far', F('views', esc(r.t), r.views ?? '', 'number', 'min="0" inputmode="numeric"'), f => set(x, { views: f.get('views') === '' ? null : Math.max(0, Math.round(+f.get('views')) || 0) })); },
    // Doing the same step for several reels in one sitting saves setting up each time.
    reelblock(x) {
      const l = plan().open[+x], h = Math.floor(nowMin() / 60) + 1, late = h > 20, w = STEPS[+x];
      editEvent(null, late ? addDays(today(), 1) : today(), { t: `${w[0].toUpperCase() + w.slice(1)} ${count(l.length)}`, s: late ? 600 : h * 60, m: Math.min(180, 30 + 15 * l.length), cat: 'work', note: l.map(r => '- ' + r.t).join('\n').slice(0, 2000) });
    },
    reel(x) {
      const r = Store.get(x); if (!r) return; const was = r.done ? 4 : r.st | 0;
      form('Reel', F('t', 'What it’s about', r.t, 'text', 'required maxlength="200"') + `<label class="f">First line and script<textarea id="f-script" name="script" rows="6" maxlength="8000" placeholder="What do people hear in the first two seconds?">${esc(r.script)}</textarea></label>`
        + Sel('st', 'Where it is', was, [...TITLES, 'Posted'].map((n, i) => [i, n])) + (r.done ? `<div class="fields">${F('done', 'Posted on', r.done, 'date', `required max="${today()}"`)}${F('views', 'Views', r.views ?? '', 'number', 'min="0" inputmode="numeric"')}</div>${F('link', 'Link', r.link, 'text', 'inputmode="url" maxlength="500"')}` : ''),
      f => {
        const st = +f.get('st'), p = { t: f.get('t').trim() || r.t, script: f.get('script') }, at = Date.now();
        if (st !== was) Object.assign(p, { st: Math.min(3, st), mv: at, done: st === 4 ? today() : null, ...(st === 3 && { o: at }) });
        if (st > was) moved();
        else if (r.done) { const d = f.get('done'); Object.assign(p, { done: d && d <= today() ? d : r.done, link: linkOf(f), views: f.get('views') === '' ? null : Math.max(0, Math.round(+f.get('views')) || 0) }); }
        set(x, p);
      }, () => act('Reel deleted', () => Store.del(x)));
    },
  };
  // From the Reels page a post is for today. On Today it is for the day on screen, but never one that has not come.
  const viewedDay = () => location.hash === '#reels' || viewed() > today() ? today() : viewed();
  const FORMS = { reel(v) { const id = fresh(v); flyTo(id, v, 'var(--acc)'); if (location.hash !== '#reels') toast('In your reel ideas', () => Store.del(id)); } };

  return {
    todayCard, view, DO, FORMS,
    part: k => k < from() ? null : [all().some(r => r.done === k) ? 1 : 0, 1],
    // For Talk: a new idea, and "I posted my reel", which uses the named reel or the first one in the bank.
    idea: (t, script) => fresh(t, { script }),
    said(t, k) {
      const p = plan(), w = t.toLowerCase(), r = t ? p.open.flat().find(r => r.t.toLowerCase() === w) : p.ready[0] || null;
      if (r) { set(r.id, { st: 3, done: k, mv: Date.now() }); return r.t; }
      fresh(t || 'Reel', { st: 3, done: k }); return t || 'Reel';
    },
  };
};
if (typeof module !== 'undefined') module.exports = { ReelPlan };
