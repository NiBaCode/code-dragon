// FLIGHT: the curve, timing, pose and camera of the dragon. No material in here: every style reads this file.
// Everything is a pure function of t (seconds). The body follows ONE curve: the point m metres behind the neck sits at P(u(t) - m).
// key() and ss() come from code-animation-kit (MIT, (c) 2026 krisuuu2).
export const ss = (a, b, x) => {
  x = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return x * x * (3 - 2 * x);
};
export const mix = (a, b, k) => a + (b - a) * k;
export function key(t, k) {
  const n = k.length;
  if (t <= k[0][0]) return k[0][1];
  if (t >= k[n - 1][0]) return k[n - 1][1];
  let i = 0;
  while (t > k[i + 1][0]) i++;
  const sl = (j) => (k[j + 1][1] - k[j][1]) / (k[j + 1][0] - k[j][0]);
  const tan = (j) => {
    if (j === 0) return sl(0);
    if (j === n - 1) return sl(n - 2);
    const a = sl(j - 1),
      b = sl(j);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = k[i + 1][0] - k[i][0],
    x = (t - k[i][0]) / h,
    m0 = tan(i) * h,
    m1 = tan(i + 1) * h,
    x2 = x * x,
    x3 = x2 * x;
  return (2 * x3 - 3 * x2 + 1) * k[i][1] + (x3 - 2 * x2 + x) * m0 + (3 * x2 - 2 * x3) * k[i + 1][1] + (x3 - x2) * m1;
}
export const V = {
  add: (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm: (a) => {
    const l = Math.hypot(a[0], a[1], a[2]) || 1;
    return [a[0] / l, a[1] / l, a[2] / l];
  },
  mix: (a, b, k) => [mix(a[0], b[0], k), mix(a[1], b[1], k), mix(a[2], b[2], k)],
};
// ---- TIMING ----
export const T = { RELEASE: 1.12, BREATH: 2.95, ROAR: 3.62, LUNGE: 4.2, END: 5 };
export const ZS = -6; // plane of the neon sign
// ---- THE CURVE: first the shape on the sign (tail -> neck), then the flight ----
const SIGN = [
  [1.95, 2.35],
  [0.9, 1.75],
  [-0.6, 1.75],
  [-1.75, 2.5],
  [-1.5, 3.7],
  [-0.1, 4.05],
  [1.35, 4.35],
  [1.85, 5.35],
  [1.0, 6.2],
  [-0.6, 6.3],
  [-1.75, 7.0],
  [-1.45, 8.05],
  [-0.5, 8.35],
].map((p) => [p[0], p[1], ZS]);
const FLY = [
  [0.75, 8.2, -5.5],
  [1.75, 7.2, -4.5],
  [1.75, 5.2, -3.7],
  [1.0, 3.0, -3.1],
  [-0.45, 2.1, -2.6],
  [-1.45, 3.2, -2.3],
  [-1.5, 5.2, -1.9],
  [-0.6, 6.4, -1.3],
  [0.8, 6.0, -0.9],
  [1.15, 4.7, -0.5],
  [0.6, 3.75, 0.3],
  [0.05, 3.2, 1.4],
  [-0.35, 2.75, 2.6],
  [-0.4, 2.35, 3.7],
  [0.05, 2.15, 4.75],
  [1.15, 2.4, 5.5],
  [2.8, 3.0, 6.0],
  [4.8, 3.9, 6.4],
];
export const DY = -0.9; // the whole flight sits lower, towards the wet ground
const CP = [...SIGN, ...FLY].map((p) => [p[0], p[1] + DY, p[2]]);
function cr(p0, p1, p2, p3, x) {
  // centripetal Catmull-Rom
  const d = (a, b) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) || 1e-3;
  const t1 = d(p0, p1),
    t2 = t1 + d(p1, p2),
    t3 = t2 + d(p2, p3),
    t = mix(t1, t2, x);
  const L = (a, b, ta, tb) => V.mix(a, b, (t - ta) / (tb - ta));
  const A1 = L(p0, p1, 0, t1),
    A2 = L(p1, p2, t1, t2),
    A3 = L(p2, p3, t2, t3);
  return L(L(A1, A2, 0, t2), L(A2, A3, t1, t3), t1, t2);
}
const LUT = [],
  ST = 0.05; // evenly spaced samples
let SIGNLEN = 0;
{
  const raw = [],
    n = CP.length,
    first = V.add(CP[0], V.add(CP[0], CP[1], -1)),
    last = V.add(CP[n - 1], V.add(CP[n - 1], CP[n - 2], -1));
  const g = (i) => (i < 0 ? first : i >= n ? last : CP[i]);
  let len = 0;
  for (let i = 0; i < n - 1; i++)
    for (let j = 0; j < 60; j++) {
      const p = cr(g(i - 1), g(i), g(i + 1), g(i + 2), j / 60);
      if (raw.length) {
        const q = raw[raw.length - 1];
        len += Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
      }
      p.push(len);
      raw.push(p);
      if (i === SIGN.length - 1 && j === 0) SIGNLEN = len;
    }
  let k = 0;
  for (let u = 0; u < len; u += ST) {
    while (raw[k + 1][3] < u) k++;
    const f = (u - raw[k][3]) / (raw[k + 1][3] - raw[k][3]);
    LUT.push(V.mix(raw[k], raw[k + 1], f));
  }
  for (let r = 0; r < 6; r++) {
    const c = LUT.map((p) => p.slice());
    for (let i = 1; i < c.length - 1; i++) LUT[i] = V.add(V.mix(c[i - 1], c[i + 1], 0.5), c[i]).map((x) => x / 2);
  }
}
export const L = SIGNLEN,
  PATHLEN = (LUT.length - 1) * ST; // body length = length of the sign
// a scene can bend the space of the curve (e.g. to cross a wall faster): opt.warp = (p) => p2
export const opt = { warp: null };
export function path(u) {
  const p = path0(u);
  return opt.warp ? opt.warp(p) : p;
}
function path0(u) {
  const x = u / ST,
    i = Math.floor(x);
  if (x <= 0) return V.add(LUT[0], V.add(LUT[1], LUT[0], -1), x);
  if (i >= LUT.length - 1)
    return V.add(LUT[LUT.length - 1], V.add(LUT[LUT.length - 1], LUT[LUT.length - 2], -1), x - LUT.length + 1);
  return V.mix(LUT[i], LUT[i + 1], x - i);
}
// how far the neck has moved along the curve, in metres: wind-up, snap, hang, lunge
const ADV = [
  [-1, 0],
  [0.86, 0],
  [1.08, -0.16],
  [1.28, 0.25],
  [1.6, 2.6],
  [2.1, 9.0],
  [2.55, 14.4],
  [2.95, 17.9],
  [3.3, 19.1],
  [3.62, 19.5],
  [3.8, 19.3],
  [4.1, 19.7],
  [4.4, 20.8],
  [4.7, 22.3],
  [4.85, 23.2],
  [5.0, 24.15],
  [5.3, 26.4],
];
export const adv = (t) => key(t, ADV);
export const speed = (t) => (adv(t + 0.01) - adv(t - 0.01)) / 0.02;
// ---- CAMERA ----
export function camera(t) {
  const k = (a) => key(t, a);
  const pos = [
    k([
      [-0.1, -0.7],
      [1.1, -0.4],
      [2.2, 0.3],
      [3.2, 0.15],
      [4.2, 0],
      [5.1, 0.1],
    ]),
    k([
      [-0.1, 0.4],
      [1.1, 0.5],
      [2.2, 0.6],
      [3.3, 0.7],
      [4.2, 0.9],
      [4.6, 1.2],
      [5.1, 1.75],
    ]),
    k([
      [-0.1, 6.5],
      [1.1, 6.2],
      [1.7, 6.7],
      [2.6, 7.9],
      [3.5, 7.1],
      [4.2, 7.3],
      [5.1, 8.05],
    ]),
  ];
  const look = [
    k([
      [-0.1, 0],
      [1.2, 0.08],
      [1.9, 0.12],
      [2.3, -0.42],
      [2.75, 0.05],
      [3.5, 0.1],
      [4.4, 0.0],
      [4.7, -0.12],
      [5.1, -0.35],
    ]),
    k([
      [-0.1, 1.95],
      [1.1, 2.35],
      [1.7, 2.35],
      [2.2, 2.0],
      [2.65, 2.5],
      [3.3, 2.1],
      [4.4, 1.65],
      [5.1, 1.0],
    ]),
    k([
      [-0.1, -6],
      [2, -4],
      [3.5, 0],
      [5.1, 3],
    ]),
  ];
  const kick = t > T.ROAR ? Math.exp(-(t - T.ROAR) * 6) : 0;
  pos[0] += 0.035 * kick * Math.sin(t * 71);
  look[1] += 0.1 * kick * Math.sin(t * 57 + 1);
  const roll = k([
    [-0.1, 0.02],
    [1.2, -0.012],
    [2.2, 0.045],
    [3.2, 0],
    [4.3, -0.02],
    [5.1, 0.07],
  ]);
  return {
    pos,
    look,
    roll,
    fov: k([
      [-0.1, 57],
      [1.2, 56],
      [2.6, 54],
      [3.6, 52],
      [4.3, 54],
      [5.1, 60],
    ]),
    focus: null,
  };
}

// ---- SLOW MOTION (render.mjs --slow): F = seconds of the film, t = seconds of the scene. The camera follows F, the dragon follows t ----
export const SLOW_DUR = 6.8;
export const SLOW = typeof location !== 'undefined' && new URLSearchParams(location.search).has('slow');
const T0 = 1.6, RATE = [[0, 1], [0.9, 1], [1.5, 0.095], [4.85, 0.095], [5.15, 1.1], [7, 1.1]];
export const pace = (F) => { // speed of the scene relative to the film
  if (!SLOW || F <= 0) return 1;
  for (let i = 0; i < RATE.length - 1; i++) if (F <= RATE[i + 1][0]) return mix(RATE[i][1], RATE[i + 1][1], ss(RATE[i][0], RATE[i + 1][0], F));
  return RATE[RATE.length - 1][1];
};
const TAB = [T0]; for (let i = 0; i < 7200; i++) TAB.push(TAB[i] + pace((i + 0.5) / 1000) / 1000);
export const sceneTime = (F) => { if (!SLOW) return F; const x = Math.min(7199, Math.max(0, F * 1000)), i = Math.floor(x); return mix(TAB[i], TAB[i + 1], x - i); };
export const film = { F: null, t: 0 }; // set by renderFrame; null = original flight
const filmNow = (t) => film.F + (t - film.t) / pace(film.F); // film time inside the shutter
const PIVOT = [0.05, 2.95, -0.6];
export function orbit(t) {
  const c = camera(t);
  if (film.F === null) return c;
  const F = filmNow(t),
    a = key(F, [[-0.1, 0], [0.7, -0.1], [1.7, -0.4], [3.2, 0], [4.75, 0.4], [5.45, 0.04], [6.0, 0], [7, 0]]),
    r = key(F, [[-0.1, 1], [0.7, 1], [1.7, 0.86], [4.7, 0.78], [5.45, 1], [7, 1]]),
    h = key(F, [[-0.1, 0], [0.9, 0], [1.8, -0.1], [4.7, 0.55], [5.5, 0], [7, 0]]),
    w = key(F, [[-0.1, 0], [0.8, 0], [1.7, 0.75], [4.7, 0.75], [5.45, 0], [7, 0]]);
  const turn = (p, k) => { const x = (p[0] - PIVOT[0]) * k, z = (p[2] - PIVOT[2]) * k; return [PIVOT[0] + x * Math.cos(a) + z * Math.sin(a), PIVOT[1] + (p[1] - PIVOT[1]), PIVOT[2] - x * Math.sin(a) + z * Math.cos(a)]; };
  c.pos = turn(c.pos, r); c.pos[1] += h;
  c.look = V.mix(turn(c.look, 1), V.mix(PIVOT, path(L + adv(t)), 0.45), w); // look between the ring of the body and the head
  c.roll += 0.05 * Math.sin(a * 1.6);
  return c;
}
// ---- POSE ----
export const SN = 260,
  MS = 0.09; // spine samples every MS metres (beyond the tail: needed by the tuft)
export function pose(t, base) {
  const u = L + adv(t),
    C = [],
    TT = [],
    UU = [],
    BB = [],
    INF = [];
  const REF = V.norm([0, 0.86, 0.5]);
  for (let i = 0; i < SN; i++) {
    const m = i * MS,
      q = u - m,
      p = path(q),
      a = path(q + 0.12),
      b = path(q - 0.12),
      T0 = V.norm(V.add(a, b, -1));
    const c1 = path(q + 0.45),
      c0 = path(q - 0.45),
      curv = V.add(V.add(c1, p, -2), c0).map((x) => x / 0.2);
    const free = ss(L - 0.8, L + 1.2, q); // 0 on the sign, 1 in flight: depends on where that piece of body is
    let R = V.add(REF, curv, 0.55 * free); // banks into the turns
    let U = V.norm(V.add(R, T0, -V.dot(R, T0))),
      B = V.cross(T0, U);
    // wave travelling to the tail: zero amplitude on the sign and at the neck
    const A = (0.05 + 0.13 * ss(0.5, 5, m)) * free,
      w = Math.sin(m * 1.25 - t * 6.2),
      w2 = Math.cos(m * 0.9 - t * 4.4);
    // when the current arrives the tubes hum: a tiny tremble
    const hum = 0.006 * (1 - free) * ss(T.RELEASE - 0.35, T.RELEASE, t) * Math.sin(m * 9 + t * 160);
    C.push(V.add(V.add(p, B, A * w + hum), U, A * 0.6 * w2));
    TT.push(T0);
    UU.push(U);
    BB.push(B);
    INF.push(Math.max(free, 0.22 + 0.5 * ss(T.RELEASE - 0.1 + m * 0.045, T.RELEASE + 0.35 + m * 0.045, t)));
  }
  for (let i = 0; i < SN; i++) {
    // realign to the curve plus the wave
    const a = C[Math.max(0, i - 1)],
      b = C[Math.min(SN - 1, i + 1)],
      q = V.norm(V.add(a, b, -1));
    TT[i] = q;
    UU[i] = V.norm(V.add(UU[i], q, -V.dot(UU[i], q)));
    BB[i] = V.cross(q, UU[i]);
  }
  const fr = (m) => {
    const x = Math.min(SN - 1.001, Math.max(0, m / MS)),
      i = Math.floor(x),
      f = x - i;
    return {
      C: V.mix(C[i], C[i + 1], f),
      T: V.mix(TT[i], TT[i + 1], f),
      U: V.mix(UU[i], UU[i + 1], f),
      B: V.mix(BB[i], BB[i + 1], f),
      I: mix(INF[i], INF[i + 1], f),
    };
  };
  // head: follows the curve, looks at the camera in the breath, tips back in the roar
  const f0 = fr(0),
    cam = base || film.F === null ? camera(t).pos : V.mix(camera(t).pos, orbit(t).pos, 0.5); // while hanging, the gaze follows the camera halfway
  const look = 0.85 * ss(2.55, 3.1, t) * (1 - 0.16 * ss(4.5, 5.0, t));
  let X = V.norm(V.mix(f0.T, V.norm(V.add(cam, f0.C, -1)), look));
  const nod = key(t, [
    [-1, 0],
    [0.8, 0],
    [1.05, -0.16],
    [1.3, 0.2],
    [1.7, 0.05],
    [2.9, 0],
    [3.4, -0.22],
    [3.6, -0.28],
    [3.78, 0.26],
    [4.1, 0.16],
    [4.5, -0.12],
    [4.8, -0.22],
    [5.1, -0.1],
  ]);
  const tilt = key(t, [
    [-1, 0],
    [2.6, 0],
    [3.1, 0.2],
    [3.5, 0.1],
    [3.8, -0.06],
    [4.4, -0.12],
    [5.1, -0.3],
  ]);
  let up = V.mix(f0.U, [0, 1, 0], look),
    Y = V.norm(V.add(up, X, -V.dot(up, X))),
    Z = V.cross(X, Y);
  {
    const c = Math.cos(nod),
      s = Math.sin(nod);
    const X2 = V.add(
        X.map((v) => v * c),
        Y,
        s,
      ),
      Y2 = V.add(
        Y.map((v) => v * c),
        X,
        -s,
      );
    X = X2;
    Y = Y2;
  }
  {
    const c = Math.cos(tilt),
      s = Math.sin(tilt);
    const Y2 = V.add(
        Y.map((v) => v * c),
        Z,
        s,
      ),
      Z2 = V.add(
        Z.map((v) => v * c),
        Y,
        -s,
      );
    Y = Y2;
    Z = Z2;
  }
  const head = { C: f0.C, T: X, U: Y, B: Z, I: Math.max(f0.I, 0.3) };
  const jaw =
    key(t, [
      [-1, 0.2],
      [0.95, 0.2],
      [1.2, 0.5],
      [1.6, 0.24],
      [2.7, 0.14],
      [3.3, 0.08],
      [3.56, 0.1],
      [3.74, 0.72],
      [4.2, 0.6],
      [4.5, 0.45],
      [4.8, 0.55],
      [5.1, 0.6],
    ]) +
    0.03 * Math.sin(t * 47) * ss(3.65, 3.75, t) * (1 - ss(4.2, 4.5, t));
  // legs: 0-1 front (left, right), 2-3 back. Each one reads a slightly older time
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1,
      back = i > 1,
      m = back ? L * 0.6 : 2.15,
      f = fr(m),
      tl = t - (back ? 0.22 : 0.07) - (side > 0 ? 0.05 : 0);
    const reach = back
      ? 0.35 * ss(4.2, 4.7, tl)
      : key(tl, [
          [0, 0.35],
          [1.1, 0.35],
          [1.35, 0.9],
          [1.8, 0.1],
          [2.8, 0.15],
          [3.5, 0.45],
          [3.75, 0.85],
          [4.15, 0.55],
          [4.45, 1],
          [5.2, 1],
        ]);
    const sw = Math.sin(tl * 5.2 + i * 1.7) * 0.28 * f.I;
    const dir = (a, b) => {
      const v = V.mix(a, b, reach);
      return V.norm(
        V.add(
          V.add(
            f.T.map((x) => x * (v[0] + sw)),
            f.U,
            v[1],
          ),
          f.B,
          v[2] * side,
        ),
      );
    };
    const d1 = dir([-0.55, -0.55, 0.75], [0.6, -0.35, 0.95]),
      d2 = dir([0.7, -0.75, 0.3], [0.95, 0.1, 0.35]),
      d3 = dir([0.85, -0.5, 0.25], [0.85, 0.35, 0.05]);
    const p0 = V.add(V.add(f.C, f.U, -0.18), f.B, side * 0.22),
      l1 = 0.78,
      l2 = 0.74,
      p1 = V.add(p0, d1, l1),
      p2 = V.add(p1, d2, l2);
    const mk = (C, X) => {
      let r = V.add(f.U, X, -V.dot(f.U, X));
      if (Math.hypot(...r) < 0.2) r = V.add(f.T, X, -V.dot(f.T, X));
      const Y = V.norm(r);
      return { C, T: X, U: Y, B: V.cross(X, Y), I: f.I };
    };
    legs.push(mk(p0, d1), mk(p1, d2), mk(p2, d3));
  }
  return { t, u, fr, head, jaw, legs, C, wind: Math.min(1.6, 0.35 + speed(t) * 0.09) };
}
// exit vector for a cut on motion (direction in space at the last frame)
export const EXIT = () => {
  const a = pose(4.9).head.C,
    b = pose(4.967).head.C;
  return V.add(b, a, -1).map((x) => x / 0.067);
};
