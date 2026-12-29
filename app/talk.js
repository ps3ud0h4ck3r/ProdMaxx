// Talk to plan: listens for as long as the person talks, shows the words, then makes the changes they asked for.

// Cuts the sound into pieces at pauses, so words show up while the person is still talking.
// Takes tenths of a second and returns a finished piece, or null.
class Cutter {
  constructor() { this.reset(); }
  reset() { this.parts = []; this.loud = []; }
  static level(p) { let s = 0; for (const v of p) s += v * v; return Math.sqrt(s / p.length) / 32768; }
  push(p) {
    this.parts.push(p); this.loud.push(Cutter.level(p));
    const n = this.parts.length, peak = Math.max(...this.loud), quiet = Math.max(.002, peak * .12);
    // Nothing said yet: keep only the last half second, so the start of the first word is not lost.
    if (peak < .005) { if (n > 5) { this.parts.shift(); this.loud.shift(); } return null; }
    if (n >= 50 && this.loud.slice(-7).every(l => l < quiet)) return this.take(n);
    if (n < 200) return null;
    // Twenty seconds without a pause: cut at the quietest moment of the last five.
    let at = n - 1; for (let i = n - 50; i < n; i++) if (this.loud[i] < this.loud[at]) at = i;
    return this.take(at + 1);
  }
  take(n) {
    const l = this.parts.slice(0, n), out = new Int16Array(l.reduce((a, p) => a + p.length, 0)); let i = 0;
    for (const p of l) { out.set(p, i); i += p.length; }
    this.parts = this.parts.slice(n); this.loud = this.loud.slice(n);
    return out;
  }
  rest() { const some = Math.max(0, ...this.loud) >= .005; const out = some ? this.take(this.parts.length) : null; this.reset(); return out; }
}
function wav(samples) {
  const b = new Uint8Array(44 + samples.length * 2), d = new DataView(b.buffer), s = (at, t) => [...t].forEach((c, i) => { b[at + i] = c.charCodeAt(0); });
  s(0, 'RIFF'); d.setUint32(4, 36 + samples.length * 2, true); s(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
  d.setUint32(24, 16000, true); d.setUint32(28, 32000, true); d.setUint16(32, 2, true); d.setUint16(34, 16, true); s(36, 'data'); d.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) d.setInt16(44 + i * 2, samples[i], true);
  let t = ''; for (let i = 0; i < b.length; i += 32768) t += String.fromCharCode(...b.subarray(i, i + 32768));
  return btoa(t);
}

// The microphone. onPiece gets each finished piece of sound, onLevel how loud it is now, onEnd fires if the phone takes the microphone away.
const Ear = src => {
  let ctx = null, stream = null, lock = null, node = null, cutter = null, o = {};
  return {
    can: !!(navigator.mediaDevices?.getUserMedia && window.AudioWorkletNode),
    async start(on) {
      o = on; cutter = new Cutter();
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      try {
        ctx = new AudioContext();
        await ctx.audioWorklet.addModule(src); await ctx.resume();
        node = new AudioWorkletNode(ctx, 'ear', { numberOfOutputs: 0, channelCount: 1, channelCountMode: 'explicit' });
        node.port.onmessage = e => { if (!cutter) return; o.onLevel(Cutter.level(e.data)); const p = cutter.push(e.data); if (p) o.onPiece(p); };
        ctx.createMediaStreamSource(stream).connect(node);
        stream.getAudioTracks()[0].onended = () => o.onEnd();
      } catch (e) { this.stop(); throw e; }
      // Keeps the screen on, because a phone that locks stops listening. Not every browser can.
      navigator.wakeLock?.request('screen').then(l => { if (cutter) lock = l; else l.release(); }).catch(() => {});
    },
    // Returns what was still being said.
    stop() {
      const p = cutter?.rest(); cutter = null;
      if (node) node.port.onmessage = null;
      stream?.getTracks().forEach(t => { t.onended = null; t.stop(); }); ctx?.close(); lock?.release().catch(() => {});
      ctx = stream = lock = node = null; return p || null;
    },
  };
};

/* What the planner holds now, as a short list the model can point at. Real ids stay on the device. */
function shelfOf(all, today, days = 21) {
  const ids = {}, items = [], n = {};
  const add = (kind, id, title, when = '') => { const ref = kind + (n[kind] = (n[kind] || 0) + 1); ids[ref] = id; items.push({ ref, title, when }); };
  for (const t of all('td').filter(t => !t.done).sort((a, b) => b.at - a.at).slice(0, 50)) add('t', t.id, t.t, t.due || '');
  const next = [];
  for (const e of all('ev')) for (let i = -1; i < days; i++) { const k = addDays(today, i); if (occurs(e, k)) { next.push([k, e]); if (!e.rep || i >= 0) break; } }
  next.sort((a, b) => a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : (a[1].s ?? -1) - (b[1].s ?? -1));
  for (const [k, e] of next.slice(0, 50)) add('p', { id: e.id, on: k }, e.t, `${k}${e.s == null ? '' : ' ' + pad(Math.floor(e.s / 60)) + ':' + pad(e.s % 60)}${e.rep ? ', ' + repText(e.rep).toLowerCase() : ''}`);
  for (const h of all('hb').filter(h => !h.end || h.end > today).slice(0, 20)) add('h', h.id, h.t);
  for (const g of all('goal').slice(0, 10)) { add('g', g.id, g.t); for (const s of g.steps.filter(s => !s.done).slice(0, 8)) add('s', g.id + '|' + s.id, s.t, 'step of ' + g.t); }
  return { ids, items };
}

const Talk = app => {
  const { Store, esc, ic, uid, toast, draw, today, time, cat, day, D } = app, MAX = 600;
  const ver = document.querySelector('script[src^="talk.js"]').src.split('?')[1], ear = Ear('/ear.js?' + ver);
  const box = document.getElementById('talk');
  let state = null, text = '', why = '', rows = [], lost = [], line = null, run = 0, t0 = 0, clock = null, waiting = 0;

  /* ---------- asking the server ---------- */
  async function call(path, body) {
    let r; try { r = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(90000) }); } catch { throw 'offline'; }
    const d = await r.json().catch(() => null);
    if (!r.ok || !d) throw d?.error || 'server';
    return d;
  }
  const reset = () => new Date(new Date().setUTCHours(24, 0, 0, 0));
  const WHY = {
    offline: () => 'No connection. Talking needs the internet.',
    signin: () => 'You are signed out. Sign in again, then try once more.',
    quota: () => { const d = reset(); return `Today’s free allowance is used up. It starts again at ${time(d.getHours() * 60 + d.getMinutes())}.`; },
    busy: () => 'Cloudflare is busy right now. Try again in a moment.',
    off: () => 'Talking is not switched on for this copy of the planner.',
  };
  const say = c => WHY[c]?.() || 'Something went wrong on the way. Try again.';

  /* ---------- listening ---------- */
  // Pieces go out one at a time and in order, each with the words before it. One that fails twice is kept for another try.
  function send(piece, id = run) {
    waiting++; paint();
    line = line.then(async () => {
      if (id !== run) return;
      const audio = wav(piece), lang = navigator.language.slice(0, 2).toLowerCase();
      for (let go = 0; ; go++) try {
        if (lost.length) throw 'later'; // an earlier piece failed, so the order of the words is kept
        const d = await call('/api/hear', { audio, before: text, lang });
        if (id === run && d.text) text = (text + ' ' + d.text).trim();
        break;
      } catch (e) {
        if (id !== run) return;
        if (e !== 'later' && !go && !['quota', 'signin', 'off'].includes(e)) { await new Promise(r => setTimeout(r, 1200)); continue; }
        if (e !== 'later') why = say(e); lost.push(piece); break;
      }
    }).finally(() => { if (id === run) { waiting--; paint(); } });
  }
  async function listen(keep) {
    const id = ++run; if (!keep) text = ''; why = ''; rows = []; lost = []; waiting = 0; line = Promise.resolve();
    if (!ear.can) { why = 'This browser cannot record. Type it instead.'; return show('edit'); }
    show('starting');
    try {
      await ear.start({
        onLevel: l => { box.style.setProperty('--l', Math.min(1, l * 7).toFixed(2)); },
        onPiece: p => send(p), onEnd: () => finish(),
      });
    } catch (e) {
      if (id !== run) return;
      why = e?.name === 'NotAllowedError' ? 'The microphone is off for ProdMaxx. Allow it in your browser or app settings, or type instead.' : e?.name === 'NotFoundError' ? 'No microphone was found. Type it instead.' : 'The microphone could not start. Try again, or type instead.';
      return show('edit');
    }
    if (id !== run) return ear.stop();
    t0 = Date.now(); clearInterval(clock);
    clock = setInterval(() => { const s = Math.floor((Date.now() - t0) / 1000), c = box.querySelector('#talk-t'); if (c) c.textContent = `${Math.floor(s / 60)}:${pad(s % 60)}`; if (s >= MAX) finish(); }, 250);
    show('listening');
  }
  function hush() { clearInterval(clock); return ear.stop(); }
  async function finish() {
    if (state !== 'listening') return;
    const p = hush(), id = run; if (p) send(p);
    show('hearing'); await settle(id);
  }
  async function settle(id) {
    await line; if (id !== run) return;
    if (lost.length) return show('lost');
    if (!text) { why = 'I did not hear any words. Try again a little closer to the microphone, or type it.'; return show('edit'); }
    think();
  }
  function again() { const l = lost, id = run; lost = []; why = ''; show('hearing'); l.forEach(p => send(p)); settle(id); }

  /* ---------- doing ---------- */
  async function think() {
    const id = ++run, now = new Date(), t = today(), shelf = shelfOf(Store.all, t); why = '';
    show('thinking');
    let d; try { d = await call('/api/understand', { text, date: t, time: pad(now.getHours()) + ':' + pad(now.getMinutes()), items: shelf.items }); }
    catch (e) { if (id !== run) return; why = say(e); return show('edit'); }
    if (id !== run) return;
    rows = d.actions.map(a => perform(a, shelf.ids)).filter(Boolean);
    show('done'); draw();
  }
  const when = k => fmtDay(k, today());
  // Each action returns a row: what kind it is, its words, and how to take it back.
  function perform(a, ids) {
    let row = null; const T = today(), at = Date.now(), r = (icon, kind, title, more = '') => { row = { icon, kind, title, more }; };
    const target = a.ref && ids[a.ref], type = a.ref?.[0];
    const undo = Store.track(() => {
      if (a.do === 'task') {
        const full = a.top && Store.all('td').filter(t => t.top === T).length >= 3, due = a.date > T ? a.date : null;
        const t = a.deadline ? `${a.title} (by ${fmtDay(a.deadline)})` : a.title;
        Store.set(uid('td'), { k: 'td', t, at, done: null, flag: a.important, due, top: a.top && !full && !due ? T : null });
        r('list', a.top && !full && !due ? 'Top 3' : 'To-do', t, due ? `Shows from ${when(due)}` : a.important ? 'Flagged' : '');
      } else if (a.do === 'plan') {
        const p = a.repeat; let d = a.date;
        const rep = p && { f: p.f, n: p.n, days: p.f === 'week' ? (p.days?.length ? p.days : [dow(d)]) : null, until: p.until };
        if (rep?.days) while (!rep.days.includes(dow(d))) d = addDays(d, 1);
        const c = a.category || guessCat(a.title);
        Store.set(uid('ev'), { k: 'ev', t: a.title, d, s: a.start, m: a.minutes, d2: a.end, rep, cat: c, note: '' });
        r('calendar', 'Plan', a.title, `${when(d)}${a.end ? ' to ' + when(a.end) : ''}${a.start == null ? ', all day' : `, ${time(a.start)} to ${time((a.start + a.minutes) % 1440)}`}${rep ? '. ' + repText(rep) : ''}`); row.c = cat(c).c;
      } else if (a.do === 'habit') { Store.set(uid('hb'), { k: 'hb', t: a.title, at, from: T, days: a.days }); r('repeat', 'Habit', a.title, a.days.length ? repText({ f: 'week', days: a.days }) : 'Every day'); }
      else if (a.do === 'goal') {
        const y = Math.max(2027, a.year || +T.slice(0, 4));
        Store.set(uid('goal'), { k: 'goal', t: a.title, y, area: a.area, at, steps: a.items.map(t => ({ id: uid('s'), t, done: false })) });
        r('year', `Goal for ${y}`, a.title, a.items.length ? `${a.area}. ${a.items.join(', ')}` : a.area);
      } else if (a.do === 'steps') { const g = Store.get(target); if (!g) return; Store.patch(target, { steps: [...g.steps, ...a.items.map(t => ({ id: uid('s'), t, done: false }))] }); r('year', 'Goal steps', g.t, a.items.join(', ')); }
      else if (a.do === 'note') { Store.set(uid('note'), { k: 'note', t: a.title, b: a.text, at, pin: false }); r('notes', 'Note', a.title, a.text.slice(0, 120)); }
      else if (a.do === 'map') { Store.set(uid('map'), { k: 'map', t: a.title, at, n: Object.fromEntries(a.items.map((t, i) => [uid('n'), { t, p: 'root', o: at + i }])) }); r('maps', 'Mind map', a.title, a.items.join(', ')); }
      else if (a.do === 'reel') { app.reels.idea(a.title, a.text); r('reel', 'Reel idea', a.title, a.text.slice(0, 120)); }
      else if (a.do === 'log') {
        const d = day(a.date), n = a.amount, w = a.date === T ? '' : when(a.date);
        if (a.what === 'water') { const s = app.setup(), ml = Math.min(6000, Math.round(n * { ml: 1, litres: 1000, bottles: s.bottle }[a.unit] || n * s.ml)); D(a.date, { drinks: { [uid('w')]: { ml, at: a.date === T ? app.nowMin() : null } } }); r('drop', 'Water', `${ml} ml`, w); }
        else if (a.what === 'sleep') { D(a.date, { sleep: n }); r('moon', 'Sleep', `${n} hours`, w); }
        else if (a.what === 'steps') { D(a.date, { steps: n }); r('pulse', 'Steps', n.toLocaleString(), w); }
        else if (a.what === 'pages') { D(a.date, { read: (d.read || 0) + n }); r('book', 'Reading', `${n} page${n === 1 ? '' : 's'}`, w); }
        else if (a.what === 'writing') { const b = app.book.add(n, a.date); if (b) r('edit', 'Book', `${n.toLocaleString()} ${app.book.unit()}`, w); }
        else if (a.what === 'reel') r('reel', 'Reel posted', app.reels.said(a.title, a.date), w);
        else { D(a.date, { moves: [...(d.moves || []), { t: a.title, m: n }] }); r('pulse', 'Workout', a.title, `${n} min${w ? ', ' + w : ''}`); }
      } else if (target) known(a, type, target, r);
    });
    return row && { ...row, undo };
  }
  function known(a, type, target, r) {
    const T = today(), id = type === 'p' ? target.id : type === 's' ? target.split('|')[0] : target, v = Store.get(id); if (!v) return;
    const step = type === 's' && v.steps.find(s => s.id === target.split('|')[1]), name = step ? step.t : v.t; if (type === 's' && !step) return;
    const steps = fn => Store.patch(id, { steps: v.steps.flatMap(s => s === step ? fn(s) : [s]) });
    const on = type === 'p' && (a.on && occurs(v, a.on) ? a.on : target.on);
    if (a.do === 'done') {
      if (type === 't') { Store.patch(id, { done: T }); if (v.step) app.setStep(v.step, true); }
      else if (type === 'p') D(on <= T ? on : a.date, { ev: { [id]: true } });
      else if (type === 'h') D(a.date, { hab: { [id]: true } });
      else steps(s => [{ ...s, done: true }]);
      return r('check', 'Done', name);
    }
    if (a.do === 'remove') {
      if (type === 'p' && v.rep && !a.all) { Store.patch(id, { skip: { [on]: true } }); return r('bin', 'Removed', name, `Only ${when(on).replace(/^To|^Yes/, x => x.toLowerCase())}`); }
      if (type === 'h') { Store.patch(id, { end: T }); return r('bin', 'Stopped', name, 'Its history stays'); }
      if (step) steps(() => []); else Store.del(id);
      return r('bin', 'Removed', name);
    }
    if (type === 't') { const p = { ...(a.title && { t: a.title }), ...(a.date && { due: a.date > T ? a.date : null }) }; Store.patch(id, p); return r('edit', 'Changed', a.title || name, a.date ? `Shows from ${when(a.date)}` : ''); }
    if (type === 'p') {
      const p = { ...(a.title && { t: a.title }), ...(a.start != null && { s: a.start, d2: null }), ...(a.minutes && { m: a.minutes }) }, d = a.date || on, s = a.start ?? v.s;
      if (v.rep && !a.all) { // one day of a repeating plan moves: that day is skipped and stands on its own
        const { id: _, ...one } = v; Store.patch(id, { skip: { [on]: true } }); Store.set(uid('ev'), { ...one, ...p, d, rep: null, skip: null, d2: null });
      } else {
        const rep = v.rep && a.date && v.rep.f === 'week' ? { ...v.rep, days: [dow(a.date)] } : v.rep;
        Store.patch(id, { ...p, ...(a.date && { d: a.date, rep, d2: v.d2 && s == null ? addDays(a.date, daysBetween(v.d, v.d2)) : null }) });
      }
      return r('edit', 'Changed', a.title || name, `${v.rep && a.all ? repText(Store.get(id).rep) : when(d)}${s == null ? '' : ', ' + time(s)}`);
    }
    if (type === 'h') Store.patch(id, { ...(a.title && { t: a.title }), ...(a.days && { days: a.days.length === 7 ? [] : a.days }) });
    else if (step) steps(s => [{ ...s, t: a.title }]);
    else Store.patch(id, { t: a.title });
    r('edit', 'Changed', a.title || name, a.days ? repText({ f: 'week', days: a.days }) : '');
  }
  // Last change first, so each one finds things as it left them.
  function undoAll() { for (const r of [...rows].reverse()) if (!r.gone) { r.undo(); r.gone = true; } draw(); }

  /* ---------- the window ---------- */
  const B = (t, label, cls = '') => `<button type="button" class="btn ${cls}" data-t="${t}">${label}</button>`;
  const words = () => `<p class="words ${text ? '' : 'mute'}" id="talk-w" aria-live="polite">${esc(text) || 'Try: “Dentist tomorrow at four, buy milk, and gym every Monday and Thursday at seven.”'}</p>`;
  const orb = (label, cls = '') => `<div class="listen ${cls}"><button type="button" class="orb sun" ${cls ? 'disabled' : 'data-t="finish"'} aria-label="${cls ? label : 'Finish talking'}">${ic('mic')}</button></div>`;
  const VIEW = {
    starting: () => `<h2>One moment</h2>${orb('Starting', 'busy')}<p class="mute">Allow the microphone if your phone asks.</p><div class="row"><span class="grow"></span>${B('close', 'Cancel')}</div>`,
    listening: () => `<div class="row"><h2 class="grow">Listening</h2><span class="mono" id="talk-t">0:00</span></div>${orb('')}${words()}${lost.length ? `<p class="note">${esc(why)} Keep talking, I’ll try that part again after.</p>` : ''}<div class="row">${B('close', 'Cancel')}<span class="grow"></span>${B('finish', 'I’m done', 'go')}</div>`,
    hearing: () => `<h2>Writing it down</h2>${orb('Working', 'busy')}${words()}<div class="row">${B('close', 'Cancel')}</div>`,
    thinking: () => `<h2>Sorting it out</h2>${orb('Working', 'busy')}${words()}<div class="row">${B('close', 'Cancel')}</div>`,
    lost: () => `<h2>Part of it is missing</h2><p>${esc(why)}</p>${text ? words() : ''}<div class="row wrap">${B('close', 'Cancel')}<span class="grow"></span>${text ? B('think', 'Use what’s here') : ''}${B('again', 'Try again', 'go')}</div>`,
    edit: () => `<h2>${text ? 'Your words' : 'Say it or type it'}</h2>${why ? `<p class="note" role="alert">${esc(why)}</p>` : ''}<textarea id="talk-in" rows="6" maxlength="12000" aria-label="What you want to plan" placeholder="Dentist tomorrow at four, buy milk, and gym every Monday and Thursday at seven.">${esc(text)}</textarea><div class="row wrap">${B('close', 'Cancel')}<span class="grow"></span>${B('note', 'Keep as a note')}${ear.can ? B('talk', 'Talk') : ''}${B('typed', 'Do it', 'go wide')}</div>`,
    done: () => {
      const left = rows.filter(r => !r.gone).length;
      return `<h2>${rows.length ? `${left} ${left === 1 ? 'thing' : 'things'} done` : 'Nothing to add'}</h2>${rows.length ? `<ul class="did">${rows.map((r, i) => `<li class="${r.gone ? 'gone' : ''}"><span class="tile"${r.c ? ` style="color:${r.c}"` : ''}>${ic(r.icon)}</span><div class="t"><small>${r.gone ? 'Taken back' : esc(r.kind)}</small><span>${esc(r.title)}</span>${r.more ? `<small>${esc(r.more)}</small>` : ''}</div>${r.gone ? '' : `<button type="button" class="btn" data-t="undo" data-i="${i}" aria-label="Undo ${esc(r.title)}">Undo</button>`}</li>`).join('')}</ul>` : '<p>I heard you, but found nothing to put in the planner.</p>'}
        <details><summary>What I heard</summary><p>${esc(text)}</p>${B('fix', rows.length ? 'Undo all and fix the words' : 'Fix the words')}</details>
        <div class="row wrap">${left > 1 ? B('undoall', 'Undo all') : ''}${rows.length ? '' : B('note', 'Keep as a note')}<span class="grow"></span>${B('more', 'Say more')}${B('ok', 'Close', 'go')}</div>`;
    },
  };
  function show(s) { state = s; if (!box.open) box.showModal(); box.innerHTML = VIEW[s](); if (s === 'done') FX.unfold(box.querySelectorAll('.did li'), 70); if (s === 'listening') follow(); }
  function follow() { const w = box.querySelector('#talk-w'); if (w) w.scrollTop = w.scrollHeight; }
  // New words change only their own line, so the glow and the buttons stay put while the person talks.
  function paint() {
    if (!box.open || !['listening', 'hearing'].includes(state)) return;
    if (lost.length && state === 'listening' && !box.querySelector('.note')) { const t = box.querySelector('#talk-t').textContent; show(state); box.querySelector('#talk-t').textContent = t; return; }
    const w = box.querySelector('#talk-w'); if (w && text) { w.textContent = text + (waiting ? ' …' : ''); w.classList.remove('mute'); follow(); }
  }
  // Leaving by accident must not cost someone everything they said.
  function close() {
    const typed = box.querySelector('#talk-in')?.value.trim(), said = typed || text, live = ['listening', 'hearing', 'thinking', 'lost', 'edit'].includes(state);
    run++; hush(); state = null; box.close();
    if (live && said) toast('Nothing was added.', () => { text = said; why = ''; show('edit'); });
  }
  const DO = {
    close, ok: close, finish, again, think, undoall() { undoAll(); show('done'); },
    talk() { text = box.querySelector('#talk-in')?.value.trim() || ''; listen(!!text); }, more() { listen(); },
    typed() { text = box.querySelector('#talk-in').value.trim(); if (text) think(); else box.querySelector('#talk-in').focus(); },
    note() {
      const v = (box.querySelector('#talk-in')?.value ?? text).trim(); if (!v) return;
      run++; state = null; box.close();
      toast('Kept as a note', Store.track(() => Store.set(uid('note'), { k: 'note', t: v.length > 60 ? v.slice(0, 57).trim() + '…' : v, b: v, at: Date.now(), pin: false }))); draw();
    },
    fix() { undoAll(); why = ''; show('edit'); },
    undo(b) { const r = rows[+b.dataset.i]; if (r.gone) return; r.undo(); r.gone = true; draw(); show('done'); },
  };
  box.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) DO[b.dataset.t](b); });
  box.addEventListener('cancel', e => { e.preventDefault(); close(); });
  box.addEventListener('close', () => { if (state) close(); }); // some phones close it without asking first
  return { open() { if (!box.open) listen(); } };
};
if (typeof module !== 'undefined') module.exports = { Cutter };
