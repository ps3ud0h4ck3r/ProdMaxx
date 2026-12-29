// One reel a day. With a finished reel waiting, one nudge at the time they like to post. With none, an earlier one
// too, while there is still time to make it. Quiet once the day has a reel, and on light days.
export const POST_BY = '19:00';
const HEAD_START = 240, LATE = 180, EARLIEST = 540;
const LEFT = ['script, shoot, edit and post', 'shoot, edit and post', 'edit and post'];

export const reel = {
  id: 'reel', name: 'Reel', about: 'At your posting time, and earlier if none is finished',
  async due({ date, now, settings: s, sent, get, all }) {
    const [h, m] = (/^\d\d:\d\d$/.test(s.reelBy) ? s.reelBy : POST_BY).split(':').map(Number), by = h * 60 + m;
    const early = Math.min(by, Math.max(EARLIEST, by - HEAD_START));
    if (date < (s.reelFrom || '2027-01-01') || now < early || now >= by + LATE || sent.some(x => x >= by) || (now < by && sent.length)) return null;
    const reels = await all('reel');
    if (reels.some(r => r.done === date) || (await get('day-' + date))?.light) return null;
    const open = reels.filter(r => !r.done), ready = open.filter(r => r.st === 3).sort((a, b) => (a.o ?? a.mv) - (b.o ?? b.mv));
    if (ready.length) return now < by ? null : {
      title: 'Time to post your reel', body: `“${ready[0].t}” is ready.${ready.length > 1 ? ` ${ready.length - 1} more in the bank after it.` : ' It is the last one in your bank.'}`,
      // The whole reel goes along, so the tap still counts if the reel was deleted meanwhile.
      actions: [{ title: 'I posted it', say: 'Reel posted', ops: [{ id: ready[0].id, op: 'patch', p: { k: 'reel', t: ready[0].t, at: ready[0].at ?? ready[0].mv, mv: ready[0].mv, st: 3, done: date } }] }],
    };
    const near = open.sort((a, b) => b.st - a.st || a.mv - b.mv)[0];
    return { title: 'No reel ready for today yet', body: near ? `Closest: “${near.t}”. Left to do: ${LEFT[near.st] || LEFT[0]}.` : 'Pick one idea and keep it short.' };
  },
};
