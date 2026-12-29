// When the reel nudge speaks up, and when it stays quiet.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { reel } from '../src/nudges/reel.js';
const date = '2027-01-05', done = { id: 'a', t: 'Old', st: 3, mv: 1, done: date };
const due = (now, reels, { sent = [], settings = {}, day = null, on = date } = {}) => reel.due({ date: on, now, settings, sent, all: async () => reels, get: async () => day });
const ready = [{ id: 'r1', t: 'Second', st: 3, mv: 1, o: 9 }, { id: 'r2', t: 'First', st: 3, mv: 2, o: 3 }], shot = [{ id: 's', t: 'Desk', st: 2, mv: 1 }, { id: 'i', t: 'Idea', st: 0, mv: 0 }];

test('a finished reel gets one nudge at the posting time, with a button that marks it', async () => {
  assert.equal(await due(1139, ready), null);
  const n = await due(1140, ready);
  assert.match(n.body, /First/);
  assert.deepEqual(n.actions[0].ops, [{ id: 'r2', op: 'patch', p: { k: 'reel', t: 'First', at: 2, mv: 2, st: 3, done: date } }]);
  assert.equal(await due(1160, ready, { sent: [1140] }), null);
});
test('with nothing finished it also speaks up four hours earlier', async () => {
  assert.equal(await due(899, shot), null);
  assert.match((await due(900, shot)).body, /Desk.*edit and post/);
  assert.equal(await due(1000, shot, { sent: [900] }), null);
  assert.ok(await due(1140, shot, { sent: [900] }));
  assert.ok(await due(900, []));
});
test('it stays quiet once posted, on light days, before the first day and late at night', async () => {
  assert.equal(await due(1140, [done, ...ready]), null);
  assert.equal(await due(1140, ready, { day: { light: true } }), null);
  assert.equal(await due(1140, ready, { on: '2026-12-31' }), null);
  assert.equal(await due(1320, ready), null);
});
test('it follows the time they chose', async () => {
  assert.equal(await due(1140, ready, { settings: { reelBy: '20:30' } }), null);
  assert.ok(await due(1230, ready, { settings: { reelBy: '20:30' } }));
  assert.ok(await due(480, shot, { settings: { reelBy: '08:00' } }));
});
