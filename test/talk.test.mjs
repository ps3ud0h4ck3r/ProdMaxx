// Cutting speech into pieces must never lose any of it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const m = { exports: {} };
new Function('module', readFileSync('app/talk.js', 'utf8'))(m);
const { Cutter } = m.exports;
let n = 0;
const part = loud => Int16Array.from({ length: 1600 }, (_, i) => Math.sin(i / 5) * loud * 32767 + (n = (n + 1) % 7));
const feed = parts => { const c = new Cutter(), out = parts.map(p => c.push(p)).filter(Boolean), r = c.rest(); return r ? [...out, r] : out; };
const many = (count, loud) => Array.from({ length: count }, () => part(loud));

test('silence sends nothing', () => assert.equal(feed(many(300, .0005)).length, 0));
test('a pause ends a piece once there is enough in it', () => {
  const got = feed([...many(60, .2), ...many(10, .001), ...many(40, .2)]);
  assert.deepEqual(got.map(g => g.length / 1600), [67, 43]);
});
test('talking without a pause is cut at its quietest moment, and nothing is lost', () => {
  const parts = many(450, .2); parts[180] = part(.05);
  const got = feed(parts);
  assert.equal(got[0].length / 1600, 181);
  assert.ok(got.every(g => g.length <= 200 * 1600));
  assert.deepEqual(got.flatMap(g => [...g]), parts.flatMap(p => [...p]));
});
test('a quiet voice is still heard', () => assert.equal(feed(many(30, .02)).length, 1));
