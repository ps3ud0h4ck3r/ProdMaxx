// Covers for goals and the book: a picture of the person's own, or a drawn place with a road that lights up as they get there.
// A photo is one item, pic-<id of the goal or book>: {k:'pic', d: a small JPEG as text}. It is made small on the device before it is saved.
const Cover = (() => {
  const W = 600, H = 300, n1 = v => +v.toFixed(1);
  // The same goal always gets the same hills.
  const dice = text => { let h = 2166136261; for (const c of String(text)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ h >>> 15, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); return ((h ^= h >>> 16) >>> 0) / 4294967296; }; };
  const ridge = (rnd, y, high, n) => { const p = [[-10, y]]; for (let i = 0; i <= n; i++) p.push([n1(i / n * W + (rnd() - .5) * 30), n1(y - (i % 2 ? .55 + rnd() * .45 : rnd() * .35) * high)]); return p; };
  const shape = p => `M${p.map(q => q.join(' ')).join('L')}L${W + 10} ${H + 10}H-10z`;
  // Each peak has a lit side and a dark side.
  const shade = p => p.slice(2, -1).map((q, i) => { const a = p[i + 1], b = p[i + 3]; return q[1] < a[1] && b && q[1] < b[1] ? `M${q.join(' ')}L${b.join(' ')}L${n1((q[0] + b[0]) / 2 - 6)} ${n1(b[1] + 34)}L${n1(q[0] - 7)} ${n1(q[1] + (b[1] - q[1]) * .6)}z` : ''; }).join('');
  const ROAD = 'M492 224C430 206 248 214 252 197S388 184 380 172 280 168 288 158 326 153 320 146';

  // pct is 0 to 100, steps is how many stops the road has.
  function art(id, pct, { steps = 0, book = false } = {}) {
    const r = dice(id), u = String(id).replace(/[^\w-]/g, ''), far = ridge(r, 176, 84, 10), mid = ridge(r, 196, 62, 8), f = Math.max(0, Math.min(100, pct)), sun = 128 - f * .5;
    const stars = Array.from({ length: 26 }, () => `<circle cx="${n1(r() * W)}" cy="${n1(r() * 120)}" r="${n1(.5 + r() * .9)}"/>`).join('');
    return `<svg class="cv-art" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <radialGradient id="cv-g${u}">${[[0, .95], [.1, .8], [.22, .58], [.36, .36], [.52, .18], [.7, .07], [.86, .015], [1, 0]].map(([o, a]) => `<stop offset="${o}" stop-color="var(--acc)" stop-opacity="${a}"/>`).join('')}</radialGradient>
      <linearGradient id="cv-m${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--r3)"/><stop offset="1" stop-color="var(--r1)"/></linearGradient><linearGradient id="cv-n${u}" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--r2)"/><stop offset=".55" stop-color="var(--r0)"/></linearGradient></defs>
      <rect width="${W}" height="${H}" fill="var(--sky)"/><g class="cv-stars">${stars}</g>
      <g class="cv-sun" style="transform:translate(320px,${n1(sun)}px)"><circle r="250" fill="url(#cv-g${u})"/>${book ? '' : '<circle r="30" fill="var(--lamp)"/>'}</g>
      <path d="${shape(far)}" fill="url(#cv-m${u})"/><path d="${shade(far)}" fill="var(--r1)" opacity=".55"/><path d="${shape(mid)}" fill="var(--r1)"/><path d="${shade(mid)}" fill="var(--r0)" opacity=".5"/>
      <path d="M-10 214C70 194 150 196 220 180S286 142 320 142 400 178 470 184 560 200 610 212V310H-10z" fill="url(#cv-n${u})"/>
      <path class="cv-road" d="${ROAD}"/><path class="cv-lit" pathLength="100" d="${ROAD}" style="stroke-dashoffset:${n1(100 - f)};opacity:${f ? 1 : 0}"/>
      ${Array.from({ length: Math.min(12, steps) }, (_, i) => { const at = (i + 1) / steps * 100; return `<circle class="cv-stop ${f >= at - .01 ? 'y' : ''}" r="${n1(5.5 - at * .022)}" style="offset-path:path('${ROAD}');offset-distance:${n1(at)}%"/>`; }).join('')}
      ${book ? `<g transform="translate(320 126)"><path class="cv-beam" d="M-34-4-86-130H86L34-4z"/><path d="M0 12-44 3q-4-1-4 3v9q0 3 4 3.500L0 26l44-7.500q4-.5 4-3.500V6q0-4-4-3z" fill="var(--acc)"/><path d="M0 6C-12-4-28-6-42-2V16C-28 12-12 14 0 21z" fill="var(--lamp)"/><path d="M0 6C12-4 28-6 42-2V16C28 12 12 14 0 21z" fill="var(--lamp2)"/><path d="M-36 4q16-4 30 4M-36 9q16-4 30 4M36 4q-16-4-30 4M36 9q-16-4-30 4" class="cv-words"/></g>`
        : `<g transform="translate(320 142)"><path d="M0 4V-34" class="cv-pole"/><path class="cv-flag ${f >= 100 ? 'y' : ''}" d="M1-34q9-5 16 0t13 0v13q-6 5-13 1t-16 0z"/></g>`}</svg>`;
  }
  const pic = (Store, id) => { const d = Store.get('pic-' + id)?.d; return typeof d === 'string' && /^data:image\/(jpeg|webp);base64,[\w+/=]+$/.test(d) ? d : null; };

  // The picture with its words on top. What is under the words fades into the card, so they stay easy to read.
  function view({ Store, esc, ic, A }, { id, title, over, pct, steps, book, fixed, tools = '' }) {
    const own = pic(Store, id), p = Math.floor(pct);
    return `<div class="cv ${own ? 'own' : ''}">${own ? `<img src="${own}" alt="">` : art(id, pct, { steps, book })}<div class="cv-in"><div class="row cv-top">${over || ''}<span class="grow"></span>${fixed ? '' : `<button class="ib sm" aria-label="Change the picture" title="Change the picture" ${A('cover', id)}>${ic('photo')}</button>`}${tools}</div><div class="row cv-low"><h3 class="grow">${esc(title)}</h3><svg class="cv-ring" viewBox="0 0 64 64" role="img" aria-label="${p} percent"><circle cx="32" cy="32" r="27"/><circle class="arc" cx="32" cy="32" r="27" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${100 - Math.min(100, p)}" ${p ? '' : 'opacity="0"'} transform="rotate(-90 32 32)"/><text x="32" y="38">${p}%</text></svg></div></div></div>`;
  }

  // Shrinks a picked photo until it is small enough to keep with everything else.
  async function shrink(file, max = 260000) {
    const img = await createImageBitmap(file), c = document.createElement('canvas'), g = c.getContext('2d');
    for (let side = 1280, q = .82; ; side *= .8, q = Math.max(.6, q - .06)) {
      const s = Math.min(1, side / Math.max(img.width, img.height)); c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
      const d = c.toDataURL('image/jpeg', q); if (d.length <= max || side < 300) { img.close(); return d; }
    }
  }
  function form({ Store, form, act, toast }, id) {
    const has = !!Store.get('pic-' + id);
    form('The picture', `<label class="f">A photo from this device<input id="f-pic" name="pic" type="file" accept="image/*" required></label><p class="mute">Pick the place, the finish line or the face that makes you want it. Wide photos fit best. A small copy is kept in your own database.</p>${has ? '<p class="mute">Delete brings back the drawing.</p>' : ''}`, async f => {
      const file = f.get('pic'); if (!file?.size) return;
      let d; try { d = await shrink(file); } catch { return toast('This browser can’t open that picture. Try a JPEG or a screenshot of it.'); }
      act('Picture changed', () => Store.set('pic-' + id, { k: 'pic', at: Date.now(), d }));
    }, has && (() => act('Picture removed', () => Store.del('pic-' + id))));
  }
  return { view, form, art };
})();
