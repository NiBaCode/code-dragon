// ANATOMY: the shape of the dragon in body coordinates, no material.
// SURF = skin (triangles), LINES = shape lines (scales, crests, mane...). Each point: [type, x, y, z, wave amplitude, phase].
// type 0 body (x = metres behind the neck, y = back, z = side) | 1 head (x forward) | 2 jaw | 10+ leg bone. Part names stay in Italian because the scenes match on them: testa head, muso muzzle, occhio eye, corna horns, criniera mane, baffi whiskers, barba beard, cresta crest, coda tail, zampe legs, squame scales, zanne fangs, lingua tongue, cipiglio frown, fiamma flame, libera free, vero true
import { L, V, mix, ss, key } from './flight.js';
export const HS = 1.3; // head scale
export const rnd = ((s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
})(11);
const PI = Math.PI,
  D = PI / 180;
export const R = (m) =>
  key(m, [
    [-0.5, 0.33],
    [0, 0.31],
    [1.2, 0.3],
    [2.4, 0.37],
    [5, 0.43],
    [8.5, 0.42],
    [11.5, 0.3],
    [14, 0.16],
    [L, 0.045],
    [L + 1, 0.02],
  ]);
const EYE = [0.615, 0.3, 0.275];
const HINGE = [0.12, -0.1];
export function spline(k, n) {
  // uniform Catmull-Rom between key points of any dimension
  const o = [];
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * (k.length - 1),
      j = Math.min(k.length - 2, Math.floor(x)),
      f = x - j,
      p = (a) => k[Math.min(k.length - 1, Math.max(0, a))],
      [a, b, c, d] = [p(j - 1), p(j), p(j + 1), p(j + 2)];
    o.push(
      b.map(
        (_, e) =>
          0.5 *
          (2 * b[e] +
            (c[e] - a[e]) * f +
            (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * f * f +
            (3 * b[e] - a[e] - 3 * c[e] + d[e]) * f ** 3),
      ),
    );
  }
  return o;
}
export const LINES = [],
  LP = []; // LP: flat table, 6 numbers per point
const line = (tone, r, m, pts, o = {}) => {
  if (pts[0][0] === 1 || pts[0][0] === 2)
    for (const p of pts) {
      if (!o.vero && p[1] > 0.66) p[1] = 0.66 + (p[1] - 0.66) * 0.78;
      if (!o.libera && ['testa', 'muso'].includes(o.part) && (tone === 'scale' || tone === 'belly' || tone === 'naris'))
        snap(p, r);
      if (o.part === 'cipiglio') snap(p, r);
    }
  if (['testa', 'cipiglio', 'muso', 'fiamma'].includes(o.part)) pts = levigata(pts);
  if (['testa', 'occhio', 'denti', 'lingua', 'corna', 'baffi', 'barba', 'fiamma', 'cipiglio', 'muso'].includes(o.part)) r *= 0.72;
  LINES.push({ tone, r, m, start: LP.length / 6, n: pts.length, part: o.part || 'corpo', id: LINES.length });
  for (const p of pts) LP.push(p[0], p[1], p[2], p[3], p[4] || 0, p[5] || 0);
};
function levigata(pts) {
  // removes the snapping steps and doubles the points: up close the tube stays a curve
  for (let k = 0; k < 5; k++) {
    const q = pts.map((p) => [...p]);
    for (let i = 1; i < pts.length - 1; i++)
      for (let e = 1; e < 4; e++) pts[i][e] = (q[i - 1][e] + 2 * q[i][e] + q[i + 1][e]) / 4;
  }
  return spline(
    pts.map((p) => [p[0], p[1], p[2], p[3], p[4] || 0, p[5] || 0]),
    pts.length * 2 - 1,
  );
}
function snap(p, r) {
  // moves the point onto the skin of the head, plus the tube radius
  const S = p[0] === 1 ? SK : JW,
    x = Math.min(p[1], S[S.length - 1][0] - 0.015),
    [w, t, b] = sec(S, x),
    cy = (t + b) / 2;
  let best = 1e9,
    q;
  const ang = Math.atan2(p[3], p[2] - cy);
  for (let i = 0; i < 180; i++) {
    const a = (i / 90) * PI,
      [y, z] = surfPt(S, x, a),
      d = Math.abs(Math.atan2(Math.sin(Math.atan2(z, y - cy) - ang), Math.cos(Math.atan2(z, y - cy) - ang)));
    if (d < best) {
      best = d;
      q = [y, z];
    }
  }
  const l = Math.hypot(q[0] - cy, q[1]) || 1,
    k = 1 + (r + 0.004) / l;
  p[1] = x;
  p[2] = cy + (q[0] - cy) * k;
  p[3] = q[1] * k;
}
const pol = (m, a, r) => [0, m, Math.cos(a) * r, Math.sin(a) * r];
// ---- body ----
for (let k = 0; k < 62; k++) {
  const m = 0.42 + k * 0.215;
  if (m > 13.6) break;
  const g = 0.55 + 0.45 * Math.min(1, R(m) / 0.4);
  for (const s of [-1, 1])
    for (const c of k % 2 ? [22, 70] : [46, 94]) {
      const p = [];
      for (let j = -5; j <= 5; j++) {
        const x = j / 5,
          mm = m + 0.2 * g * Math.sqrt(Math.max(0, 1 - x * x));
        p.push(pol(mm, s * (c + x * 22) * D, R(mm) + 0.028));
      }
      line('scale', 0.0165 * g, m, p, { part: 'squame' });
    }
}
for (let m = 0.1; m < L - 0.6; m += 0.92)
  for (const s of [-1, 1]) {
    const p = [];
    for (let j = 0; j <= 12; j++) {
      const mm = m + (0.85 * j) / 12;
      p.push(pol(mm, s * 124 * D, R(mm) + 0.03));
    }
    line('belly', 0.02, m, p, { part: 'ventre' });
  }
for (let m = 0.3; m < 13; m += 0.3) {
  const p = [];
  for (let j = -4; j <= 4; j++) p.push(pol(m + 0.05 * (1 - (j / 4) ** 2), (180 + j * 11) * D, R(m) + 0.026));
  line('belly', 0.012, m, p, { part: 'ventre' });
}
for (let m = 0.35; m < L - 0.3; m += 0.33) {
  const h = 0.12 + 0.75 * R(m) * (0.85 + 0.3 * rnd()),
    r = R(m) - 0.02;
  line(
    'fin',
    0.019,
    m,
    spline(
      [
        [0, m - 0.1, r, 0, 0, 0],
        [0, m + 0.03, r + h * 0.5, 0, 0.0, m],
        [0, m + 0.3, r + h, 0, 0.03, m],
        [0, m + 0.19, r + h * 0.42, 0, 0.01, m],
        [0, m + 0.21, r, 0, 0, 0],
      ],
      13,
    ),
    { part: 'cresta' },
  );
}
for (let i = 0; i < 9; i++) {
  const a = (i / 9) * 2 * PI,
    l = 1.0 + 0.7 * rnd(),
    w = 0.28 + 0.2 * rnd();
  line(
    'mane',
    0.02,
    L,
    spline(
      [0, 0.25, 0.5, 0.75, 1].map((q) => [
        0,
        L - 0.25 + q * l,
        Math.cos(a) * (0.05 + w * Math.sin(q * 2.6)),
        Math.sin(a) * (0.05 + w * Math.sin(q * 2.6)),
        0.16 * q,
        i * 0.7 + q * 2.5,
      ]),
      18,
    ),
    { part: 'coda' },
  );
}
// ---- head: sections [x, half width, top, bottom] ----
export const SK = [
  [-0.35, 0.25, 0.25, -0.24],
  [-0.05, 0.35, 0.37, -0.22],
  [0.2, 0.43, 0.46, -0.15],
  [0.4, 0.45, 0.5, -0.12],
  [0.54, 0.41, 0.46, -0.11],
  [0.66, 0.31, 0.27, -0.1],
  [0.85, 0.25, 0.205, -0.08],
  [1.02, 0.265, 0.235, -0.06],
  [1.17, 0.28, 0.31, -0.05],
  [1.29, 0.23, 0.27, -0.045],
  [1.37, 0.13, 0.17, -0.02],
  [1.4, 0.005, 0.075, 0.065],
];
export const JW = [
  [0.02, 0.34, -0.06, -0.3],
  [0.3, 0.35, -0.1, -0.3],
  [0.69, 0.27, -0.09, -0.25],
  [0.96, 0.25, -0.07, -0.22],
  [1.13, 0.225, -0.05, -0.2],
  [1.23, 0.13, -0.06, -0.14],
  [1.26, 0.005, -0.09, -0.1],
];
const sec = (S, x) =>
  [1, 2, 3].map((e) =>
    key(
      x,
      S.map((r) => [r[0], r[e]]),
    ),
  );
// bones: [x, angle from the back, height, spread in x, spread in angle]
const OSSA = [
  [0.78, 0.28, 0.12, 0.08, 0.2], // brow ridge
  [0.67, 0.55, 0.17, 0.08, 0.17],
  [0.54, 0.74, 0.15, 0.09, 0.17],
  [0.38, 0.85, 0.1, 0.1, 0.2],
  [0.65, 1.06, -0.16, 0.075, 0.2], // eye socket
  [0.5, 1.6, 0.14, 0.12, 0.22], // cheekbone
  [0.7, 1.55, 0.12, 0.09, 0.2],
  [0.26, 1.35, -0.07, 0.1, 0.3],
  [0.92, 0, 0.12, 0.16, 0.22], // nose bridge
  [0.94, 1.0, -0.14, 0.12, 0.3],
  [1.22, 0.72, 0.17, 0.075, 0.3], // nostrils: bulb and hole
  [1.325, 0.8, -0.3, 0.032, 0.17],
  [1.26, 0, -0.1, 0.09, 0.2],
  [1.1, 1.75, 0.09, 0.2, 0.25], // lip
];
const osso = (x, a) => {
  a = Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
  return OSSA.reduce((h, [x0, a0, k, sx, sa]) => h + k * Math.exp(-(((x - x0) / sx) ** 2) - ((a - a0) / sa) ** 2), 1);
};
export const surfPt = (S, x, a) => {
  const [w, t, b] = sec(S, x),
    cy = (t + b) / 2,
    hy = (t - b) / 2,
    c = Math.cos(a),
    s = Math.sin(a),
    n = 0.8,
    k = S === SK ? osso(x, a) : 1;
  return [cy + Math.sign(c) * Math.abs(c) ** n * hy * k, Math.sign(s) * Math.abs(s) ** n * w * k];
};
const onSkin = (x, a, off) => {
  const [y, z] = surfPt(SK, x, a),
    [, t, b] = sec(SK, x),
    l = Math.hypot(y - (t + b) / 2, z) || 1;
  return [x, y + ((y - (t + b) / 2) / l) * off, z + (z / l) * off];
};
const H = (x, y, z, a, f) => [1, x, y, z, a, f],
  J = (x, y, z, a, f) => [2, x, y, z, a, f];
for (const s of [-1, 1]) {
  const hs = (tone, r, k, n = 20, o = {}) =>
    line(
      tone,
      r,
      -0.2,
      spline(
        k.map((p) => [o.jaw ? 2 : 1, p[0], p[1], p[2] * s, p[3] || 0, p[4] || 0]),
        n,
      ),
      { part: 'testa', ...o },
    );
  // upper lip, nostril, top of the muzzle, cheek
  hs(
    'scale',
    0.022,
    [
      [1.4, 0.3, 0.05],
      [1.3, 0.3, 0.09],
      [1.15, 0.26, 0.11],
      [0.95, 0.225, 0.11],
      [0.72, 0.3, 0.12],
    ],
    26,
  );
  {
    // spiral nostril: an open circle resting in front of the hole
    const c = onSkin(1.3, 0.82, 0.045),
      n = V.norm([0.72, 0.42, 0.55]),
      e1 = V.norm(V.cross([0, 1, 0], n)),
      e2 = V.cross(n, e1);
    line(
      'naris',
      0.019,
      -0.2,
      Array.from({ length: 40 }, (_, i) => {
        const q = i / 39,
          th = 3.5 - q * 7.2,
          k = 0.092 * (1.12 - 0.68 * q),
          p = [0, 1, 2].map((j) => c[j] + e1[j] * Math.cos(th) * k * 1.12 + e2[j] * Math.sin(th) * k + n[j] * 0.02 * (1 - q));
        return H(p[0], p[1], p[2] * s);
      }),
      { part: 'testa', vero: 1, libera: 1 },
    );
  }
  hs(
    'fin',
    0.021,
    [
      [1.44, 0.0, 0.27],
      [1.46, -0.03, 0.4],
      [1.36, 0.05, 0.56],
      [1.2, 0.22, 0.62, 0.02, 1],
      [1.12, 0.38, 0.55, 0.03, 2],
    ],
    22,
    { part: 'fiamma' },
  );
  hs(
    'fin',
    0.018,
    [
      [1.3, 0.02, 0.29],
      [1.26, 0.02, 0.43],
      [1.12, 0.14, 0.56],
      [0.98, 0.32, 0.6, 0.02, 1],
    ],
    18,
    { part: 'fiamma' },
  );
  hs(
    'scale',
    0.019,
    [
      [1.24, 0.12, 0.27],
      [1.02, 0.13, 0.265],
      [0.82, 0.08, 0.315],
      [0.74, 0.14, 0.32],
    ],
    16,
  );
  hs(
    'scale',
    0.02,
    [
      [0.42, 0.1, 0.43],
      [0.25, 0.02, 0.44],
      [0.05, 0.05, 0.42],
      [-0.02, 0.2, 0.38],
    ],
    16,
  );
  // eye and flame-shaped eyebrow
  {
    const n = V.norm([0.66, 0.2, 0.72]),
      e1 = V.norm(V.cross([0, 1, 0], n)),
      e2 = V.cross(n, e1),
      p = [];
    for (let i = 0; i <= 20; i++) {
      const a = (i / 20) * 2 * PI,
        c = Math.cos(a) * 0.15,
        q = Math.sin(a) * (Math.sin(a) > 0 ? 0.05 : 0.07) * (1 - 0.3 * Math.abs(Math.cos(a))) - c * 0.3;
      p.push(H(...[0, 1, 2].map((j) => (EYE[j] + e1[j] * c + e2[j] * q + n[j] * 0.035) * (j === 2 ? s : 1))));
    }
    line('eye', 0.0095, -0.2, p, { part: 'occhio' });
  }
  hs(
    'fin',
    0.027,
    [
      onSkin(0.84, 0.2, 0.02),
      onSkin(0.76, 0.36, 0.022),
      onSkin(0.67, 0.55, 0.022),
      onSkin(0.55, 0.7, 0.022),
      onSkin(0.4, 0.8, 0.03),
      [0.2, 0.66, 0.54],
      [-0.02, 0.9, 0.6, 0.02, 1],
    ],
    26,
    { vero: 1 },
  );
  hs(
    'fin',
    0.02,
    [
      [0.6, 0.4, 0.44],
      [0.42, 0.44, 0.54],
      [0.2, 0.5, 0.66],
      [0.02, 0.64, 0.74, 0.02, 2],
    ],
    16,
  );
  // branched horns
  const horn = [
    [0.2, 0.38, 0.17],
    [0.05, 0.62, 0.24],
    [-0.2, 0.86, 0.36],
    [-0.55, 1.05, 0.44],
    [-0.98, 1.3, 0.42],
  ];
  hs('horn', 0.034, horn, 28, { part: 'corna' });
  hs(
    'horn',
    0.02,
    horn.map((p, i) => [p[0] - 0.1 * (1 - i / 4) - 0.02, p[1] - 0.07 * (1 - i / 4.2), p[2] + 0.09 * (1 - i / 4)]),
    28,
    { part: 'corna' },
  );
  hs(
    'horn',
    0.028,
    [
      [-0.12, 0.8, 0.33],
      [-0.1, 1.02, 0.42],
      [-0.22, 1.25, 0.5],
    ],
    14,
    { part: 'corna' },
  );
  hs(
    'horn',
    0.025,
    [
      [-0.5, 1.03, 0.44],
      [-0.62, 1.2, 0.56],
      [-0.82, 1.32, 0.68],
    ],
    14,
    { part: 'corna' },
  );
  // ear
  hs(
    'fin',
    0.018,
    [
      [-0.02, 0.3, 0.36],
      [-0.12, 0.42, 0.55],
      [-0.38, 0.45, 0.72, 0.02, 1],
      [-0.3, 0.3, 0.56],
      [-0.12, 0.2, 0.4],
    ],
    18,
  );
  // jaw
  hs(
    'scale',
    0.023,
    [
      [1.43, -0.05, 0.02],
      [1.34, -0.03, 0.15],
      [1.05, -0.05, 0.215],
      [0.7, -0.07, 0.24],
      [0.3, -0.06, 0.31],
      [0.12, -0.08, 0.36],
    ],
    26,
    { jaw: 1 },
  );
  hs(
    'belly',
    0.02,
    [
      [1.4, -0.13, 0.03],
      [1.25, -0.19, 0.12],
      [0.9, -0.2, 0.17],
      [0.4, -0.27, 0.22],
      [0.08, -0.26, 0.26],
    ],
    20,
    { jaw: 1 },
  );
  // beard under the chin
  for (let i = 0; i < 4; i++) {
    const x = 1.2 - i * 0.24,
      l = 0.42 + 0.16 * i;
    hs(
      'mane',
      0.018,
      [
        [x, -0.17, 0.08 + 0.03 * i],
        [x - 0.08, -0.17 - l * 0.45, 0.13 + 0.03 * i, 0.02, i],
        [x - 0.3, -0.17 - l * 0.8, 0.12 + 0.05 * i, 0.06, i + 1],
        [x - 0.6, -0.15 - l * 0.95, 0.16 + 0.05 * i, 0.12, i + 2],
      ],
      16,
      { jaw: 1, part: 'barba' },
    );
  }
  // long whiskers
  hs(
    'whisk',
    0.021,
    [
      [1.42, 0.08, 0.27],
      [1.5, 0.12, 0.55, 0.02, 0],
      [1.25, 0.3, 0.92, 0.05, 0.8],
      [0.6, 0.32, 1.12, 0.09, 1.7],
      [-0.2, 0.05, 1.05, 0.14, 2.7],
      [-1.0, -0.05, 0.92, 0.2, 3.8],
      [-1.8, 0.2, 0.95, 0.26, 5],
      [-2.4, 0.42, 1.12, 0.3, 6],
    ],
    90,
    { part: 'baffi' },
  );
  hs(
    'whisk',
    0.015,
    [
      [1.3, -0.02, 0.29],
      [1.22, -0.12, 0.55, 0.02, 1],
      [0.8, -0.28, 0.75, 0.06, 2],
      [0.2, -0.3, 0.78, 0.1, 3],
      [-0.4, -0.5, 0.9, 0.16, 4],
    ],
    48,
    { part: 'baffi' },
  );
  // mane: locks from the nape and cheeks, flowing along the body
  for (let i = 0; i < 13; i++) {
    const a = (12 + i * 12.5) * D,
      l = 0.95 + 0.75 * rnd(),
      out = 0.34 + 0.24 * rnd(),
      x0 = 0.02 - 0.22 * rnd(),
      ph = i * 0.9 + (s > 0 ? 0.4 : 0);
    const k = [0, 0.2, 0.45, 0.72, 1].map((q) => {
      const r = 0.34 + out * Math.sin(Math.min(1, q * 1.25) * PI * 0.62) + 0.1 * q * Math.sin(i * 2.1 + q * 5),
        a2 = a + 0.25 * Math.sin(q * 4 + i) * q;
      return [x0 - q * l, Math.cos(a2) * r, Math.sin(a2) * r, 0.13 * q * q, ph + q * 2.4];
    });
    hs('mane', 0.022 - 0.004 * rnd(), k, 34, { part: 'criniera' });
  }
}
// forehead and muzzle: V plates, wrinkles, scales on the cheeks (all snapped to the skin)
for (const [x, w, d, tone] of [[0.52, 0.17, 0.1, 'fin']])
  line(
    tone === 'fin' ? 'naris' : tone,
    0.0155,
    -0.2,
    Array.from({ length: 15 }, (_, i) => {
      const q = i / 7 - 1;
      return H(x > 0.66 ? 0.66 + (x - 0.66) / 0.78 : x - d * Math.abs(q), 0.5, w * q * (x > 0.66 ? 1.5 : 1.3));
    }),
    { part: 'testa' },
  );
for (let k = 0; k < 3; k++)
  line(
    'scale',
    0.02 - 0.003 * k,
    -0.2,
    Array.from({ length: 13 }, (_, i) => {
      const q = i / 6 - 1,
        y = 0.285 + k * 0.062 + 0.075 * Math.abs(q) ** 1.3;
      return H(0.685 - (y - 0.27) * 0.62, y, (0.115 + 0.02 * k) * q);
    }),
    { part: 'cipiglio' },
  );
// tip of the nose: scales on the front face
for (const [y, z] of [
  [0.145, -0.04],
  [0.145, 0.04],
  [0.095, -0.085],
  [0.095, 0],
  [0.095, 0.085],
  [0.045, -0.045],
  [0.045, 0.045],
])
  line(
    'scale',
    0.0085,
    -0.2,
    Array.from({ length: 11 }, (_, i) => {
      const q = i / 5 - 1,
        yy = y + 0.036 * Math.sqrt(Math.max(0, 1 - q * q)),
        zz = z + 0.037 * q;
      return H(1.412 - 0.03 * Math.min(1.3, Math.hypot((yy - 0.075) / 0.095, zz / 0.13)), yy, zz);
    }),
    { part: 'squame-testa', vero: 1 },
  );
// ---- scales of the head: arcs as on the body, smaller towards the muzzle, around eyes, nostrils and mouth ----
for (let k = 0, x = -0.24; x < 1.375; k++) {
  const g = mix(1, 0.62, ss(0.45, 1.05, x)),
    [w, t, b] = sec(SK, x),
    pend = Math.min(3.2, Math.hypot(1, (sec(SK, x + 0.02)[1] - sec(SK, x - 0.02)[1]) / 0.04)), // forehead and nose tip are steep: tighter rows
    da = (0.125 * g) / ((w + (t - b) / 2) / 2),
    n = Math.floor(1.72 / da);
  for (let j = -n; j <= n; j++) {
    const a = (j + (k % 2 ? 0.5 : 0)) * da,
      aa = Math.abs(a),
      e = onSkin(x, a, 0);
    if (aa > 1.75 + 0.1 * ss(0.6, 0.2, x)) continue;
    if (Math.hypot(e[0] - EYE[0], (e[1] - EYE[1]) * 1.25, Math.abs(e[2]) - EYE[2]) < 0.152) continue;
    if (x > 0.575 && x < 0.7 && aa < 0.27) continue; // frown
    if (((x - 1.29) / 0.11) ** 2 + ((aa - 0.8) / 0.55) ** 2 < 1) continue; // nostrils
    const p = [];
    for (let i = -5; i <= 5; i++) {
      const q = i / 5;
      p.push([1, ...onSkin(x - ((0.082 * g) / pend) * Math.sqrt(Math.max(0, 1 - q * q)), a + q * da * 0.47, 0.011)]);
    }
    line('scale', 0.0108 * mix(1, 0.72, ss(0.4, 1, x)), -0.2, p, { part: 'squame-testa', vero: 1 });
  }
  x += (0.088 * g) / pend;
}
// upper lip: a single tube from cheek to cheek
{
  const via = [0.18, 0.35, 0.52, 0.7, 0.88, 1.06, 1.2, 1.3, 1.36].map((x) => onSkin(x, 1.86, 0.02));
  line(
    'scale',
    0.024,
    -0.2,
    spline([...via.map((p) => H(p[0], p[1], -p[2])), H(1.405, 0.03, 0), ...via.reverse().map((p) => H(...p))], 70),
    { part: 'testa', vero: 1, libera: 1 },
  );
}
// wrinkles running down the muzzle, beside the nose bridge
for (const s of [-1, 1])
  for (let i = 0; i < 3; i++)
    line(
      'fin',
      0.011,
      -0.2,
      Array.from({ length: 11 }, (_, j) => H(...onSkin(1.0 + i * 0.055 - 0.05 * (j / 10) ** 2, s * (0.75 + j * 0.085), 0.016))),
      { part: 'squame-testa', vero: 1 },
    );
// ---- teeth: real fangs, one enamel cone and one hairpin tube each ----
export const ZANNE = [];
const arcata = (tipo, via, dir, misura) => {
  const p = [...via.map(([x, z]) => [x, -z]), ...via.slice(0, -1).reverse()],
    c = spline(p, 240);
  let l = 0,
    pr = 0;
  for (let i = 1; i < c.length - 1; i++) {
    l += Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
    const [len, w] = misura(c[i][0]);
    if (l - pr < w * 1.12) continue;
    pr = l + 0;
    const tx = c[i + 1][0] - c[i - 1][0],
      tz = c[i + 1][1] - c[i - 1][1],
      tl = Math.hypot(tx, tz) || 1,
      y0 = tipo === 1 ? sec(SK, c[i][0])[2] + 0.035 : sec(JW, c[i][0])[1] - 0.035;
    const pt = (q, u, v) => {
      // q along the tooth, u along the gum, v thickness; the tip bends back
      const k = w * 0.5 * (1 - q) ** 0.72;
      return [
        tipo,
        c[i][0] + (tx / tl) * u * k - (tz / tl) * v * k * 0.8 - 0.3 * len * q * q,
        y0 + dir * (len + 0.035) * q,
        c[i][1] * (1 - 0.1 * q * q) + (tz / tl) * u * k + (tx / tl) * v * k * 0.8,
      ];
    };
    ZANNE.push(pt);
    line(
      'tooth',
      len > 0.15 ? 0.0085 : 0.0058,
      -0.2,
      Array.from({ length: 15 }, (_, j) => {
        const u = j / 7 - 1;
        return pt(1 - Math.abs(u) ** 1.25, Math.sign(u) * 1.12, 0);
      }),
      { part: 'zanne', vero: 1 },
    );
  }
};
const picco = (x, x0, s) => Math.exp(-(((x - x0) / s) ** 2));
arcata(
  1,
  [
    [0.42, 0.35],
    [0.62, 0.29],
    [0.82, 0.225],
    [1.0, 0.225],
    [1.16, 0.225],
    [1.28, 0.185],
    [1.345, 0.1],
    [1.36, 0],
  ],
  -1,
  (x) => [0.085 + 0.035 * picco(x, 0.85, 0.2) + 0.21 * picco(x, 1.235, 0.045), 0.062 + 0.045 * picco(x, 1.235, 0.05)],
);
arcata(
  2,
  [
    [0.36, 0.3],
    [0.6, 0.245],
    [0.85, 0.215],
    [1.0, 0.205],
    [1.12, 0.165],
    [1.185, 0.09],
    [1.2, 0],
  ],
  1,
  (x) => [0.07 + 0.03 * picco(x, 0.8, 0.2) + 0.17 * picco(x, 1.1, 0.045), 0.058 + 0.04 * picco(x, 1.1, 0.05)],
);
// ---- tongue: a fleshy ribbon with two tubes on the edge and one in the groove ----
const LING = spline(
  [
    [0.3, -0.08, 0.01, 1],
    [0.7, 0.0, 0.02, 1.4],
    [1.0, 0.07, 0.03, 2],
    [1.22, 0.04, 0.04, 2.6],
    [1.42, 0.1, 0.05, 3.1],
  ],
  44,
);
const lingua = (u, a) => {
  const i = Math.min(43, Math.round(u * 43)),
    [x, y, am, ph] = LING[i],
    w = 0.115 * (1 - 0.35 * u) * Math.sqrt(Math.max(0, 1 - u ** 6));
  return [
    2,
    x,
    y + Math.sin(a) * 0.028 * (1 - 0.5 * u) - 0.02 * Math.cos(a * 2 + PI) * (Math.sin(a) > 0 ? 1 : 0),
    Math.cos(a) * w,
    am,
    ph,
  ];
};
for (const a of [0.12, PI - 0.12, PI / 2])
  line(
    'tongue',
    a === PI / 2 ? 0.009 : 0.013,
    -0.2,
    Array.from({ length: 44 }, (_, i) => {
      const p = lingua(i / 43, a);
      p[2] += 0.012;
      return p;
    }),
    { part: 'lingua', vero: 1 },
  );
line(
  'fin',
  0.022,
  -0.2,
  spline([H(0.3, 0.47, 0), H(0.16, 0.7, 0), H(0.2, 0.52, 0), H(0.02, 0.7, 0), H(0.06, 0.44, 0), H(-0.15, 0.36, 0)], 26),
  { part: 'testa' },
);
export const EYES = [-1, 1].map((s) => [EYE[0], EYE[1], EYE[2] * s]);
// ---- legs ----
for (let g = 0; g < 4; g++) {
  const m = g > 1 ? L * 0.6 : 2.15,
    b0 = 10 + g * 3,
    bl = (tone, r, b, k, n) =>
      line(
        tone,
        r,
        m,
        spline(
          k.map((p) => [b, ...p]),
          n,
        ),
        { part: 'zampe' },
      );
  for (const a of [30, 150, 270]) {
    const c = Math.cos(a * D),
      s = Math.sin(a * D);
    bl(
      'scale',
      0.018,
      b0,
      [
        [0.05, 0.2 * c, 0.2 * s],
        [0.35, 0.19 * c, 0.19 * s],
        [0.74, 0.125 * c, 0.125 * s],
      ],
      10,
    );
    bl(
      'scale',
      0.018,
      b0 + 1,
      [
        [0.02, 0.13 * c, 0.13 * s],
        [0.25, 0.125 * c, 0.125 * s],
        [0.7, 0.08 * c, 0.08 * s],
      ],
      10,
    );
  }
  for (const x of [0.22, 0.45, 0.68]) {
    const p = [];
    for (let i = 0; i <= 10; i++) {
      const a = (i / 10) * 1.7 * PI,
        r = 0.215 - 0.1 * x;
      p.push([x, Math.cos(a) * r, Math.sin(a) * r]);
    }
    bl('belly', 0.012, b0, p, 14);
    bl(
      'belly',
      0.011,
      b0 + 1,
      p.map((q) => [q[0], q[1] * 0.66, q[2] * 0.66]),
      14,
    );
  }
  for (let i = 0; i < 3; i++)
    bl(
      'mane',
      0.016,
      b0 + 1,
      [
        [0.02, -0.02, 0.1 * (i - 1)],
        [-0.18, 0.12 + 0.04 * i, 0.16 * (i - 1), 0.02, i],
        [-0.5 - 0.1 * i, 0.16, 0.2 * (i - 1), 0.07, i + 1.3],
      ],
      12,
    );
  for (let i = 0; i < 4; i++) {
    const a = [-0.62, -0.05, 0.52, 2.7][i],
      c = Math.cos(a),
      s = Math.sin(a),
      k = i === 3 ? 0.75 : 1;
    bl(
      'scale',
      0.021,
      b0 + 2,
      [
        [0, 0, 0.02 * s],
        [0.12 * c * k, 0.05, 0.14 * s],
        [0.26 * c * k, 0.045, 0.24 * s],
      ],
      9,
    );
    bl(
      'horn',
      0.024,
      b0 + 2,
      [
        [0.26 * c * k, 0.045, 0.24 * s],
        [0.4 * c * k, 0.02, 0.33 * s],
        [0.49 * c * k, -0.1, 0.38 * s],
        [0.5 * c * k, -0.2, 0.38 * s],
      ],
      11,
    );
  }
}
export const LPT = new Float32Array(LP);
// ---- skin ----
const sp = [],
  ix = [],
  sA = []; // sA: [part 0 body 1 head 1.25 jaw 2 legs 3 teeth 4 tongue, coordinate along, coordinate around]
const grid = (nu, nv, f, part) => {
  const o = sp.length / 6;
  for (let i = 0; i <= nu; i++)
    for (let j = 0; j <= nv; j++) {
      const p = f(i / nu, j / nv);
      sp.push(p[0], p[1], p[2], p[3], p[5] || 0, p[6] || 0);
      sA.push(part, p[4] ?? i / nu, j / nv);
    }
  for (let i = 0; i < nu; i++)
    for (let j = 0; j < nv; j++) {
      const a = o + i * (nv + 1) + j;
      ix.push(a, a + 1, a + nv + 1, a + 1, a + nv + 2, a + nv + 1);
    }
};
grid(
  240,
  22,
  (u, v) => {
    const m = -0.1 + u * (L + 0.1),
      a = v * 2 * PI;
    return [0, m, Math.cos(a) * R(m), Math.sin(a) * R(m), m];
  },
  0,
);
grid(
  120,
  84,
  (u, v) => {
    const x = -0.35 + (1 - (1 - u) ** 1.5) * 1.75,
      [y, z] = surfPt(SK, x, v * 2 * PI);
    return [1, x, y, z, x];
  },
  1,
);
grid(
  60,
  44,
  (u, v) => {
    const x = 0.02 + (1 - (1 - u) ** 1.5) * 1.24,
      [y, z] = surfPt(JW, x, v * 2 * PI);
    return [2, x, y, z, x];
  },
  1.25,
);
for (const z of ZANNE) grid(7, 10, (u, v) => [...z(u, Math.cos(v * 2 * PI), Math.sin(v * 2 * PI)), u], 3);
grid(
  43,
  16,
  (u, v) => {
    const [k, x, y, z, am, ph] = lingua(u, v * 2 * PI);
    return [k, x, y, z, u, am, ph];
  },
  4,
);
for (let g = 0; g < 4; g++) {
  const b = 10 + g * 3;
  grid(
    6,
    12,
    (u, v) => {
      const a = v * 2 * PI,
        r = mix(0.19, 0.115, u);
      return [b, u * 0.8, Math.cos(a) * r, Math.sin(a) * r, u];
    },
    2,
  );
  grid(
    6,
    12,
    (u, v) => {
      const a = v * 2 * PI,
        r = mix(0.115, 0.07, u);
      return [b + 1, u * 0.76, Math.cos(a) * r, Math.sin(a) * r, u];
    },
    2,
  );
  grid(
    5,
    12,
    (u, v) => {
      const a = v * 2 * PI,
        r = 0.1 * Math.sin(PI * (0.12 + 0.86 * u));
      return [b + 2, -0.05 + u * 0.24, Math.cos(a) * r * 0.7, Math.sin(a) * r * 1.3, u];
    },
    2,
  );
}
export const SURF = { pts: new Float32Array(sp), index: new Uint32Array(ix), attr: new Float32Array(sA), n: sp.length / 6 };
// ---- points in the world ----
export function evalPoints(tab, po, out, stride = 3) {
  const n = tab.length / 6,
    cj = Math.cos(po.jaw),
    sj = Math.sin(po.jaw),
    h = po.head,
    t = po.t,
    wd = po.wind;
  for (let i = 0; i < n; i++) {
    const o = i * 6,
      k = tab[o];
    let x = tab[o + 1],
      y = tab[o + 2],
      z = tab[o + 3],
      f,
      bx = 0;
    const amp = tab[o + 4] * wd,
      ph = tab[o + 5];
    let px, py, pz, I;
    const put = (F, X, Y, Z) => {
      let ox = F.T[0] * X + F.U[0] * Y + F.B[0] * Z,
        oy = F.T[1] * X + F.U[1] * Y + F.B[1] * Z,
        oz = F.T[2] * X + F.U[2] * Y + F.B[2] * Z;
      return [F.C[0] + ox, F.C[1] + oy, F.C[2] + oz * F.I];
    };
    let wy = 0,
      wz = 0;
    if (amp) {
      wy = amp * Math.sin(ph * 1.6 - t * 10.5);
      wz = amp * Math.cos(ph * 1.3 - t * 8.7);
    }
    let p;
    if (k === 0) p = put(po.fr(x), 0, y + wy, z + wz);
    else if (k < 3) {
      if (k === 2) {
        const dx = x - HINGE[0],
          dy = y - HINGE[1];
        x = HINGE[0] + dx * cj + dy * sj;
        y = HINGE[1] - dx * sj + dy * cj;
      }
      x *= HS;
      y = y * HS + wy * HS;
      z = z * HS + wz * HS;
      const b = k === 2 ? 0 : ss(-0.05, -0.75, x);
      if (b < 1) p = put(h, x, y, z);
      if (b > 0) {
        const q = put(po.fr(Math.max(0, -x)), 0, y, z);
        p = b < 1 ? V.mix(p, q, b) : q;
      }
    } else p = put(po.legs[k - 10], x, y + wy, z + wz);
    const e = i * stride;
    out[e] = p[0];
    out[e + 1] = p[1];
    out[e + 2] = p[2];
  }
  return out;
}
// smooths the soft lines after posing: bent glass, never corners
const SOFT = LINES.filter((l) => ['baffi', 'criniera', 'coda', 'barba', 'corna'].includes(l.part));
export function smoothLines(out, stride = 3) {
  for (const l of SOFT) {
    const it = l.part === 'corna' ? 2 : 14;
    for (let k = 0; k < it; k++)
      for (let e = 0; e < 3; e++) {
        let prev = out[l.start * stride + e];
        for (let i = 1; i < l.n - 1; i++) {
          const o = (l.start + i) * stride + e,
            c = out[o];
          out[o] = (prev + 2 * c + out[o + stride]) / 4;
          prev = c;
        }
      }
  }
  return out;
}
// taper of the tip for each body part
export const TAPER = { corna: 0.5, baffi: 0.4, criniera: 0.45, coda: 0.45, barba: 0.45, lingua: 0.5, fiamma: 0.4 };
export const headPoint = (po, x, y, z, jaw) => evalPoints(new Float32Array([jaw ? 2 : 1, x, y, z, 0, 0]), po, []);
