// A small WebGL 2 stage: lit metal, glow and a soft ground in the colors of the look.
// A scene gives shapes and moves them: frame(t, e) has t seconds since the start and e from 0 to 1 while it leaves.
const Stage = (() => {
  const TAU = Math.PI * 2, { sin, cos, min, max, hypot, sqrt, PI } = Math;
  const clamp = (x, a = 0, b = 1) => min(b, max(a, x)), mix = (a, b, k) => a + (b - a) * k;
  const ease = { out: x => 1 - (1 - clamp(x)) ** 4, io: x => (x = clamp(x)) < .5 ? 8 * x ** 4 : 1 - (2 - 2 * x) ** 4 / 2, back: x => { x = clamp(x) - 1; return 1 + 2.3 * x ** 3 + 1.3 * x ** 2; }, in: x => clamp(x) ** 3 };
  const rnd = i => { const s = sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  const rot = (x, y, z) => { const a = cos(x), b = sin(x), c = cos(y), d = sin(y), e = cos(z), f = sin(z); return [c * e, b * d * e - a * f, a * d * e + b * f, c * f, b * d * f + a * e, a * d * f - b * e, -d, b * c, a * c]; };
  const mul = (A, B) => { const o = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) o.push(A[r * 3] * B[c] + A[r * 3 + 1] * B[c + 3] + A[r * 3 + 2] * B[c + 6]); return o; };
  const I3 = [1, 0, 0, 0, 1, 0, 0, 0, 1];

  /* ---------- shapes: { v: x y z nx ny nz per corner, i: triangles } ---------- */
  function grid(nu, nv, fn) {
    const v = [], i = [];
    for (let a = 0; a <= nu; a++) for (let b = 0; b <= nv; b++) v.push(...fn(a / nu, b / nv));
    for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) { const p = a * (nv + 1) + b, q = p + nv + 1; i.push(p, q, p + 1, p + 1, q, q + 1); }
    return { v, i };
  }
  const join = l => { const v = [], i = []; for (const g of l) { const o = v.length / 6; for (const x of g.v) v.push(x); for (const x of g.i) i.push(x + o); } return { v, i }; };
  const sides = [[0, 1, 2, 1], [0, 1, 2, -1], [1, 2, 0, 1], [1, 2, 0, -1], [2, 0, 1, 1], [2, 0, 1, -1]];
  // A box from -1 to 1 with rounded edges.
  const box = (r = .14) => join(sides.map(([a, b, c, s]) => { const at = [-1, -1 + r * .3, -1 + r, 1 - r, 1 - r * .3, 1]; return grid(5, 5, (u, w) => { const p = []; p[a] = at[Math.round(u * 5)]; p[b] = at[Math.round(w * 5)]; p[c] = s; const k = p.map(x => clamp(x, r - 1, 1 - r)), d = p.map((x, j) => x - k[j]), l = hypot(...d); return [...k.map((x, j) => x + d[j] / l * r), ...d.map(x => x / l)]; }); }));
  // A flat profile carried round a closed path. path(u) gives x, y and the way out.
  const loop = (n, path, prof) => join(prof.map((p, k) => { const q = prof[(k + 1) % prof.length], l = hypot(q[0] - p[0], q[1] - p[1]), no = (q[1] - p[1]) / l, nz = -(q[0] - p[0]) / l;
    return grid(n, 1, (u, w) => { const [x, y, a, b] = path(u), o = mix(p[0], q[0], w), z = mix(p[1], q[1], w); return [x + a * o, y + b * o, z, a * no, b * no, nz]; }); }));
  const circle = u => [cos(u * TAU), sin(u * TAU), cos(u * TAU), sin(u * TAU)];
  const bevel = (w, h, b) => [[w, -h + b], [w, h - b], [w - b, h], [-w + b, h], [-w, h - b], [-w, -h + b], [-w + b, -h], [w - b, -h]];

  /* ---------- shaders ---------- */
  const ENV = `
uniform vec3 acc,acc2,glow,bg;uniform float light,T;
float strip(vec3 r,vec3 d,vec2 s,float k){float z=dot(r,d);if(z<=.02)return 0.;vec3 x=normalize(cross(vec3(.13,1.,.07),d)),y=cross(d,x);vec2 q=abs(vec2(dot(r,x),dot(r,y))/z)-s;return 1.-smoothstep(-k,k,max(q.x,q.y));}
vec3 env(vec3 r,float k){
  k=.05+k;vec3 c=mix(mix(bg*.6,glow*.55+bg,smoothstep(-.7,.9,r.y)),mix(vec3(.16)+bg*.2,vec3(.8)+bg*.2,smoothstep(-.8,.7,r.y)),light);
  c+=vec3(1.)*3.2*strip(r,normalize(vec3(-.25,1.,.35)),vec2(.75,.28),k);
  c+=mix(acc,vec3(1.),.15)*3.4*strip(r,normalize(vec3(-1.,.12,.3)),vec2(.3,1.1),k);
  c+=acc2*1.7*strip(r,normalize(vec3(1.,.3,.25)),vec2(.1,1.3),k);
  c+=acc*1.3*strip(r,normalize(vec3(.3,-1.,.35)),vec2(.9,.22),k);
  float s=sin(T*1.3);c+=mix(acc2,vec3(1.),.5)*1.5*strip(r,normalize(vec3(s*1.1,.3-.2*s,1.)),vec2(.16,.9),k+.1);c+=(acc*.55+glow*.6)*(1.-light*.6)*pow(max(dot(r,normalize(vec3(-.5,.2,.8))),0.),2.);
  return c;}
vec3 shade(vec3 w,vec3 N,vec3 V,vec3 base,float rough,float core){
  float f=pow(1.-max(dot(N,V),0.),5.);vec3 R=reflect(-V,N),F=mix(base,vec3(1.),f*.9*(1.-rough*.6));
  vec3 c=env(normalize(R+w*.3),rough)*F;c+=base*(.02+mix(.13,.4,light)*max(dot(N,normalize(vec3(-.3,1.,.6))),0.));
  float l=length(w);c+=acc*core*max(dot(N,-w/l),0.)/(.12+l*l)*(.25+base);return c;}`;
  const HEAD = '#version 300 es\nprecision highp float;precision highp int;\n';
  const VS = HEAD + `
layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec4 r0;layout(location=3)in vec4 r1;layout(location=4)in vec4 r2;layout(location=5)in vec4 a;
uniform mat4 VP;uniform mat3 G;
out vec3 W,N;out vec4 A;
void main(){vec3 m=n;
  vec3 s=vec3(r0.x*r0.x+r1.x*r1.x+r2.x*r2.x,r0.y*r0.y+r1.y*r1.y+r2.y*r2.y,r0.z*r0.z+r1.z*r1.z+r2.z*r2.z)+1e-9,k=m/s;vec4 h=vec4(p,1.);
  W=G*vec3(dot(r0,h),dot(r1,h),dot(r2,h));N=G*vec3(dot(r0.xyz,k),dot(r1.xyz,k),dot(r2.xyz,k));A=a;gl_Position=VP*vec4(W,1.);}`;
  const FS = HEAD + ENV + `
in vec3 W,N;in vec4 A;out vec4 o;uniform vec3 eye;uniform float core;
void main(){vec3 n=normalize(N),v=normalize(eye-W),base=mix(mix(vec3(.42),vec3(.74),light)+acc2*.12,acc,A.y);
  o=vec4(shade(W,n,v,base,A.z,core)+mix(acc,vec3(1.),clamp(A.x*.07,0.,.55))*A.x,1.);}`;
  const QUAD = HEAD + `out vec2 uv;void main(){uv=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(uv,0.,1.);uv=uv*.5+.5;}`;
  const BLUR = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D s;uniform vec2 d;uniform float cut;
void main(){vec3 c=vec3(0.);for(int i=-4;i<=4;i++){float w=exp(-float(i*i)*.13);vec3 x=min(texture(s,uv+d*float(i)).rgb,vec3(7.));if(cut>0.){float l=max(x.r,max(x.g,x.b));x*=smoothstep(cut,cut+1.1,l);}c+=x*w;}o=vec4(c/4.86,1.);}`;
  const LAST = HEAD + `in vec2 uv;out vec4 o;uniform sampler2D s,b1,b2;uniform vec3 acc,bgs,glows;uniform float light,hole,show,T,power;uniform vec2 size;
float fall(float x){x=clamp(x,0.,1.);return .5+.5*cos(3.14159*x);}
void main(){vec4 x=texture(s,uv);vec2 q=(uv-.5)*size/min(size.x,size.y);
  vec3 g=mix(bgs,glows,.85*fall(length((uv-vec2(.12,1.06))*vec2(.95,1.35))));g=mix(g,glows,.5*fall(length(q)*1.15));
  vec3 c=vec3(0.);if(x.a>0.){c=x.rgb/x.a;c=pow(1.-exp(-c*1.25),vec3(1./2.2));}
  c=mix(g,c,x.a);vec3 b=(texture(b1,uv).rgb*.55+texture(b2,uv).rgb*.75)*power;b=1.-exp(-b);
  c=light>.5?mix(c,pow(acc,vec3(1./2.2)),clamp(max(b.r,max(b.g,b.b))*.38,0.,.7)):1.-(1.-c)*(1.-pow(b,vec3(.8)));
  float r=length(q),a=1.;if(hole>0.){float w=r-hole;a=smoothstep(0.,.05,w);c+=pow(acc,vec3(1./2.2))*(exp(-abs(w-.04)*16.)*1.1)*step(0.,w);}
  c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233))+T)*43758.5453)-.5)/110.;
  a*=show;o=vec4(clamp(c,0.,1.)*a,a);}`;

  const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255), lin = c => c.map(x => x ** 2.2);

  function make(canvas) {
    const gl = canvas.getContext('webgl2', { alpha: true, antialias: false, depth: false, powerPreference: 'high-performance' });
    if (!gl) return null;
    const half = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float'); gl.getExtension('OES_texture_float_linear');
    const F = half ? gl.RGBA16F : gl.RGBA8, progs = {};
    const prog = (name, vs, fs) => progs[name] ||= (() => {
      const p = gl.createProgram();
      for (const [k, src] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) { const s = gl.createShader(k); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(p, s); }
      gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(name + ': ' + gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(s => gl.getShaderInfoLog(s)).join());
      const u = {}; for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(p, i).name; u[n.replace('[0]', '')] = gl.getUniformLocation(p, n); }
      return { p, u };
    })();
    let P; const use = p => { P = p; gl.useProgram(p.p); };
    const f1 = (n, v) => P.u[n] && gl.uniform1f(P.u[n], v), f3 = (n, v) => P.u[n] && gl.uniform3fv(P.u[n], v);

    let W = 0, H = 0, T, scale = 1;
    const target = (w, h) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, w, h); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; };
    function size() {
      const d = min(devicePixelRatio || 1, 2) * scale, w = max(2, Math.round(canvas.clientWidth * d)), h = max(2, Math.round(canvas.clientHeight * d));
      if (w === W && h === H && T) return; W = canvas.width = w; H = canvas.height = h;
      if (T) { for (const x of [T.s, T.a, T.b, T.c, T.d]) { gl.deleteTexture(x.t); gl.deleteFramebuffer(x.f); } gl.deleteFramebuffer(T.m); T.r.forEach(r => gl.deleteRenderbuffer(r)); }
      const r = [gl.RGBA, 0].map(() => gl.createRenderbuffer()), m = gl.createFramebuffer(), q = x => max(2, x | 0), n = min(4, ...gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES).slice(0, 1));
      gl.bindFramebuffer(gl.FRAMEBUFFER, m);
      [[F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([f, at], i) => { gl.bindRenderbuffer(gl.RENDERBUFFER, r[i]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, f, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, r[i]); });
      T = { r, m, s: target(w, h), a: target(q(w / 4), q(h / 4)), b: target(q(w / 4), q(h / 4)), c: target(q(w / 12), q(h / 12)), d: target(q(w / 12), q(h / 12)) };
    }
    const none = gl.createVertexArray();
    const quad = (to, set) => { gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.f : null); gl.viewport(0, 0, to ? to.w : W, to ? to.h : H); set(); gl.bindVertexArray(none); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const tex = (n, t, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t.t); gl.uniform1i(P.u[n], i); };

    /* ---------- what a scene works with ---------- */
    let sets = [], scene, look, now = 0;
    const S = {
      TAU, sin, cos, min, max, hypot, sqrt, PI, clamp, mix, ease, rnd, rot, mul, I3, grid, join, box, loop, circle, bevel,
      cam: {}, core: 0, power: 1, G: I3, hole: 0,
      get aspect() { return W / H; }, get light() { return look?.light; },
      // n copies of one shape. put(i, place, turn, size, [glow, tint, rough]) moves one.
      add(g, n) {
        const va = gl.createVertexArray(), d = new Float32Array(n * 16), bufs = [0, 1, 2].map(() => gl.createBuffer());
        gl.bindVertexArray(va); gl.bindBuffer(gl.ARRAY_BUFFER, bufs[0]); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(g.v), gl.STATIC_DRAW);
        gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 24, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, bufs[1]); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(g.i), gl.STATIC_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, bufs[2]); gl.bufferData(gl.ARRAY_BUFFER, d.byteLength, gl.DYNAMIC_DRAW);
        for (let k = 0; k < 4; k++) { gl.enableVertexAttribArray(2 + k); gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 64, k * 16); gl.vertexAttribDivisor(2 + k, 1); }
        gl.bindVertexArray(null);
        const s = { va, d, n, bufs, len: g.i.length, put(i, x, y, z, R, a, b, c, e = 0, tint = 0, rough = .2) { const o = i * 16; d[o] = R[0] * a; d[o + 1] = R[1] * b; d[o + 2] = R[2] * c; d[o + 3] = x; d[o + 4] = R[3] * a; d[o + 5] = R[4] * b; d[o + 6] = R[5] * c; d[o + 7] = y; d[o + 8] = R[6] * a; d[o + 9] = R[7] * b; d[o + 10] = R[8] * c; d[o + 11] = z; d[o + 12] = e; d[o + 13] = tint; d[o + 14] = rough; } };
        sets.push(s); return s;
      },
    };
    const sub = (a, b) => a.map((x, i) => x - b[i]), norm = a => { const l = hypot(...a); return a.map(x => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    function lights() { f3('acc', look.acc); f3('acc2', look.acc2); f3('glow', look.glow); f3('bg', look.bg); f1('light', look.light); f1('T', now); f1('core', S.core); }

    return {
      // colors: bg, glow, acc, acc2 as #rrggbb
      look(c) { look = { acc: lin(hex(c.acc)), acc2: lin(hex(c.acc2)), glow: lin(hex(c.glow)), bg: lin(hex(c.bg)), bgs: hex(c.bg), glows: hex(c.glow), light: hex(c.bg)[1] > .5 ? 1 : 0 }; },
      set(make) {
        for (const s of sets) { gl.deleteVertexArray(s.va); s.bufs.forEach(b => gl.deleteBuffer(b)); }
        sets = []; Object.assign(S, { core: 0, power: 1, G: I3, hole: 0, cam: { eye: [0, 0, 5], at: [0, 0, 0], fov: .62, roll: 0 } });
        size(); scene = make(S);
      },
      // Fewer pixels for a phone that can't keep up.
      ease() { if (scale > .5) { scale *= .8; return true; } },
      draw(t, e = 0, show = 1) {
        size(); now = t; S.hole = e > .3 ? ease.in((e - .3) / .7) * .7 * hypot(W, H) / min(W, H) + .001 : 0; scene(t, e);
        const c = S.cam, fy = Math.tan(c.fov / 2) / min(1, W / H), fx = fy * W / H, z = norm(sub(c.eye, c.at)), up = [sin(c.roll || 0), cos(c.roll || 0), 0], x = norm(cross(up, z)), y = cross(z, x), N = .05, K = 60, A = (K + N) / (N - K), B = 2 * K * N / (N - K), ex = -dot(x, c.eye), ey = -dot(y, c.eye), ez = -dot(z, c.eye);
        const VP = [x[0] / fx, y[0] / fy, A * z[0], -z[0], x[1] / fx, y[1] / fy, A * z[1], -z[1], x[2] / fx, y[2] / fy, A * z[2], -z[2], ex / fx, ey / fy, A * ez + B, -ez];
        gl.bindFramebuffer(gl.FRAMEBUFFER, T.m); gl.viewport(0, 0, W, H); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        if (sets.length) {
          use(prog('solid', VS, FS)); lights(); f3('eye', c.eye); gl.uniformMatrix4fv(P.u.VP, false, VP); gl.uniformMatrix3fv(P.u.G, true, S.G);
          gl.enable(gl.DEPTH_TEST);
          for (const s of sets) { gl.bindVertexArray(s.va); gl.bindBuffer(gl.ARRAY_BUFFER, s.bufs[2]); gl.bufferSubData(gl.ARRAY_BUFFER, 0, s.d); gl.drawElementsInstanced(gl.TRIANGLES, s.len, gl.UNSIGNED_INT, 0, s.n); }
          gl.disable(gl.DEPTH_TEST);
        }
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.m); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.s.f); gl.blitFramebuffer(0, 0, W, H, 0, 0, W, H, gl.COLOR_BUFFER_BIT, gl.NEAREST);
        gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.m); gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER, [gl.COLOR_ATTACHMENT0, gl.DEPTH_ATTACHMENT]);
        use(prog('blur', QUAD, BLUR));
        for (const [to, from, dx, dy, cut] of [[T.a, T.s, 1, 0, .9], [T.b, T.a, 0, 1, 0], [T.c, T.b, 1, 0, 0], [T.d, T.c, 0, 1, 0]]) quad(to, () => { tex('s', from, 0); gl.uniform2f(P.u.d, dx / to.w, dy / to.h); f1('cut', cut); });
        use(prog('last', QUAD, LAST));
        quad(null, () => { tex('s', T.s, 0); tex('b1', T.b, 1); tex('b2', T.d, 2); f3('acc', look.acc); f3('bgs', look.bgs); f3('glows', look.glows); f1('light', look.light); f1('hole', S.hole); f1('show', show); f1('T', t % 7); f1('power', S.power); gl.uniform2f(P.u.size, W, H); });
      },
      get size() { return [W, H]; },
    };
  }
  return { make };
})();
