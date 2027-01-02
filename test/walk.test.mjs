// Simulated walks through the same code that measures real ones, in the browser's version and the Android app's version.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const W = new Function(readFileSync('app/walk.js', 'utf8') + '; return WalkMath;')();
const T0 = 1798761600000, HOME = [26.85, 80.95], PER = 111195; // metres in a degree of latitude
const at = (x, y) => [HOME[0] + y / PER, HOME[1] + x / PER / Math.cos(HOME[0] * Math.PI / 180)];
let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
const bell = () => Math.sqrt(-2 * Math.log(rnd())) * Math.cos(2 * Math.PI * rnd());
// GPS errors drift slowly instead of jumping about, so each one starts from the one before.
function fixes(place, seconds, { noise = 0, acc = 6, from = 0 } = {}) {
  const out = []; let ex = 0, ey = 0;
  for (let s = 0; s <= seconds; s++) {
    ex = ex * .97 + bell() * noise * .243; ey = ey * .97 + bell() * noise * .243;
    const [x, y] = place(s); out.push([...at(x + ex, y + ey), acc, T0 + (from + s) * 1000]);
  }
  return out;
}
// Round a 1,250 m block, back to the start: a straight line from start to end would be 0.
const block = d => { d %= 1250; return d < 400 ? [d, 0] : d < 625 ? [400, d - 400] : d < 1025 ? [1025 - d, 225] : [0, 1250 - d]; };
const loop = (o, m = 5000) => fixes(s => block(Math.min(m, s * 1.35)), Math.ceil(m / 1.35), o);
const measure = l => { const t = W.begin(T0); l.forEach(f => W.add(t, f)); return W.finish(t); };
const walks = {
  clean: loop(), noisy: loop({ noise: 4, acc: 8 }), street: loop({ noise: 7, acc: 14 }),
  still: fixes(() => [0, 0], 1800, { noise: 4, acc: 8 }),
  ride: [...fixes(s => [s * 1.35, 0], 600), ...fixes(s => [810 + s * 12, 0], 600, { from: 601 }), ...fixes(s => [8010 + s * 1.35, 0], 600, { from: 1202 })],
};

test('a 5 km loop measures close to 5 km', () => {
  for (const [name, slack] of [['clean', 60], ['noisy', 150], ['street', 300]]) {
    const m = measure(walks[name]).m; assert.ok(Math.abs(m - 5000) < slack, `${name}: ${m}`);
  }
});
test('standing still adds almost nothing', () => { const m = measure(walks.still).m; assert.ok(m < 150, String(m)); });
test('a ride in the middle is left out', () => {
  const t = measure(walks.ride); assert.equal(t.segs.length, 2); assert.ok(Math.abs(t.m - 1620) < 60, String(t.m));
});
test('one wild position changes nothing', () => {
  const l = [...walks.clean]; l[500] = [...at(3000, 3000), 10, l[500][3]];
  assert.ok(Math.abs(measure(l).m - 5000) < 60);
});
test('the path survives being packed and handed over', () => {
  const t = measure(walks.ride), p = W.pack(t.segs), back = W.unpack(p);
  assert.deepEqual(back.map(s => s.length), t.segs.map(s => s.length));
  back.flat().forEach((q, i) => assert.ok(W.far(q, t.segs.flat()[i]) < 1.2));
  const w = { a: T0 - 9e7, z: T0 - 8e7, m: 1620, p };
  w.a = Date.now() - 4e6; w.z = Date.now();
  assert.deepEqual(W.fromLink(W.toLink(w)), w);
  for (const bad of ['#walk=', '#walk=%', '#walk=null', W.toLink({ ...w, m: -1 }), W.toLink({ ...w, m: 'x' }), W.toLink({ ...w, p: '<b>"' }), W.toLink({ ...w, z: 5 })]) assert.equal(W.fromLink(bad), null);
});
test('times and steps are handed over, and odd ones are dropped', () => {
  const t = measure(walks.ride), p = W.pack(t.segs), times = W.packTimes(t.segs, T0), back = W.unpackTimes(times);
  assert.deepEqual(back.map(s => s.length), t.segs.map(s => s.length));
  back.flat().forEach((s, i) => assert.ok(Math.abs(s - (t.segs.flat()[i][2] - T0) / 1000) <= 1));
  const w = { a: Date.now() - 4e6, z: Date.now(), m: 1620, p };
  assert.deepEqual(W.fromLink(W.toLink({ ...w, t: times, s: 2200 })), { ...w, t: times, s: 2200 });
  for (const odd of [{ s: -4 }, { s: 1.5 }, { s: '9' }, { t: '<b>"' }, { t: 7 }]) assert.deepEqual(W.fromLink(W.toLink({ ...w, ...odd })), w);
});
test('the fastest kilometre is found, and only inside one stretch', () => {
  const l = [...fixes(s => [s * 1.25, 0], 1200), ...fixes(s => [1500 + s * 2, 0], 600, { from: 1201 }), ...fixes(s => [2700 + s * 1.25, 0], 800, { from: 1802 })], t = measure(l), w = { p: W.pack(t.segs), t: W.packTimes(t.segs, T0) };
  assert.ok(Math.abs(W.fastest(w) / 1000 - 500) < 12, String(W.fastest(w)));
  assert.equal(W.fastest({ p: w.p }), null); assert.equal(W.fastest({ p: '', t: '' }), null);
  const r = measure(walks.ride); assert.equal(W.fastest({ p: W.pack(r.segs), t: W.packTimes(r.segs, T0) }), null); // 810 m each side of a ride
});
test('steps are counted where the phone did, and estimated from your stride elsewhere', () => {
  const D = new Function('WalkMath', readFileSync('app/diary.js', 'utf8').split('/* ---------- the picture')[0] + '; return DayWalk;')(W);
  assert.equal(D.stride([]), .74); assert.equal(D.stride([{ m: 3000, s: 4000 }, { m: 9000, s: 3 }]), .75);
  const f = D.facts([{ m: 3000, s: 4000, a: 0, z: 9e5, p: '?' }, { m: 1500, a: 0, z: 0, p: '', hand: true }], .75);
  assert.deepEqual([f.m, f.steps, f.sure, f.ms, f.paceM], [4500, 6000, false, 9e5, 3000]);
});
test('kilometres round down', () => { assert.equal(W.km(4999), '4.99'); assert.equal(W.km(5000), '5.00'); });

let javac = true; try { execFileSync('javac', ['-version'], { stdio: 'ignore' }); } catch { javac = false; }
test('the Android app measures the same', { skip: !javac }, () => {
  const dir = mkdtempSync(join(tmpdir(), 'walk-')), pkg = 'dev/workers/superakash/prodmaxx';
  writeFileSync(join(dir, 'Run.java'), `package dev.workers.superakash.prodmaxx; public class Run { public static void main(String[] a) throws Exception { WalkTrack t = new WalkTrack(0); for (String l : java.nio.file.Files.readAllLines(java.nio.file.Path.of(a[0]))) { String[] p = l.split(","); t.add(Double.parseDouble(p[0]), Double.parseDouble(p[1]), Double.parseDouble(p[2]), Long.parseLong(p[3])); } t.finish(); int n = 0; for (var s : t.stretches) n += s.size(); System.out.println(t.metres + " " + t.stretches.size() + " " + n); } }`);
  execFileSync('javac', ['-d', dir, `android/app/src/main/java/${pkg}/WalkTrack.java`, join(dir, 'Run.java')], { stdio: 'ignore' });
  for (const n in walks) {
    writeFileSync(join(dir, 'in'), walks[n].map(f => f.join()).join('\n'));
    const [m, s, c] = execFileSync('java', ['-cp', dir, pkg.replaceAll('/', '.') + '.Run', join(dir, 'in')], { stdio: ['ignore', 'pipe', 'ignore'] }).toString().split(' ').map(Number), t = measure(walks[n]);
    assert.ok(Math.abs(m - t.m) < .01, n); assert.equal(s, t.segs.length); assert.equal(c, t.segs.flat().length);
  }
});
