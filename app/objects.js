// The four objects on the Daily 4 card: a book that gets written, a route that lights up, a glass that fills and a film reel that spins.
// Each takes how far the day is (0 to 1) and returns one drawing, so a redraw only moves what changed. Colors and loops are in four.css.
const Objects = (() => {
  const W = 160, H = 120, n1 = v => +v.toFixed(1), clamp = v => Math.max(0, Math.min(1, v || 0));
  const svg = (id, cls, body) => `<svg class="obj o-${id} ${cls}" viewBox="0 0 ${W} ${H}" aria-hidden="true">${body}</svg>`;
  const grad = (id, stops, at = 'x1="0" y1="0" x2="0" y2="1"') => `<linearGradient id="${id}" ${at}>${stops.map(([o, c, a]) => `<stop offset="${o}" stop-color="${c}"${a == null ? '' : ` stop-opacity="${a}"`}/>`).join('')}</linearGradient>`;
  const point = ([a, b, c, d], t) => { const u = 1 - t; return a * u ** 3 + 3 * b * u * u * t + 3 * c * u * t * t + d * t ** 3; };

  /* The lines are today's target. The stack under the pages is the whole book so far. */
  const ROWS = 6;
  const rows = Array.from({ length: ROWS * 2 }, (_, i) => { const y = 10.5 * (i % ROWS) + 3; return i < ROWS ? { x: [25, 40, 60, 73], y: [y + 22.5, y + 19, y + 20.5, y + 27] } : { x: [87, 100, 120, 135], y: [y + 27, y + 20.5, y + 19, y + 22.5] }; });
  const LEFT = 'M80 31C64 18 38 16 17 22V93C38 87 64 90 80 102z', RIGHT = 'M80 31C96 18 122 16 143 22V93C122 87 96 90 80 102z';
  function book(fr, total = 0, u = '') {
    const at = clamp(fr) * rows.length, i = Math.min(rows.length - 1, Math.floor(at)), t = fr >= 1 ? 1 : at - i, stack = 1 + Math.round(clamp(total) * 5);
    const line = (r, j) => { const d = `M${r.x[0]} ${n1(r.y[0])}C${[1, 2, 3].map(q => `${r.x[q]} ${n1(r.y[q])}`).join(' ')}`; return `<path class="rule" d="${d}"/><path class="ink" pathLength="100" d="${d}" style="stroke-dashoffset:${n1(100 * (1 - clamp(at - j)))}"/>`; };
    return svg('write', fr >= 1 ? 'full' : fr > 0 ? 'on' : '', `<defs>${grad('ob-l' + u, [[0, 'var(--pg)'], [.62, 'var(--pg)'], [1, 'var(--pg3)']], 'x1="0" x2="1"')}${grad('ob-r' + u, [[0, 'var(--pg3)'], [.3, 'var(--pg)'], [1, 'var(--pg)']], 'x1="0" x2="1"')}${grad('ob-c' + u, [[0, 'var(--o2)'], [1, 'var(--o3)']])}</defs>
      <path d="M80 40 15 25q-7-1-7 6v69q0 7 7 6.500L80 113l65-6.500q7 .5 7-6.500V31q0-7-7-6z" fill="url(#ob-c${u})"/><path d="M80 41 15 26.500q-5.500-1-5.500 4.500" class="shine"/>
      ${Array.from({ length: 6 }, (_, q) => 5 - q).map(q => `<g class="leafs ${q < stack ? '' : 'none'}" style="transform:translateY(${n1(q * 1.5)}px)"><path d="${LEFT}"/><path d="${RIGHT}"/></g>`).join('')}
      <path d="${LEFT}" fill="url(#ob-l${u})"/><path d="${RIGHT}" fill="url(#ob-r${u})"/>${rows.map(line).join('')}
      <path class="leaf" d="${RIGHT}" fill="url(#ob-r${u})"/><path d="M80 31v71" class="fold"/>
      <g class="pen" style="transform:translate(${n1(point(rows[i].x, t))}px,${n1(point(rows[i].y, t))}px)"><g class="nib"><path d="m0 0 3-9 21-25q4-4 8-1t1 8L11-4z" fill="var(--o2)"/><path d="m0 0 3-9 8 5z" fill="var(--ink2)"/><path d="m8-12 17-20" class="shine"/></g></g>`);
  }

  /* A hill to walk up. Each peg is a kilometre, and the flag goes up at the top. */
  const WAY = 'M30 90C58 106 104 104 112 91S66 84 56 74 104 70 106 61 74 56 76 47 90 40 89 29';
  function route(fr, km = 5, u = '') {
    const f = clamp(fr), pegs = Math.min(12, Math.max(1, Math.round(km)));
    return svg('walk', f >= 1 ? 'full' : f > 0 ? 'on' : '', `<defs>${grad('or-t' + u, [[0, 'var(--g1)'], [1, 'var(--g2)']])}${grad('or-a' + u, [[0, 'var(--g0)'], [1, 'var(--g2)']])}${grad('or-b' + u, [[0, 'var(--g2)'], [1, 'var(--g3)']])}</defs>
      <path d="M10 78v9q0 3 4 5l60 25q6 2.500 12 0l60-25q4-2 4-5v-9z" fill="var(--g4)"/><path d="M74 51.500q6-2.500 12 0l60 22.500q8 3.500 0 7l-60 25q-6 2.500-12 0L14 81q-8-3.500 0-7z" fill="url(#or-t${u})"/><path d="M12.500 79.500 74 106q6 2.500 12 0l61.500-26.500" class="shine"/>
      <path d="M89 27 71 41l-8 3-17 21-15 9q26 13 52 15z" fill="url(#or-a${u})"/><path d="m89 27 14 15 6 2 12 17 12 10q-22 16-50 18z" fill="url(#or-b${u})"/><path d="m89 27-9 7 5 3 4-3 5 4 2-3z" fill="var(--pg)" opacity=".8"/>
      ${[[22, 76, 1], [126, 88, 1.15], [137, 79, .85], [44, 87, .8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="m0-20 7 17q-7 4-14 0z" fill="var(--g0)"/><path d="m0-20 7 17Q4-1 0-1z" fill="var(--g3)"/></g>`).join('')}
      <path class="way" d="${WAY}"/><path class="lit4" pathLength="100" d="${WAY}" style="stroke-dashoffset:${n1(100 * (1 - f))}"/>
      ${Array.from({ length: pegs - 1 }, (_, i) => { const at = (i + 1) / pegs; return `<circle class="peg ${f >= at ? 'y' : ''}" r="2.300" style="offset-path:path('${WAY}');offset-distance:${n1(at * 100)}%"/>`; }).join('')}
      <g class="mast"><path d="M89 29V5" stroke="color-mix(in srgb,var(--ink) 72%,var(--g2))" stroke-width="2" stroke-linecap="round"/><g class="flag"><path d="M90 6q8-4 14 0t12-1v11q-6 4-12 1t-14 0z" fill="var(--o2)"/></g></g>
      <g class="me" style="offset-path:path('${WAY}');offset-distance:${n1(f * 100)}%"><circle class="halo" r="9"/><circle r="5" fill="var(--o2)" stroke="#fff" stroke-width="2"/></g>`);
  }

  const WAVES = 'M-40 4q13-7 26 0' + 't26 0'.repeat(7) + 'V110H-40z', CUP = 'M45 14h70l-7 90q-1 8-9 8H61q-8 0-9-8z';
  function glass(fr, u = '') {
    const f = clamp(fr);
    return svg('water', f >= 1 ? 'full' : f > 0 ? 'on' : '', `<defs>${grad('og-w' + u, [[0, 'var(--o1)'], [1, 'var(--o2)']])}${grad('og-s' + u, [[0, '#fff', .5], [.16, '#fff', .08], [.8, '#fff', .03], [1, '#fff', .32]], 'x1="0" x2="1"')}<clipPath id="og-c${u}"><path d="M48.500 17h63l-6.500 85q-.6 5-6 5H61q-5.400 0-6-5z"/></clipPath></defs>
      <ellipse class="pool" cx="80" cy="112" rx="46" ry="6"/><path d="${CUP}" class="cup"/>
      <g clip-path="url(#og-c${u})"><g class="level" style="transform:translateY(${n1(108 - f * 86)}px)"><path class="wv far" d="${WAVES}" fill="var(--o1)" opacity=".5"/><path class="wv" d="${WAVES}" fill="url(#og-w${u})"/>${f ? '<circle class="bub" cx="68" cy="70" r="2"/><circle class="bub" cx="82" cy="78" r="1.500"/><circle class="bub" cx="94" cy="66" r="2.400"/>' : ''}</g></g>
      <path d="${CUP}" fill="url(#og-s${u})"/><path d="M56 104q24 6 48 0l-.5 2q-1 4-5 4H61.500q-4 0-5-4z" fill="#fff" opacity=".28"/><path d="m53 24 5 66" stroke="#fff" stroke-width="3.500" stroke-linecap="round" opacity=".55"/><ellipse cx="80" cy="14" rx="35" ry="4.500" class="rim"/>`);
  }

  /* Film winds on with each step: script, shoot, edit, post. The four frames say which are done. */
  const HOLES = Array.from({ length: 5 }, (_, i) => { const a = (i * 72 - 90) * Math.PI / 180; return [n1(64 + Math.cos(a) * 25), n1(54 + Math.sin(a) * 25)]; });
  function reel(steps, u = '') {
    const s = Math.max(0, Math.min(4, steps));
    return svg('reel', s >= 4 ? 'full' : s ? 'on' : '', `<defs>${grad('of-d' + u, [[0, 'var(--o1)'], [.5, 'var(--o2)'], [1, 'var(--o3)']], 'x1="0" y1="0" x2="1" y2="1"')}<mask id="of-m${u}"><rect width="160" height="120" fill="#fff"/>${HOLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.500" fill="#000"/>`).join('')}</mask></defs>
      <path d="M64 95h86q6 0 6 6v9q0 4-5 4H70Q30 112 20 78z" fill="var(--film)" stroke="var(--edge)"/>${Array.from({ length: 4 }, (_, i) => `<rect class="fr ${i < s ? 'y' : ''}" x="${n1(70 + i * 21.500)}" y="99" width="17.500" height="11" rx="2"/>`).join('')}
      <circle cx="68" cy="57" r="44" fill="var(--o3)"/><circle cx="66" cy="55.500" r="40" fill="var(--film)"/><circle class="wound" cx="64" cy="54" r="37" style="transform:scale(${n1(.38 + s * .155)})"/>
      <g class="turn4"><g mask="url(#of-m${u})"><circle cx="64" cy="54" r="44" fill="url(#of-d${u})"/><circle cx="64" cy="54" r="41.500" class="shine"/></g>${HOLES.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="10.500" class="hole"/>`).join('')}<circle cx="64" cy="54" r="8" fill="var(--pg)"/><path d="M64 48.500v11M58.500 54h11" stroke="var(--o3)" stroke-width="2.500" stroke-linecap="round"/></g>`);
  }
  return { book, route, glass, reel };
})();
