// Pure logic: dates, repeating events, typed phrases, calendar files. No DOM here.
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const pad = n => String(n).padStart(2, '0');
const key = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return key(d); };
const dow = k => toDate(k).getDay();
const daysBetween = (a, b) => Math.round((Date.UTC(...ymd(b)) - Date.UTC(...ymd(a))) / 864e5);
const ymd = k => { const [y, m, d] = k.split('-').map(Number); return [y, m - 1, d]; };
const monthLen = (y, m) => new Date(y, m + 1, 0).getDate();
const weekStart = (k, first = 1) => addDays(k, -((dow(k) - first + 7) % 7));
const dayOfYear = k => daysBetween(k.slice(0, 4) + '-01-01', k) + 1;
const yearLen = y => monthLen(y, 1) === 29 ? 366 : 365;

function fmtTime(min, h24) {
  const h = Math.floor(min / 60) % 24, m = min % 60;
  if (h24) return `${pad(h)}:${pad(m)}`;
  return `${h % 12 || 12}${m ? ':' + pad(m) : ''}${h < 12 ? 'am' : 'pm'}`;
}
const fmtDur = m => m < 60 ? `${m} min` : `${+(m / 60).toFixed(2)} h`;
function fmtDay(k, today) {
  if (today) {
    const n = daysBetween(today, k);
    if (n === 0) return 'Today';
    if (n === 1) return 'Tomorrow';
    if (n === -1) return 'Yesterday';
  }
  const d = toDate(k), y = today && k.slice(0, 4) !== today.slice(0, 4) ? ' ' + d.getFullYear() : '';
  return `${DAYS[d.getDay()].slice(0, 3)}, ${MONTHS[d.getMonth()].slice(0, 3)} ${d.getDate()}${y}`;
}

/* An event: {t, d:'YYYY-MM-DD', s:start minute or null for all day, m:minutes, d2:last day of an all-day event,
   rep:{f:'day'|'week'|'month'|'year', n:every n, days:[0-6], until}, skip:{date:true}} */
function occurs(ev, k) {
  if (k < ev.d || ev.skip?.[k]) return false;
  const r = ev.rep;
  if (!r) return k === ev.d || (ev.s == null && !!ev.d2 && k <= ev.d2);
  if (r.until && k > r.until) return false;
  const n = r.n || 1;
  if (r.f === 'day') return daysBetween(ev.d, k) % n === 0;
  if (r.f === 'week') {
    const days = r.days?.length ? r.days : [dow(ev.d)];
    return days.includes(dow(k)) && daysBetween(weekStart(ev.d), weekStart(k)) / 7 % n === 0;
  }
  const [y, m, d] = ymd(k), [y0, m0, d0] = ymd(ev.d);
  if (d !== Math.min(d0, monthLen(y, m))) return false;
  const months = (y - y0) * 12 + m - m0;
  return r.f === 'month' ? months % n === 0 : m === m0 && (y - y0) % n === 0;
}
function repText(r) {
  if (!r) return '';
  const n = r.n || 1, u = { day: 'day', week: 'week', month: 'month', year: 'year' }[r.f];
  let s = n === 1 ? `Every ${u}` : `Every ${n} ${u}s`;
  if (r.f === 'week' && r.days?.length) {
    const d = [...r.days].sort((a, b) => (a || 7) - (b || 7));
    s = d.join() === '1,2,3,4,5' && n === 1 ? 'Every weekday'
      : (n === 1 ? 'Every ' : s + ' on ') + d.map(x => DAYS[x].slice(0, 3)).join(', ');
  }
  return s + (r.until ? ` until ${fmtDay(r.until)}` : '');
}

/* Turns "Dentist tue 11am" or "Walk every day 8am until 30 jan" into its parts. */
function parse(text, base, today = base) {
  let s = ' ' + text.trim().replace(/\s+/g, ' ') + ' ';
  const L = '(?<=[\\s,])', R = '(?=[\\s,.!]|$)';
  const take = (src, fn) => {
    const m = s.match(new RegExp(L + src + R, 'i'));
    if (!m) return false;
    const r = fn(m);
    if (r === false) return false;
    s = s.slice(0, m.index) + ' ' + s.slice(m.index + m[0].length);
    return true;
  };
  const DN = '(?:sun(?:day)?|mon(?:day)?|tue(?:s|sday)?|wed(?:s|nesday)?|thu(?:r|rs|rsday)?|fri(?:day)?|sat(?:urday)?)';
  const MN = '(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sept?(?:ember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)';
  const dn = w => DAYS.findIndex(d => d.slice(0, 3).toLowerCase() === w.slice(0, 3).toLowerCase());
  const mn = w => MONTHS.findIndex(d => d.slice(0, 3).toLowerCase() === w.slice(0, 3).toLowerCase());
  const mk = (y, m, d) => {
    if (m < 0 || m > 11 || d < 1) return false;
    const explicit = y != null;
    if (!explicit) y = +today.slice(0, 4);
    if (y < 100) y += 2000;
    if (d > monthLen(y, m)) return false;
    let k = `${y}-${pad(m + 1)}-${pad(d)}`;
    if (!explicit && k < today) k = `${y + 1}-${k.slice(5)}`;
    return k;
  };
  const date = () => {
    let k = null; const set = v => v === false ? false : (k = v, true);
    take('(?:on )?(\\d{4})-(\\d\\d)-(\\d\\d)', m => set(mk(+m[1], m[2] - 1, +m[3])))
      || take('(?:on )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?' + MN + '(?:,? (20\\d\\d))?', m => set(mk(m[3] ? +m[3] : null, mn(m[2]), +m[1])))
      || take('(?:on )?' + MN + ' (\\d{1,2})(?:st|nd|rd|th)?(?:,? (20\\d\\d))?', m => set(mk(m[3] ? +m[3] : null, mn(m[1]), +m[2])))
      || take('(?:on )?(\\d{1,2})/(\\d{1,2})(?:/(\\d{2,4}))?', m => set(mk(m[3] ? +m[3] : null, m[2] - 1, +m[1])))
      || take('day after tomorrow', () => set(addDays(today, 2)))
      || take('(?:tomorrow|tmrw|tmr|tom)', () => set(addDays(today, 1)))
      || take('today', () => set(today))
      || take('in (\\d{1,3}|a) (day|week)s?', m => set(addDays(today, (m[1] === 'a' ? 1 : +m[1]) * (m[2].toLowerCase() === 'week' ? 7 : 1))))
      || take('next week', () => set(addDays(weekStart(today), 7)))
      || take('next (' + DN + ')', m => set(addDays(weekStart(today), 7 + (dn(m[1]) + 6) % 7)))
      || take('(?:on |this )?(' + DN + ')', m => set(addDays(today, (dn(m[1]) - dow(today) + 7) % 7)));
    return k;
  };
  const out = { title: '', d: null, s: null, m: 60, rep: null, cat: null };
  take('#(\\w+)', m => { out.cat = m[1].toLowerCase(); });

  let evening = null;
  take('every (morning|evening|night)', m => { out.rep = { f: 'day' }; evening = { morning: 480, evening: 1140, night: 1260 }[m[1].toLowerCase()]; })
    || take('(?:every ?day|daily)', () => { out.rep = { f: 'day' }; })
    || take('(?:every weekday|(?:on )?weekdays)', () => { out.rep = { f: 'week', days: [1, 2, 3, 4, 5] }; })
    || take('every (other|\\d{1,2}) (day|week|month|year)s?', m => { const n = m[1].toLowerCase() === 'other' ? 2 : +m[1]; if (!n) return false; out.rep = { f: m[2].toLowerCase(), n }; })
    || take('every (' + DN + '(?:(?: ?, ?| and | ?& ?| )' + DN + ')*)', m => { out.rep = { f: 'week', days: [...new Set(m[1].match(new RegExp(DN, 'gi')).map(dn))] }; })
    || take('(?:every week|weekly)', () => { out.rep = { f: 'week' }; })
    || take('(?:every month|monthly)', () => { out.rep = { f: 'month' }; })
    || take('(?:every year|yearly)', () => { out.rep = { f: 'year' }; });

  let dur = null, end = null;
  take('for (\\d+(?:\\.\\d+)?) ?(h|hrs?|hours?|m|mins?|minutes?)', m => { dur = Math.round(m[1] * (/^h/i.test(m[2]) ? 60 : 1)); if (!dur || dur > 1440) { dur = null; return false; } });

  const mins = (h, m, ap) => {
    h = +h; m = +(m || 0);
    if (m > 59) return null;
    if (ap) { if (h < 1 || h > 12) return null; h = h % 12 + (/^p/i.test(ap) ? 12 : 0); }
    else if (h > 23) return null;
    return h * 60 + m;
  };
  const guess = (h, m) => mins(h, m, +h >= 1 && +h <= 6 ? 'pm' : +h === 12 ? 'pm' : null);
  const T = '(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)?';
  take('(from |at )?' + T + ' ?(-|–|to|till|until) ?' + T, m => {
    const [, lead, h1, m1, a1, word, h2, m2, a2] = m;
    if (!a1 && !a2 && !(m1 && m2) && !/from/i.test(lead || '')) return false;
    if (/until/i.test(word) && !a2 && !m2) return false;
    let b = a2 ? mins(h2, m2, a2) : null, a;
    if (a1) a = mins(h1, m1, a1);
    else if (a2) { a = mins(h1, m1, a2); if (a != null && b != null && a >= b) a = mins(h1, m1, 'am'); }
    else a = m1 ? mins(h1, m1) : guess(h1, m1);
    if (a == null) return false;
    if (b == null) { b = mins(h2, m2); if (b != null && b <= a && +h2 <= 12) b = (b % 720) + 720; }
    if (b == null) return false;
    out.s = a; end = b > a ? b : b + 1440;
  })
    || take('(?:at |@ ?)?(\\d{1,2})(?:[:.](\\d\\d))? ?(am|pm)', m => { const v = mins(m[1], m[2], m[3]); if (v == null) return false; out.s = v; })
    || take('(?:at |@ ?)?(\\d{1,2}):(\\d\\d)', m => { const v = mins(m[1], m[2]); if (v == null) return false; out.s = v; })
    || take('(?:at |@ ?)(\\d{1,2})', m => { const v = guess(m[1]); if (v == null) return false; out.s = v; })
    || take('(?:at )?noon', () => { out.s = 720; })
    || take('(?:at )?midnight', () => { out.s = 0; });
  if (take('tonight', () => {})) { out.d = today; if (out.s == null) out.s = 1200; }
  if (out.s == null && evening != null) out.s = evening;
  out.m = end != null ? end - out.s : dur || 60;
  if (dur && out.s == null) s += ` for ${fmtDur(dur)}`;

  if (out.rep) {
    const at = s.search(/\suntil\s/i);
    if (at >= 0) {
      const head = s.slice(0, at + 1), tail = s.slice(at + 6);
      s = tail; const u = date();
      if (u) { out.rep.until = u; s = head + s; } else s = head + 'until' + tail;
    }
  }
  out.d = date() || out.d;
  out.dated = !!out.d;
  if (!out.d) out.d = base;
  if (out.rep?.f === 'week' && out.rep.days) while (!out.rep.days.includes(dow(out.d))) out.d = addDays(out.d, 1);
  out.title = s.replace(/\s+/g, ' ').replace(/\s+,/g, ',').trim().replace(/^[,\-–]\s*|\s*[,\-–]$/g, '').replace(/\s+(on|at|from|by)$/i, '').trim();
  if (out.title) out.title = out.title[0].toUpperCase() + out.title.slice(1);
  return out;
}

const GUESS = [
  ['health', /\b(gym|run|walk|yoga|workout|swim|cycle|doctor|dentist|therapy|physio|medicine|checkup|stretch)\b/i],
  ['work', /\b(meeting|call|standup|deep work|client|review|deadline|interview|office|project|invoice|class|lecture|exam|study)\b/i],
  ['family', /\b(mom|mum|dad|mother|father|sister|brother|family|kids|school|parents|grandma|grandpa)\b/i],
  ['friends', /\b(friend|friends|party|drinks|brunch|birthday|movie|hangout)\b/i],
];
const guessCat = t => GUESS.find(g => g[1].test(t))?.[0] || 'personal';

/* Side-by-side columns for overlapping events. Items need s and m; returns {i, col, cols}. */
function lanes(items) {
  const list = items.map(i => ({ i, a: i.s, b: Math.min(1440, Math.max(i.s + i.m, i.s + 25)) })).sort((x, y) => x.a - y.a || y.b - x.b);
  let group = [], ends = [], max = -1; const out = [];
  const close = () => { group.forEach(g => { g.cols = ends.length; out.push(g); }); group = []; ends = []; max = -1; };
  for (const g of list) {
    if (group.length && g.a >= max) close();
    let c = ends.findIndex(e => e <= g.a); if (c < 0) c = ends.length;
    ends[c] = g.b; g.col = c; group.push(g); max = Math.max(max, g.b);
  }
  close(); return out;
}

/* Reads a calendar file (.ics) exported from Google, Apple, Outlook and others. */
function zoned(y, mo, d, h, mi, tz) { // wall time in tz -> local Date
  const utc = Date.UTC(y, mo, d, h, mi);
  try {
    const f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
    const off = t => { const p = Object.fromEntries(f.formatToParts(t).map(x => [x.type, +x.value])); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t; };
    let t = utc - off(utc); t = utc - off(t);
    return new Date(t);
  } catch { return new Date(y, mo, d, h, mi); }
}
function icsDate(v, params) {
  const m = v.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d*(Z)?)?/);
  if (!m) return null;
  if (!m[4]) return { d: `${m[1]}-${m[2]}-${m[3]}`, s: null, ts: Date.UTC(+m[1], m[2] - 1, +m[3]) };
  const n = [+m[1], m[2] - 1, +m[3], +m[4], +m[5]], tz = params.match(/TZID="?([^";:]+)/)?.[1];
  const d = m[6] ? new Date(Date.UTC(...n)) : tz ? zoned(...n, tz) : new Date(...n);
  return { d: key(d), s: d.getHours() * 60 + d.getMinutes(), ts: d.getTime() };
}
const hash = s => { let a = 5381, b = 52711; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = (a * 33 ^ c) >>> 0; b = (b * 31 + c) >>> 0; } return a.toString(36) + b.toString(36); };
function parseIcs(text, from) {
  const lines = text.replace(/\r\n?/g, '\n').replace(/\n[ \t]/g, '').split('\n');
  const evs = [], byUid = {}, over = []; let e = null, deep = 0, simplified = 0, old = 0;
  const clean = v => v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1').trim();
  for (const l of lines) {
    if (l === 'BEGIN:VEVENT') { e = { ex: [] }; deep = 0; continue; }
    if (!e) continue;
    if (l === 'END:VEVENT') { evs.push(e); e = null; continue; }
    if (l.startsWith('BEGIN:')) { deep++; continue; }
    if (l.startsWith('END:')) { deep--; continue; }
    if (deep) continue;
    const m = l.match(/^([A-Z-]+)((?:;[^:"]*(?:"[^"]*")?[^:"]*)*):(.*)$/); if (!m) continue;
    const [, n, p, v] = m;
    if (n === 'SUMMARY') e.t = clean(v); else if (n === 'UID') e.uid = v;
    else if (n === 'DESCRIPTION') e.note = clean(v).slice(0, 2000);
    else if (n === 'STATUS') e.status = v; else if (n === 'RRULE') e.rr = v; else if (n === 'DURATION') e.du = v;
    else if (n === 'DTSTART') e.a = icsDate(v, p); else if (n === 'DTEND') e.b = icsDate(v, p);
    else if (n === 'RECURRENCE-ID') e.rid = icsDate(v, p);
    else if (n === 'EXDATE') v.split(',').forEach(x => { const d = icsDate(x, p); if (d) e.ex.push(d.d); });
  }
  const out = [];
  for (const x of evs) {
    if (!x.a) continue;
    if (x.rid) over.push(x);
    if (x.status === 'CANCELLED') continue;
    const ev = { k: 'ev', t: x.t || 'Untitled', d: x.a.d, s: x.a.s, m: 60, cat: guessCat(x.t || ''), note: x.note || '', rep: null, src: 'ics' };
    if (ev.s != null) {
      const du = x.du?.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?/);
      ev.m = x.b ? Math.max(5, Math.round((x.b.ts - x.a.ts) / 6e4)) : du ? (du[1] | 0) * 1440 + (du[2] | 0) * 60 + (du[3] | 0) || 60 : 60;
    } else if (x.b && addDays(x.b.d, -1) > ev.d) ev.d2 = addDays(x.b.d, -1);
    if (x.rr && !x.rid) {
      const r = Object.fromEntries(x.rr.split(';').map(q => q.split('=')));
      const f = { DAILY: 'day', WEEKLY: 'week', MONTHLY: 'month', YEARLY: 'year' }[r.FREQ];
      if (!f || (r.BYDAY && f !== 'week' && /\d|,/.test(r.BYDAY)) || (r.BYMONTHDAY && +r.BYMONTHDAY !== +ev.d.slice(8))) simplified++;
      else {
        ev.rep = { f, n: +r.INTERVAL || 1 };
        if (f === 'week' && r.BYDAY) ev.rep.days = r.BYDAY.split(',').map(q => ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'].indexOf(q)).filter(q => q >= 0);
        if (r.UNTIL) ev.rep.until = icsDate(r.UNTIL, '').d;
        if (r.COUNT) { let c = +r.COUNT, k = ev.d, last = k; for (let i = 0; c > 0 && i < 8000; i++, k = addDays(k, 1)) if (occurs(ev, k)) { c--; last = k; } ev.rep.until = last; }
      }
    }
    if (x.ex.length) ev.skip = Object.fromEntries(x.ex.map(q => [q, true]));
    ev.id = 'ev-i' + hash((x.uid || ev.t + ev.d + ev.s) + (x.rid ? '|' + x.rid.d : ''));
    if (!x.rid && x.uid) byUid[x.uid] = ev;
    out.push(ev);
  }
  over.forEach(x => { const p = byUid[x.uid]; if (p) (p.skip ||= {})[x.rid.d] = true; });
  const keep = out.filter(e => { const last = e.rep ? e.rep.until || '9999' : e.d2 || e.d; if (last < from) { old++; return false; } return true; });
  return { events: keep, simplified, old };
}
if (typeof module !== 'undefined') module.exports = { parse, occurs, parseIcs, lanes, repText, fmtDay, addDays, dayOfYear, weekStart };
