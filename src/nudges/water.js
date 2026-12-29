// Speaks up only when drinking has fallen behind the day's pace, and less often when it is being ignored.
import { POUR, drinksOf, litres, pace } from '../../shared/pace.js';

const MOST = 6; // a day

export const water = {
  id: 'water', name: 'Water', about: 'Only when you fall behind your pace',
  async due({ date, now, settings: s, sent, get, rows }) {
    const [walk] = await rows("SELECT SUM(json_extract(v, '$.m')) AS m FROM items WHERE owner = ?1 AND id LIKE 'walk-%' AND json_extract(v, '$.d') = ?2", date);
    const d = { ...await get('day-' + date), km: (walk?.m || 0) / 1000 }, p = pace(d, s, now), last = drinksOf(d).at(-1)?.at ?? -999;
    if (p.state !== 'behind' || now >= p.to || now < p.from + 60 || sent.length >= MOST || now - last < 40) return null;
    const ignored = sent.filter(m => m > last).length;
    if (sent.length && now - sent.at(-1) < (ignored > 1 ? 150 : 75)) return null;
    const pour = ml => ({ title: `Drank ${ml} ml`, say: `${ml} ml logged`, ops: [{ id: 'day-' + date, op: 'patch', p: { k: 'day', drinks: { [`w-${date}-${now}`]: { ml, at: '$now' } } } }] });
    const glass = +s.ml || POUR.ml, bottle = +s.bottle || POUR.bottle;
    return {
      title: `Time for ${p.sip} ml of water`,
      body: `${litres(p.ml)} of ${litres(p.goal)} L so far, ${Math.round(p.behind / 50) * 50} ml behind your pace.` + (p.reach < p.goal ? ` Don’t rush the rest. ${litres(p.reach)} L is a good aim for today.` : ''),
      actions: [...new Set([glass, bottle])].map(pour),
    };
  },
};
