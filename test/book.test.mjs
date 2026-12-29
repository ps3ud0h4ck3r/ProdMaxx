// The daily writing target has to add up to the whole book, whatever happens on the way.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync('app/logic.js', 'utf8') + readFileSync('app/book.js', 'utf8') + ';module.exports.addDays=addDays')(m);
const { bookStand: stand, bookFinish: finish, addDays } = m.exports;
const book = o => ({ goal: 50000, have: 0, unit: 'words', from: '2027-01-01', due: '2027-03-31', rev: 0, days: [], ...o });
const at = (b, w, k) => stand(b, w, k, k);

test('the first day splits the book over all 90 days', () => {
  const s = at(book(), {}, '2027-01-01');
  assert.equal(s.days, 90); assert.equal(s.target, 560); assert.equal(s.state, 'on');
});
test('writing today does not move today’s target', () => assert.equal(at(book(), { '2027-01-01': 400 }, '2027-01-01').target, 560));
test('missed days raise the target, and extra words lower it', () => {
  const s = at(book(), {}, '2027-01-11');
  assert.equal(s.target, 630); assert.equal(Math.round(s.lead), -10);
  const a = at(book(), { '2027-01-01': 10000 }, '2027-01-02');
  assert.equal(a.target, 450); assert.ok(a.lead > 16);
});
test('hitting every target finishes the book by the date, with days off and missed days', () => {
  for (const b of [book(), book({ days: [1, 2, 3, 4, 5], rev: 14, have: 7300 }), book({ goal: 301, unit: 'pages' })]) {
    const w = {}; let k = b.from;
    for (let i = 0; i < 90; i++, k = addDays(k, 1)) if (i % 9 !== 4) { const s = at(b, w, k); if (s.target) w[k] = s.target; }
    const s = at(b, w, addDays(b.due, -b.rev)); assert.equal(s.total, b.goal); assert.equal(s.state, 'written');
  }
});
test('days for revising end the draft earlier', () => {
  const s = at(book({ rev: 10 }), {}, '2027-01-01'); assert.equal(s.end, '2027-03-21'); assert.equal(s.days, 80);
  assert.equal(at(book({ rev: 10 }), {}, '2027-03-25').state, 'late');
});
test('before the start, on a day off and on a later day', () => {
  assert.equal(at(book(), {}, '2026-12-30').state, 'soon');
  assert.equal(at(book({ days: [1] }), {}, '2027-01-01').state, 'off');
  assert.equal(stand(book(), { '2027-01-01': 5000 }, '2027-01-05', '2027-01-01').target, 510);
});
test('words written before the start date count', () => assert.equal(at(book(), { '2026-12-30': 5000 }, '2027-01-01').target, 500));
test('the finish date follows the recent pace', () => {
  assert.equal(finish(book(), { '2027-01-01': 500 }, '2027-01-02'), null);
  const w = {}; for (let i = 0; i < 10; i++) w[addDays('2027-01-01', i)] = 1000;
  assert.equal(finish(book(), w, '2027-01-11'), '2027-02-19');
});
