// ORIGAMI, 5 s film. A red sheet in four bands: the strip curls, pleats and becomes the body. The roar is a flock of cranes.
import * as THREE from 'three';
import { makeAccum } from 'accum';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')),
  s = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 90),
  { ss, mix, L } = M,
  PI = Math.PI,
  V3 = (a) => new THREE.Vector3(...a),
  col = (h) => new THREE.Color(h),
  vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const rnd = ((q) => () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(33);
const rv = () => vec(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), pop = (u) => (u <= 0 ? 0 : u >= 1.6 ? 1 : 1 - Math.exp(-5.2 * u) * Math.cos(9 * u));
const NOISE = `float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i=0;i<4;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }`;
const RED = col(0xd01522), DRK = col(0xa80f1c), CRM = col(0xf6ead0), GLD = col(0xf0ac28), TEA = col(0x0f8a80), BLK = col(0x141216), PNK = col(0xe8607a), dim = (c, k) => c.clone().multiplyScalar(k);
const BG = col(0xf7dfbe).multiplyScalar(1.75);
s.background = BG; s.fog = new THREE.Fog(0xffffff, 13, 42); s.fog.color.copy(BG);
const uT = { value: 0 };
// ---- paper: edges = worn folds, fibres anchored to the sheet (rest), cream back ----
const paper = ({ luce = 0.07, ...o } = {}, vert = '') => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.86, side: 2, ...o });
  m.onBeforeCompile = (h) => {
    h.uniforms.uT = uT;
    h.vertexShader = 'attribute vec3 bary, rest; attribute float two; varying vec3 vBa, vWp; varying float vTwo; uniform float uT;\n' + h.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>\n vBa = bary; vWp = rest; vTwo = two; ${vert}`);
    h.fragmentShader = 'varying vec3 vBa, vWp; varying float vTwo;\n' + NOISE + '\n' + h.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (vTwo > .5 && !gl_FrontFacing) diffuseColor.rgb = vec3(.90,.80,.62);
      vec3 fw = fwidth(vBa); vec3 ed = smoothstep(vec3(0.), fw*1.5 + .010, vBa); float e = min(ed.x, min(ed.y, ed.z));
      float fib = fbm(vWp*vec3(60.,16.,60.)), blot = fbm(vWp*4.); float wear = smoothstep(.35,.7,fbm(vWp*11. + 3.));
      diffuseColor.rgb *= .84 + .22*fib + .12*(blot-.5); diffuseColor.rgb = mix(mix(diffuseColor.rgb, vec3(.98,.90,.76), .10 + .40*wear), diffuseColor.rgb, e);`)
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      { float n1 = fbm(vWp*46.), n2 = fbm(vWp*46. + vec3(.6,0.,0.)), n3 = fbm(vWp*46. + vec3(0.,.6,0.)); normal = normalize(normal + .26*vec3(n1-n2, n1-n3, 0.)); }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance += diffuseColor.rgb*${luce.toFixed(3)};`);
  };
  m.customProgramCacheKey = () => 'p' + luce + '_' + vert.length + (o.flatShading ? 1 : 0);
  return m;
};
// faces are indices to points: each pose recomputes the points, the faces stay the same
class Soup {
  constructor() { this.P = []; this.F = []; this.K = []; this.B = []; this.W = []; }
  pt(n = 1) { const i = this.n || 0; this.n = i + n; return i; }
  tri(a, b, c, k, e = [1, 1, 1], two = 0) { this.F.push(a, b, c); for (let i = 0; i < 3; i++) { this.K.push(k.r, k.g, k.b); this.W.push(two); } this.B.push(1, e[1] ? 0 : 1, e[2] ? 0 : 1, e[0] ? 0 : 1, 1, e[2] ? 0 : 1, e[0] ? 0 : 1, e[1] ? 0 : 1, 1); return this.F.length / 3 - 1; }
  quad(a, b, c, d, k) { this.tri(a, b, c, k); this.tri(a, c, d, k); }
  done(mat, sh = true) {
    const f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), N = this.F.length, g = (this.g = new THREE.BufferGeometry());
    this.p = new Float32Array(this.n * 3); g.setAttribute('position', f(N * 3, 3)); g.setAttribute('normal', f(N * 3, 3)); g.setAttribute('color', f(this.K, 3)); g.setAttribute('bary', f(this.B, 3)); g.setAttribute('two', f(this.W, 1)); g.setAttribute('rest', f(N * 3, 3)); this.hide = new Uint8Array(N / 3);
    const o = new THREE.Mesh(g, mat); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; s.add(o); return this;
  }
  flush(rest) {
    const p = this.p, F = this.F, q = this.g.attributes.position.array, nn = this.g.attributes.normal.array;
    for (let i = 0; i < F.length; i += 3) {
      const a = F[i] * 3, b = F[i + 1] * 3, c = F[i + 2] * 3, o = i * 3;
      if (this.hide[i / 3]) { q.fill(-50, o, o + 9); continue; }
      for (let e = 0; e < 3; e++) { q[o + e] = p[a + e]; q[o + 3 + e] = p[b + e]; q[o + 6 + e] = p[c + e]; }
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2]; let x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; const l = Math.hypot(x, y, z) || 1; x /= l; y /= l; z /= l;
      for (let k = 0; k < 9; k += 3) { nn[o + k] = x; nn[o + k + 1] = y; nn[o + k + 2] = z; }
    }
    this.g.attributes.position.needsUpdate = this.g.attributes.normal.needsUpdate = true;
    if (rest) { this.g.attributes.rest.array.set(q); this.g.attributes.rest.needsUpdate = true; }
  }
  set(i, v) { this.p[i * 3] = v.x; this.p[i * 3 + 1] = v.y; this.p[i * 3 + 2] = v.z; }
  get(i, v = vec()) { return v.set(this.p[i * 3], this.p[i * 3 + 1], this.p[i * 3 + 2]); }
}
const S = new Soup();
// ================= THE SHEET: 4 bands, from the tail (bottom right) to the head (top) =================
const NS = 10, SKX = [-0.3, 0.05, 0.36, 0.56, 0.7, 0.95, 1.16, 1.31, 1.385], JWX = [0.04, 0.35, 0.72, 1.0, 1.15, 1.235], HR = SKX.length + JWX.length;
const NB = 4, NR = Math.round(((L - 0.2) / 0.19 + 1 + HR) / NB), NBODY = NR * NB - HR, STEP = (L - 0.2) / (NBODY - 1), SW = 4.9, SH = 7.3, SY = 0.42, BH = SH / NB;
const flat = (r) => { const b = Math.floor(r / NR), q = (r % NR) / (NR - 1), d = b % 2 ? 1 : -1; return { x: d * (q - 0.5) * SW, y: SY + (b + 0.5) * BH, d }; }; // r = 0 tip of the tail
const T0 = (r) => 0.03 + (r / (NR * NB)) * 0.6, DUR = 0.4, prog = (r, t) => Math.min(1, Math.max(0, (t - T0(r)) / DUR));
const rings = []; // body points: rings[r][j]
for (let r = 0; r < NBODY; r++) rings.push(S.pt(NS + 1));
const conn = [], fill = [], belly = [];
for (let r = 1; r < NBODY; r++) {
  const a = rings[r], b = rings[r - 1], i = NBODY - r; // a in front, b towards the tail
  for (let j = 0; j < NS; j++) {
    const k = i % 2 ? RED : DRK, ang = Math.abs(((j + 0.5) / NS) * 2 - 1) * 180, q = i % 2 ? [[a + j, b + j, a + j + 1], [a + j + 1, b + j, b + j + 1]] : [[a + j, b + j, b + j + 1], [a + j, b + j + 1, a + j + 1]];
    for (const f of q) { const id = S.tri(...f, k, [1, 1, 1], 1); if (r % NR === 0) conn.push([id, r]); if (ang > 125) belly.push([id, r, k]); }
  }
}
// ---- head and jaw: same bands, wide faces ----
const TAB = [], tabAt = S.pt(0), tp = (k, x, y, z, m) => { TAB.push(k, x, y, z, 0, 0); return TAB.length / 6 - 1; };
const HC = [], HP = []; // [point index, sheet ring, j] for the points born from the sheet
const heads = (SS, xs, kind, r0, colour) => {
  const R = xs.map((x, i) => Array.from({ length: NS + 1 }, (_, j) => { const [y, z] = D.surfPt(SS, x, (((j % NS) + 0.5) / NS) * PI * 2), id = tp(kind, x, y * 1.04, z * 1.04); HP.push([id, r0 + i, j]); return id; }));
  for (let i = 1; i < R.length; i++) for (let j = 0; j < NS; j++) { const k = colour(i, j), n0 = S.F.length / 3, [a, b, c, d] = [R[i - 1][j], R[i][j], R[i - 1][j + 1], R[i][j + 1]]; if ((i + j) % 2) { S.tri(a, c, b, k); S.tri(c, d, b, k); } else { S.tri(a, d, b, k); S.tri(a, c, d, k); } HC.push([n0, r0 + i, k, (NBODY - r0 - i) % 2 ? RED : DRK], [n0 + 1, r0 + i, k, (NBODY - r0 - i) % 2 ? RED : DRK]); }
  const e = xs.length - 1, c = tp(kind, xs[e] + 0.012, ...R[e].slice(0, NS).reduce((a, id) => [a[0] + TAB[id * 6 + 2] / NS, a[1] + TAB[id * 6 + 3] / NS], [0, 0])); HP.push([c, r0 + e, NS / 2]);
  for (let j = 0; j < NS; j++) S.tri(R[e][j], R[e][j + 1], c, colour(e + 1, j));
  return R;
};
const headStart = S.F.length;
const RS = heads(D.SK, SKX, 1, NBODY, (i, j) => (j >= 3 && j <= 6 ? (i > 6 ? DRK : CRM) : (i + j) % 3 ? RED : DRK)), RJ = heads(D.JW, JWX, 2, NBODY + SKX.length, (i, j) => (j === 0 || j === 9 ? DRK : j >= 4 && j <= 5 ? CRM : RED));
// teeth: four-sided pyramids; legs: three-sided prisms
const tooth0 = TAB.length / 6;
for (const z of D.ZANNE) { const b = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([u, v]) => tp(...z(0, u * 1.15, v * 1.15))), t = tp(...z(1, 0, 0)); for (let i = 0; i < 4; i++) S.tri(b[i], b[(i + 1) % 4], t, CRM, [0, 0, 1]); }
const tooth1 = TAB.length / 6, legP = [];
for (let g = 0; g < 4; g++) for (let b = 0; b < 2; b++) { const k = 10 + g * 3 + b, r0 = b ? 0.12 : 0.2, r1 = b ? 0.07 : 0.12, P = (x, r, i) => { const id = tp(k, x, Math.cos(i * 2.094) * r, Math.sin(i * 2.094) * r); legP.push([id, g]); return id; }, a = [0, 1, 2].map((i) => P(0, r0, i)), z = [0, 1, 2].map((i) => P(b ? 0.74 : 0.8, r1, i)); for (let i = 0; i < 3; i++) S.quad(a[i], z[i], z[(i + 1) % 3], a[(i + 1) % 3], i ? RED : DRK); }
const NT = TAB.length / 6;
// head indices start at 0: shift them after the body points
{ const off = S.pt(NT); for (let i = headStart; i < S.F.length; i++) S.F[i] += off; S.off = off; }
// fillers of the top band: neck-skull and skull-jaw, visible only while the sheet is whole
for (const [A0, B0, r] of [[(j) => rings[NBODY - 1] + j, (j) => S.off + RS[0][j], NBODY], [(j) => S.off + RS[SKX.length - 1][j], (j) => S.off + RJ[0][j], NBODY + SKX.length]]) for (let j = 0; j < NS; j++) for (const f of [[A0(j), A0(j + 1), B0(j)], [A0(j + 1), B0(j + 1), B0(j)]]) fill.push([S.tri(...f, RED), r]);
// ---- two-face blades: horns, mane, whiskers, claws ----
const BL = [], blade = (l, n, w, k1, k2, up, tap, t0) => { const at = S.pt(n * 3), id = Array.from({ length: n }, (_, i) => l.start + Math.round((i / (n - 1)) * (l.n - 1))); BL.push({ l, n, w, up, tap, t0, at, id }); for (let i = 1; i < n; i++) { const a = at + (i - 1) * 3, b = at + i * 3, d = i % 2 ? 1 : 0.86; S.quad(a, a + 2, b + 2, b, dim(k1, d)); S.quad(a + 2, a + 1, b + 1, b + 2, dim(k2, d)); } };
const CR = []; let ci = 0, mi = 0;
const TE = T0(NR * NB) + DUR; // sheet finished
for (const l of D.LINES) {
  if (l.part === 'cresta' && l.m < L - 1.6) { if (ci++ % 2) continue; const at = S.pt(5), [a0, tip, z0, p1, p2] = [0, 1, 2, 3, 4].map((i) => at + i); for (const p of [p1, p2]) { const k = p === p1 ? GLD : dim(GLD, 0.8); S.tri(a0, tip, p, k); S.tri(p, tip, z0, k); } CR.push({ l, at, t0: T0((1 - l.m / L) * NBODY) + DUR * 0.92 }); }
  if (l.part === 'corna' && l.r > 0.015) blade(l, 5, l.r > 0.023 ? 0.105 : 0.07, CRM, GLD, 'f', 0.92, TE - 0.02 + 0.03 * rnd());
  if (l.part === 'criniera') blade(l, 7, 0.1, TEA, TEA.clone().lerp(CRM, 0.35), 'uf', 0.95, TE - 0.12 + 0.012 * (mi++ % 13));
  if (l.part === 'coda') blade(l, 6, 0.1, TEA, TEA.clone().lerp(CRM, 0.35), 'u', 0.95, T0(0) + DUR + 0.02 * rnd());
  if (l.part === 'baffi') blade(l, l.n > 60 ? 13 : 8, 0.055, GLD, CRM, 'u', 0.8, TE + 0.02);
  if (l.part === 'barba') blade(l, 5, 0.07, TEA, CRM, 'f', 0.95, TE);
  if (l.part === 'fiamma') blade(l, 5, 0.075, GLD, CRM, 'f', 0.9, TE + 0.04);
  if (l.tone === 'fin' && l.part === 'testa') blade(l, 5, 0.075, GLD, dim(GLD, 0.8), 'f', 0.85, TE);
  if (l.tone === 'naris' && l.part === 'testa' && l.n > 30) blade(l, 8, 0.036, GLD, dim(GLD, 0.8), 'f', 0.5, TE);
  if (l.part === 'lingua' && l.r < 0.009) blade(l, 6, 0.12, PNK, dim(PNK, 0.85), 'u', 0.6, TE - 0.1);
  if (l.part === 'zampe' && l.tone === 'horn') blade(l, 4, 0.055, GLD, CRM, 'f', 0.95, T0((1 - l.m / L) * NBODY) + DUR + 0.12);
}
// ---- eyes: folded diamonds in black, gold, slit + eyelid ----
const EY = [-1, 1].map((sg) => { const at = S.pt(18); [[BLK, 0], [col(0xffc428).multiplyScalar(1.25), 5], [BLK, 10]].forEach(([k, o]) => { for (let i = 0; i < 4; i++) S.tri(at + o + i, at + o + ((i + 1) % 4), at + o + 4, k); }); S.tri(at + 15, at + 16, at + 17, dim(RED, 0.8)); return { sg, at }; });
S.done(paper());
const lp = new Float32Array((D.LPT.length / 6) * 3), tabA = new Float32Array(TAB), tw = new Float32Array(NT * 3);
// ================= POSE =================
const X = new THREE.Matrix4(), q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion(), bx = vec(), by = vec(), bz = vec(), v = vec(), w = vec(), c0 = vec();
const wave = (x, y, t, u) => (0.07 * Math.sin(x * 1.3 + y * 0.8 - t * 5) + 0.05 * Math.sin(y * 1.7 - t * 7)) * (1 - u);
let focus = 8; const bz0 = vec(0, 0, 1);
function pose(t, rest) {
  const po = M.pose(t); po.fr = ((f) => (m) => { const r = f(m); r.I = 1; return r; })(po.fr); po.head.I = 1; po.legs.forEach((l) => (l.I = 1)); uT.value = t;
  const inhale = ss(2.75, 3.45, t) * (1 - ss(3.6, 3.7, t));
  // body: each section rolls on itself while it travels to its place
  for (let r = 0; r < NBODY; r++) {
    const m = 0.1 + (NBODY - 1 - r) * STEP, up = (NBODY - r) % 2, f = po.fr(m), u = prog(r, t), e = u * u * (3 - 2 * u), k = Math.max(0.002, ss(0, 0.82, u)), F = flat(r);
    const puls = t > 3.62 ? Math.exp(-(((t - 3.64 - m * 0.028) / 0.05) ** 2)) : 0, amp = 0.17 * (1 + 0.45 * inhale * (0.6 + 0.4 * Math.sin(m * 1.7 - t * 9)) + 0.9 * puls - 0.25 * ss(6, 16, M.speed(t))), R = D.R(m) * (1.02 + 0.1 * inhale + (up ? amp : -amp)), W = mix(BH, 2 * PI * R, k), rho = W / (2 * PI * k);
    bx.set(F.d, 0, 0); bz.copy(bz0); by.crossVectors(bx, bz); q0.setFromRotationMatrix(X.makeBasis(bx, bz, by)); q1.setFromRotationMatrix(X.makeBasis(V3(f.T), V3(f.U), V3(f.B))); q0.slerp(q1, ss(0.05, 0.95, u));
    bx.set(1, 0, 0).applyQuaternion(q0); by.set(0, 1, 0).applyQuaternion(q0); bz.set(0, 0, 1).applyQuaternion(q0);
    c0.set(F.x, F.y, M.ZS).lerp(v.set(...f.C), e); c0.z += Math.sin(PI * u) * 1.1; c0.y += Math.sin(PI * u) * 0.15;
    const pl = (up ? 1 : -1) * (0.016 + 0.1 * Math.sin(PI * u)) * (1 - k);
    for (let j = 0; j <= NS; j++) { const a = ((j / NS) * 2 - 1) * PI + (up ? 0 : (PI / NS) * k), y = rho * (Math.cos(a * k) - 1) + R * k + pl + (1 - k) * 0.02 * (j % 2), z = rho * Math.sin(a * k); v.copy(c0).addScaledVector(by, y).addScaledVector(bz, z); if (e < 1) v.z += wave(v.x, v.y, t, e); S.set(rings[r] + j, v); }
  }
  for (const [id, r] of conn) S.hide[id] = prog(r - 1, t) < 0.75 ? 1 : 0;
  for (const [id, r] of fill) S.hide[id] = prog(r - 1, t) > 0.4 ? 1 : 0;
  { const c = S.g.attributes.color; for (const [id, r, k] of belly) { const q = ss(0.45, 0.95, prog(r, t)); for (let i = 0; i < 3; i++) c.setXYZ(id * 3 + i, mix(k.r, CRM.r, q), mix(k.g, CRM.g, q), mix(k.b, CRM.b, q)); } for (const [id, r, k, k0] of HC) { const q = ss(0.35, 0.9, prog(r, t)); for (let i = 0; i < 3; i++) c.setXYZ(id * 3 + i, mix(k0.r, k.r, q), mix(k0.g, k.g, q), mix(k0.b, k.b, q)); } c.needsUpdate = true; }
  // head
  D.evalPoints(tabA, po, tw); const O = S.off, G = (i, o) => o.set(tw[i * 3], tw[i * 3 + 1], tw[i * 3 + 2]);
  for (let i = 0; i < NT; i++) S.set(O + i, G(i, v));
  if (t < 1.3) {
    for (const [id, r, j] of HP) { const F = flat(r), u = prog(r, t), e = u * u * (3 - 2 * u), y = F.y - F.d * (j / NS - 0.5) * BH; w.set(F.x, y, M.ZS + wave(F.x, y, t, e) + ((NBODY - r) % 2 ? 0.016 : -0.016) + 0.02 * (j % 2)); G(id, v); w.lerp(v, e); w.z += Math.sin(PI * u) * (0.5 + 0.5 * Math.cos((j / NS - 0.5) * PI * 2)); S.set(O + id, w); }
    const tg = pop((t - TE + 0.05) * 5); const hc = V3(D.headPoint(po, 0.7, -0.05, 0)); for (let i = tooth0; i < tooth1; i++) S.set(O + i, v.copy(hc).lerp(G(i, w), tg));
    for (const [id, g] of legP) { const r = g > 1 ? 0.4 : 1 - 2.15 / L, k = pop((t - T0(r * NBODY) - DUR) * 4); v.set(...po.legs[g * 3].C); S.set(O + id, v.lerp(G(id, w), k)); }
  }
  // blades
  D.evalPoints(D.LPT, po, lp); D.smoothLines(lp); const LPt = (i, o) => o.set(lp[i * 3], lp[i * 3 + 1], lp[i * 3 + 2]), hu = V3(po.head.U), hf = V3(po.head.T), uf = hu.clone().addScaledVector(hf, 0.4), UPS = { f: hf, u: hu, uf };
  const T = vec(), B = vec(), N = vec(), a = vec(), b = vec(), o = vec();
  for (const l of BL) {
    const g = t > l.t0 + 0.5 ? 1 : pop((t - l.t0) * 4.5); LPt(l.id[0], o);
    for (let i = 0; i < l.n; i++) { LPt(l.id[Math.min(l.n - 1, i + 1)], a); LPt(l.id[Math.max(0, i - 1)], b); T.subVectors(a, b).normalize(); B.crossVectors(T, UPS[l.up]).normalize(); N.crossVectors(B, T); const q = i / (l.n - 1), r = (l.w * (1 - l.tap * q ** 1.4) + 0.004) * g; LPt(l.id[i], v).sub(o).multiplyScalar(g).add(o); S.set(l.at + i * 3, w.copy(v).addScaledVector(B, r).addScaledVector(N, -r * 0.55)); S.set(l.at + i * 3 + 1, w.copy(v).addScaledVector(B, -r).addScaledVector(N, -r * 0.55)); S.set(l.at + i * 3 + 2, v); }
  }
  for (const c of CR) {
    const f = po.fr(c.l.m + 0.1), st = c.l.start, g = t > c.t0 + 0.6 ? 1 : pop((t - c.t0) * 4), F = V3(f.T), k = Math.min(1, g * 1.5); LPt(st, a).addScaledVector(F, 0.1); LPt(st + 12, b).addScaledVector(F, -0.13); LPt(st + 6, o).lerp(v.set(...f.C), -0.18); N.copy(a).lerp(b, 0.5); w.copy(o).sub(N); const len = w.length(); o.copy(N).addScaledVector(w, g).addScaledVector(F, -len * 0.7 * Math.max(0, 1 - g)); if (g <= 0) o.copy(N); B.set(...f.B).multiplyScalar(0.075 * k);
    a.lerp(N, 1 - k); b.lerp(N, 1 - k); S.set(c.at, a); S.set(c.at + 1, o); S.set(c.at + 2, b); S.set(c.at + 3, w.copy(N).add(B)); S.set(c.at + 4, w.copy(N).sub(B));
  }
  const op = pop((t - 1.03) * 5), sq = 1.12 - 0.1 * inhale + 0.25 * ss(3.58, 3.66, t);
  for (const { sg, at } of EY) {
    const e = V3(D.headPoint(po, 0.625, 0.315, 0.3 * sg)), n = hf.clone().multiplyScalar(0.72).addScaledVector(V3(po.head.B), 0.62 * sg).addScaledVector(hu, 0.28).normalize(), bb = hu.clone().cross(n).normalize(), uu = n.clone().cross(bb), tl = -0.38 * sg;
    [[0.25, 0.135 * sq, 0.07, tl, 0], [0.185, 0.095 * sq, 0.105, tl, 5], [0.04, 0.095 * sq, 0.15, 0, 10]].forEach(([ww, h, d, ti, of]) => { const c = e.clone().addScaledVector(n, d), P = [bb.clone().multiplyScalar(ww).addScaledVector(uu, ti * ww), uu.clone().multiplyScalar(h), bb.clone().multiplyScalar(-ww).addScaledVector(uu, -ti * ww), uu.clone().multiplyScalar(-h)]; P.forEach((p, i) => S.set(at + of + i, p.multiplyScalar(op).add(c))); S.set(at + of + 4, c.addScaledVector(n, 0.03 * op)); });
    const c = e.clone().addScaledVector(n, 0.15); [[0.29, 0.1], [0, 0.26], [-0.29, 0.1]].forEach(([x, y], i) => S.set(at + 15 + i, c.clone().addScaledVector(bb, x * op).addScaledVector(uu, (y + tl * x) * op)));
  }
  S.flush(rest); cranes(t); scraps(t);
  const c = M.orbit(t), lift = 0.75 * (1 - ss(1.6, 4.4, t)); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.position.set(c.pos[0], c.pos[1] + lift, c.pos[2]); cam.fov = c.fov; const lk = 1.1 * (1 - ss(0.2, 1.2, t)); cam.lookAt(c.look[0], c.look[1] + lift * 0.4 + lk, c.look[2]); cam.updateMatrixWorld(true);
  focus = Math.max(1.3, -V3(M.V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).z); if (t < 1.2) focus = mix(12.2, focus, ss(0.8, 1.2, t));
  key.target.position.copy(V3(po.fr(4).C).lerp(V3(po.head.C), 0.4));
}
// ================= CRANES =================
const Gz = new Soup(), CN = [], solo = (t) => { const p = M.pose(t); return p; };
{
  const b = solo(3.7), hp = V3(D.headPoint(b, 0.95, -0.14, 0)), Th = V3(b.head.T), U = V3(b.head.U), B = V3(b.head.B), pal = [RED, col(0xfff6e2), GLD, col(0x1fa89c), col(0xfff6e2), GLD, col(0xffffff)];
  const mk = (o) => { o.at = Gz.pt(15); const k = pal[Math.floor(rnd() * pal.length)], d = dim(k, 0.86), [F, K, bl, tp0, wl, wr, n1, n2, hd, t1, t2, rf, rb] = Array.from({ length: 13 }, (_, i) => o.at + i); Gz.tri(F, bl, tp0, k); Gz.tri(bl, K, tp0, d); Gz.tri(F, tp0, bl, k); Gz.tri(rf, wl, rb, k); Gz.tri(rf, rb, wr, d); Gz.tri(F, n1, n2, k); Gz.tri(n1, hd, n2, d); Gz.tri(K, t1, t2, d); o.ph = rnd() * 6; o.fq = 9 + 5 * rnd(); CN.push(o); };
  for (let i = 0; i < 72; i++) { const a = rnd() * PI * 2, q = rnd() ** 0.55; mk({ t0: 3.62 + 0.42 * rnd(), p: hp, v: Th.clone().multiplyScalar(2 + 6.5 * rnd()).addScaledVector(U, Math.cos(a) * q * 5.5 + 0.8).addScaledVector(B, Math.sin(a) * q * 6), z: 0.2 + 0.16 * rnd(), k: 2.6, up: 0.3 + 0.8 * rnd(), side: (rnd() - 0.5) * 1.5 }); }
  for (let i = 0; i < 16; i++) mk({ t0: -9, p: vec(-7 + 14 * rnd(), 3.5 + 5.5 * rnd(), -13 + 5 * rnd()), v: vec(0.9 + 0.5 * rnd(), 0.12, 0.1), z: 0.26 + 0.12 * rnd(), k: 0, up: 0, side: 0 });
}
Gz.done(paper({ luce: 0.42 }));
const LOC = (f) => [[0.3, 0, 0], [-0.3, 0, 0], [0, -0.26, 0], [0, 0.1, 0], [-0.12, Math.sin(f) * 1.05, -Math.cos(f) * 1.05], [-0.12, Math.sin(f) * 1.05, Math.cos(f) * 1.05], [0.74, 0.62, 0.035], [0.6, 0.5, -0.035], [0.95, 0.44, 0], [-0.9, 0.55, 0], [-0.45, 0.02, 0.03], [0.22, 0.06, 0], [-0.24, 0.06, 0]];
function cranes(t) {
  const f = vec(), u = vec(), r = vec(), p = vec();
  for (const o of CN) {
    const e = t - o.t0; if (e < 0) { for (let i = 0; i < 13; i++) Gz.set(o.at + i, p.set(0, -50, 0)); continue; }
    const E = o.k ? (1 - Math.exp(-o.k * e)) / o.k : t, dk = o.k ? Math.exp(-o.k * e) : 1; p.copy(o.p).addScaledVector(o.v, E); f.copy(o.v).multiplyScalar(dk); if (o.k) { p.y += o.up * e * e * 1.2; p.x += o.side * e * e; p.z += 0.7 * e * e; f.y += o.up * e * 2.4; f.x += o.side * 2 * e; f.z += 1.4 * e; if (p.y < 0.4) p.y = 0.4; }
    f.normalize(); r.crossVectors(f, u.set(0.15 * Math.sin(o.ph), 1, 0)).normalize(); u.crossVectors(r, f); const z = o.z * (o.k ? ss(0, 0.16, e) : 1), fl = 0.35 + 0.75 * Math.sin(t * o.fq * (o.k ? 1 : 0.4) + o.ph);
    LOC(fl).forEach((l, i) => Gz.set(o.at + i, v.copy(p).addScaledVector(f, l[0] * z).addScaledVector(u, l[1] * z).addScaledVector(r, l[2] * z)));
  }
  Gz.flush(t === 4.2);
}
// ================= PAPER SCRAPS IN THE WAKE =================
const PT = [], sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 0, 0, 0, 1, 0.45, 1, 0, 0, -1, 0, 0, 1, 0, 0, 0, -1, 0.45]), 3)); sg.computeVertexNormals();
{ const pc = new Map(), pz = (t) => { const k = Math.round(t * 30); if (!pc.has(k)) pc.set(k, M.pose(k / 30)); return pc.get(k); }; for (let i = 0; i < 520; i++) { const m = 0.3 + (L - 0.8) * rnd(), t0 = i < 230 ? Math.max(T0((1 - m / L) * NBODY) + 0.15 + 0.3 * rnd(), 0) : 1.15 + 3.4 * rnd() ** 1.3, a = pz(t0 - 1 / 30), b = pz(t0 + 1 / 30), f = pz(t0).fr(m), an = rnd() * PI * 2, n = V3(f.U).multiplyScalar(Math.cos(an)).addScaledVector(V3(f.B), Math.sin(an)); PT.push({ t0, p: V3(f.C).addScaledVector(n, D.R(m)), v: V3(b.fr(m).C).sub(V3(a.fr(m).C)).multiplyScalar(15 * 0.4).addScaledVector(n, 0.5 + 1.8 * rnd()), c: [RED, RED, GLD, CRM, TEA][Math.floor(rnd() * 5)], z: 0.03 + 0.05 * rnd(), ax: rv(), w: 3 + 8 * rnd(), f: rnd() * 6, g: 0.5 + 0.5 * rnd() }); } }
const PM = new THREE.InstancedMesh(sg, new THREE.MeshStandardMaterial({ roughness: 0.85, side: 2 }), PT.length); PM.castShadow = true; PM.frustumCulled = false; PT.forEach((o, i) => PM.setColorAt(i, o.c)); s.add(PM);
const HID = new THREE.Matrix4().makeScale(0, 0, 0);
function scraps(t) { PT.forEach((o, i) => { const e = t - o.t0; if (e < 0) return PM.setMatrixAt(i, HID); const d = (1 - Math.exp(-2.2 * e)) / 2.2; v.copy(o.p).addScaledVector(o.v, d); v.y -= o.g * e * Math.min(1, e); v.x += 0.12 * Math.sin(e * 4 + o.f); if (v.y < 0.2) v.y = 0.2; q0.setFromAxisAngle(o.ax, o.f + o.w * d * 1.5 + e); const z = o.z * ss(0, 0.06, e); PM.setMatrixAt(i, X.compose(v, q0, w.set(z, z, z))); }); PM.instanceMatrix.needsUpdate = true; }
// ================= PAPER WORLD: pleated ground, mountains, fan-shaped sun =================
const stat = (mat, sh) => { const q = new Soup(); q.v = (x, y, z) => { const i = q.pt(); q.P.push([x, y, z]); return i; }; q.end = () => { q.done(mat, sh); q.P.forEach((p, i) => q.set(i, vec(...p))); q.flush(true); return q; }; return q; };
{
  const H = `{ float ck = mod(floor(rest.x/.55+.5)+floor((rest.z)/.62+.5), 2.); float w = uT-3.64, d = length(rest.xz-vec2(.4,.6)); float g = w>0. ? exp(-pow((d - w*10.)*.55, 2.))*exp(-w*1.1) : 0.; float w1 = uT-1.18, d1 = length(rest.xz-vec2(0.,-6.)); g += w1>0. ? .6*exp(-pow((d1 - w1*9.)*.6, 2.))*exp(-w1*1.4) : 0.; transformed.y += g*(.22 + ck*.5) + .10*sin(rest.x*.9 + uT*2.1 + rest.z*.35) + .07*sin(rest.z*1.1 - uT*2.6); }`;
  const q = stat(paper({ flatShading: true }, H), false), nx = 52, nz = 54, id = [];
  for (let i = 0; i <= nx; i++) { id.push([]); for (let k = 0; k <= nz; k++) { const x = (i - nx / 2) * 0.55 + (k % 2 ? 0.14 : -0.14), z = 9 - k * 0.62; id[i].push(q.v(x, (i % 2 ? 0.2 : 0) + (k % 2 ? 0.05 : 0) - 0.12, z)); } }
  for (let i = 0; i < nx; i++) for (let k = 0; k < nz; k++) { const c = rnd() < 0.05 ? col(0xfff2d8) : [col(0x1f7f9c), col(0x2f97ac), col(0x176a8a), col(0x55b2ba)][Math.floor(rnd() * 4)]; q.quad(id[i][k], id[i + 1][k], id[i + 1][k + 1], id[i][k + 1], c); }
  q.end();
}
{
  const q = stat(paper(), true), mt = (x, z, h, r, c, sn) => { const n = 9, pk = q.v(x, h, z), mid = [], bs = []; for (let i = 0; i <= n; i++) { const a = PI * (i / n), rr = r * (i % 2 ? 1.12 : 0.8) * (0.9 + 0.2 * rnd()); bs.push(q.v(x - Math.cos(a) * rr, 0, z + Math.sin(a) * rr * 0.55)); const k = 0.3 + (i % 2 ? 0.1 : 0) + 0.05 * rnd(); mid.push(q.v(x - Math.cos(a) * rr * k, h * (1 - k), z + Math.sin(a) * rr * 0.55 * k)); } for (let i = 0; i < n; i++) { const d = i % 2 ? 1 : 0.86; q.tri(pk, mid[i], mid[i + 1], dim(sn, d)); q.quad(mid[i], bs[i], bs[i + 1], mid[i + 1], dim(c, d)); } };
  const W = col(0xfff6e4); mt(-7.4, -19, 6.6, 5.6, col(0x5fb0a8), W); mt(7.6, -20, 7.6, 6.2, col(0x4aa09a), W); mt(-2.6, -17.5, 3.1, 3.8, col(0x86c6ba), col(0xb8ded2)); mt(3.4, -17, 2.7, 3.4, col(0x9ad0c2), col(0xc6e6da)); mt(-10, -15, 3.4, 4, col(0x3f8f8a), W); mt(10.5, -15.5, 3.6, 4, col(0x3f8f8a), W); q.end();
}
{
  const q = stat(paper({ emissive: 0xffa020, emissiveIntensity: 0.12 }), false), n = 72, R = 5.1, o = q.v(0, 0, 0.35), e = Array.from({ length: n }, (_, i) => q.v(Math.cos((i / n) * PI * 2) * R, Math.sin((i / n) * PI * 2) * R, i % 2 ? 0.42 : 0)); for (let i = 0; i < n; i++) q.tri(o, e[i], e[(i + 1) % n], i % 2 ? col(0xffc244) : col(0xffa92c), [1, 1, 1]); q.end(); const m = s.children[s.children.length - 1]; m.position.set(0.1, 5.3, -23); m.material.fog = false; window.sole = m;
}
// ================= LIGHTS =================
const key = new THREE.DirectionalLight(0xffe2b8, 4.2); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.012; Object.assign(key.shadow.camera, { left: -6.5, right: 6.5, top: 7, bottom: -6, near: 0.5, far: 34 });
const rim = new THREE.DirectionalLight(0xffc890, 1.6); rim.position.set(5, 6, -8); s.add(key, key.target, rim, new THREE.HemisphereLight(0xfff3e0, 0xd89868, 1.0));
pose(3.32, true); cranes(4.2);
console.log('faces', S.F.length / 3, 'rings', NBODY, NR, STEP.toFixed(3), 'L', L.toFixed(2), 'TE', TE.toFixed(2));
window.renderFrame = async (F, q = 1) => {
  const t = M.sceneTime(F), rk = M.pace(F); if (M.SLOW) { M.film.F = F; M.film.t = t; }
  const N = Math.max(6, Math.round(56 * q)), sh = rk * mix(1 / 58, 1 / 200, ss(4.6, 4.92, t)), K = Math.min(N, Math.max(5, Math.min(14, Math.round(Math.abs(M.speed(t)) * rk * 1.1 + (t > 4.3 ? 5 : 0) + (t > 3.52 && t < 3.95 ? 14 : 0) + (t < 1.4 ? 4 : 0))))); let last = -1;
  await A.frame(t, { seed: F, camera: cam, scene: s, N, aperture: 0.032, focus: () => focus,
    jitter: (i, _, h) => { const k = Math.floor((i * K) / N); if (k !== last) { pose(t + ((k + 0.5) / K - 0.5) * sh); last = k; } window.sole.rotation.z = t * 0.12; key.position.copy(key.target.position).add(v.set(-5.2 + h[2] * 1.3, 8, 5.4 + h[3] * 1.3)); },
    grade: { bloom: 0.03, vig: 0.25, sat: 1.08, contrast: 1.06, exposure: 0.95, grain: 0.015 } });
};
window.ready = Promise.resolve();
