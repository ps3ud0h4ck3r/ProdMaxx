// The Daily 4: write, walk, water, reel. When a day counts, and how long a run of days is. The page, the Worker and the tests use this file.
// Lines start with "export" for the Worker; src/files.js takes that word off for the browser.
export const FOUR = { from: '2027-01-01', write: { min: 100 }, walk: { min: 1 }, water: { min: 1 } };
export const FOUR_IDS = ['write', 'walk', 'water', 'reel'];

// The plan for one of the four: when, after what, and the small version for a hard day. Pages are bigger than words.
export function fourPlan(s, id, unit) {
  const p = { ...FOUR[id], ...s?.four?.[id] };
  if (id === 'write' && unit === 'pages' && !(s?.four?.write?.min > 0)) p.min = 1;
  return p;
}
// 2 is done, 1 is the small version, 0 is open, null is not asked for that day.
export const fourMark = (part, min) => !part?.[1] ? null : part[0] >= part[1] ? 2 : part[0] > 0 && part[0] >= Math.min(min, part[1]) ? 1 : 0;
export const fourKept = marks => { const l = marks.filter(m => m != null); return l.length > 0 && l.every(m => m > 0); };

/* Days in a row that counted. One missed day in any seven is forgiven, so a single bad day never starts the count over.
   Two in a row do. Light days neither add nor break. Today still has time.
   kept(k) and light(k) answer for one day, before(k, n) gives the day n days earlier. */
export function fourRun({ kept, light, before, today, from }) {
  let n = 0, gap = null, i = 0, slip = null, k = today;
  if (!kept(k)) { k = before(k, 1); i = 1; }
  for (; k >= from && i < 1500; k = before(k, 1), i++) {
    if (kept(k)) { n++; continue; }
    if (light(k)) continue;
    if (gap != null && i - gap < 7) break;
    gap = i; slip ??= i;
  }
  return { n, slipped: n > 0 && slip === 1, spare: slip == null || slip > 6 };
}
