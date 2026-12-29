// Web Push: encrypts a message for one browser (RFC 8291) and signs it as this planner (RFC 8292).
const SITE = 'https://prodmaxx.superakash.workers.dev'; // the push services want an address of the sender
const HOSTS = /^(fcm\.googleapis\.com|[\w.-]+\.push\.services\.mozilla\.com|[\w.-]+\.push\.apple\.com|[\w.-]+\.notify\.windows\.com)$/;
const utf = s => new TextEncoder().encode(s);
export const b64 = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const join = (...l) => { const out = new Uint8Array(l.reduce((n, x) => n + x.byteLength, 0)); let i = 0; for (const x of l) { out.set(new Uint8Array(x), i); i += x.byteLength; } return out; };
const EC = { name: 'ECDH', namedCurve: 'P-256' }, SIGN = { name: 'ECDSA', namedCurve: 'P-256' };

export async function keys(db) {
  const read = () => db.prepare('SELECT public, private FROM push_key WHERE id = 1').first();
  let k = await read();
  if (!k) {
    const pair = await crypto.subtle.generateKey(SIGN, true, ['sign', 'verify']);
    await db.prepare('INSERT OR IGNORE INTO push_key (id, public, private) VALUES (1, ?1, ?2)').bind(b64(await crypto.subtle.exportKey('raw', pair.publicKey)), JSON.stringify(await crypto.subtle.exportKey('jwk', pair.privateKey))).run();
    k = await read(); // another request may have made one first
  }
  return k;
}

// Only addresses of real push services, so the Worker cannot be pointed at anything else.
export function sound(env, sub) {
  let u; try { u = new URL(sub?.endpoint); } catch { return false; }
  const key = (v, n) => { try { return typeof v === 'string' && unb64(v).length === n; } catch { return false; } };
  return u.href.length < 1000 && (u.protocol === 'https:' && !u.port && HOSTS.test(u.hostname) || !!env.TEST_PUSH && u.origin === env.TEST_PUSH) && key(sub.keys?.p256dh, 65) && key(sub.keys?.auth, 16);
}

const hkdf = async (salt, secret, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt, info }, await crypto.subtle.importKey('raw', secret, 'HKDF', false, ['deriveBits']), n * 8));
export async function encrypt(text, { p256dh, auth }) {
  const theirs = unb64(p256dh), pair = await crypto.subtle.generateKey(EC, true, ['deriveBits']), ours = await crypto.subtle.exportKey('raw', pair.publicKey);
  const shared = await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', theirs, EC, false, []) }, pair.privateKey, 256);
  const secret = await hkdf(unb64(auth), shared, join(utf('WebPush: info\0'), theirs, ours), 32), salt = crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey('raw', await hkdf(salt, secret, utf('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const body = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await hkdf(salt, secret, utf('Content-Encoding: nonce\0'), 12) }, key, join(utf(text), new Uint8Array([2])));
  return join(salt, new Uint8Array([0, 0, 16, 0, 65]), ours, body); // salt, record size 4096, key length, key, message
}
async function pass(k, origin) {
  const part = v => b64(utf(JSON.stringify(v))), text = part({ typ: 'JWT', alg: 'ES256' }) + '.' + part({ aud: origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITE });
  const key = await crypto.subtle.importKey('jwk', JSON.parse(k.private), SIGN, false, ['sign']);
  return `vapid t=${text}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, utf(text)))}, k=${k.public}`;
}

// Sends to every device given and forgets the ones that no longer exist. Returns how many took it.
export async function push(env, owner, devices, message, seconds = 1800) {
  const k = await keys(env.DB), text = JSON.stringify(message);
  const took = await Promise.all(devices.map(async d => {
    const { origin, host } = new URL(d.endpoint);
    try {
      const r = await fetch(d.endpoint, {
        method: 'POST', signal: AbortSignal.timeout(15000), body: await encrypt(text, d),
        // A nudge that cannot be delivered in time is dropped, and a newer one replaces it. High wakes a sleeping phone.
        headers: { authorization: await pass(k, origin), 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: String(seconds), urgency: 'high', topic: message.topic },
      });
      if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM push_devices WHERE owner = ?1 AND endpoint = ?2').bind(owner, d.endpoint).run();
      if (!r.ok) console.error(JSON.stringify({ push: host, status: r.status, topic: message.topic }));
      return r.ok;
    } catch (e) { console.error(JSON.stringify({ push: host, error: String(e?.message || e), topic: message.topic })); return false; }
  }));
  return took.filter(Boolean).length;
}
