// What the reel plan says about today, the bank and the run of days.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync('app/logic.js', 'utf8') + readFileSync('app/reels.js', 'utf8'))(m);
const { ReelPlan } = m.exports;
let n = 0;
const reel = (st, p) => ({ id: 'r' + ++n, t: 'Reel ' + n, at: n, mv: n, st, done: null, ...p });
const posted = (...days) => days.map(d => reel(3, { done: d }));
const plan = (reels, today, more) => ReelPlan.of(reels, { today, from: '2027-01-01', bank: 3, ...more });

test('finished reels cover the days from today on', () => {
  const p = plan([reel(3), reel(3)], '2027-01-05');
  assert.deepEqual(Object.keys(p.slots), ['2027-01-05', '2027-01-06']);
  assert.equal(p.until, '2027-01-06'); assert.equal(p.low, true);
});
test('once today is posted, the bank starts tomorrow', () => {
  const p = plan([...posted('2027-01-05'), reel(3)], '2027-01-05');
  assert.equal(p.until, '2027-01-06');
  assert.equal(plan(posted('2027-01-05'), '2027-01-05').until, '2027-01-05');
  assert.equal(plan([], '2027-01-05').until, null);
});
test('reels finished before the first day wait for it', () => {
  assert.deepEqual(Object.keys(plan([reel(3), reel(3)], '2026-12-30').slots), ['2027-01-01', '2027-01-02']);
});
test('the bank keeps the chosen order, and the reel closest to done comes next', () => {
  const a = reel(3, { o: 5 }), b = reel(3, { o: 2 }), idea = reel(0), shot = reel(2);
  const p = plan([a, b, idea, shot], '2027-01-05');
  assert.equal(p.ready[0], b); assert.equal(p.near, shot);
});
test('a run survives an unfinished today and a light day, but not a missed one', () => {
  const run = (days, today, light) => plan(posted(...days), today, { light: k => k === light }).streak;
  assert.equal(run(['2027-01-01', '2027-01-02', '2027-01-03'], '2027-01-04'), 3);
  assert.equal(run(['2027-01-01', '2027-01-02', '2027-01-04'], '2027-01-04'), 1);
  assert.equal(run(['2027-01-01', '2027-01-02', '2027-01-04'], '2027-01-04', '2027-01-03'), 3);
  assert.equal(run(['2027-01-02', '2027-01-02'], '2027-01-02'), 1);
  assert.equal(run([], '2027-01-04'), 0);
});
test('days kept count from the first day, and today only once it has a reel', () => {
  const kept = (days, today) => ReelPlan.kept(plan(posted(...days), today).posted, today, '2027-01-01');
  assert.deepEqual(kept(['2026-12-31', '2027-01-01'], '2027-01-03'), [1, 2]);
  assert.deepEqual(kept(['2027-01-01', '2027-01-03'], '2027-01-03'), [2, 3]);
  assert.deepEqual(kept([], '2026-12-31'), [0, 0]);
});
test('only web links are kept', () => {
  assert.equal(ReelPlan.link('instagram.com/reel/abc'), 'https://instagram.com/reel/abc');
  assert.equal(ReelPlan.link('https://youtube.com/shorts/x'), 'https://youtube.com/shorts/x');
  for (const v of ['javascript:alert(1)', 'data:text/html,x', 'nonsense', '']) assert.equal(ReelPlan.link(v), '');
});
