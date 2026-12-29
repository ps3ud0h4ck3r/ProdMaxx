// Runs the real Worker with a real local database, once with a password set and once without.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createDecipheriv, createECDH, createPublicKey, hkdfSync, randomBytes, verify } from 'node:crypto';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const state = mkdtempSync(join(tmpdir(), 'prodmaxx-')), made = [], running = [];
const base = JSON.parse(readFileSync('wrangler.jsonc', 'utf8').replace(/^\s*\/\/.*$/gm, ''));
const env = { ...process.env, WRANGLER_HIDE_BANNER: 'true', WRANGLER_SEND_METRICS: 'false', CI: '1' };

function config(name, vars) {
  const f = `wrangler.test-${name}.json`; made.push(f);
  const { ai, ...rest } = base; // the real models need an account, so a stand-in answers instead
  writeFileSync(f, JSON.stringify({ ...rest, vars, services: [{ binding: ai.binding, service: 'fake-ai', entrypoint: 'Fake' }] })); return f;
}
const fake = 'wrangler.test-ai.json'; made.push(fake);
writeFileSync(fake, JSON.stringify({ name: 'fake-ai', main: 'test/fake-ai.mjs', compatibility_date: base.compatibility_date }));
async function serve(name, port, vars) {
  const p = spawn('npx', ['wrangler', 'dev', '-c', config(name, vars), '-c', fake, '--port', port, '--inspector-port', port + 1000, '--persist-to', state], { env, detached: true, stdio: 'ignore' });
  running.push(p);
  const url = `http://127.0.0.1:${port}`;
  for (let i = 0; i < 120; i++) { try { await fetch(url); return url; } catch { await new Promise(r => setTimeout(r, 500)); } }
  throw new Error(name + ' did not start');
}
const PASSWORD = 'correct horse battery';
let me, locked, cookie;
// Stands in for Google's push service.
const TEST_PUSH = 'http://127.0.0.1:8809', got = []; let answer = 201;
const phone = createServer((req, res) => { const l = []; req.on('data', c => l.push(c)); req.on('end', () => { got.push({ url: req.url, headers: req.headers, body: Buffer.concat(l) }); res.writeHead(answer).end(); }); }).listen(8809, '127.0.0.1');
const signIn = (password, headers = {}) => fetch(me + '/login', { method: 'POST', redirect: 'manual', headers: { origin: me, ...headers }, body: new URLSearchParams({ password }) });
before(async () => {
  execFileSync('npx', ['wrangler', 'd1', 'migrations', 'apply', 'DB', '--local', '-c', config('db'), '--persist-to', state], { env, stdio: 'ignore' });
  [me, locked] = await Promise.all([serve('me', 8801, { PASSWORD, TEST_PUSH }), serve('locked', 8802, { PASSWORD: 'short' })]);
  cookie = (await signIn(PASSWORD)).headers.get('set-cookie').split(';')[0];
});
after(() => {
  phone.close();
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

const talk = (path, body, headers = {}) => fetch(me + path, { method: 'POST', headers: { 'content-type': 'application/json', origin: me, cookie, ...headers }, body: JSON.stringify(body) });
const AT = { date: '2026-12-30', time: '02:50', items: [{ ref: 't1', title: 'Call the bank', when: '' }, { ref: 'p1', title: 'Gym', when: '2027-01-01 07:00' }] };
const sort = async (text, more) => { const r = await talk('/api/understand', { ...AT, ...more, text }); return { status: r.status, ...await r.json() }; };

test('talking needs the password and this site', async () => {
  for (const p of ['/api/hear', '/api/understand']) {
    assert.equal((await talk(p, { audio: 'AAAA' }, { cookie: '' })).status, 401);
    assert.equal((await talk(p, { audio: 'AAAA' }, { origin: 'https://evil.example' })).status, 400);
    assert.equal((await fetch(me + p, { headers: { cookie } })).status, 405);
  }
  assert.equal((await talk('/api/hear', { audio: 'x'.repeat(1.45e6) })).status, 400);
  assert.equal((await talk('/api/hear', { audio: '<not sound>' })).status, 400);
  assert.equal((await sort('')).status, 400);
  assert.equal((await sort('a'.repeat(12001))).status, 400);
});

test('a piece of sound comes back as words, helped by the words before it', async () => {
  assert.deepEqual(await (await talk('/api/hear', { audio: 'AAAA', lang: 'en', before: 'call Priya' })).json(), { text: '4 en call Priya' });
});

test('the model is told the days, the time and what is in the planner', async () => {
  const { actions: [{ text }] } = await sort('prompt');
  for (const x of ['Wednesday 2026-12-30 (today)', 'Thursday 2026-12-31 (tomorrow)', 'Time now: 02:50', 't1 task: Call the bank', 'p1 plan: Gym (2027-01-01 07:00)']) assert.ok(text.includes(x), x);
});

test('one ramble can hold many changes, and only sound ones get through', async () => {
  const { actions } = await sort(JSON.stringify({ actions: [
    { do: 'plan', title: ' Dentist ', date: '2026-12-31', time: '16:30', category: 'Health' },
    { do: 'plan', title: 'Gym', time: '7:00', repeat: 'week', days: ['Monday', 'thu'], until: '2020-01-01' },
    { do: 'plan', title: 'Goa trip', date: '2027-01-10', end_date: '2027-01-14' },
    { do: 'plan', title: 'Someday' },
    { do: 'task', title: 'Report', date: '2026-02-31', deadline: '2027-01-02', important: true },
    { do: 'goal', title: 'Run 10k', area: 'nonsense', items: ['Buy shoes', '', 7] },
    { do: 'log', what: 'water', amount: '2' }, { do: 'log', what: 'writing', amount: 450 }, { do: 'log', what: 'sleep', amount: 90 },
    { do: 'done', ref: 't1' }, { do: 'done', ref: 't9' }, { do: 'change', ref: 't1', time: '10:00' }, { do: 'change', ref: 'p1', time: '18:00' },
    { do: 'remove', ref: 'p1' }, { do: 'task' }, { do: 'constructor', title: 'x' }, null, 'x',
  ] }));
  assert.deepEqual(actions.map(a => a.do), ['plan', 'plan', 'plan', 'task', 'task', 'goal', 'log', 'log', 'done', 'change', 'remove']);
  assert.deepEqual(actions[0], { do: 'plan', title: 'Dentist', date: '2026-12-31', start: 990, minutes: 60, end: null, category: 'health', repeat: null });
  assert.deepEqual(actions[1].repeat, { f: 'week', n: 1, days: [1, 4], until: null });
  assert.equal(actions[1].date, '2026-12-30');
  assert.equal(actions[2].end, '2027-01-14');
  assert.deepEqual([actions[4].date, actions[4].deadline], [null, '2027-01-02']);
  assert.deepEqual([actions[5].area, actions[5].items], ['Growth', ['Buy shoes']]);
  assert.equal(actions[9].start, 1080);
});

test('a reel idea and a posted reel come through talking', async () => {
  const { actions } = await sort(JSON.stringify({ actions: [
    { do: 'reel', title: 'Morning walk', text: 'Start at the gate' }, { do: 'reel', text: 'no title' },
    { do: 'log', what: 'reel' }, { do: 'log', what: 'reel', title: 'Old one', date: '2099-01-01' },
  ] }));
  assert.equal(actions.length, 2);
  assert.deepEqual(actions[0], { do: 'reel', title: 'Morning walk', text: 'Start at the gate' });
  assert.deepEqual([actions[1].what, actions[1].title], ['reel', '']);
});

test('talking still works without the strict answer format, and failures say why', async () => {
  assert.equal((await sort('plain Sure! ```json\n{"actions":[{"do":"task","title":"Milk"}]}\n```')).actions[0].title, 'Milk');
  for (const [text, status, error] of [['quota', 429, 'quota'], ['busy', 503, 'busy'], ['no json here', 502, 'model']]) assert.deepEqual(await sort(text), { status, error });
});

const b64 = b => Buffer.from(b).toString('base64url');
const nudges = (body, headers = {}) => fetch(me + '/api/nudges', body && { method: 'POST', headers: { 'content-type': 'application/json', origin: me, cookie, ...headers }, body: JSON.stringify(body) } || { headers: { cookie, ...headers } });
const clock = iso => fetch(`${me}/cdn-cgi/handler/scheduled?cron=*/5+*+*+*+*&time=${Date.parse(iso)}`);
// Reads a push message the way a browser does, with Node's own crypto.
function unseal({ body }, ecdh, auth) {
  const salt = body.subarray(0, 16), theirs = body.subarray(21, 86), h = (key, salt, info, n) => Buffer.from(hkdfSync('sha256', key, salt, info, n));
  const secret = h(ecdh.computeSecret(theirs), auth, Buffer.concat([Buffer.from('WebPush: info\0'), ecdh.getPublicKey(), theirs]), 32);
  const d = createDecipheriv('aes-128-gcm', h(secret, salt, 'Content-Encoding: aes128gcm\0', 16), h(secret, salt, 'Content-Encoding: nonce\0', 12));
  d.setAuthTag(body.subarray(-16));
  const out = Buffer.concat([d.update(body.subarray(86, -16)), d.final()]);
  assert.equal(out.at(-1), 2); return JSON.parse(out.subarray(0, -1));
}
test('a phone that asks for nudges gets one when water falls behind, once, and can answer it', async () => {
  const ecdh = createECDH('prime256v1'), auth = randomBytes(16), endpoint = TEST_PUSH + '/phone';
  const sub = { endpoint, keys: { p256dh: b64(ecdh.generateKeys()), auth: b64(auth) } };
  assert.equal((await nudges(null, { cookie: '' })).status, 401);
  assert.equal((await nudges({ do: 'on', sub }, { cookie: '' })).status, 401);
  for (const bad of ['https://evil.example/x', 'http://fcm.googleapis.com/x', 'https://fcm.googleapis.com.evil.example/x', 'https://fcm.googleapis.com:8080/x', 'nonsense']) assert.equal((await nudges({ do: 'on', sub: { ...sub, endpoint: bad } })).status, 400, bad);
  assert.equal((await nudges({ do: 'on', sub: { endpoint, keys: { p256dh: 'AAAA', auth: 'AAAA' } } })).status, 400);
  const { key, topics } = await (await nudges()).json();
  assert.equal((await (await nudges()).json()).key, key); assert.ok(topics.some(t => t.id === 'water'));
  assert.equal((await nudges({ do: 'on', sub })).status, 200);
  assert.deepEqual(await (await nudges({ do: 'test', endpoint })).json(), { sent: 1 });
  const first = got.pop(); assert.equal(unseal(first, ecdh, auth).title, 'Nudges work');
  const [, jwt] = first.headers.authorization.match(/^vapid t=([^,]+), k=(.+)$/), raw = Buffer.from(key, 'base64url'), [h, p, sig] = jwt.split('.');
  const pub = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(raw.subarray(1, 33)), y: b64(raw.subarray(33)) } });
  assert.ok(verify('sha256', Buffer.from(h + '.' + p), { key: pub, dsaEncoding: 'ieee-p1363' }, Buffer.from(sig, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, TEST_PUSH);

  // 14:00 in Kolkata is 08:30 in London.
  await save(me, { id: 'settings', op: 'patch', p: { k: 'settings', tz: 'Asia/Kolkata' } });
  await clock('2027-02-02T08:30:00Z'); await clock('2027-02-02T08:30:00Z'); await clock('2027-02-02T08:35:00Z');
  assert.equal(got.length, 1);
  const n = unseal(got.pop(), ecdh, auth); assert.equal(n.topic, 'water'); assert.match(n.body, /^0 of 3 L so far, 1450 ml behind/);
  const [r] = await save(me, ...n.actions[1].ops); assert.equal(r.v.drinks['w-2027-02-02-840'].ml, 500);
  const [again] = await save(me, ...n.actions[1].ops); assert.equal(Object.keys(again.v.drinks).length, 1);
  await clock('2027-02-02T20:00:00Z'); assert.equal(got.length, 0, 'quiet at night');
  await save(me, { id: 'settings', op: 'patch', p: { nudges: { water: false } } });
  await clock('2027-02-03T08:30:00Z'); assert.equal(got.length, 0, 'switched off');
  await save(me, { id: 'settings', op: 'patch', p: { nudges: { water: true } } });
  answer = 410; await clock('2027-02-03T09:30:00Z'); assert.equal(got.length, 1);
  await clock('2027-02-03T12:30:00Z'); assert.equal(got.length, 1, 'a phone that is gone is forgotten');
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
