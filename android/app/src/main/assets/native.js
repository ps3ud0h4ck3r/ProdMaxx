// Connects the shared walk screen to the Android app.
const phone = window.ProdMaxxWalk;
let segs = [], known = -1;
function state() {
  const s = JSON.parse(phone.state(known));
  if (!s.on) { segs = []; known = -1; } else if (s.segs) { segs = s.segs; known = s.n; }
  return { ...s, m: s.m || 0, segs };
}
const first = state();
document.documentElement.dataset.look = first.look;
const source = {
  state,
  start: () => phone.start(),
  end() {
    const w = JSON.parse(phone.end());
    if (!(w.m >= 20)) return;
    phone.keep(JSON.stringify({ a: w.a, z: Date.now(), m: Math.round(w.m), p: WalkMath.pack(w.segs), t: WalkMath.packTimes(w.segs, w.a), ...(w.steps > 0 && { s: w.steps }) }));
  },
  again: first.last ? () => phone.again() : null,
};
WalkScreen.open(document.getElementById('walk'), { source, goal: first.goal, before: first.before, close: () => phone.close() });
