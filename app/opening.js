// The opening: a 3D scene over the page, every time the planner opens. It shows for at least SHOW seconds,
// stays until app.js calls ready(), then opens like an iris onto the page.
const Opening = (() => {
  const SHOW = 1.5, LEAVE = .7, SLOW = 9, STUCK = 26, AWAY = 5 * 60000, KEY = 'prodmaxx-look';
  const root = document.documentElement, el = document.getElementById('open'), note = el.querySelector('p'), said = note.innerHTML;
  const store = f => { try { return f(); } catch { return null; } };
  const api = { on: true, ready() { ready = true; }, show() {}, keep(l) { store(() => localStorage.getItem(KEY) === l || localStorage.setItem(KEY, l)); } };
  let ready = false, stage = null, t = 0, real = 0, out = 0, last = 0, lag = 0, calm = false, shown = false, raf = 0;
  const look = store(() => localStorage.getItem(KEY)); if (look) root.dataset.look = look;

  function start() {
    Object.assign(api, { on: true }); t = real = out = last = lag = 0; shown = false; stage = null; note.innerHTML = said;
    calm = matchMedia('(prefers-reduced-motion:reduce)').matches || !!store(() => localStorage.getItem('prodmaxx-still'));
    root.dataset.opening = ''; el.hidden = false; el.style.opacity = ''; el.className = '';
    const old = el.querySelector('canvas'), c = old.cloneNode(); old.replaceWith(c);
    try {
      stage = Stage.make(c);
      if (stage) { const s = getComputedStyle(root), v = n => s.getPropertyValue('--' + n).trim(); stage.look({ bg: v('bg'), glow: v('glow'), acc: v('acc'), acc2: v('acc2') }); stage.set(SCENE); c.addEventListener('webglcontextlost', () => { stage = null; el.className = 'flat'; }); }
    } catch (e) { console.warn(e); stage = null; }
    if (!stage) el.className = 'flat';
    cancelAnimationFrame(raf); raf = requestAnimationFrame(tick);
  }
  function tick(now) {
    raf = requestAnimationFrame(tick);
    const d = last ? (now - last) / 1000 : 0; last = now;
    real += d; t += Math.min(d, .05); // a busy moment slows the scene down instead of making it jump
    if (stage && !calm && t > .4) { lag = lag * .9 + d * .1; if (lag > .024 && stage.ease()) lag = .01; }
    if (ready && (t >= SHOW || real >= SHOW * 1.5)) {
      if (!shown) { shown = true; delete root.dataset.opening; api.on = false; note.innerHTML = ''; api.show(); }
      out += Math.min(d, .12) / LEAVE;
    } else if (real > STUCK && !note.querySelector('button')) { note.innerHTML = 'This is taking too long.<button class="btn go">Try again</button>'; note.lastChild.onclick = () => location.reload(); }
    else if (real > SLOW && note.innerHTML === said) note.textContent = 'Still opening. The connection is slow.';
    if (out >= 1) return stop();
    try { stage?.draw(calm ? 1.25 : t, calm ? 0 : out, calm ? 1 - out : 1); } catch (e) { console.warn(e); stage = null; el.className = 'flat'; }
    if (!stage) el.style.opacity = 1 - out;
  }
  function stop() { cancelAnimationFrame(raf); el.hidden = true; const c = el.querySelector('canvas'); if (stage) { stage = null; c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext(); } }

  // Coming back after a while counts as opening it again.
  let left = 0;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) left = Date.now();
    else if (left && Date.now() - left > AWAY && el.hidden && !document.querySelector('dialog[open]')) start();
  });
  start();
  return api;
})();
