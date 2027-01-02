// Motion: everything here is decoration. It does nothing when the device asks for reduced motion.
// The loops that never stop are in style.css under "Live".
const FX = (() => {
  const on = () => !matchMedia('(prefers-reduced-motion:reduce)').matches;
  const SPRING = 'cubic-bezier(.22,1.35,.36,1)', OUT = 'cubic-bezier(.16,1,.3,1)';
  const seen = new WeakMap();
  const vis = r => r.width && r.bottom > 0 && r.top < innerHeight;
  const byScroll = window.CSS?.supports?.('animation-timeline:view()');
  const still = () => { try { return !!localStorage.getItem('prodmaxx-still'); } catch { return false; } };
  const root = document.documentElement; if (still()) root.dataset.still = '';
  // Two slow lights behind everything.
  const sky = document.createElement('div'); sky.id = 'sky'; sky.setAttribute('aria-hidden', 'true'); sky.innerHTML = '<div id="lights"><canvas width="160" height="160"></canvas><canvas width="160" height="160"></canvas></div><div class="embers"></div>'; document.body.prepend(sky);
  // A fine grain, too faint to see, hides the steps between colors that screens show as stripes.
  { const c = document.createElement('canvas'), n = c.width = c.height = 192, g = c.getContext('2d'), d = g.createImageData(n, n);
    for (let i = 0; i < d.data.length; i += 4) { d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.random() < .5 ? 0 : 255; d.data[i + 3] = Math.random() * 8; }
    g.putImageData(d, 0, 0); root.style.setProperty('--grain', `url(${c.toDataURL()})`); }
  let tinted;
  // Loops rest while their card is off the screen.
  const eye = 'IntersectionObserver' in window ? new IntersectionObserver(l => l.forEach(e => {
    const el = e.target, was = el.hasAttribute('data-away'); el.toggleAttribute('data-away', !e.isIntersecting);
    if (was && e.isIntersecting && !byScroll && on() && !still()) el.animate([{ opacity: .1, transform: 'translateY(50px) scale(.95)' }, { opacity: 1, transform: 'none' }], { duration: 520, easing: OUT });
  }), { rootMargin: '40px' }) : null;
  const eyed = new WeakSet(); let last = null;
  const front = () => document.querySelector('dialog[open]') || document.body; // an open dialog covers the page, so light goes inside it
  const sparks = (x, y, n, far) => {
    for (let i = 0; i < n; i++) {
      const s = document.createElement('i'), a = i / n * 2 * Math.PI + Math.random() * .6, r = far * (.55 + Math.random() * .45); s.className = 'fx-spark'; s.style.left = x + 'px'; s.style.top = y + 'px'; front().append(s);
      s.animate([{ transform: 'translate(-50%,-50%)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - far * .35}px) scale(.2)`, opacity: 0 }], { duration: 600 + Math.random() * 500, easing: OUT, fill: 'forwards' }).onfinish = () => s.remove();
    }
  };
  const embers = n => Array.from({ length: n }, (_, i) => `<i style="left:${(i * 61.8 + 9) % 100}%;--s:${7 + i * 7 % 8}px;--t:${5 + i * 5 % 6}s;--d:-${i * 3.7 % 11}s;--x:${(i % 2 ? 1 : -1) * (14 + i * 11 % 40)}px"></i>`).join('');
  sky.lastChild.innerHTML = embers(12);
  return {
    // Paints the two lights in the colors of the look. The falloff is eased, so they have no edge.
    tint(look) {
      if (tinted === look) return; tinted = look;
      const css = getComputedStyle(root);
      sky.querySelectorAll('canvas').forEach((c, i) => {
        const g = c.getContext('2d'), n = c.width / 2, r = g.createRadialGradient(n, n, 0, n, n, n), [R, G, B] = css.getPropertyValue(i ? '--acc' : '--glow').trim().match(/\w\w/g).map(h => parseInt(h, 16));
        for (let k = 0; k <= 16; k++) r.addColorStop(k / 16, `rgba(${R},${G},${B},${(i ? .36 : 1) * (1 + Math.cos(Math.PI * k / 16)) / 2})`);
        g.clearRect(0, 0, 2 * n, 2 * n); g.fillStyle = r; g.fillRect(0, 0, 2 * n, 2 * n);
      });
    },
    // The switch in Setup. Kept on the device, because it is about this screen and its battery.
    moving(v) {
      if (v == null) return !still();
      try { v ? localStorage.removeItem('prodmaxx-still') : localStorage.setItem('prodmaxx-still', '1'); } catch {}
      root.toggleAttribute('data-still', !v);
    },
    // Embers for the day card. Always the same ones for the same count, so a redraw never restarts them.
    embers,
    // After each redraw: watch new cards, and celebrate a day that just became full.
    watch(el, score) {
      if (eye) el.querySelectorAll('.card').forEach(c => { if (!eyed.has(c)) { eyed.add(c); eye.observe(c); } });
      const r = score === 100 && last != null && last < 100 && el.querySelector('.ringbox')?.getBoundingClientRect(); last = score;
      if (r && on() && vis(r)) sparks(r.left + r.width / 2, r.top + r.height / 2, 40, 260);
    },
    // Cards slide up out of a blur, one after another.
    enter(root) {
      if (!on()) return;
      let i = 0;
      root.querySelectorAll('.card,.calbar,.head,.month,.grid').forEach(el => {
        if (!vis(el.getBoundingClientRect())) return;
        el.animate([{ opacity: 0, transform: 'translateY(34px) scale(.97)', filter: 'blur(10px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 560, delay: 45 * i++, easing: OUT, fill: 'backwards' });
      });
    },
    // Rows and nodes unfold from above.
    unfold(list, step = 60) {
      if (on()) [...list].forEach((el, i) => el.animate([{ opacity: 0, transform: 'translateY(-26px) scale(.9)', filter: 'blur(6px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 480, delay: step * i, easing: SPRING, fill: 'backwards' }));
    },
    pop(el, big = 1.18) { if (el && on()) el.animate([{ transform: 'scale(.7)' }, { transform: `scale(${big})`, offset: .55 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' }); },
    // One of the four objects answers to progress.
    stir(svg, id) {
      if (!svg || !on() || !vis(svg.getBoundingClientRect())) return;
      const r = svg.getBoundingClientRect(); this.pop(svg, 1.06); sparks(r.left + r.width / 2, r.top + r.height / 2, 14, 80);
      if (id === 'write') svg.querySelector('.leaf').animate([{ transform: 'none', opacity: 1 }, { transform: 'scaleX(.05) skewY(-14deg)', opacity: 1, offset: .5 }, { transform: 'scaleX(-1)', opacity: 1, offset: .96 }, { transform: 'scaleX(-1)', opacity: 0 }], { duration: 760, easing: 'ease-in-out' });
      if (id === 'reel') svg.querySelector('.turn4').animate([{ transform: 'none' }, { transform: 'rotate(2turn)' }], { duration: 1500, easing: OUT });
      if (id === 'water') svg.querySelectorAll('.wv').forEach(w => w.animate([{ translate: '0 0' }, { translate: '0 -7px' }, { translate: '0 4px' }, { translate: '0 0' }], { duration: 1100, easing: 'ease-in-out' }));
      if (id === 'walk') svg.querySelector('.me').animate([{ scale: 1 }, { scale: 1.7 }, { scale: 1 }], { duration: 900, delay: 500, easing: 'ease-in-out' });
    },
    // The four objects fly from the card to the ring, each lights its quarter, then the ring lets go of the light.
    finish(el, from) {
      if (!on()) return;
      const ring = el.querySelector('.fin-ring'), rb = ring.getBoundingClientRect(), cx = rb.left + rb.width / 2, cy = rb.top + rb.height / 2, STEP = 260, FLY = 760;
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 350 });
      const parts = [...el.querySelectorAll('.fin-o')], segs = el.querySelectorAll('.seg4'), end = 250 + STEP * parts.length + FLY;
      parts.forEach((o, i) => {
        const b = o.getBoundingClientRect(), a = from[i], see = a && vis(a), dx = see ? a.left + a.width / 2 - b.left - b.width / 2 : cx - b.left - b.width / 2, dy = see ? a.top + a.height / 2 - b.top - b.height / 2 : innerHeight - b.top, s = see ? a.width / b.width : .4, delay = 250 + STEP * i;
        o.animate([{ transform: `translate(${dx}px,${dy}px) scale(${s})`, opacity: see ? 1 : 0 }, { transform: `translate(${dx * .35}px,${dy * .35 - 60}px) scale(1.25) rotate(${i % 2 ? 9 : -9}deg)`, opacity: 1, offset: .55 }, { transform: 'none', opacity: 1 }], { duration: FLY, delay, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'backwards' }).onfinish = () => { if (el.open) sparks(b.left + b.width / 2, b.top + b.height / 2, 9, 70); };
        segs[i]?.animate([{ strokeDashoffset: 100, opacity: 0 }, { opacity: 1, offset: .05 }, { strokeDashoffset: 0, opacity: 1 }], { duration: 620, delay: delay + FLY - 120, easing: OUT, fill: 'backwards' });
      });
      el.querySelectorAll('.fin-wave').forEach((w, i) => w.animate([{ transform: 'scale(1)', opacity: .9 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 1300, delay: end + 260 + i * 200, easing: OUT }));
      setTimeout(() => { if (el.open) { sparks(cx, cy, 46, Math.max(innerWidth, 620) * .5); try { navigator.vibrate?.([30, 50, 30, 50, 90]); } catch {} } }, end + 260);
      el.querySelector('.fin-n').animate([{ transform: 'scale(.3)', opacity: 0 }, { transform: 'scale(1.18)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], { duration: 640, delay: end + 200, easing: 'ease-out', fill: 'backwards' });
      el.querySelectorAll('.fin-t>*').forEach((t, i) => t.animate([{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }], { duration: 480, delay: end + 480 + i * 110, easing: OUT, fill: 'backwards' }));
    },
    // A ring of light leaves the button that was tapped.
    burst(el) {
      if (!el || !on()) return;
      const r = el.getBoundingClientRect(), s = document.createElement('i'); s.className = 'fx-ring';
      Object.assign(s.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' }); front().append(s);
      s.animate([{ transform: 'translate(-50%,-50%) scale(.5)', opacity: .9 }, { transform: 'translate(-50%,-50%) scale(1.9)', opacity: 0 }], { duration: 520, easing: OUT }).onfinish = () => s.remove();
      sparks(r.left + r.width / 2, r.top + r.height / 2, 12, 64);
    },
    // What was typed lifts off the box, flies to its place, then every repeat lights up in turn.
    fly(from, targets, label, color, heads = []) {
      const t = targets.filter(e => e.getBoundingClientRect().width);
      if (!t.length || !on()) return;
      const a = from, b = t[0].getBoundingClientRect(), g = document.createElement('div');
      const T = 640;
      if (a && b.bottom > 0 && b.top < innerHeight) {
        g.className = 'fx-ghost'; g.textContent = label; g.style.setProperty('--c', color); document.body.append(g);
        const at = (r, o) => ({ left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: Math.max(26, Math.min(r.height, 60)) + 'px', opacity: 1, ...o });
        g.animate([at(a), at(a, { offset: .14 }), at(b, { offset: .94 }), at(b, { opacity: 0 })], { duration: T, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => g.remove();
      }
      t.forEach((el, i) => {
        const d = T * .86 + i * 85;
        el.style.setProperty('--c', color);
        el.animate([{ opacity: 0, transform: 'scale(.92)' }, { opacity: 1, transform: 'none' }], { duration: 220, delay: d, easing: SPRING, fill: 'backwards' });
        el.animate([{ boxShadow: `0 0 0 0 ${color}` }, { boxShadow: `0 0 0 3px ${color},0 0 26px 4px ${color}`, offset: .2 }, { boxShadow: `0 0 0 0 transparent` }], { duration: 1300, delay: d });
        heads[i]?.animate([{ backgroundColor: 'transparent' }, { backgroundColor: `color-mix(in srgb,${color} 45%,transparent)`, offset: .2 }, { backgroundColor: 'transparent' }], { duration: 1300, delay: d });
      });
    },
    drop(svg, fill) {
      if (!svg || !on()) return;
      const d = svg.querySelector('.drop'), w = svg.querySelector('.sway');
      d?.animate([{ opacity: 0, transform: 'translateY(-30px) scale(.6)' }, { opacity: 1, transform: 'translateY(-14px) scale(1)', offset: .25 }, { opacity: 1, transform: `translateY(${fill}px) scale(1,1.25)`, offset: .9 }, { opacity: 0, transform: `translateY(${fill}px) scale(1.8,.3)` }], { duration: 420, easing: 'ease-in' });
      w?.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-26px)' }, { transform: 'translateX(20px)' }, { transform: 'translateX(-10px)' }, { transform: 'translateX(0)' }], { duration: 1500, delay: 260, easing: 'ease-in-out' });
    },
    // Numbers roll to their new value.
    count(root) {
      root.querySelectorAll('[data-n]').forEach(el => {
        const to = +el.dataset.n, was = seen.get(el); seen.set(el, to);
        const from = was ?? 0;
        if (from === to || !on() || isNaN(to)) return;
        const t0 = performance.now(), D = was == null ? 700 : 380, txt = el.textContent;
        const step = t => {
          if (seen.get(el) !== to || !el.isConnected) return;
          const p = Math.min(1, (t - t0) / D), v = from + (to - from) * (1 - (1 - p) ** 3);
          el.textContent = p < 1 ? Math.round(v).toLocaleString() : txt;
          if (p < 1) requestAnimationFrame(step);
        };
        step(t0);
      });
    },
    // The new colors open as a circle from where the finger was.
    reveal(x, y, change) {
      if (!document.startViewTransition || !on()) return change();
      const v = document.startViewTransition(change);
      v.ready.then(() => {
        const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
        document.documentElement.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] }, { duration: 620, easing: 'cubic-bezier(.5,0,.2,1)', pseudoElement: '::view-transition-new(root)' });
      }).catch(() => {});
    },
    // A map idea grows into the page it opens, and shrinks back.
    zoom(el, from) {
      if (!el || !from || !on()) return;
      const b = el.getBoundingClientRect(), s = from.width / b.width;
      el.animate([{ transform: `translate(${from.left + from.width / 2 - b.left - b.width / 2}px,${from.top + from.height / 2 - b.top - b.height / 2}px) scale(${s})`, filter: 'blur(5px)' }, { transform: 'none', filter: 'blur(0)' }], { duration: 520, easing: OUT });
    },
  };
})();
