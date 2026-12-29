// The water card: how much, how that compares with the pace, and one tap to log.
const WAVE = 'M-60 12q19-11 38 0' + 't38 0'.repeat(8) + 'V150H-60z'; // three crests wider than the glass, so it can slide without an edge
const Water = app => {
  const { Store, ic, A, card, setup, day, D, act, form, F, FX, after, time, today, nowMin, viewed, uid, nudge } = app;
  const hm = v => { const [h, m] = v.split(':'); return h * 60 + +m; };
  const add = (ml, at) => { const k = viewed(); act(`${ml} ml logged`, () => D(k, { drinks: { [uid('w')]: { ml, at } } })); after(() => { FX.pop(document.getElementById('wn')); FX.drop(document.getElementById('glass'), 108 * (1 - Math.min(1, drunk(day(k), setup()) / goalOf(day(k), setup())))); }); };
  const nowOn = () => viewed() === today() ? nowMin() : null;

  // What was drunk over the day as a step line, against the pace as a dashed one.
  function line(d, p, now) {
    const W = 300, H = 74, a = Math.min(p.from, ...drinksOf(d).filter(x => x.at != null).map(x => x.at)), b = Math.max(p.to, now ?? 0), top = Math.max(p.goal, p.ml);
    const X = m => ((m - a) / (b - a) * W).toFixed(1), Y = ml => (H - 3 - ml / top * (H - 8)).toFixed(1);
    let sum = p.ml - drinksOf(d).filter(x => x.at != null).reduce((q, x) => q + x.ml, 0), path = `M0 ${Y(sum)}`;
    for (const x of drinksOf(d)) if (x.at != null) { sum += x.ml; path += `H${X(x.at)}V${Y(sum)}`; }
    const end = now == null ? W : X(Math.max(a, now)); path += `H${end}`;
    const dots = drinksOf(d).filter(x => x.at != null); let run = p.ml - dots.reduce((q, x) => q + x.ml, 0);
    return `<div class="wline"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="${litres(p.ml)} litres so far. The pace for now is ${litres(p.want)}."><path d="M0 ${H - 3}H${W}" stroke="var(--line)"/><path d="${path}V${H - 3}H0z" fill="var(--acc)" opacity=".16"/><path d="M${X(p.from)} ${Y(0)}L${X(p.to)} ${Y(p.goal)}" stroke="var(--mute)" stroke-dasharray="4 5" stroke-width="1.500"/><path d="${path}" stroke="var(--acc)" stroke-width="2" stroke-linejoin="round"/></svg>
      ${dots.map(x => { run += x.ml; return `<button style="left:${X(x.at) / W * 100}%;top:${Y(run) / H * 100}%" title="${x.ml} ml at ${time(x.at)}" aria-label="${x.ml} ml at ${time(x.at)}, tap to change" ${A('drink', x.id)}></button>`; }).join('')}</div><div class="row mono wax"><span class="grow">${time(p.from)}</span><span>dashed: your pace</span><span class="grow" style="text-align:right">${time(p.to)}</span></div>`;
  }

  function say(p, k) {
    if (k < today()) return p.left ? `${p.left} ml short of the goal` : 'Goal reached';
    if (k > today()) return `Goal ${litres(p.goal)} L`;
    const short = p.reach < p.goal && p.state !== 'early';
    return { done: 'Goal reached. Well done.', early: `Starts at ${time(p.from)}`, fine: `On pace. Next glass by ${time(p.next)}.`,
      behind: short ? `Too far behind to rush. Aim for ${litres(p.reach)} L.` : `${Math.round(p.behind / 50) * 50} ml behind. Drink ${p.sip} ml now.`, late: 'Nearly bedtime. Small sips only.' }[p.state];
  }
  return {
    card(k) {
      const d = day(k), s = setup(), isT = k === today(), now = isT ? nowMin() : null, p = pace(d, s, isT ? now : k < today() ? 1440 : 0), e = extra(d);
      const lift = 122 * (1 - Math.min(1, p.ml / p.goal)), mark = 122 * (1 - Math.min(1, p.want / p.goal)), all = drinksOf(d), sizes = [...new Set([s.ml, s.bottle])];
      const dry = isT && drySpell(Array.from({ length: 14 }, (_, i) => day(addDays(k, -1 - i))), s);
      return card('drop', 'Water', `${Math.min(999, Math.round(p.ml / p.goal * 100))}%`, `<div class="row" style="gap:14px"><svg class="glass" id="glass" viewBox="0 0 104 132" aria-hidden="true"><defs><linearGradient id="wg" x1="0" y1="0" x2="0" y2="1"><stop stop-color="var(--mid)"/><stop offset="1" stop-color="var(--acc)"/></linearGradient><clipPath id="gc"><path d="M7 5h90l-8 113q-1 9-10 9H25q-9 0-10-9z"/></clipPath></defs><g clip-path="url(#gc)"><rect width="104" height="132" fill="var(--bg)" opacity=".55"/><g class="level" style="transform:translateY(${lift}px)"><g class="sway"><path class="wave far" d="${WAVE}" fill="var(--mid)" opacity=".45"/><path class="wave" d="${WAVE}" fill="url(#wg)"/>${p.ml ? '<circle class="bub" cx="34" cy="100" r="2.5"/><circle class="bub" cx="58" cy="108" r="1.8"/><circle class="bub" cx="74" cy="96" r="3"/>' : ''}</g></g><rect x="19" y="16" width="7" height="88" rx="3.5" fill="#fff" opacity=".3"/>${isT && p.left ? `<path class="level" style="transform:translateY(${mark}px)" d="M0 8H104" stroke="var(--ink)" stroke-width="2" stroke-dasharray="5 5" opacity=".75"/>` : ''}</g><path d="M7 5h90l-8 113q-1 9-10 9H25q-9 0-10-9z" fill="none" stroke="var(--mute)" stroke-width="2" opacity=".7"/><path class="drop" d="M52 0q9 12 9 18a9 9 0 0 1-18 0q0-6 9-18z" fill="var(--mid)" opacity="0"/></svg><div><p class="big" id="wn">${litres(p.ml)}</p><p class="mono" style="margin-top:12px">of ${litres(p.goal)} litres</p></div></div>
        <p class="wsay ${p.state === 'behind' && isT ? 'low' : ''}" role="status">${say(p, k)}</p>
        ${e.ml ? `<p class="mono">+${e.ml} ml for ${e.why}</p>` : ''}
        <div class="row wrap">${sizes.map((ml, i) => `<button class="btn ${i ? '' : 'go'}" aria-label="Log ${ml} millilitres" ${A('drank', ml)}>${ic('plus')}${ml} ml</button>`).join('')}<button class="btn" ${A('drinkother')}>Other</button></div>
        ${all.some(x => x.at != null) ? line(d, p, now) : ''}
        ${dry ? `<p class="mute">${dry.name} are your dry spell, about ${dry.ml} ml short.</p>` : ''}
        ${isT && nudge.state === 'off' ? `<button class="btn end" ${A('nudgeon')}>${nudge.busy ? 'Turning on' : 'Nudge me when I fall behind'}</button>` : ''}`, 'c-water o3');
    },
    actions: {
      drank(x) { add(+x, nowOn()); },
      drinkother() { const at = nowOn(); form('What did you drink?', `<div class="fields">${F('ml', 'Millilitres', '', 'number', 'min="10" max="3000" inputmode="numeric" required')}${F('at', 'When', at == null ? '' : `${pad(Math.floor(at / 60))}:${pad(at % 60)}`, 'time')}</div>`, f => add(Math.min(3000, Math.max(10, Math.round(+f.get('ml')) || 250)), f.get('at') ? hm(f.get('at')) : null)); },
      drink(id) {
        const k = viewed(), x = day(k).drinks?.[id]; if (!x) return;
        form('This drink', `<div class="fields">${F('ml', 'Millilitres', x.ml, 'number', 'min="10" max="3000" inputmode="numeric" required')}${F('at', 'When', `${pad(Math.floor(x.at / 60))}:${pad(x.at % 60)}`, 'time', 'required')}</div>`,
          f => D(k, { drinks: { [id]: { ml: Math.min(3000, Math.max(10, Math.round(+f.get('ml')) || x.ml)), at: hm(f.get('at')) } } }), () => act('Drink removed', () => D(k, { drinks: { [id]: null } })));
      },
    },
  };
};
