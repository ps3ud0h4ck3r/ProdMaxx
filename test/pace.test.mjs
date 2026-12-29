// How the water pace and its nudges behave over a day.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { drunk, drySpell, extra, goalOf, hoursOf, pace } from '../shared/pace.js';
import { water } from '../src/nudges/water.js';
const at = (h, m = 0) => h * 60 + m, had = (...l) => ({ drinks: Object.fromEntries(l.map(([t, ml], i) => ['w' + i, { at: t, ml }])) });

test('three litres are spread from waking up until an hour and a half before bed', () => {
  assert.deepEqual(hoursOf({}, {}), { from: 420, to: 1290 });
  assert.equal(pace({}, {}, at(6)).state, 'early');
  assert.equal(pace({}, {}, at(14, 15)).want, 1500);
  assert.equal(pace({}, {}, at(23)).want, 3000);
  assert.deepEqual(hoursOf({ wake: '09:30' }, { down: '01:00' }), { from: 570, to: 1410 });
  assert.deepEqual(hoursOf({ wake: 'x' }, { up: '', down: '99:00' }), { from: 420, to: 1290 });
  const odd = hoursOf({ wake: '23:50' }, {}); assert.ok(odd.from < odd.to);
});
test('old days counted in glasses still add up, and a removed drink does not', () => {
  assert.equal(drunk({ water: 3, drinks: { a: { ml: 500, at: 60 }, b: null } }, { ml: 250 }), 1250);
  assert.equal(drunk(undefined, undefined), 0);
});
test('only moving beyond the daily 5 km raises the goal, and never by more than a litre', () => {
  assert.equal(goalOf({ km: 5, moves: [{ t: 'Walk', m: 60 }] }, {}), 3000);
  assert.deepEqual(extra({ km: 9 }), { ml: 400, why: 'your long walk' });
  assert.equal(extra({ moves: [{ t: 'Gym', m: 60 }] }).ml, 500);
  assert.equal(goalOf({ km: 60 }, { waterL: 3 }), 4000);
});
test('falling behind asks for a safe amount, never a whole litre at once', () => {
  const p = pace(had([at(8), 250]), {}, at(16));
  assert.equal(p.state, 'behind'); assert.equal(p.sip, 500); assert.equal(p.reach, 3000);
  const late = pace({}, {}, at(20)); assert.equal(late.reach, 1200);
  assert.equal(pace(had([at(8), 3000]), {}, at(12)).state, 'done');
  assert.equal(pace(had([at(10), 2900]), {}, at(20)).state, 'fine');
});

const due = (now, d, sent = [], settings = {}, metres = 0) => water.due({ date: '2027-01-01', now, settings, sent, get: async () => d, rows: async () => [{ m: metres }] });
test('a nudge comes only when behind, and not right after a drink', async () => {
  assert.equal(await due(at(7, 30), null), null);
  assert.equal(await due(at(12), had([at(9), 1500])), null);
  assert.equal(await due(at(14), had([at(13, 30), 250])), null);
  assert.equal(await due(at(22), null), null);
  const n = await due(at(14), had([at(9), 250]));
  assert.equal(n.title, 'Time for 500 ml of water');
  assert.deepEqual(n.actions.map(a => a.title), ['Drank 250 ml', 'Drank 500 ml']);
  assert.equal(n.actions[0].ops[0].id, 'day-2027-01-01');
  assert.ok(await due(at(14), had([at(9), 1000], [at(13), 600]), [], {}, 20000), 'a very long walk moves the pace up');
});
test('nudges ease off when ignored and stop at six', async () => {
  const d = had([at(8), 250]);
  assert.equal(await due(at(12), d, [at(11)]), null);
  assert.ok(await due(at(12, 15), d, [at(11)]));
  assert.equal(await due(at(13, 40), d, [at(11), at(12, 15)]), null);
  assert.ok(await due(at(14, 45), d, [at(11), at(12, 15)]));
  assert.equal(await due(at(20), d, [1, 2, 3, 4, 5, 6]), null);
});
test('the dry spell needs five days of drinks before it says anything', () => {
  const day = had([at(8), 1100], [at(11), 600], [at(18), 1000]);
  assert.equal(drySpell(Array(4).fill(day), {}), null);
  assert.equal(drySpell(Array(5).fill(day), {}).name, 'Afternoons');
});
