// Nudges: notifications that are sent only when something is still needed. Runs every five minutes.
//
// A topic is one file here plus its place in TOPICS. It has:
//   id     short name, also the switch in settings.nudges and the notification's tag
//   name, about     what Setup shows next to its switch
//   due(c)     returns null, or { title, body, actions } when a nudge should go out now
// c holds: date ('YYYY-MM-DD') and now (minutes since midnight), both in the person's time zone; settings;
//   sent, the minutes of this topic's nudges so far today; get(id) and all(kind), which read planner items and are async;
//   rows(sql, ...values), for anything bigger. ?1 is the owner, so the values start at ?2.
// An action is a button on the notification, two at most: { title, ops, say }. ops are the changes /api/items takes, and
//   the text '$now' in them becomes the minute it was tapped. say is shown once it is saved. It works without opening the app.
import { push } from '../push.js';
import { four } from './four.js';
import { reel } from './reel.js';
import { water } from './water.js';

export const TOPICS = [water, reel, four];

export function local(ms, tz) {
  const f = zone => Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(ms).map(p => [p.type, p.value]));
  let p; try { p = f(tz || 'UTC'); } catch { p = f('UTC'); }
  return { date: `${p.year}-${p.month}-${p.day}`, now: p.hour * 60 + +p.minute };
}

export async function nudge(env, owner, ms) {
  const db = env.DB, rows = async (sql, ...v) => (await db.prepare(sql).bind(owner, ...v).all()).results;
  const devices = await rows('SELECT endpoint, p256dh, auth FROM push_devices WHERE owner = ?1');
  if (!devices.length) return null;
  const get = async id => { const [r] = await rows('SELECT v FROM items WHERE owner = ?1 AND id = ?2', id); return r?.v ? JSON.parse(r.v) : null; };
  const all = async kind => (await rows("SELECT id, v FROM items WHERE owner = ?1 AND v IS NOT NULL AND json_extract(v, '$.k') = ?2", kind)).map(r => ({ ...JSON.parse(r.v), id: r.id }));
  const settings = await get('settings') || {}, { date, now } = local(ms, settings.tz);
  const sent = await rows('SELECT topic, minute FROM nudges_sent WHERE owner = ?1 AND day = ?2 ORDER BY minute', date);
  if (sent.some(s => now - s.minute < 15)) return null; // topics take turns instead of arriving together
  for (const t of TOPICS) {
    if (settings.nudges?.[t.id] === false) continue;
    let n; try { n = await t.due({ date, now, settings, get, all, rows, sent: sent.filter(s => s.topic === t.id).map(s => s.minute) }); } catch (e) { console.error(JSON.stringify({ nudge: t.id, error: String(e?.message || e) })); }
    if (!n) continue;
    // Written down before it is sent: a nudge that gets lost is better than one that repeats.
    const [claim] = await rows('INSERT OR IGNORE INTO nudges_sent (owner, day, topic, minute) VALUES (?1, ?2, ?3, ?4) RETURNING minute', date, t.id, now);
    if (!claim) return null;
    await db.prepare("DELETE FROM nudges_sent WHERE owner = ?1 AND day < date(?2, '-30 days')").bind(owner, date).run();
    await push(env, owner, devices, { ...n, topic: t.id });
    return t.id;
  }
  return null;
}
