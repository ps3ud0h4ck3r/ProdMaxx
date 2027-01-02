// What the opening shows: four heavy rings, one for each of the Daily 4, lock around the mark.
// Complete by 1.2 seconds, then it keeps moving for as long as loading takes. stage.js says what S offers.
const SCENE = S => {
    const R = [1.5, 1.24, .98, .72], rings = R.map(r => S.add(S.loop(128, u => { const [x, y, a, b] = S.circle(u); return [x * r, y * r, a, b]; }, S.bevel(.075, .095, .03)), 1)), lit = R.map(r => S.add(S.loop(128, u => { const [x, y, a, b] = S.circle(u); return [x * r, y * r, a, b]; }, S.bevel(.083, .012, .004)), 1)), studs = S.add(S.box(.3), 8), mark = S.add(S.box(.1), 7);
    const M = [[-11, 20, 0, 7, 2.25], [11, 20, 0, 7, 2.25], [-5.5, 17, .942, 7.6, 2.05], [5.5, 17, -.942, 7.6, 2.05], [0, 8.6, 0, 4.6, 1.5], [-2.5, 5.2, -.785, 3.9, 1.5], [2.5, 5.2, .785, 3.9, 1.5]];
    return (t, e) => {
      const { ease, sin, cos } = S, lock = t < 1.9 ? ease.io((t - .25) / .95) : 1 - ease.io(((t - 1.9) % 3.4) / .9) + ease.io(((t - 1.9) % 3.4 - 2.3) / 1), come = ease.out(t / .9);
      R.forEach((r, i) => {
        const w = (1 - lock) * (i % 2 ? -1 : 1), a = w * (2.2 + i * .9), b = w * (3.4 - i * .5), k = S.mix(3.2 + i, 1, come), out = ease.in(e * 1.15), z = out * (4 + (3 - i) * .9), G = S.rot(a + out * (i % 2 ? .8 : -.8), b, t * (i % 2 ? .5 : -.5) * 1.2);
        rings[i].put(0, 0, 0, z, G, k, k, k, 0, i === 1 ? .55 : 0, .1); lit[i].put(0, 0, 0, z, G, k, k, k, (.6 + 2.6 * lock) * (.75 + .25 * sin(t * 3 - i)), 1, .4);
        for (const s of [0, 1]) { const q = s * S.PI, x = cos(q) * (r - .13) * k, y = sin(q) * (r - .13) * k; studs.put(i * 2 + s, G[0] * x + G[1] * y, G[3] * x + G[4] * y, z + G[6] * x + G[7] * y, G, .07, .045, .045, 0, 0, .2); }
      });
      const m = ease.back((t - .55) / .55) * (1 - ease.in(e * 1.8)) * .031, Y = S.rot(0, .5 * sin(t * 1.3) * (1 - lock * .4) + (1 - ease.out((t - .5) / .8)) * 3, 0);
      M.forEach(([x, y, a, h, w], i) => { const X = x * m, V = (15.5 - y) * m; mark.put(i, Y[0] * X, V, Y[6] * X, S.mul(Y, S.rot(0, 0, a)), w * m + 1e-5, h * m + 1e-5, 2.6 * m + 1e-5, 1.15, 1, .25); });
      S.core = 1.3; S.power = .85; S.G = S.rot(-.34 + .1 * sin(t * .9), .42 * cos(t * .8), 0); S.cam.eye = [0, 0, S.mix(5.7, 4.2, ease.in(e))];
    };
  };
