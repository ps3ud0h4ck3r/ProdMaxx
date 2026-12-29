import { endCookie, matches, ready, signedIn, startCookie } from './auth.js';
import { files, login } from './files.js';
import { list, save } from './items.js';
import { TOPICS, nudge } from './nudges/index.js';
import { keys, push, sound } from './push.js';
import { TalkError, hear, understand } from './talk.js';

const SAFE = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://tile.openstreetmap.org; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'referrer-policy': 'strict-origin-when-cross-origin', // OpenStreetMap refuses map pictures without the site's name
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
};
const reply = (body, status, headers) => new Response(body, { status, headers: { ...SAFE, 'cache-control': 'no-store', ...headers } });
const json = (data, status = 200) => reply(JSON.stringify(data), status, { 'content-type': 'application/json' });

const OWNER = 'me'; // the planner has one user

const FORM = `<form method="post" action="/login" style="display:grid;gap:14px"><input type="text" name="user" value="ProdMaxx" autocomplete="username" hidden><label class="f">Password<input type="password" name="password" autocomplete="current-password" required autofocus></label><button class="btn go">Sign in</button></form>`;
const page = (env, status, note, form = true) => reply(login(version(env), (note ? `<p role="alert">${note}</p>` : '') + (form ? FORM : '')), status, { 'content-type': 'text/html; charset=utf-8' });
const version = env => env.VERSION?.id || 'dev';

export default {
  async fetch(request, env) {
    const url = new URL(request.url), path = url.pathname, method = request.method;
    try {
      // The app's own files hold nothing private. The planner page and its data are what the password protects.
      const file = files(version(env))[path];
      if (file && path !== '/') {
        if (method !== 'GET' && method !== 'HEAD') return reply('Method not allowed', 405, { allow: 'GET, HEAD' });
        // Only addresses that carry the version may be kept, because a new version gets a new address.
        const keep = url.searchParams.has('v') || path.startsWith('/fonts/');
        return reply(method === 'HEAD' ? null : file.body, 200, { 'content-type': file.type, 'cache-control': keep ? 'public, max-age=31536000, immutable' : 'no-cache' });
      }
      if (!['/', '/login', '/logout', '/api/items', '/api/nudges', '/api/hear', '/api/understand'].includes(path)) return reply('Not found', 404, { 'content-type': 'text/plain' });
      if (!ready(env)) return path === '/' ? page(env, 503, 'This planner is locked until it has a password. In Cloudflare, add a secret named PASSWORD with at least 12 characters to this Worker.', false) : json({ error: 'locked' }, 503);
      if (method === 'POST' && request.headers.get('origin') !== url.origin) return json({ error: 'invalid' }, 400);

      if (path === '/login') {
        if (method !== 'POST') return reply(null, 303, { location: '/' });
        const { success } = await env.LOGIN.limit({ key: request.headers.get('cf-connecting-ip') || 'unknown' });
        if (!success) return page(env, 429, 'Too many tries. Wait a minute, then try again.');
        const typed = (await request.formData()).get('password');
        if (typeof typed !== 'string' || !await matches(env, typed)) return page(env, 401, 'That password isn’t right.');
        return reply(null, 303, { location: '/', 'set-cookie': await startCookie(env) });
      }
      if (path === '/logout') return method === 'POST' ? reply(null, 204, { 'set-cookie': endCookie }) : json({ error: 'method' }, 405);

      const known = await signedIn(request, env);
      if (path === '/api/items') return known ? await items(request, env, url) : json({ error: 'signin' }, 401);
      if (path === '/api/nudges') return known ? await nudges(request, env) : json({ error: 'signin' }, 401);
      if (path.startsWith('/api/')) return known ? await talk(request, env, path) : json({ error: 'signin' }, 401);
      if (method !== 'GET') return reply('Method not allowed', 405, { allow: 'GET' });
      // Opening the planner renews the sign-in, so only a device left unused for a year is asked again.
      return known ? reply(file.body, 200, { 'content-type': file.type, 'set-cookie': await startCookie(env) }) : page(env, 401);
    } catch (e) {
      console.error(JSON.stringify({ path, method, ray: request.headers.get('cf-ray'), error: String(e?.message || e) }));
      return json({ error: 'server' }, 500);
    }
  },
  async scheduled(event, env) { await nudge(env, OWNER, event.scheduledTime); },
};

// Turning notifications on and off for one device. A test goes only to the device that asked.
async function nudges(request, env) {
  if (request.method === 'GET') return json({ key: (await keys(env.DB)).public, topics: TOPICS.map(({ id, name, about }) => ({ id, name, about })) });
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  if (request.headers.get('content-type') !== 'application/json') return json({ error: 'invalid' }, 400);
  const text = await request.text(); let b; try { b = text.length < 4000 && JSON.parse(text); } catch {}
  if (b?.do === 'on') {
    if (!sound(env, b.sub)) return json({ error: 'invalid' }, 400);
    const { endpoint, keys: { p256dh, auth } } = b.sub;
    await env.DB.prepare('INSERT INTO push_devices (owner, endpoint, p256dh, auth) VALUES (?1, ?2, ?3, ?4) ON CONFLICT (owner, endpoint) DO UPDATE SET p256dh = excluded.p256dh, auth = excluded.auth').bind(OWNER, endpoint, p256dh, auth).run();
    return json({ on: true });
  }
  if (typeof b?.endpoint !== 'string') return json({ error: 'invalid' }, 400);
  if (b.do === 'off') { await env.DB.prepare('DELETE FROM push_devices WHERE owner = ?1 AND endpoint = ?2').bind(OWNER, b.endpoint).run(); return json({ on: false }); }
  if (b.do !== 'test') return json({ error: 'invalid' }, 400);
  const d = await env.DB.prepare('SELECT endpoint, p256dh, auth FROM push_devices WHERE owner = ?1 AND endpoint = ?2').bind(OWNER, b.endpoint).first();
  return json({ sent: d ? await push(env, OWNER, [d], { topic: 'test', title: 'Nudges work', body: 'You’ll hear from ProdMaxx only when something is still left to do.' }, 300) : 0 });
}

async function talk(request, env, path) {
  if (request.method !== 'POST') return json({ error: 'method' }, 405);
  if (request.headers.get('content-type') !== 'application/json') return json({ error: 'invalid' }, 400);
  const text = await request.text();
  if (text.length > 1.5e6) return json({ error: 'too_big' }, 413);
  let body; try { body = JSON.parse(text); } catch {}
  if (!body || typeof body !== 'object') return json({ error: 'invalid' }, 400);
  try {
    return json(path === '/api/hear' ? { text: await hear(env, body) } : { actions: await understand(env, body) });
  } catch (e) {
    if (e instanceof TalkError) return json({ error: e.code }, e.status);
    throw e;
  }
}

async function items(request, env, url) {
  if (request.method === 'GET') {
    const since = Number(url.searchParams.get('since') || 0);
    if (!Number.isSafeInteger(since) || since < 0) return json({ error: 'invalid' }, 400);
    return json(await list(env.DB, OWNER, since));
  }
  if (request.method === 'POST') {
    if (request.headers.get('content-type') !== 'application/json') return json({ error: 'invalid' }, 400);
    const text = await request.text();
    if (text.length > 4e6) return json({ error: 'too_big' }, 413);
    let ops; try { ops = JSON.parse(text)?.ops; } catch {}
    if (!Array.isArray(ops) || !ops.length || ops.length > 40) return json({ error: 'invalid' }, 400);
    return json({ results: await save(env.DB, OWNER, ops) });
  }
  return json({ error: 'method' }, 405);
}
