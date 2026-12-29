// Runs the real Worker with a real local database, once with a password set and once without.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const state = mkdtempSync(join(tmpdir(), 'prodmaxx-')), made = [], running = [];
const base = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const env = { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false', CI: '1' };

function config(name, vars) {
  const f = `wrangler.test-${name}.json`; made.push(f);
  writeFileSync(f, JSON.stringify({ ...base, vars })); return f;
}
async function serve(name, port, vars) {
  const p = spawn('npx', ['wrangler', 'dev', '-c', config(name, vars), '--port', port, '--inspector-port', port + 1000, '--persist-to', state], { env, detached: true, stdio: 'ignore' });
  running.push(p);
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 120; i++) { try { await fetch(url); return url; } catch { await new Promise(r => setTimeout(r, 500)); } }
  throw new Error(name + ' did not start');
}
const PASSWORD = 'correct horse battery';
let me, locked, cookie;
const signIn = (password, headers = {}) => fetch(me + '/login', { method: 'POST', redirect: 'manual', headers: { origin: me, ...headers }, body: new URLSearchParams({ password }) });
before(async () => {
  execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '-c', config('db'), '--persist-to', state], { env, stdio: 'ignore' });
  [me, locked] = await Promise.all([serve('me', 8801, { PASSWORD }), serve('locked', 8802, { PASSWORD: 'short' })]);
  cookie = (await signIn(PASSWORD)).headers.get('set-cookie').split(';')[0];
});
after(() => {
  for (const p of running) try { process.kill(-p.pid); } catch {}
  made.forEach(f => rmSync(f, { force: true })); rmSync(state, { recursive: true, force: true });
});

const post = (url, ops, headers = {}) => fetch(url + '/api/items', { method: 'POST', headers: { 'content-type': 'application/json', origin: url, cookie, ...headers }, body: JSON.stringify({ ops }) });
const save = async (url, ...ops) => (await (await post(url, ops)).json()).results;
const read = async (url, since = 0) => (await fetch(`${url}/api/items?since=${since}`, { headers: { cookie } })).json();
const find = async (url, id) => (await read(url)).items.find(i => i[0] === id)?.[1];

test('without the password there is no planner and no data', async () => {
  const until = cookie.split('=')[1].split('.')[0], mark = cookie.split('.')[1], name = cookie.split('=')[0];
  const bad = ['', `${name}=${Number(until) + 1}.${mark}`, `${name}=${until}.${'0'.repeat(64)}`, `${name}=1.${mark}`, `x${cookie}`];
  for (const c of bad) {
    const page = await fetch(me + '/', { headers: { cookie: c } });
    assert.equal(page.status, 401, c);
    assert.ok(!(await page.text()).includes('app.js'));
    assert.equal((await fetch(me + '/api/items', { headers: { cookie: c } })).status, 401, c);
    assert.equal((await post(me, [{ id: 'x', op: 'del' }], { cookie: c })).status, 401, c);
  }
});

test('only the right password signs in, and only from this site', async () => {
  for (const p of ['', 'wrong', PASSWORD + ' ', PASSWORD.toUpperCase()]) {
    const r = await signIn(p); assert.equal(r.status, 401); assert.equal(r.headers.get('set-cookie'), null);
  }
  assert.equal((await signIn(PASSWORD, { origin: 'https://evil.example' })).status, 400);
  const r = await signIn(PASSWORD);
  assert.equal(r.status, 303);
  assert.match(r.headers.get('set-cookie'), /^__Host-.*HttpOnly; Secure; SameSite=Lax$/);
});

test('with no usable password set, everything stays locked', async () => {
  assert.equal((await fetch(locked + '/')).status, 503);
  assert.equal((await fetch(locked + '/api/items', { headers: { cookie } })).status, 503);
  assert.equal((await fetch(locked + '/login', { method: 'POST', headers: { origin: locked }, body: new URLSearchParams({ password: 'short' }) })).status, 503);
});

test('two devices changing different parts of one day both keep their change', async () => {
  const [a, b] = await Promise.all([
    save(me, { id: 'day-2027-01-01', op: 'patch', p: { k: 'day', water: 3 } }),
    save(me, { id: 'day-2027-01-01', op: 'patch', p: { k: 'day', hab: { h1: true } } }),
  ]);
  assert.notEqual(a[0].rev, b[0].rev);
  assert.deepEqual(await find(me, 'day-2027-01-01'), { k: 'day', water: 3, hab: { h1: true } });
});

test('sending the same change twice does no harm', async () => {
  const op = { id: 'td-1', op: 'patch', p: { k: 'td', t: 'Call', done: '2027-01-01' } };
  await save(me, op); await save(me, op);
  assert.equal((await read(me)).items.filter(i => i[0] === 'td-1').length, 1);
  assert.deepEqual(await find(me, 'td-1'), op.p);
});

test('a deletion reaches other devices, and an edit does not half-revive the item', async () => {
  await save(me, { id: 'ev-1', op: 'set', p: { k: 'ev', t: 'Lunch', d: '2027-01-02' } });
  const { rev } = await read(me);
  await save(me, { id: 'ev-1', op: 'del' });
  assert.deepEqual((await read(me, rev)).items.map(i => i.slice(0, 2)), [['ev-1', null]]);
  assert.equal(await find(me, 'ev-1'), undefined);
  assert.equal((await save(me, { id: 'ev-1', op: 'patch', p: { t: 'Dinner' } }))[0].error, 'gone');
  assert.equal((await save(me, { id: 'ev-1', op: 'set', p: { k: 'ev', t: 'Dinner' } }))[0].v.t, 'Dinner');
});

test('more items than one page all arrive', async () => {
  for (let n = 0; n < 520; n += 40) await save(me, ...Array.from({ length: 40 }, (_, i) => ({ id: `td-p${n + i}`, op: 'set', p: { k: 'td', t: 'x' } })));
  const got = new Set(); let since = 0, pages = 0, d;
  do { d = await read(me, since); d.items.forEach(i => got.add(i[0])); since = d.rev; pages++; } while (d.more);
  assert.equal([...got].filter(i => i.startsWith('td-p')).length, 520);
  assert.ok(pages > 1);
});

test('bad requests are refused, and one bad change does not stop the others', async () => {
  assert.equal((await post(me, [{ id: 'a', op: 'del' }], { origin: 'https://evil.example' })).status, 400);
  assert.equal((await post(me, Array(41).fill({ id: 'a', op: 'del' }))).status, 400);
  assert.equal((await fetch(me + '/api/items?since=abc', { headers: { cookie } })).status, 400);
  const r = await save(me, { id: 'a b', op: 'del' }, { id: 'ok-1', op: 'set', p: [1] }, { id: 'ok-2', op: 'constructor', p: {} }, null, { id: 'big', op: 'set', p: { t: 'x'.repeat(1e6) } }, { id: 'ok-3', op: 'set', p: { k: 'td' } });
  assert.deepEqual(r.map(x => x.error), ['invalid', 'invalid', 'invalid', 'invalid', 'too_big', undefined]);
});

test('every file the page and the offline app ask for exists', async () => {
  const html = await (await fetch(me + '/', { headers: { cookie } })).text(), sw = await (await fetch(me + '/sw.js')).text();
  assert.ok(!/%[A-Z]+%/.test(html + sw));
  const wanted = [...html.matchAll(/(?:src|href)="([a-z][\w.]*\?v=[^"]+|manifest[^"]+)"/g)].map(m => '/' + m[1]);
  const kept = JSON.parse(sw.match(/FILES = (\[.*?\]);/)[1]);
  assert.ok(wanted.length >= 7);
  for (const f of new Set([...wanted, ...kept])) assert.equal((await fetch(me + f, { headers: { cookie } })).status, 200, f);
  for (const f of wanted.filter(f => f.includes('?v='))) assert.ok(kept.includes(f), f + ' is not kept for offline');
});

test('Android can check the app without signing in', async () => {
  const r = await fetch(me + '/.well-known/assetlinks.json', { redirect: 'manual' });
  assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'application/json');
  const [{ target }] = await r.json(), gradle = readFileSync('android/app/build.gradle', 'utf8');
  assert.ok(gradle.includes(`applicationId '${target.package_name}'`));
  assert.match(target.sha256_cert_fingerprints[0], /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/);
});

test('guessing is cut off', async () => {
  const seen = []; for (let i = 0; i < 12; i++) seen.push((await signIn('guess')).status);
  assert.equal(seen.at(-1), 429);
});
