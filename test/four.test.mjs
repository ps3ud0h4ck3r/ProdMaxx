// When a day of the Daily 4 counts, how a run of days is counted, and when the evening nudge speaks up.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fourKept, fourMark, fourPlan, fourRun } from '../shared/four.js';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { four } from '../src/nudges/four.js';

const before = (k, n) => new Date(Date.parse(k) - n * 864e5).toISOString().slice(0, 10);
// 'y' counted, '.' missed, 'l' light. The last letter is today, 20 January.
const run = (days, from = '2027-01-01') => {
  const today = '2027-01-20', at = k => days[days.length - 1 - Math.round((Date.parse(today) - Date.parse(k)) / 864e5)];
  return fourRun({ kept: k => at(k) === 'y', light: k => at(k) === 'l', before, today, from });
};

test('a thing is done, small or open, and is left out when nothing was asked for', () => {
  assert.equal(fourMark([5, 5], 1), 2); assert.equal(fourMark([1, 5], 1), 1); assert.equal(fourMark([.9, 5], 1), 0);
  assert.equal(fourMark(null, 1), null); assert.equal(fourMark([0, 0], 1), null);
  assert.equal(fourMark([60, 60], 100), 2); // a target below the small version
  assert.equal(fourMark([0, 5], 0), 0);
});
test('a day counts when all that was asked for reached at least its small version', () => {
  assert.equal(fourKept([2, 1, 1, 2]), true); assert.equal(fourKept([2, 0, 2, 2]), false);
  assert.equal(fourKept([null, 1, 2, null]), true); assert.equal(fourKept([null, null, null, null]), false);
});
test('today can still be open without ending the run', () => {
  assert.equal(run('yyyy').n, 4); assert.equal(run('yyy.').n, 3); assert.equal(run('yyy.').slipped, false);
});
test('one missed day in seven is forgiven, two in a row are not', () => {
  assert.deepEqual(run('yyy.y'), { n: 4, slipped: true, spare: false });
  assert.equal(run('yyy..').n, 3); assert.equal(run('yyy..').slipped, true);
  assert.equal(run('yyy..y').n, 1);
  assert.equal(run('yy.yyyyyy.yy').n, 10);
  assert.equal(run('yy.yyyyy.yy').n, 7);
});
test('light days neither add nor break, and nothing before the start counts', () => {
  assert.equal(run('yyllyy').n, 4); assert.equal(run('y'.repeat(20) + 'yy', '2027-01-19').n, 2); assert.equal(run('....').n, 0);
});
test('pages have their own small version until one is chosen', () => {
  assert.equal(fourPlan({}, 'write', 'words').min, 100); assert.equal(fourPlan({}, 'write', 'pages').min, 1);
  assert.equal(fourPlan({ four: { write: { min: 3 } } }, 'write', 'pages').min, 3);
});

const book = { id: 'book-1', k: 'book', at: 1, goal: 60000, have: 0, unit: 'words', from: '2027-01-01', due: '2027-03-31', rev: 0, days: [] };
const due = (now, { day = null, books = [book], m = 0, words = 0, sent = [], date = '2027-01-05' } = {}) => four.due({ date, now, settings: {}, sent, get: async () => day, all: async () => books, rows: async sql => [/wrote/.test(sql) ? { n: words } : { m }] });
test('the evening nudge names only what has not reached its small version', async () => {
  assert.equal(await due(1229), null);
  assert.equal((await due(1230)).body, '100 words and a 1 km walk are enough to make today count.');
  assert.equal((await due(1230, { m: 1000 })).body, '100 words are enough to make today count.');
  assert.equal((await due(1230, { books: [] })).body, 'A 1 km walk is enough to make today count.');
});
test('it stays quiet when it should', async () => {
  const wrote = { wrote: { 'book-1': 120 } };
  assert.equal(await due(1230, { day: wrote, m: 1200 }), null);
  assert.equal(await due(1230, { sent: [1230] }), null); assert.equal(await due(1320), null);
  assert.equal(await due(1230, { day: { light: true } }), null); assert.equal(await due(1230, { day: { shut: 1 } }), null);
  assert.equal(await due(1230, { date: '2026-12-31' }), null);
  assert.equal(await due(1230, { m: 1000, words: 60000 }), null); // the book is written
});
test('its questions work on the real database layout', async () => {
  const db = new DatabaseSync(':memory:'); db.exec(readFileSync('migrations/0001_items.sql', 'utf8'));
  const put = (id, v, rev) => db.prepare('INSERT INTO items (owner, id, v, rev) VALUES (?, ?, ?, ?)').run('me', id, v && JSON.stringify(v), rev);
  put('day-2027-01-02', { k: 'day', wrote: { 'book-1': 40000, other: 9 } }, 1); put('day-2027-01-03', { k: 'day', wrote: { 'book-1': 19900 } }, 2); put('day-2027-01-04', { k: 'day' }, 3); put('day-2027-01-01', null, 4);
  put('walk-a', { k: 'walk', d: '2027-01-05', m: 1500 }, 5);
  const rows = async (sql, ...v) => db.prepare(sql.replace(/\?(\d)/g, ':p$1')).all(Object.fromEntries(['me', ...v].map((x, i) => [':p' + (i + 1), x])));
  const ask = () => four.due({ date: '2027-01-05', now: 1230, settings: {}, sent: [], get: async () => null, all: async () => [book], rows });
  assert.equal((await ask()).body, '100 words are enough to make today count.');
  put('day-2027-01-05', { k: 'day', wrote: { 'book-1': 100 } }, 6);
  assert.equal(await ask(), null); // 60,000 of 60,000 words
});
