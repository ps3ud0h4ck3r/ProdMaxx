import { files } from './files.js';
import { list, save } from './items.js';

const SAFE = {
  'content-security-policy': "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
  'referrer-policy': 'no-referrer',
  'x-content-type-options': 'nosniff',
  'strict-transport-security': 'max-age=31536000',
};
const reply = (body, status, headers) => new Response(body, { status, headers: { ...SAFE, 'cache-control': 'no-store', ...headers } });
const json = (data, status = 200) => reply(JSON.stringify(data), status, { 'content-type': 'application/json' });

export default {
  async fetch(request, env, ctx) {
    // Cloudflare Access does the sign-in before this runs. If it is ever switched off, nothing is served.
    if (!ctx.access) return reply('This planner is locked. Turn on Cloudflare Access for this Worker to use it.', 403, { 'content-type': 'text/plain' });

    const url = new URL(request.url);
    if (url.pathname === '/api/items') {
      try {
        return await items(request, env, ctx, url);
      } catch (e) {
        console.error(JSON.stringify({ at: 'api/items', method: request.method, ray: request.headers.get('cf-ray'), error: String(e?.message || e) }));
        return json({ error: 'server' }, 500);
      }
    }
    const file = files(env.VERSION?.id || 'dev')[url.pathname];
    if (!file) return reply('Not found', 404, { 'content-type': 'text/plain' });
    if (request.method !== 'GET' && request.method !== 'HEAD') return reply('Method not allowed', 405, { allow: 'GET, HEAD' });
    // Only addresses that carry the version may be kept, because a new version gets a new address.
    const keep = url.searchParams.has('v') || url.pathname.startsWith('/fonts/');
    return reply(request.method === 'HEAD' ? null : file.body, 200, { 'content-type': file.type, 'cache-control': keep ? 'private, max-age=31536000, immutable' : 'no-cache' });
  },
};

async function items(request, env, ctx, url) {
  // Every query is limited to the signed-in person's own rows.
  const owner = (await ctx.access.getIdentity())?.email?.trim().toLowerCase();
  if (!owner) return json({ error: 'no_email' }, 403);

  if (request.method === 'GET') {
    const since = Number(url.searchParams.get('since') || 0);
    if (!Number.isSafeInteger(since) || since < 0) return json({ error: 'invalid' }, 400);
    return json(await list(env.DB, owner, since));
  }
  if (request.method === 'POST') {
    if (request.headers.get('origin') !== url.origin || request.headers.get('content-type') !== 'application/json') return json({ error: 'invalid' }, 400);
    const text = await request.text();
    if (text.length > 4e6) return json({ error: 'too_big' }, 413);
    let ops; try { ops = JSON.parse(text)?.ops; } catch {}
    if (!Array.isArray(ops) || !ops.length || ops.length > 40) return json({ error: 'invalid' }, 400);
    return json({ results: await save(env.DB, owner, ops) });
  }
  return json({ error: 'method' }, 405);
}
