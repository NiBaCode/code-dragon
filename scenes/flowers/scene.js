// FLOWERS, 5 s film. The wind lifts the meadow: every flower has a place on the ground and a place on the dragon. Then it flies, blooms, roars petals.
import * as THREE from 'three';
import { makeAccum } from 'accum';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')),
  s = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 80),
  { ss, mix, L } = M,
  PI2 = Math.PI * 2,
  V3 = (a) => new THREE.Vector3(...a),
  col = (h) => new THREE.Color(h);
const rnd = ((q) => () => {
  q = (q + 0x6d2b79f5) | 0;
  let t = Math.imul(q ^ (q >>> 15), 1 | q);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
})(5);
const rv = () => new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(),
  pk = (a) => col(a[Math.floor(rnd() * a.length)]);
const NOISE = `float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i=0;i<5;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }`;
const uT = { value: 0 };
const FOG = new THREE.Color(0.93, 0.86, 0.74);
s.fog = new THREE.Fog(0xffffff, 12, 34);
s.fog.color.copy(FOG);
const REDS = [0xd80f28, 0xe8203a, 0xb80a24, 0xf0384a, 0xff4a30], PINK = [0xff5f9a, 0xff7ab0, 0xffa8c6], ORG = [0xff8a1c, 0xffa82a, 0xff6a20], YEL = [0xffd23a, 0xffc21a], WHT = [0xfff8ee, 0xfff0f4], BLU = [0x6a58ff, 0x8f7cff, 0x5a8cff, 0xb8a4ff], GRN = [0x2f8f3a, 0x4aa83e, 0x1f7a3c, 0x6abf4a];
// ================= FLOWERS =================
const petal = (Le, W, lift, curl, a, r0, tip, inn, NU = 2, NV = 4) => {
  const p = [], c = [], ix = [];
  for (let i = 0; i <= NV; i++) for (let j = 0; j <= NU; j++) {
    const v = i / NV, u = (j / NU) * 2 - 1, w = W * Math.sin(Math.PI * Math.min(1, 0.12 + 0.8 * v) ** 0.9) * (v > 0.85 ? 1 - (v - 0.85) * 1.6 : 1), th = lift + curl * v * v, rr = r0 + Le * v * Math.cos(th), z = Le * v * Math.sin(th) + 0.22 * W * u * u * (1 - v * 0.3), x = u * w;
    p.push(Math.cos(a) * rr - Math.sin(a) * x, Math.sin(a) * rr + Math.cos(a) * x, z);
    const k = inn + (tip - inn) * v; c.push(k, k, k);
  }
  for (let i = 0; i < NV; i++) for (let j = 0; j < NU; j++) { const q = i * (NU + 1) + j; ix.push(q, q + NU + 1, q + 1, q + 1, q + NU + 1, q + NU + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setIndex(ix); g.computeVertexNormals(); return g;
};
const rose = () => { const g = []; for (const [n, l, W, li, k, r, o] of [[3, 0.26, 0.17, 1.45, -0.2, 0.02, 0], [4, 0.36, 0.22, 1.25, -0.35, 0.05, 0.5], [5, 0.48, 0.27, 0.9, -0.55, 0.07, 0.2], [6, 0.6, 0.3, 0.45, -0.65, 0.09, 0.8]]) for (let i = 0; i < n; i++) g.push(petal(l, W * (0.92 + 0.16 * rnd()), li + (rnd() - 0.5) * 0.12, k, ((i + o) / n) * PI2, r, 1.12, 0.38)); return mergeGeometries(g); };
const paint = (g, k) => { g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).map((_, i) => k[i % 3]), 3)); g.deleteAttribute('uv'); return g; };
// the colour of the centre is baked in the vertex with values > 1: it multiplies the flower colour, so the centres are separate meshes
const daisy = () => mergeGeometries(Array.from({ length: 14 }, (_, i) => petal(0.5, 0.1, 0.16 + 0.1 * rnd(), -0.25, (i / 14) * PI2, 0.13, 1.05, 0.8, 2, 3)));
const five = () => mergeGeometries(Array.from({ length: 5 }, (_, i) => petal(0.48, 0.29, 0.35, -0.3, (i / 5) * PI2, 0.05, 1.12, 0.5)));
const ball = (r, z) => paint(new THREE.SphereGeometry(r, 10, 7).scale(1, 1, 0.6).translate(0, 0, z), [1, 1, 1]);
const mat = (o = {}, sway = false) => { const m = new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.6, side: 2, ...o });
  m.onBeforeCompile = (h) => { h.uniforms.uT = uT; h.fragmentShader = h.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*.22;');
    if (sway) h.vertexShader = h.vertexShader.replace('#include <common>', `#include <common>\nuniform float uT; ${NOISE}
      vec3 bend(vec3 p){ float a = vn(vec3(p.x*.45 - uT*2.6, p.z*.45, uT*.5)); vec2 d = vec2(.25+.9*a, .1*sin(p.z+uT*3.)); float g0 = exp(-pow((length(p.xz-vec2(0.,-6.)) - max(uT-.05,0.)*7.)*.8, 2.))*step(.05,uT)*exp(-uT*.9); vec2 r0 = normalize(p.xz-vec2(0.,-6.)+1e-4); d += r0*g0*1.3;
        float w = uT-1.2; float g1 = w>0. ? exp(-pow((length(p.xz-vec2(0.,-5.5)) - w*9.)*.7, 2.))*exp(-w*1.2) : 0.; d += r0*g1*1.8; w = uT-3.66; vec2 rr = p.xz-vec2(.5,.5); float g2 = w>0. ? exp(-pow((length(rr) - w*11.)*.42, 2.))*exp(-w*1.1) : 0.; d += normalize(rr+1e-4)*g2*2.6; float k = p.y*.55; return vec3(d.x*k, -dot(d,d)*k*.22, d.y*k); }`)
      .replace('#include <project_vertex>', 'vec4 mvPosition = instanceMatrix*vec4(transformed,1.); mvPosition.xyz += bend(mvPosition.xyz); mvPosition = modelViewMatrix*mvPosition; gl_Position = projectionMatrix*mvPosition;'); };
  m.customProgramCacheKey = () => 'f' + sway; return m; };
const KG = { rose: rose(), daisy: daisy(), five: five(), hub: ball(0.17, 0.05), dot: ball(0.075, 0.07), leaf: petal(1, 0.24, 0.15, -0.35, 0, 0, 1.05, 0.7, 2, 5), pet: petal(0.8, 0.4, 0.2, -0.7, 0, -0.4, 1.1, 0.8) };
const mesh = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; s.add(o); return o; };
const inst = (k, n, m) => { const o = new THREE.InstancedMesh(KG[k], m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; s.add(o); return o; };
// when a piece of the body is formed: tail first, head last
const TA = (m) => -0.12 + (1 - Math.max(-1.6, m) / L) * 1.02;
// ================= PLACES ON THE DRAGON =================
const PB = [], QB = [], FL = []; // flowers on the skin
const seat = (k, P, N, z, c, m, o = {}) => { PB.push(...P, 0, 0); QB.push(P[0], P[1] - N[0] * 0.1, P[2] - N[1] * 0.1, P[3] - N[2] * 0.1, 0, 0); FL.push({ i: PB.length / 6 - 1, k, z, c, m, sp: rnd() * PI2, r: [rnd(), rnd(), rnd(), rnd()], ax: rv(), ...o }); };
const cell = new Map(), Qz = 0.2;
const free = (reg, p, r) => { const [a, b, c] = p.map((x) => Math.floor(x / Qz)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) for (const o of cell.get([reg, a + i, b + j, c + k].join()) || []) if (Math.hypot(o[0] - p[0], o[1] - p[1], o[2] - p[2]) < (o[3] + r) * 0.5) return false; const id = [reg, a, b, c].join(); cell.has(id) ? cell.get(id).push([...p, r]) : cell.set(id, [[...p, r]]); return true; };
for (let t = 0; t < 46000; t++) {
  const m = 0.05 + rnd() * (L - 0.5), a = rnd() * PI2, R = D.R(m), C = Math.cos(a), S = Math.sin(a), dg = Math.abs(((a * 180) / Math.PI + 180) % 360 - 180), z = (0.105 + 0.12 * rnd()) * (0.35 + 0.65 * Math.min(1, R / 0.38));
  if (!free(0, [m, C * R, S * R], z * 1.02)) continue;
  const n = M.V.norm([-0.0 + 0.28, C, S]), w = m / 14 + (rnd() - 0.5) * 0.22, k = dg > 128 ? 'daisy' : rnd() < 0.66 ? 'rose' : rnd() < 0.7 ? 'five' : 'daisy'; // body x grows towards the tail: the flowers look slightly backwards
  seat(k, [0, m, C * R, S * R], [k === 'daisy' ? 0.1 : n[0], n[1], n[2]], z * 1.32, dg > 128 ? pk(WHT) : dg < 28 ? pk(ORG) : w < 0.42 ? pk(REDS) : w < 0.7 ? pk(rnd() < 0.5 ? REDS : PINK) : pk(PINK), m);
  if (rnd() < 0.3) { const q = rv(); seat('leaf', [0, m, C * R * 0.96, S * R * 0.96], M.V.norm([q.x * 0.9, C + q.y * 0.9, S + q.z * 0.9]), z * 1.3, pk(GRN), m); }
}
// head and legs: on the skin vertices, normal at rest
const sa = D.SURF.attr, sp = D.SURF.pts, rest = new THREE.BufferGeometry();
{ const r = new Float32Array(D.SURF.n * 3); for (let i = 0; i < D.SURF.n; i++) r.set([sp[i * 6 + 1], sp[i * 6 + 2], sp[i * 6 + 3]], i * 3); rest.setAttribute('position', new THREE.BufferAttribute(r, 3)); rest.setIndex(new THREE.BufferAttribute(D.SURF.index, 1)); rest.computeVertexNormals(); }
{
  const N = rest.attributes.normal.array, id = []; for (let i = 0; i < D.SURF.n; i++) if (sa[i * 3] >= 1 && sa[i * 3] < 3) id.push(i);
  for (let i = id.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [id[i], id[j]] = [id[j], id[i]]; }
  for (let rep = 0; rep < 3; rep++) for (const i of id) {
    const pt = sa[i * 3], v = sa[i * 3 + 2], x = sa[i * 3 + 1], k = sp[i * 6], leg = pt === 2, jaw = pt === 1.25, a = Math.abs(v - 0.5) * 2; if (!leg && (jaw ? a > 0.55 : a < 0.27)) continue;
    const p = [sp[i * 6 + 1], sp[i * 6 + 2], sp[i * 6 + 3]].map((q) => q + (rnd() - 0.5) * 0.04), h = leg ? 1 : D.HS; if (!leg && !jaw && D.EYES.some((e) => Math.hypot(e[0] - p[0], (e[1] - p[1]) * 1.1, e[2] - p[2]) < 0.175)) continue;
    const z = leg ? 0.07 + 0.03 * rnd() : x > 1.0 ? 0.045 + 0.035 * rnd() : 0.06 + 0.05 * rnd(); if (!free(k, p.map((q) => q * h), z)) continue;
    let n = [N[i * 3], N[i * 3 + 1], N[i * 3 + 2]]; const op = leg ? [0, 0] : [jaw ? -0.17 : 0.12, 0]; if (n[1] * (p[1] - op[0]) + n[2] * p[2] + (x > 1.25 && !leg ? n[0] * 0.4 : 0) < 0) n = n.map((q) => -q);
    const top = !leg && !jaw && a > 0.84;
    seat(rnd() < (leg ? 0.3 : 0.62) ? 'rose' : 'five', [k, ...p], n, z * 1.42, leg ? pk(k >= 16 ? PINK : REDS) : jaw ? pk(rnd() < 0.75 ? REDS : PINK) : top ? pk(ORG) : x > 1.12 ? pk(rnd() < 0.6 ? PINK : REDS) : pk(REDS), leg ? (k >= 16 ? L * 0.6 : 2.15) : -x);
  }
}
// flowers on the lines: wisteria for the mane, leaves for the whiskers, crests of petals
const LN = [], onLine = (k, l, q, z, c, o) => LN.push({ k, i: l.start + q, a: l.start + Math.max(0, q - 1), b: l.start + Math.min(l.n - 1, q + 1), z, c, m: l.m, d: rv(), n: rv(), sp: rnd() * PI2, r: [rnd(), rnd(), rnd(), rnd()], ax: rv(), ...o });
const nBlade = [];
for (const l of D.LINES) for (let q = 0; q < l.n; q++) {
  const f = q / (l.n - 1);
  if (['criniera', 'coda', 'barba'].includes(l.part)) for (let r = 0; r < 4; r++) { if (rnd() < 0.2) continue; onLine('five', l, q, 0.135 * (1.05 - 0.62 * f) * (0.7 + 0.6 * rnd()), f < 0.16 ? pk(WHT) : pk(BLU), { off: 0.13 * (1 - f * 0.65) }); }
  else if (l.part === 'baffi' && q % 2 === 0) for (const g of [-1, 1]) onLine('leaf', l, q, 0.17 * (1.1 - 0.75 * f), pk(GRN), { side: g });
  else if (l.part === 'corna' && l.r > 0.018 && rnd() < 0.55 + 0.4 * f) for (let r = 0; r < 2; r++) onLine('five', l, q, 0.085 + 0.055 * rnd(), pk([0xffe4ee, 0xffc8dc, 0xffffff]), { off: 0.055 });
  else if ((l.part === 'fiamma' || (l.part === 'testa' && l.tone === 'fin')) && q % 2 === 0) for (const g of [-1, 1]) onLine('leaf', l, q, 0.19 * (1.1 - 0.6 * f), pk(rnd() < 0.6 ? YEL : ORG), { side: g * 0.5 });
}
for (const l of D.LINES) if (l.part === 'cresta') for (const o of [-1, 0, 1]) nBlade.push({ l, o, c: (o ? pk([0xff9a2a, 0xffb040]) : pk([0xffec90, 0xffe470])).multiplyScalar(1.7), k: 'leaf', z: 1, m: l.m, r: [rnd(), rnd(), rnd(), rnd()], ax: rv() });
// centres: they follow their flower
const ALL = [...FL, ...LN, ...nBlade], by = {}; for (const k of ['rose', 'daisy', 'five', 'leaf']) by[k] = ALL.filter((f) => f.k === k);
const IM = {}; for (const k in by) { IM[k] = inst(k, by[k].length, mat()); by[k].forEach((f, i) => IM[k].setColorAt(i, f.c)); }
IM.hub = inst('hub', by.daisy.length, mat()); by.daisy.forEach((_, i) => IM.hub.setColorAt(i, pk([0xffb400, 0xff9a00]))); IM.dot = inst('dot', by.five.length, mat()); by.five.forEach((_, i) => IM.dot.setColorAt(i, col(0xffe060)));
IM.hub.instanceMatrix = IM.daisy.instanceMatrix; IM.dot.instanceMatrix = IM.five.instanceMatrix;
// home: which point of the meadow each flower starts from
for (const f of ALL) { const a = rnd() * PI2, r = 0.6 + 3.8 * Math.sqrt(rnd()); f.h = new THREE.Vector3(Math.cos(a) * r * 0.9, 0.2 + 0.15 * rnd(), -5.4 + Math.sin(a) * r * 0.8); f.dur = 0.42 + 0.3 * f.r[0]; f.t1 = TA(f.m) + 0.16 * (f.r[1] - 0.5); }
const tP = new Float32Array(PB), tQ = new Float32Array(QB), wP = new Float32Array(FL.length * 3), wQ = new Float32Array(FL.length * 3), lp = new Float32Array((D.LPT.length / 6) * 3);
// ================= SKIN, WOOD, TEETH, EYES =================
const gK = new THREE.BufferGeometry(); gK.setAttribute('position', new THREE.BufferAttribute(new Float32Array(D.SURF.n * 3), 3)); { const c = []; for (let i = 0; i < D.SURF.n; i++) { const p = sa[i * 3], a = Math.abs(sa[i * 3 + 2] - 0.5) * 2, q = p === 3 ? col(0xfffaf0).multiplyScalar(0.75 + 0.3 * Math.min(1, sa[i * 3 + 1] * 2.5)) : p === 4 ? col(0xe0326e).multiplyScalar(0.55 + 0.6 * Math.min(1, a)) : (p === 1 && a < 0.3) || (p === 1.25 && a > 0.62) ? col(0x6a0a26) : col(0x173d1b); c.push(q.r, q.g, q.b); } gK.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); } gK.setIndex(new THREE.BufferAttribute(D.SURF.index, 1));
mesh(gK, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.45, side: 2 }));
const pick = (l) => l.part === 'corna' ? [2.0, 0xa8683c] : l.part === 'baffi' ? [0.8, 0x3f8f35] : l.part === 'zampe' && l.tone === 'horn' ? [2, 0xb87a48] : l.part === 'cipiglio' ? [1.1, 0xffc21a] : l.part === 'testa' && l.tone === 'naris' ? [1.7, 0xffc21a] : l.part === 'testa' && l.tone === 'scale' ? [1.05, 0x2f7a2c] : null;
const SI = 8, TL = D.LINES.filter(pick), gT = new THREE.BufferGeometry(), nT = TL.reduce((a, l) => a + l.n, 0) * SI;
{ const ix = [], c = []; let o = 0; for (const l of TL) { const q = col(pick(l)[1]); for (let i = 0; i < l.n; i++) for (let j = 0; j < SI; j++) { c.push(q.r, q.g, q.b); if (i < l.n - 1) { const a = o + i * SI + j, b = o + i * SI + ((j + 1) % SI); ix.push(a, b, a + SI, b, b + SI, a + SI); } } o += l.n * SI; }
  gT.setAttribute('position', new THREE.BufferAttribute(new Float32Array(nT * 3), 3)); gT.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nT * 3), 3)); gT.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); gT.setIndex(ix); }
mesh(gT, new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.55, side: 2 }));
function poseTubes(t) {
  const p = gT.attributes.position.array, nn = gT.attributes.normal.array; let o = 0;
  for (const l of TL) {
    const [k] = pick(l), gr = ss(TA(l.m) - 0.1, TA(l.m) + 0.22, t) * 1.3; let nx = 0.3, ny = 0.9, nz = 0.31;
    for (let i = 0; i < l.n; i++) {
      const c = (l.start + i) * 3, a = (l.start + Math.max(0, i - 1)) * 3, b = (l.start + Math.min(l.n - 1, i + 1)) * 3; let tx = lp[b] - lp[a], ty = lp[b + 1] - lp[a + 1], tz = lp[b + 2] - lp[a + 2], q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q;
      let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); if (q < 0.02) { nx = ty; ny = -tx; nz = 0.1; d = nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); } nx /= q; ny /= q; nz /= q;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, f = i / (l.n - 1), r = l.r * k * (D.TAPER[l.part] ? 1 - 0.85 * f ** 1.6 : 1) * ss(f - 0.02, f + 0.25, gr);
      for (let j = 0; j < SI; j++, o += 3) { const h = (j / SI) * PI2, cc = Math.cos(h), sn = Math.sin(h), X = nx * cc + bx * sn, Y = ny * cc + by * sn, Z = nz * cc + bz * sn; nn[o] = X; nn[o + 1] = Y; nn[o + 2] = Z; p[o] = lp[c] + X * r; p[o + 1] = lp[c + 1] + Y * r; p[o + 2] = lp[c + 2] + Z * r; }
    }
  }
  gT.attributes.position.needsUpdate = gT.attributes.normal.needsUpdate = true;
}
const pw = { value: 0 }, eyes = [-1, 1].map((d) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ uniforms: { pw, sd: { value: d } },
  vertexShader: `varying vec3 vP,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; uniform float pw, sd; varying vec3 vP,vN,vO; ${NOISE} void main(){ vec3 q=normalize(vO); float r=length(q.xy), sl=smoothstep(.10,.17,abs(q.x)/(1.02-min(abs(q.y)*1.15,1.))), a=atan(q.y,q.x); float N=sd*q.x, cc=clamp(N*.77,-1.,1.), ey=q.y+.40*N, top=(ey>0.?.62:.84)*pw, e=abs(ey)/(top*sqrt(1.-cc*cc+1e-4)*(1.-.3*abs(cc))+1e-3); vec3 lid=vec3(.012,.03,.012);
    vec3 ir=mix(vec3(1.,.70,.06),vec3(.75,.16,.01),smoothstep(.25,.95,r))*(.55+.7*vn(vec3(a*12.,r*4.,1.)))*(.75+.5*vn(vec3(a*30.,r*6.,2.))); ir*=mix(1.,.4,smoothstep(.15,.55,ey)); float hl=smoothstep(.16,.05,length(q.xy-vec2(-.24,.2))); vec3 c=mix(ir*sl*2.1+vec3(1.)*hl*1.8, lid, smoothstep(.84,.96,e)); gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; s.add(m); return m; });
const brow = inst('leaf', 6, mat({ roughness: 0.4 })), lash = inst('daisy', 2, mat()); for (let i = 0; i < 6; i++) brow.setColorAt(i, col([0x14562a, 0x2f8f3a, 0x1f7a3c][i % 3])); lash.setColorAt(0, col(0x3a0614)); lash.setColorAt(1, col(0x3a0614));
// ================= MEADOW =================
{
  const G = { rose: [], daisy: [], five: [], hub: [], dot: [], leaf: [] }, q = new THREE.Quaternion(), X = new THREE.Matrix4(), Z = new THREE.Vector3(0, 0, 1);
  const flower = (k, p, n, z, c) => { q.setFromUnitVectors(Z, n).multiply(new THREE.Quaternion().setFromAxisAngle(Z, rnd() * PI2)); const m = new THREE.Matrix4().compose(p, q, new THREE.Vector3(z, z, z)); G[k].push([m, c]); if (k === 'daisy') G.hub.push([m, pk([0xffb400, 0xff9a00])]); if (k === 'five') G.dot.push([m, col(0xffe060)]); };
  for (let i = 0; i < 17500; i++) {
    const z = 8.5 - 30 * rnd() ** 1.35, x = (rnd() - 0.5) * (7 + Math.max(0, 6.5 - z) * 0.95), far = ss(-6, -20, z), y = 0.1 + 0.26 * rnd(), n = new THREE.Vector3((rnd() - 0.5) * 0.7, 1, 0.45 + (rnd() - 0.5) * 0.7).normalize(), r = rnd(), pt = Math.sin(x * 0.7 + z * 0.45) + Math.sin(x * 0.31 - z * 0.7 + 2) * 0.6 + (rnd() - 0.5) * 0.7;
    if (r < 0.5) flower(r < 0.1 ? 'rose' : r < 0.26 ? 'daisy' : 'five', new THREE.Vector3(x, y + 0.08, z), n, (0.12 + 0.1 * rnd()) * (1 + far * 0.8), pt > 0.75 ? pk(WHT) : pt > 0.1 ? pk(PINK) : pt > -0.45 ? pk(REDS) : pt > -1 ? pk(ORG) : pk(YEL));
    else for (let k = 0; k < 2; k++) { const Xa = new THREE.Vector3((rnd() - 0.5) * 0.9, 1, (rnd() - 0.5) * 0.9).normalize(), Zz = Xa.clone().cross(new THREE.Vector3(rnd() - 0.5, 0.1, rnd() - 0.5)).normalize(), h = (0.26 + 0.24 * rnd()) * (1 + far * 0.6); G.leaf.push([new THREE.Matrix4().makeBasis(Xa.clone().multiplyScalar(h), Zz.clone().cross(Xa).multiplyScalar(h * 0.7), Zz.multiplyScalar(h)).setPosition(x + rnd() * 0.2, 0, z), pk(GRN)]); }
  }
  for (const k in G) { const m = inst(k, G[k].length, mat({}, true)); G[k].forEach(([a, c], i) => { m.setMatrixAt(i, a); m.setColorAt(i, c); }); m.castShadow = k !== 'dot' && k !== 'hub'; }
  const fl = mesh(new THREE.PlaneGeometry(120, 90), new THREE.MeshStandardMaterial({ color: 0x1c4a20, roughness: 1 }), false); fl.rotation.x = -Math.PI / 2;
  // hills and sky
  const sky = mesh(new THREE.PlaneGeometry(120, 80), new THREE.ShaderMaterial({ uniforms: { uT }, depthWrite: false, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
    fragmentShader: `varying vec3 vP; uniform float uT; ${NOISE} void main(){ float y = vP.y/38.; vec3 c = mix(vec3(.93,.86,.74), vec3(.26,.62,.86), smoothstep(-.02,.42,y)); c = mix(c, vec3(.045,.30,.66), smoothstep(.30,1.05,y)); vec2 q = vP.xy*vec2(.055,.13); float n = fbm(vec3(q + vec2(uT*.02,0.), 3.)); float cl = smoothstep(.50,.72,n + .10*smoothstep(.6,.1,y))*smoothstep(.02,.12,y); float li = fbm(vec3(q + vec2(-.12,.16), 3.)); c = mix(c, mix(vec3(1.,.93,.84), vec3(.72,.74,.86), smoothstep(-.02,.12,li-n+.05)), cl*.85); float d = length(vP.xy-vec2(-9.,17.)); c += vec3(1.,.78,.45)*(.55*exp(-d*.16)+.3*exp(-d*.05));
      float h1 = 1.9 + 2.2*fbm(vec3(vP.x*.075,1.,1.)), h2 = .8 + 1.9*fbm(vec3(vP.x*.10+5.,2.,1.)); c = mix(c, mix(vec3(.52,.68,.66),vec3(.80,.80,.70),.45), smoothstep(.06,-.06,vP.y-h1)); c = mix(c, vec3(.46,.62,.36)*(.85+.3*fbm(vP*vec3(.8,2.,1.))), smoothstep(.05,-.05,vP.y-h2)); gl_FragColor = vec4(c,1.); }` }), false); sky.position.set(0, 20, -33); sky.renderOrder = -1; sky.receiveShadow = false;
}
// ================= PETALS IN THE WIND =================
const solid = (po) => { const f = po.fr; po.fr = (m) => { const r = f(m); r.I = 1; return r; }; po.head.I = 1; po.legs.forEach((l) => (l.I = 1)); return po; };
const pc = new Map(), pz = (t) => { const k = Math.round(t * 30); if (!pc.has(k)) pc.set(k, solid(M.pose(k / 30))); return pc.get(k); }, PT = [];
for (let i = 0; i < 2600; i++) { const m = 0.3 + (L - 0.6) * rnd() ** 0.8, t0 = Math.max(TA(m), 1.05 + 3.6 * rnd() ** 1.35), a = pz(t0 - 1 / 30), b = pz(t0 + 1 / 30), f = b.fr(m), an = rnd() * PI2, n = V3(f.U).multiplyScalar(Math.cos(an)).addScaledVector(V3(f.B), Math.sin(an)), v = V3(f.C).sub(V3(a.fr(m).C)).multiplyScalar(15 * 0.45).addScaledVector(n, 0.4 + 1.4 * rnd()); PT.push({ t0, p: V3(pz(t0).fr(m).C).addScaledVector(n, D.R(m)), v, g: 0.35 + 0.5 * rnd(), k: 2.2, c: pk(m < 6 ? (rnd() < 0.75 ? REDS : ORG) : rnd() < 0.7 ? PINK : REDS), z: 0.05 + 0.075 * rnd() }); }
for (let i = 0; i < 900; i++) PT.push({ t0: -3 * rnd(), p: new THREE.Vector3((rnd() - 0.5) * 9 - 2, 0.2 + 6.5 * rnd() ** 1.4, -9 + 13 * rnd()), v: new THREE.Vector3(1.6 + rnd(), 0.3 + 0.9 * rnd(), 0.3 * (rnd() - 0.5)), g: 0.05, k: 0.25, c: pk(rnd() < 0.5 ? PINK : rnd() < 0.5 ? REDS : WHT), z: 0.045 + 0.05 * rnd() });
{ const b = pz(3.7), hp = V3(D.headPoint(b, 0.9, -0.12, 0)), T = V3(b.head.T), U = V3(b.head.U), B = V3(b.head.B); for (let i = 0; i < 850; i++) { const a = rnd() * PI2, q = rnd() ** 0.6; PT.push({ t0: 3.62 + 0.4 * rnd() ** 1.4, p: hp.clone(), v: T.clone().multiplyScalar(4 + 11 * rnd()).addScaledVector(U, Math.cos(a) * q * 5 + 0.8).addScaledVector(B, Math.sin(a) * q * 5), g: 0.5, k: 2.4, c: pk(rnd() < 0.5 ? REDS : rnd() < 0.6 ? PINK : YEL), z: 0.05 + 0.07 * rnd() }); } }
for (const o of PT) { o.ax = rv(); o.w = 4 + 9 * rnd(); o.f = rnd() * PI2; }
const PM = inst('pet', PT.length, mat()); PT.forEach((o, i) => PM.setColorAt(i, o.c));
// ================= LIGHTS =================
const key = new THREE.DirectionalLight(0xffecc8, 4.4); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.015; Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 6.5, bottom: -5.5, near: 1, far: 34 });
const rim = new THREE.DirectionalLight(0xffd8a8, 2.4); rim.position.set(-5, 6, -9);
s.add(key, key.target, rim, new THREE.HemisphereLight(0xcfeaff, 0x7fae5a, 1.45));
// ================= POSE =================
const X = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), pp = new THREE.Vector3(), nn = new THREE.Vector3(), sc = new THREE.Vector3(), Zz = new THREE.Vector3(0, 0, 1), HID = new THREE.Matrix4().makeScale(0, 0, 0), bx = new THREE.Vector3(), byv = new THREE.Vector3(), bz = new THREE.Vector3(), tm = new THREE.Vector3();
let focus = 8;
const bloom = (m, t) => { const w = t - 2.72 - Math.max(-1.5, m) * 0.045 - 0.07, k = ss(0, 0.28, w); return 0.86 + 0.2 * k + 0.24 * Math.exp(-(((w - 0.2) / 0.13) ** 2)) + (t > 3.6 ? 0.16 * Math.exp(-(((t - 3.68 - Math.max(0, m) * 0.045) / 0.09) ** 2)) : 0); };
const cntr = {};
function place(f, t) { // pp, q1, sc ready for the place on the dragon: here is the trip from the meadow
  const u = Math.min(1, Math.max(0, (t - f.t1 + f.dur) / f.dur)); if (u >= 1) return true; if (u <= 0) return false;
  const e = u * u * (3 - 2 * u), a = f.r[2] * PI2 + u * 5.5, r = Math.sin(Math.PI * u) * (0.35 + 0.75 * f.r[3]);
  pp.multiplyScalar(e).addScaledVector(f.h, 1 - e); pp.x += Math.cos(a) * r; pp.z += Math.sin(a) * r * 0.8; pp.y += Math.sin(Math.PI * u) * 0.5 * f.r[0]; q2.setFromAxisAngle(f.ax, (1 - e) * 7); q1.premultiply(q2); sc.multiplyScalar(ss(0, 0.2, u) * (0.75 + 0.25 * e)); return true;
}
const G3 = (a, i, v) => v.set(a[i * 3], a[i * 3 + 1], a[i * 3 + 2]);
function pose(t) {
  const po = solid(M.pose(t)); uT.value = t;
  D.evalPoints(tP, po, wP); D.evalPoints(tQ, po, wQ); D.evalPoints(D.LPT, po, lp); D.smoothLines(lp);
  for (const k in by) {
    const im = IM[k];
    by[k].forEach((f, j) => {
      let S;
      if (f.i !== undefined && f.d === undefined && !f.l) { // skin
        G3(wP, f.i, pp); nn.set(pp.x - wQ[f.i * 3], pp.y - wQ[f.i * 3 + 1], pp.z - wQ[f.i * 3 + 2]).normalize(); q1.setFromUnitVectors(Zz, nn).multiply(q2.setFromAxisAngle(Zz, f.sp)); S = f.z * bloom(f.m, t);
      } else if (f.l) { // crest
        const st = f.l.start; G3(lp, st, pp).lerp(G3(lp, st + 12, tm), 0.5); bx.copy(G3(lp, st + 6, tm)).sub(pp); S = bx.length() * 1.3 * bloom(f.m, t); bx.normalize(); byv.copy(V3(po.fr(f.l.m).T)).applyAxisAngle(bx, f.o * 0.9); bz.crossVectors(bx, byv).normalize(); byv.crossVectors(bz, bx); q1.setFromRotationMatrix(X.makeBasis(bx, byv, bz)); sc.set(S, S * 1.25, S); if (!place(f, t)) return im.setMatrixAt(j, HID); return im.setMatrixAt(j, X.compose(pp, q1, sc));
      } else {
        G3(lp, f.i, pp); bx.copy(G3(lp, f.b, tm)).sub(G3(lp, f.a, nn)).normalize(); S = f.z * (f.side ? 1 : bloom(f.m, t));
        if (f.side) { byv.crossVectors(bx, tm.set(0.2, 1, 0.1)).normalize(); bx.multiplyScalar(0.7).addScaledVector(byv, f.side * 0.6).normalize(); bz.crossVectors(bx, byv).normalize(); byv.crossVectors(bz, bx); q1.setFromRotationMatrix(X.makeBasis(bx, byv, bz)); }
        else { pp.addScaledVector(f.d, f.off); q1.setFromUnitVectors(Zz, f.d).multiply(q2.setFromAxisAngle(Zz, f.sp)); }
      }
      sc.set(S, S, S); if (!place(f, t)) return im.setMatrixAt(j, HID); im.setMatrixAt(j, X.compose(pp, q1, sc));
    });
    im.instanceMatrix.needsUpdate = true;
  }
  // green skin: swells where the flowers have arrived
  { const p = gK.attributes.position.array; D.evalPoints(sp, po, p); if (t < 1.4) for (let i = 0; i < D.SURF.n; i++) { const pt = sa[i * 3], tb = sp[i * 6], m = pt === 0 ? sa[i * 3 + 1] : pt === 2 ? (tb >= 16 ? L * 0.6 : 2.15) : -0.6, g = ss(TA(m) - 0.12, TA(m) + 0.1, t); if (g >= 1) continue; const C = pt === 0 ? po.fr(m).C : pt === 2 ? po.legs[tb - 10].C : po.head.C; for (let e = 0; e < 3; e++) p[i * 3 + e] = C[e] + (p[i * 3 + e] - C[e]) * g; } gK.attributes.position.needsUpdate = true; gK.computeVertexNormals(); }
  poseTubes(t);
  pw.value = ss(1.04, 1.16, t) * (1 - 0.25 * ss(3.2, 3.5, t) + 0.3 * ss(3.58, 3.66, t));
  const eg = ss(0.98, 1.08, t);
  D.EYES.forEach((e, i) => { const V = M.V, c = D.headPoint(po, ...e), sg = Math.sign(e[2]), n0 = V.norm([0.7, 0.16, 0.7 * sg]), h = po.head, n = V.norm([0, 1, 2].map((j) => h.T[j] * n0[0] + h.U[j] * n0[1] + h.B[j] * n0[2])), x = V.norm(V.cross(h.U, n)), y = V.cross(n, x), r = 0.122 * D.HS * eg; eyes[i].matrix.set(x[0] * r * 1.25, y[0] * r * 0.95, n[0] * r * 0.7, c[0], x[1] * r * 1.25, y[1] * r * 0.95, n[1] * r * 0.7, c[1], x[2] * r * 1.25, y[2] * r * 0.95, n[2] * r * 0.7, c[2], 0, 0, 0, 1); eyes[i].matrixWorldNeedsUpdate = true;
    const N = V3(n), Xx = V3(x), Yy = V3(y), cc = V3(c); X.makeBasis(Xx.clone().multiplyScalar(0.34 * eg), Yy.clone().multiplyScalar(0.27 * eg), N.clone().multiplyScalar(0.3 * eg)).setPosition(cc.clone().addScaledVector(N, -0.05)); lash.setMatrixAt(i, X);
    const F = V3(h.T).addScaledVector(N, -V3(h.T).dot(N)).normalize(), up0 = N.clone().cross(F).normalize(); if (up0.dot(Yy) < 0) up0.negate();
    [[0.4, 0.125, 0.3], [0.31, 0.175, 0.12], [0.24, 0.215, -0.05]].forEach(([z, up, an], j) => { const d = F.clone().multiplyScalar(Math.cos(an)).addScaledVector(up0, -Math.sin(an)), nz = N.clone().multiplyScalar(0.55).addScaledVector(up0, 0.85).normalize(), ny = nz.clone().cross(d).normalize(); nz.crossVectors(d, ny); X.makeBasis(d.clone().multiplyScalar(z * eg), ny.multiplyScalar(z * 0.8 * eg), nz.multiplyScalar(z * eg)).setPosition(cc.clone().addScaledVector(d, -z * 0.5).addScaledVector(up0, up).addScaledVector(N, 0.06)); brow.setMatrixAt(i * 3 + j, X); }); });
  lash.instanceMatrix.needsUpdate = brow.instanceMatrix.needsUpdate = true;
  PT.forEach((o, i) => { const e = t - o.t0; if (e < 0) return PM.setMatrixAt(i, HID); const d = (1 - Math.exp(-o.k * e)) / o.k, w = Math.min(1, e * 1.5); pp.copy(o.p).addScaledVector(o.v, d); pp.x += (0.5 * e + 0.16 * Math.sin(e * 3.1 + o.f)) * w; pp.y += -o.g * e * w + 0.12 * Math.sin(e * 4.3 + o.f * 2) * w; pp.z += 0.14 * Math.cos(e * 2.7 + o.f) * w; if (pp.y < 0.3) pp.y = 0.3 - Math.min(0.2, (0.3 - pp.y) * 0.2); q1.setFromAxisAngle(o.ax, o.f + o.w * d * 1.4 + e * 1.5); const z = o.z * ss(0, 0.08, e); PM.setMatrixAt(i, X.compose(pp, q1, sc.set(z, z, z))); }); PM.instanceMatrix.needsUpdate = true;
  const c = M.orbit(t), lift = 0.5 * (1 - ss(3.9, 4.8, t)); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.position.set(c.pos[0], c.pos[1] + lift, c.pos[2]); cam.fov = c.fov; cam.lookAt(c.look[0], c.look[1] + lift * 0.25, c.look[2]); cam.updateMatrixWorld(true);
  focus = Math.max(1.3, -V3(M.V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).z); if (t < 1.2) focus = mix(12, focus, ss(0.9, 1.2, t));
  key.target.position.copy(V3(po.fr(4).C).lerp(V3(po.head.C), 0.4));
}
const kd = new THREE.Vector3();
window.renderFrame = async (F, q = 1) => {
  const t = M.sceneTime(F), rk = M.pace(F); if (M.SLOW) { M.film.F = F; M.film.t = t; }
  const N = Math.max(6, Math.round(56 * q)), sh = rk * mix(1 / 58, 1 / 200, ss(4.6, 4.92, t)), K = Math.min(N, Math.max(5, Math.min(14, Math.round(Math.abs(M.speed(t)) * rk * 1.1 + (t > 4.3 ? 5 : 0) + (t > 3.52 && t < 3.95 ? 14 : 0) + (t < 1.4 ? 3 : 0))))); let last = -1;
  await A.frame(t, { seed: F, camera: cam, scene: s, N, aperture: 0.032, focus: () => focus,
    jitter: (i, _, h) => { const k = Math.floor((i * K) / N); if (k !== last) { pose(t + ((k + 0.5) / K - 0.5) * sh); last = k; } key.position.copy(key.target.position).add(kd.set(-5.6 + h[2] * 1.3, 8, 5.6 + h[3] * 1.3)); },
    grade: { bloom: 0.06, threshold: 1.0, vig: 0.2, sat: 1.08, contrast: 1.06, exposure: 0.84, grain: 0.015 } });
};
console.log('flowers', ALL.length, 'on the skin', FL.length, 'petals', PT.length);
window.ready = Promise.resolve();
