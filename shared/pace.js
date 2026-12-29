// Water: how much, by when. The page, the notification button and the Worker all use this one file.
// Lines start with "export" for the Worker; src/files.js takes that word off for the browser.
export const POUR = { waterL: 3, ml: 250, bottle: 500, up: '07:00', down: '23:00' };
const clock = (v, or) => { const [h, m] = (/^([01]\d|2[0-3]):[0-5]\d$/.test(v) ? v : or).split(':'); return h * 60 + +m; };
const num = (v, or) => v > 0 ? +v : or;

// One entry per drink, {ml, at: minute of the day or null}. Separate entries let two devices add drinks at the same moment.
export const drinksOf = d => Object.entries(d?.drinks || {}).filter(([, x]) => x?.ml > 0).map(([id, x]) => ({ ...x, id })).sort((a, b) => (a.at ?? -1) - (b.at ?? -1));
// "water" is the count of glasses that days before 2027 were kept in.
export const drunk = (d, s) => Math.round((d?.water || 0) * num(s?.ml, POUR.ml) + drinksOf(d).reduce((a, x) => a + x.ml, 0));

// Moving costs roughly half a litre an hour. The daily goal already covers a 5 km walk, so only more than that adds water.
export function extra(d) {
  const walk = Math.max(0, kmOf(d) - 5) * 100, other = (d?.moves || []).filter(m => m.t !== 'Walk').reduce((a, m) => a + (+m.m || 0), 0) * 8;
  return { ml: Math.min(1000, Math.round((walk + other) / 50) * 50), why: walk && other ? 'your walk and workout' : walk ? 'your long walk' : 'your workout' };
}
const kmOf = d => +d?.km || 0;
export const goalOf = (d, s) => Math.round(num(s?.waterL, POUR.waterL) * 1000) + extra(d).ml;

// Drinking runs from waking up until an hour and a half before bed, so the night stays quiet.
export function hoursOf(d, s) {
  const from = clock(d?.wake || s?.up, POUR.up), bed = clock(s?.down, POUR.down);
  const to = Math.min(1435, (bed <= from ? bed + 1440 : bed) - 90);
  return { from: Math.min(from, to - 120), to };
}

export function pace(d, s, now) {
  const goal = goalOf(d, s), ml = drunk(d, s), { from, to } = hoursOf(d, s), glass = num(s?.ml, POUR.ml);
  const want = Math.round(goal * Math.min(1, Math.max(0, (now - from) / (to - from)))), behind = want - ml, left = Math.max(0, goal - ml);
  const state = !left ? 'done' : now < from ? 'early' : behind >= glass ? 'behind' : now >= to ? 'late' : 'fine';
  return {
    goal, ml, want, behind, left, state, from, to,
    // The minute by which the next glass keeps the pace.
    next: Math.min(to, Math.ceil((from + (ml + glass) / goal * (to - from)) / 5) * 5),
    // One sitting never asks for more than half a litre, and the rest is spread out.
    sip: Math.min(500, left, Math.max(glass, Math.ceil(behind / 50) * 50)),
    // More than about 800 ml an hour is more than a body can pass, so a day too far behind gets a smaller aim.
    reach: Math.min(goal, ml + Math.floor(Math.max(0, to - now) / 60 * 800 / 50) * 50),
  };
}

// Which part of the day keeps falling short, from the days given. Null until five of them have timed drinks.
export function drySpell(days, s) {
  const parts = [['Mornings', 0, 720], ['Afternoons', 720, 1020], ['Evenings', 1020, 1440]], sum = [0, 0, 0], due = [0, 0, 0]; let n = 0;
  for (const d of days) {
    const l = drinksOf(d).filter(x => x.at != null); if (l.length < 3) continue; n++;
    const { from, to } = hoursOf(d, s), goal = goalOf(d, s);
    parts.forEach(([, a, b], i) => { due[i] += goal * Math.max(0, Math.min(b, to) - Math.max(a, from)) / (to - from); sum[i] += l.filter(x => x.at >= a && x.at < b).reduce((q, x) => q + x.ml, 0); });
  }
  if (n < 5) return null;
  const short = parts.map(([name], i) => ({ name, ml: Math.round((due[i] - sum[i]) / n / 50) * 50 })).sort((a, b) => b.ml - a.ml)[0];
  return short.ml >= 200 ? short : null;
}
export const litres = ml => String(+(ml / 1000).toFixed(2));
