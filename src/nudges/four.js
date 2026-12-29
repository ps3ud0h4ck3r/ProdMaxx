// Late in the evening, once: writing or walking has not reached even its small version, and there is still time for that.
// Water and the reel have nudges of their own.
import { FOUR, fourPlan } from '../../shared/four.js';
import { hoursOf } from '../../shared/pace.js';

const BEFORE_QUIET = 60; // minutes before the quiet end of the day, which is an hour and a half before bed

export const four = {
  id: 'four', name: 'Save the day', about: 'Once in the evening, if writing or walking has not started',
  async due({ date, now, settings: s, sent, get, all, rows }) {
    if (date < FOUR.from || sent.length) return null;
    const d = await get('day-' + date), { to } = hoursOf(d, s);
    if (now < to - BEFORE_QUIET || now >= to + 30 || d?.light || d?.shut) return null;
    const open = [], book = (await all('book')).filter(b => !b.shut).sort((a, b) => b.at - a.at)[0];
    if (book && await writes(book, date, rows)) {
      const min = fourPlan(s, 'write', book.unit).min;
      if (!((d?.wrote?.[book.id] || 0) >= min)) open.push(`${min} ${book.unit === 'pages' ? (min === 1 ? 'page' : 'pages') : 'words'}`);
    }
    const [walk] = await rows("SELECT SUM(json_extract(v, '$.m')) AS m FROM items WHERE owner = ?1 AND id LIKE 'walk-%' AND json_extract(v, '$.d') = ?2", date), km = fourPlan(s, 'walk').min;
    if ((walk?.m || 0) < km * 1000) open.push(`a ${km} km walk`);
    if (!open.length) return null;
    return { title: 'Small still counts', body: `${open.join(' and ').replace(/^./, c => c.toUpperCase())} ${open.length > 1 || /^\d.*s$/.test(open[0]) ? 'are' : 'is'} enough to make today count.` };
  },
};
async function writes(b, date, rows) {
  const last = new Date(Date.parse(b.due) - (b.rev || 0) * 864e5).toISOString().slice(0, 10);
  if (date < b.from || date > last || (b.days?.length && !b.days.includes(new Date(date).getUTCDay()))) return false;
  const [w] = await rows("SELECT SUM(j.value) AS n FROM items, json_each(items.v, '$.wrote') j WHERE items.owner = ?1 AND items.id LIKE 'day-%' AND items.v IS NOT NULL AND j.key = ?2", b.id);
  return (b.have || 0) + (w?.n || 0) < b.goal;
}
