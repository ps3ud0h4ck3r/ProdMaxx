// One password, kept as the Worker secret PASSWORD, opens the planner. A signed cookie keeps a device signed in.
const COOKIE = '__Host-prodmaxx', DAYS = 365, MIN = 12;
const bytes = s => new TextEncoder().encode(s);

export const ready = env => typeof env.PASSWORD === 'string' && env.PASSWORD.length >= MIN;

// The password signs the cookie, so changing it signs every device out.
async function sign(env, text) {
  const key = await crypto.subtle.importKey('raw', bytes(env.PASSWORD), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', key, bytes(text)));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');
const same = (a, b) => a.length === b.length && crypto.subtle.timingSafeEqual(a, b);

export async function signedIn(request, env) {
  const [, until, mark] = request.headers.get('cookie')?.match(new RegExp(`(?:^|; )${COOKIE}=(\\d{1,15})\\.([0-9a-f]{64})(?:;|$)`)) || [];
  return !!until && Number(until) > Date.now() && same(bytes(mark), bytes(hex(await sign(env, 'session:' + until))));
}
// Both sides are signed first, so the comparison gives away nothing about the password, not even its length.
export const matches = async (env, typed) => same(await sign(env, 'password:' + typed), await sign(env, 'password:' + env.PASSWORD));

const cookie = (value, age) => `${COOKIE}=${value}; Path=/; Max-Age=${age}; HttpOnly; Secure; SameSite=Lax`;
export async function startCookie(env) {
  const until = String(Date.now() + DAYS * 864e5);
  return cookie(`${until}.${hex(await sign(env, 'session:' + until))}`, DAYS * 86400);
}
export const endCookie = cookie('', 0);
