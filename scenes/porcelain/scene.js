// PORCELAIN AND GOLD, 5 s film. Statue -> gold cracks -> bursts and flies -> breathes in and reassembles -> roar -> lunge.
// The shards are Voronoi cells cut in the unrolled skin (along the body, around it), with real thickness and a gold edge.
import * as THREE from 'three';
import { makeAccum } from 'accum';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')),
  R = A.renderer,
  s = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 60),
  { ss, mix, key, L } = M,
  PI2 = Math.PI * 2,
  V3 = (a) => new THREE.Vector3(...a);
const rnd = ((q) => () => {
  q = (q + 0x6d2b79f5) | 0;
  let t = Math.imul(q ^ (q >>> 15), 1 | q);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
})(77);
s.environment = new THREE.PMREMGenerator(R).fromScene(new RoomEnvironment(), 0.02).texture;
s.environmentIntensity = 0.5;
s.background = new THREE.Color(0x3a040a);
s.fog = new THREE.Fog(0x3a040a, 11, 27);
const NOISE = `float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
const uT = { value: 0 };
// crack: moment it reaches m metres from the neck (tail first, head last)
const TC = (m) => -0.18 + (1 - m / L) * 1.12;
const HEAT = `uniform float uT; float tcr(float m){ return -.18 + (1. - m/${L.toFixed(3)})*1.12; }
float heat(float m){ float d = uT - tcr(m); float w = uT - 3.66 - max(m,0.)*.045; return (d>0. ? 5.*exp(-d*2.) : 0.) + mix(2.2,6.,smoothstep(0.,2.5,m))*exp(-w*w*40.) + 5.*exp(-(uT-1.13)*(uT-1.13)*160.) + .3; }`;
// ================= SHARDS =================
const TH = 0.034; // thickness
const bodyP = (m, v, d = 0) => { const a = v * PI2, r = D.R(m) - d; return [0, m, Math.cos(a) * r, Math.sin(a) * r]; };
const headP = (S, k) => (x, v) => { const [y, z] = D.surfPt(S, x, v * PI2); return [k, x, y, z]; };
const REG = [
  { f: bodyP, k: 0, u0: -0.1, u1: L + 0.02, circ: 2.35, su: 1, d: 0.17, n: 1150, th: TH },
  { f: headP(D.SK, 1), k: 1, u0: -0.35, u1: 1.399, circ: 2.7, su: D.HS, d: 0.16, n: 210, th: 0.024 },
  { f: headP(D.JW, 2), k: 2, u0: 0.02, u1: 1.259, circ: 2.2, su: D.HS, d: 0.16, n: 110, th: 0.02 },
];
const shards = [], P = [], Q = [], BD = [], SD = [], IDX = [], vert = []; // vert: [point index, face 0 outside 1 inside 2 outer edge 3 inner edge, shard]
for (const g of REG) {
  const seeds = [];
  for (let tr = 0; tr < g.n * 40 && seeds.length < g.n; tr++) {
    const a = [g.u0 + rnd() * (g.u1 - g.u0), rnd() * g.circ], dm = g.d * (0.7 + 0.9 * rnd() ** 2);
    if (!seeds.some((b) => { let dv = Math.abs(a[1] - b[1]); dv = Math.min(dv, g.circ - dv); return ((a[0] - b[0]) * g.su) ** 2 + dv * dv < dm * dm; })) seeds.push(a);
  }
  const at = (u, v) => { // outer and inner point, with the true surface normal
    u = Math.min(g.u1, Math.max(g.u0, u));
    const e = 0.006, p = g.f(u, v), a = g.f(Math.min(g.u1, u + e), v), b = g.f(Math.max(g.u0, u - e), v), c = g.f(u, v + 0.004), d = g.f(u, v - 0.004);
    const x = [1, 2, 3].map((j) => a[j] - b[j]), y = [1, 2, 3].map((j) => c[j] - d[j]);
    if (g.k === 0) x[0] = Math.max(x[0], 1e-4);
    const op = g.f(u, v + 0.5); let n = M.V.norm(M.V.cross(y, x)); if (n[1] * (p[2] - op[2]) + n[2] * (p[3] - op[3]) + (g.k && u > 1.2 ? n[0] * 0.5 : 0) < 0) n = n.map((q) => -q);
    const th = g.k === 0 ? Math.min(g.th, D.R(u) * 0.4) : g.th;
    return [[...p, 0, 0], [g.k, p[1] - n[0] * th, p[2] - n[1] * th, p[3] - n[2] * th, 0, 0]];
  };
  for (const [su, sv] of seeds) {
    let poly = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
    const clip = (nx, ny, c) => { const o = []; for (let i = 0; i < poly.length; i++) { const a = poly[i], b = poly[(i + 1) % poly.length], da = a[0] * nx + a[1] * ny - c, db = b[0] * nx + b[1] * ny - c; if (da <= 0) o.push(a); if (da * db < 0) { const f = da / (da - db); o.push([mix(a[0], b[0], f), mix(a[1], b[1], f)]); } } poly = o; };
    clip(-1, 0, (su - g.u0) * g.su); clip(1, 0, (g.u1 - su) * g.su);
    for (const [bu, bv] of seeds) for (const w of [-g.circ, 0, g.circ]) { const x = (bu - su) * g.su, y = bv + w - sv, l2 = x * x + y * y; if (l2 > 1e-9 && l2 < 2) clip(x, y, l2 / 2); }
    if (poly.length < 3) continue;
    const c = poly.reduce((a, p) => [a[0] + p[0] / poly.length, a[1] + p[1] / poly.length], [0, 0]), id = shards.length, r1 = rnd();
    const mm = g.k === 0 ? su : -su * 0.9, UV = (p) => [su + p[0] / g.su, (sv + p[1]) / g.circ];
    const put = (p, e) => { const [u, v] = UV(p), [a, b] = at(u, v); P.push(...a); Q.push(...b); return [P.length / 6 - 1, u, v, e]; };
    const vt = (q, face) => { vert.push([q[0], face, id]); BD.push(q[1], q[2], g.k + (face === 1 ? 10 : face > 1 ? 20 : 0), q[3]); SD.push(r1, g.k === 0 ? q[1] : -q[1] * 0.9); return vert.length - 1; };
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], el = Math.hypot(ex, ey);
      if (el < 1e-5) continue;
      const h = Math.abs((c[0] - a[0]) * ey - (c[1] - a[1]) * ex) / el, n = Math.max(2, Math.min(5, Math.ceil(Math.max(el, h) / (g.k ? 0.045 : 0.075)))), rows = [];
      for (let y = 0; y <= n; y++) { rows.push([]); for (let x = 0; x <= n - y; x++) { const wa = (n - y - x) / n, wb = x / n, wc = y / n; rows[y].push(put([a[0] * wa + b[0] * wb + c[0] * wc, a[1] * wa + b[1] * wb + c[1] * wc], wc * h)); } }
      for (const f of [0, 1]) { const I = rows.map((r) => r.map((q) => vt(q, f))); for (let y = 0; y < n; y++) for (let x = 0; x < n - y; x++) { IDX.push(I[y][x], I[y][x + 1], I[y + 1][x]); if (x < n - y - 1) IDX.push(I[y][x + 1], I[y + 1][x + 1], I[y + 1][x]); } }
      const o = rows[0].map((q) => vt(q, 2)), w = rows[0].map((q) => vt(q, 3));
      for (let x = 0; x < n; x++) IDX.push(o[x], w[x], o[x + 1], o[x + 1], w[x], w[x + 1]);
    }
    const [u, v] = UV(c), [a, b] = at(u, v), k0 = P.length / 6; P.push(...a); Q.push(...b);
    const far = g.k ? 0 : ss(1.4, 9.5, su), det = !g.k && rnd() < 0.12 + 0.72 * far;
    shards.push({ c: k0, k: g.k, m: mm, det, amp: det ? (0.1 + 0.85 * far) * (0.15 + 1.2 * rnd() ** 1.7) : 0, r: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5, rnd(), rnd()], ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize() });
  }
}
const NP = P.length / 6, NV = vert.length, tabP = new Float32Array(P), tabQ = new Float32Array(Q), wP = new Float32Array(NP * 3), wQ = new Float32Array(NP * 3);
const vI = new Int32Array(vert.map((v) => v[0])), vF = new Uint8Array(vert.map((v) => v[1])), vS = new Int32Array(vert.map((v) => v[2]));
let nBody = 0; while (nBody < NP && tabP[nBody * 6] === 0) nBody++;
const headTP = tabP.subarray(nBody * 6), headTQ = tabQ.subarray(nBody * 6);
const mesh = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.castShadow = sh; o.receiveShadow = true; o.frustumCulled = false; s.add(o); return o; };
const dyn = (n) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage)); return g; };
const gS = dyn(NV);
gS.setAttribute('bd', new THREE.BufferAttribute(new Float32Array(BD), 4));
gS.setAttribute('sd', new THREE.BufferAttribute(new Float32Array(SD), 2));
gS.setIndex(new THREE.BufferAttribute(new Uint32Array(IDX), 1));
const patch = (m, vs, fs) => { m.onBeforeCompile = (h) => { h.uniforms.uT = uT; for (const [a, b] of vs) h.vertexShader = h.vertexShader.replace(a, b); for (const [a, b] of fs) h.fragmentShader = h.fragmentShader.replace(a, b); }; m.customProgramCacheKey = () => String(fs) + String(vs); return m; };
const porc = patch(new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.03, side: 2, envMapIntensity: 0.9 }),
  [['#include <common>', '#include <common>\nattribute vec4 bd; attribute vec2 sd; varying vec4 vB; varying vec2 vR;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvB = bd; vR = sd;']],
  [['#include <common>', `#include <common>\nvarying vec4 vB; varying vec2 vR; ${NOISE} ${HEAT}
    float gSeam, gH;
    vec2 scl(vec2 g){ float best=9., hh=0.; for(int k=0;k<2;k++){ float r=floor(g.x)-float(k); float ox=mod(r,2.)*.5; vec2 c=vec2(r, floor(g.y-ox)+.5+ox); vec2 d=g-c; float e=length(vec2(max(d.x-.35,0.)*1.15,d.y*1.55)); if(e<.98&&best>8.){ best=e; hh=1.-.55*d.x*.7-.35*e*e; } } return vec2(hh,best); }
    const vec3 WH = vec3(.84,.83,.79), CO = vec3(.004,.018,.26), CB = vec3(.035,.14,.62);
    vec3 paint(vec4 b, out float hgt){ hgt = 0.; float a = abs(b.y-.5)*2.; float br = .72 + .5*vn(vec3(b.xy*vec2(22.,60.), 1.)); vec3 c = WH;
      if (b.z < .5) { float bel = smoothstep(.34,.28,a); vec2 k = scl(vec2(b.x/.1075, b.y*15.)); float ln = smoothstep(.62,.72,k.y), ws = smoothstep(.15,.95,k.y);
        vec3 q = mix(WH, CB, ws*ws*.62*br); q = mix(q, CO, ln*min(1.,br)); q = mix(q, mix(CB,CO,.4), smoothstep(.86,1.,a)*.55); float f = fract(b.x/.3); float bl = smoothstep(.10,.05,abs(f-.5)); vec3 w = mix(mix(WH,CB,.10+.32*f*br), CO, bl*.85); w = mix(w, CO, smoothstep(.03,.012,abs(a-.31)));
        c = mix(q, w, bel); hgt = mix(k.x, -bl*.5, bel); }
      else if (b.z < 1.5) { vec2 k = scl(vec2(b.x/.043+20., b.y*52.)); float fd = smoothstep(1.30,1.37,b.x), pal = smoothstep(.34,.26,a), ln = smoothstep(.72,.84,k.y)*(1.-fd); c = mix(WH, CB, smoothstep(.15,1.,k.y)*.55*br*(1.-fd)); c = mix(c, CO, ln*.8*min(1.,br)); float dv = min(b.y,1.-b.y); float ey = length(vec2((b.x-.62)/.17,(dv-.155)/.07)); c = mix(c, CO, smoothstep(1.3,.95,ey)*.96); c = mix(c, CB, smoothstep(.075,.0,dv)*smoothstep(1.38,1.,b.x)*.75); c = mix(c, vec3(.004,.008,.05), pal); hgt = k.x*(1.-pal)*(1.-fd); }
      else { float g = smoothstep(.62,.72,a); float f = fract(b.x/.12); c = mix(WH, CB, .10+.4*f*br); c = mix(c, CO, smoothstep(.12,.05,abs(f-.5))*.8*(1.-smoothstep(.5,.62,a))); c = mix(c, vec3(.004,.008,.05), g); }
      return c; }`],
   ['#include <color_fragment>', `float hgt = 0.; vec4 bb = vB; bb.y = fract(bb.y); vec3 pc; float inn = 0.; if (bb.z > 9.) { pc = vec3(.72,.66,.58)*(.8+.3*vn(vec3(bb.xy*vec2(30.,90.),3.))); inn = 1.; } else pc = paint(bb, hgt);
      float dt = uT - tcr(vR.y) - .10*vR.x; float wd = .0125*smoothstep(0.,.22,dt)*(.55+.9*vn(vec3(vB.xy*vec2(26.,70.),8.))); if (vB.z < 19. && vB.z > 9.) wd = 0.; if (vB.z > .5 && vB.z < 1.5) wd *= smoothstep(1.392,1.30,vB.x); if (vB.z > 1.5 && vB.z < 2.5) wd *= smoothstep(1.25,1.17,vB.x); float px = fwidth(vB.w)*.7; gSeam = dt > 0. ? 1.-smoothstep(wd-px, wd+px, vB.w) : 0.; gSeam *= step(1e-5, wd); gH = heat(vR.y);
      diffuseColor.rgb = mix(pc, vec3(1.,.47,.045), gSeam);`],
   ['#include <roughnessmap_fragment>', 'float roughnessFactor = mix(mix(roughness,.75,inn), .16, gSeam);'],
   ['#include <metalnessmap_fragment>', 'float metalnessFactor = gSeam;'],
   ['#include <normal_fragment_maps>', `if (dot(normal, vViewPosition) < 0.) { normal = -normal; nonPerturbedNormal = normal; } { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = clamp(dFdx(hgt),-.5,.5), hy = clamp(dFdy(hgt),-.5,.5); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 gr = sign(det)*(hx*r1+hy*r2); normal = normalize(abs(det)*normal - gr*.016*(1.-gSeam) + normal*1e-9); }`],
   ['#include <emissivemap_fragment>', 'totalEmissiveRadiance += vec3(1.,.36,.04)*(gH*gSeam*.8 + min(gH,5.)*.10*exp(-vB.w*34.)*step(0.,dt)*(1.-inn*.4));']]);
const mS = mesh(gS, porc);
// ================= GOLD: core, lines =================
const gold = (em = 1) => patch(new THREE.MeshPhysicalMaterial({ color: 0xffb02e, metalness: 1, roughness: 0.17, side: 2, envMapIntensity: 1.7 }),
  [['#include <common>', '#include <common>\nattribute vec3 lm; varying vec3 vL;'], ['#include <begin_vertex>', '#include <begin_vertex>\nvL = lm;']],
  [['#include <common>', `#include <common>\nvarying vec3 vL; ${NOISE} ${HEAT} float flo(vec3 q){ return vn(q)+.5*vn(q*2.3+3.)+.25*vn(q*5.1); }`],
   ['#include <normal_fragment_maps>', em > 1 ? 'vec3 q0 = vec3(vL.x*3.2 + uT*1.6, cos(vL.y*6.2832)*1.7, sin(vL.y*6.2832)*1.7); float f0 = flo(q0); { vec3 dx = dFdx(-vViewPosition), dy = dFdy(-vViewPosition); float hx = clamp(dFdx(f0),-.3,.3), hy = clamp(dFdy(f0),-.3,.3); vec3 r1 = cross(dy, normal), r2 = cross(normal, dx); float det = dot(dx, r1); vec3 gr = sign(det)*(hx*r1+hy*r2); normal = normalize(abs(det)*normal - gr*.075 + normal*1e-9); }' : ''],
   ['#include <emissivemap_fragment>', em > 1 ? 'totalEmissiveRadiance += vec3(1.,.30,.02)*(.35 + .9*smoothstep(.75,1.25,f0))*(.5+.35*heat(vL.x));' : 'totalEmissiveRadiance += vec3(1.,.40,.05)*(.10 + .06*heat(vL.x));']]);
const NM = 230, NA = 26, cP = [], cI = [], cL = []; // core of the body
for (let i = 0; i <= NM; i++) for (let j = 0; j <= NA; j++) { const m = 0.05 + (i / NM) * (L - 0.1), a = (j / NA) * PI2, r = D.R(m) * (0.84 + 0.05 * Math.sin(m * 7 + a * 2) - 0.1 * ss(5, 12, m)) - 0.01; cP.push(0, m, Math.cos(a) * r, Math.sin(a) * r, 0, 0); cL.push(m, j / NA, 0); if (i < NM && j < NA) { const o = i * (NA + 1) + j; cI.push(o, o + 1, o + NA + 1, o + 1, o + NA + 2, o + NA + 1); } }
const tabC = new Float32Array(cP), gC = dyn(tabC.length / 6);
gC.setAttribute('lm', new THREE.BufferAttribute(new Float32Array(cL), 3)); gC.setIndex(cI);
mesh(gC, gold(2));
// lines: solid tubes
const CO = new THREE.Color(0x0b2a9a), WH = new THREE.Color(0xf3f1ea), CB = new THREE.Color(0x3560d0);
const pick = (l) => l.part === 'criniera' ? [2.6, 0] : l.part === 'baffi' ? [2, 0] : l.part === 'coda' || l.part === 'barba' ? [2.3, 0] : l.part === 'zampe' ? (l.tone === 'horn' ? [2, 1] : [1.1, l.tone === 'mane' ? 0 : 1]) : l.part === 'corna' ? [2.3, 1] : l.part === 'cresta' ? [0.55, 1] : l.part === 'cipiglio' ? [1, 1] : l.part === 'fiamma' ? [1.8, 1] : l.part === 'testa' ? (l.tone === 'fin' || l.tone === 'naris' ? [1.7, 1] : [1.1, 1]) : null;
const SI = 10, tub = [0, 1].map((k) => { const ls = D.LINES.filter((l) => pick(l)?.[1] === k), n = ls.reduce((a, l) => a + l.n, 0), g = dyn(n * SI), ix = [], lm = [], col = []; let o = 0;
  for (const l of ls) { for (let i = 0; i < l.n; i++) { const q = i / (l.n - 1), c = CO.clone().lerp(WH, l.part === 'zampe' ? 0.2 : 0.8 * q ** 1.4); for (let j = 0; j < SI; j++) { lm.push(l.m, q, 0); col.push(c.r, c.g, c.b); if (i < l.n - 1) { const a = o + i * SI + j, b = o + i * SI + ((j + 1) % SI); ix.push(a, b, a + SI, b, b + SI, a + SI); } } } o += l.n * SI; }
  g.setIndex(ix); g.setAttribute('lm', new THREE.BufferAttribute(new Float32Array(lm), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3)); return { ls, g }; });
const glaze = (o = {}) => new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, side: 2, envMapIntensity: 0.9, ...o });
mesh(tub[0].g, glaze()); mesh(tub[1].g, gold(1));
const lp = new Float32Array((D.LPT.length / 6) * 3);
function poseTubes() {
  for (const { ls, g } of tub) {
    const p = g.attributes.position.array, nn = g.attributes.normal.array; let o = 0;
    for (const l of ls) {
      const [k] = pick(l); let nx = 0.3, ny = 0.9, nz = 0.31;
      for (let i = 0; i < l.n; i++) {
        const c = (l.start + i) * 3, a = (l.start + Math.max(0, i - 1)) * 3, b = (l.start + Math.min(l.n - 1, i + 1)) * 3;
        let tx = lp[b] - lp[a], ty = lp[b + 1] - lp[a + 1], tz = lp[b + 2] - lp[a + 2], q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q;
        let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); if (q < 0.02) { nx = ty; ny = -tx; nz = 0.1; d = nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); } nx /= q; ny /= q; nz /= q;
        const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, f = i / (l.n - 1), r = l.r * k * (D.TAPER[l.part] ? 1 - 0.88 * f ** 1.6 : 1);
        for (let j = 0; j < SI; j++, o += 3) { const h = (j / SI) * PI2, cc = Math.cos(h), sn = Math.sin(h), X = nx * cc + bx * sn, Y = ny * cc + by * sn, Z = nz * cc + bz * sn; nn[o] = X; nn[o + 1] = Y; nn[o + 2] = Z; p[o] = lp[c] + X * r; p[o + 1] = lp[c + 1] + Y * r; p[o + 2] = lp[c + 2] + Z * r; }
      }
    }
    g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
  }
}
// crests: lens-shaped blades
const crs = D.LINES.filter((l) => l.part === 'cresta'), gF = dyn(crs.length * 14 * 2 * 3), fc = [], fi = [];
crs.forEach((l, e) => { for (let sd = 0; sd < 2; sd++) for (let i = 0; i < 7; i++) { const o = e * 42 * 2 / 2 * 1 + 0; } });
const FR = 7; // rows per blade, 3 points per row, 2 faces
{ const n = crs.length * 2 * FR * 3; gF.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); gF.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  crs.forEach((l, e) => { for (let f = 0; f < 2; f++) for (let i = 0; i < FR; i++) for (let j = 0; j < 3; j++) { const c = WH.clone().lerp(CO, (i / 6) ** 1.3 * 0.95); fc.push(c.r, c.g, c.b); if (i < FR - 1 && j < 2) { const o = (e * 2 + f) * FR * 3 + i * 3 + j; fi.push(o, o + 1, o + 3, o + 1, o + 4, o + 3); } } });
  gF.setAttribute('color', new THREE.BufferAttribute(new Float32Array(fc), 3)); gF.setIndex(fi); }
mesh(gF, glaze());
function poseFins(fr) {
  const p = gF.attributes.position.array; let o = 0;
  for (const l of crs) { const B = fr(l.m).B; for (const f of [1, -1]) for (let i = 0; i < FR; i++) { const a = (l.start + i) * 3, b = (l.start + 12 - i) * 3; for (const [w, h] of [[0, 0], [0.45, 0.035 * (1 - i / 6)], [1, 0]]) for (let e = 0; e < 3; e++) p[o++] = mix(lp[a + e], lp[b + e], w) + B[e] * h * f; } }
  gF.attributes.position.needsUpdate = true; gF.computeVertexNormals();
}
// legs, teeth, tongue: from the anatomy skin
const at = D.SURF.attr, sub = (lo, hi) => { const m = new Map(), ix = []; for (const i of D.SURF.index) { if (at[i * 3] < lo || at[i * 3] > hi) continue; if (!m.has(i)) m.set(i, m.size); ix.push(m.get(i)); } const t = new Float32Array(m.size * 6), c = [], lm = []; for (const [i, j] of m) { t.set(D.SURF.pts.subarray(i * 6, i * 6 + 6), j * 6); const q = at[i * 3 + 1], w = lo === 3 ? WH.clone().multiplyScalar(0.7 + 0.35 * Math.min(1, q * 2.5)) : WH.clone().lerp(CB, 0.5 * q ** 2); c.push(w.r, w.g, w.b); lm.push(-0.8 + q, at[i * 3 + 2], 0); } const g = dyn(m.size); g.setIndex(ix); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); g.setAttribute('lm', new THREE.BufferAttribute(new Float32Array(lm), 3)); return { t, g }; };
const legs = sub(2, 2), teeth = sub(3, 3), tong = sub(4, 4);
mesh(legs.g, glaze()); mesh(teeth.g, glaze({ roughness: 0.12 })); mesh(tong.g, gold(1));
// eyes: blind porcelain, then they light up
const eyeU = { pw: { value: 0 } };
const eyes = [-1, 1].map((d) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ uniforms: { ...eyeU, sd: { value: d } },
  vertexShader: `varying vec3 vP,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `precision highp float; uniform float pw, sd; varying vec3 vP,vN,vO; ${NOISE} void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP), q=normalize(vO); float r=length(q.xy), sl=smoothstep(.10,.17,abs(q.x)/(1.02-min(abs(q.y)*1.15,1.))), a=atan(q.y,q.x); float N=sd*q.x, cc=clamp(N*.77,-1.,1.), ey=q.y+.40*N, top=ey>0.?.58:.80, e=abs(ey)/(top*sqrt(1.-cc*cc+1e-4)*(1.-.3*abs(cc))+1e-3); if(e>.98) discard;
    vec3 ir=mix(vec3(1.,.62,.10),vec3(.9,.16,.01),smoothstep(.2,.95,r))*(.55+.7*vn(vec3(a*12.,r*4.,1.)))*(.75+.5*vn(vec3(a*30.,r*6.,2.))); ir*=mix(1.,.35,smoothstep(.15,.55,ey)); float hl=smoothstep(.16,.05,length(q.xy-vec2(-.24,.2))); float ed=smoothstep(.98,.80,e);
    vec3 blind=vec3(.55,.55,.54)*(.35+.65*max(dot(n,normalize(vec3(-.5,.7,.6))),0.)); vec3 c=mix(blind, ir*sl*2.2, clamp(pw,0.,1.))*ed + vec3(1.,.9,.75)*hl*(.5+1.6*pw) + vec3(1.,.4,.05)*max(pw-1.,0.)*sl*ed; gl_FragColor=vec4(c,1.); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; s.add(m); return m; });
// ================= FRAGMENTS AND DROPS: closed-form ballistics =================
const G = 6.2, PT = []; const poseAt = new Map(), pz = (t) => { const k = Math.round(t * 30); if (!poseAt.has(k)) poseAt.set(k, solid(M.pose(k / 30))); return poseAt.get(k); };
function solid(po) { const f = po.fr; po.fr = (m) => { const r = f(m); r.I = 1; return r; }; po.head.I = 1; po.legs.forEach((l) => (l.I = 1)); return po; }
const fall = (p, v) => { const T = (h) => (v.y + Math.sqrt(Math.max(0, v.y * v.y + 2 * G * Math.max(0, p.y - h)))) / G; const on = (t) => Math.hypot(p.x + v.x * t - 0.1, p.z + v.z * t + 6) < 1.5; let h = 0.02, tl = T(0.64); if (on(tl)) h = 0.64; else tl = T(0.02); return { h, tl }; };
for (let i = 0; i < 1500; i++) {
  const w = rnd(), drop = i >= 900, late = w > 0.42, m = drop ? 1 + rnd() * (L - 2) : 0.3 + (L - 0.6) * rnd() ** 0.8;
  const t0 = !late ? Math.max(0.0, TC(m) + 0.05 + rnd() * 0.15) : 1.11 + 1.5 * rnd() ** 3, a = pz(t0 - 1 / 30), b = pz(t0 + 1 / 30), f = b.fr(m), c0 = V3(a.fr(m).C), c1 = V3(f.C), an = rnd() * PI2, n = V3(f.U).multiplyScalar(Math.cos(an)).addScaledVector(V3(f.B), Math.sin(an)), p = V3(pz(t0).fr(m).C).addScaledVector(n, D.R(m) * 1.02);
  const v = c1.sub(c0).multiplyScalar(15 * 0.22).addScaledVector(n, late ? 0.8 + 3.6 * rnd() ** 1.3 : 0.15 + 0.6 * rnd()); v.y += late ? 1.2 * rnd() : 0; if (v.length() > 5) v.setLength(5);
  PT.push({ t0, p, v, ...fall(p, v), drop, z: drop ? 0.012 + 0.04 * rnd() ** 3 : 0.025 + 0.085 * rnd() ** 2.2, ax: new THREE.Vector3(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), w: 3 + 9 * rnd(), y: rnd() * PI2, k: Math.floor(rnd() * 3) });
}
{ const b = pz(3.7), hp = V3(D.headPoint(b, 0.95, -0.12, 0)), T = V3(b.head.T), U = V3(b.head.U), B = V3(b.head.B); // roar: gold spit
  for (let i = 0; i < 420; i++) { const a = rnd() * PI2, sp = rnd() ** 0.7, v = T.clone().multiplyScalar(2.5 + 5.5 * rnd()).addScaledVector(U, Math.cos(a) * sp * 2.8 + 0.6).addScaledVector(B, Math.sin(a) * sp * 2.8), p = hp.clone().addScaledVector(v, 0.02); PT.push({ t0: 3.62 + 0.28 * rnd() ** 1.5, p, v, ...fall(p, v), drop: 1, z: 0.01 + 0.034 * rnd() ** 3, ax: U, w: 1, y: 0, k: 0 }); } }
const chipG = [5, 4, 6].map((n) => { const r = Array.from({ length: n }, () => 0.65 + 0.6 * rnd()), h = new THREE.Shape(r.map((q, i) => new THREE.Vector2(Math.cos((i / n) * PI2) * q, Math.sin((i / n) * PI2) * q))), g = new THREE.ExtrudeGeometry(h, { depth: 0.22, bevelEnabled: false }).translate(0, 0, -0.11), N = g.attributes.normal, c = []; for (let i = 0; i < N.count; i++) { const z = N.getZ(i), q = z > 0.5 ? WH : z < -0.5 ? new THREE.Color(0xd8cfc0) : new THREE.Color(0xffa820); c.push(q.r, q.g, q.b); } g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(c), 3)); return g; });
const chipL = [0, 1, 2].map((k) => PT.filter((p) => !p.drop && p.k === k)), dropL = PT.filter((p) => p.drop);
const inst = (g, m, n) => { const o = new THREE.InstancedMesh(g, m, n); o.castShadow = o.receiveShadow = true; o.frustumCulled = false; s.add(o); return o; };
const chipM = chipL.map((l, k) => { const o = inst(chipG[k], glaze(), l.length); l.forEach((_, i) => o.setColorAt(i, i % 3 ? new THREE.Color(1, 1, 1) : new THREE.Color(0.16, 0.3, 0.95))); return o; });
const dG = new THREE.SphereGeometry(1, 16, 12), dropM = inst(dG, new THREE.MeshPhysicalMaterial({ color: 0xffb02e, metalness: 1, roughness: 0.14, emissive: 0xff5a08, emissiveIntensity: 0.22, envMapIntensity: 1.7 }), dropL.length);
const X = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), sc = new THREE.Vector3(), pp = new THREE.Vector3(), vv = new THREE.Vector3(), UPZ = new THREE.Vector3(0, 0, 1), UPY = new THREE.Vector3(0, 1, 0), HID = new THREE.Matrix4().makeScale(0, 0, 0);
function poseBits(t) {
  const step = (o, a) => { // position, with one bounce for the shards
    const e = t - o.t0; if (e <= a.tl || o.drop) { const k = Math.min(e, a.tl); pp.set(o.p.x + o.v.x * k, o.p.y + o.v.y * k - 0.5 * G * k * k, o.p.z + o.v.z * k); return e < a.tl ? 0 : 1; }
    const vy = 0.28 * Math.abs(o.v.y - G * a.tl), t2 = (2 * vy) / G, k = Math.min(e - a.tl, t2); pp.set(o.p.x + o.v.x * (a.tl + k * 0.45), a.h + vy * k - 0.5 * G * k * k, o.p.z + o.v.z * (a.tl + k * 0.45)); return t2 > 0 ? Math.min(1, k / t2) : 1; };
  chipL.forEach((l, k) => { l.forEach((o, i) => { if (t < o.t0) return chipM[k].setMatrixAt(i, HID); const g = step(o, o), e = Math.min(t - o.t0, o.tl + 0.3); q1.setFromAxisAngle(o.ax, o.w * e); if (g > 0) { q2.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2).multiply(X.identity() && new THREE.Quaternion().setFromAxisAngle(UPZ, o.y)); q1.slerp(q2, g); } sc.setScalar(o.z * ss(0, 0.05, t - o.t0 + 0.02)); chipM[k].setMatrixAt(i, X.compose(pp, q1, sc)); }); chipM[k].instanceMatrix.needsUpdate = true; });
  dropL.forEach((o, i) => { if (t < o.t0) return dropM.setMatrixAt(i, HID); const g = step(o, o), e = t - o.t0; if (g) { const w = 1 + 0.5 * ss(0, 0.12, e - o.tl); q1.identity(); sc.set(o.z * w, o.z * 0.22, o.z * w); } else { vv.set(o.v.x, o.v.y - G * e, o.v.z); const v = vv.length(); q1.setFromUnitVectors(UPY, vv.normalize()); const k = 1 + Math.min(1.6, v * 0.16); sc.set(o.z / Math.sqrt(k), o.z * k, o.z / Math.sqrt(k)); } dropM.setMatrixAt(i, X.compose(pp, q1, sc)); }); dropM.instanceMatrix.needsUpdate = true;
}
// ================= ROOM =================
const std = (o) => new THREE.MeshPhysicalMaterial(o), gm = new THREE.MeshPhysicalMaterial({ color: 0xe0962a, metalness: 1, roughness: 0.24, envMapIntensity: 1.2 });
const put = (g, m, x, y, z) => { const o = mesh(g, m); o.position.set(x, y, z); return o; };
const wall = put(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `varying vec3 vP; ${NOISE} void main(){ float d = length(vP.xy - vec2(0.,4.4)); float in1 = smoothstep(3.72,3.70,d); vec3 c = mix(vec3(.045,.002,.005), vec3(.20,.009,.012), in1*(1.05-.55*d/3.7)); c += vec3(.07,.004,.006)*exp(-d*d*.03)*(1.-in1); c *= .9+.2*vn(vP*vec3(90.,90.,1.)); gl_FragColor = vec4(c,1.); }` }), 0, 10, -9.2); wall.castShadow = false;
put(new THREE.TorusGeometry(3.75, 0.075, 20, 160), gm, 0, 4.4, -9.05);
const lac = std({ color: 0x14060a, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.05 });
put(new THREE.CylinderGeometry(1.42, 1.5, 0.34, 96), lac, 0.1, 0.44, -6); put(new THREE.CylinderGeometry(1.8, 1.86, 0.27, 96), lac, 0.1, 0.135, -6);
for (const [r, y] of [[1.42, 0.61], [1.52, 0.29], [1.82, 0.265]]) put(new THREE.TorusGeometry(r, 0.022, 12, 120), gm, 0.1, y, -6).rotation.x = Math.PI / 2;
const RR = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType }), rU = { tR: { value: null }, rVP: { value: new THREE.Matrix4() }, uJ: { value: new THREE.Vector2() } }, rcam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 60);
const flM = std({ color: 0x160204, roughness: 0.42, envMapIntensity: 0.08, specularIntensity: 0.08 });
flM.onBeforeCompile = (h) => { Object.assign(h.uniforms, rU); h.vertexShader = h.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix*vec4(position,1.)).xyz;');
  h.fragmentShader = h.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vW; uniform sampler2D tR; uniform mat4 rVP; uniform vec2 uJ; ${NOISE}`).replace('#include <emissivemap_fragment>', `{ vec4 c = rVP*vec4(vW,1.); vec2 uv = c.xy/c.w*.5+.5; vec3 V = normalize(cameraPosition-vW); vec2 j = (uJ-.5)*vec2(.010,.032)*(.5+vn(vW*2.)); vec3 r = texture2D(tR, uv+j).rgb; float F = .13+.75*pow(1.-max(V.y,0.),3.5); totalEmissiveRadiance += min(r,vec3(3.))*F*.75; }`); };
const floor = put(new THREE.PlaneGeometry(60, 60), flM, 0, 0, 0); floor.rotation.x = -Math.PI / 2; floor.castShadow = false;
const kl = new THREE.DirectionalLight(0xfff1df, 2.7); kl.castShadow = true; kl.shadow.mapSize.set(2048, 2048); kl.shadow.bias = -0.0006; kl.shadow.normalBias = 0.02; Object.assign(kl.shadow.camera, { left: -5.5, right: 5.5, top: 6.5, bottom: -5.5, near: 1, far: 34 });
const rim = new THREE.DirectionalLight(0x9fc4ff, 2.6); rim.position.set(6, 5, -7);
const gl = new THREE.PointLight(0xff9030, 0, 9, 1.6);
s.add(kl, kl.target, rim, gl, new THREE.HemisphereLight(0xffffff, 0xff4030, 0.3));
// ================= POSE =================
const FT = new Float32Array(M.SN * 12), frT = (po) => { for (let i = 0; i < M.SN; i++) { const f = po.fr(Math.min(M.SN - 1.01, i) * M.MS); FT.set([...f.C, ...f.T, ...f.U, ...f.B], i * 12); } };
const evalB = (tab, out, n) => { for (let i = 0; i < n; i++) { const o = i * 6, x = Math.min(M.SN - 1.02, Math.max(0, tab[o + 1] / M.MS)), k = Math.floor(x), f = x - k, a = k * 12, b = a + 12, y = tab[o + 2], z = tab[o + 3], g = 1 - f, dm = Math.min(0, tab[o + 1]); for (let e = 0; e < 3; e++) out[i * 3 + e] = (FT[a + e] * g + FT[b + e] * f) - dm * (FT[a + 3 + e]) + (FT[a + 6 + e] * g + FT[b + 6 + e] * f) * y + (FT[a + 9 + e] * g + FT[b + 9 + e] * f) * z; } };
const cC = new Float32Array(gC.attributes.position.count * 3), tmpI = new Float32Array(tabC.length); for (let i = 0; i < tabC.length; i += 6) { tmpI[i + 1] = tabC[i + 1]; }
const SM = new Float32Array(shards.length * 12), qq = new THREE.Quaternion(), mm3 = new THREE.Matrix4(), NN = new THREE.Vector3(), of = new THREE.Vector3();
let focus = 8;
function goOf(h, t) { // how far the shard is: 0 in its place
  let g = 0; const tc = TC(h.m) + 0.1;
  if (h.det) { const td = 1.1 + h.m * 0.018 + 0.16 * h.r[3], tr = 2.98 + 0.27 * h.r[4] + 0.012 * h.m; if (t > td) { const back = Math.min(1, Math.max(0, (t - tr) / 0.36)); g = h.amp * (1 - Math.exp(-(t - td) * 4.6)) * (1 + 0.12 * (t - td)) * (1 - back ** 2.4); } }
  const w = t - 3.67 - Math.max(0, h.m) * 0.045; if (w > 0) g += (h.k ? 0.012 : 0.10 * (0.5 + h.r[3])) * Math.exp(-w * 5.5) * ss(0, 0.05, w);
  return g + 0.007 * h.r[4] * ss(tc, tc + 0.1, t);
}
function pose(t) {
  const po = solid(M.pose(t)); uT.value = t; frT(po);
  evalB(tabP, wP, nBody); evalB(tabQ, wQ, nBody);
  D.evalPoints(headTP, po, wP.subarray(nBody * 3)); D.evalPoints(headTQ, po, wQ.subarray(nBody * 3));
  shards.forEach((h, i) => {
    const c = h.c * 3, g = goOf(h, t), o = i * 12; NN.set(wP[c] - wQ[c], wP[c + 1] - wQ[c + 1], wP[c + 2] - wQ[c + 2]).normalize();
    of.copy(NN).multiplyScalar(g); if (g > 0.02 && !h.k) { const T = po.fr(h.m).T; const e = g - 0.02; of.x += (-T[0] * 0.45 + h.r[0] * 0.7) * e; of.y += (-T[1] * 0.45 + h.r[1] * 0.7 - 0.25) * e; of.z += (-T[2] * 0.45 + h.r[2] * 0.6) * e; }
    qq.setFromAxisAngle(h.ax, Math.min(2.8, g * 3.4) * (0.4 + h.r[3]) + (g > 0.12 ? (g - 0.12) * t * 0.9 : 0)); const e = mm3.makeRotationFromQuaternion(qq).elements;
    SM.set([e[0], e[1], e[2], e[4], e[5], e[6], e[8], e[9], e[10], of.x, of.y, of.z], o);
  });
  const p = gS.attributes.position.array, n = gS.attributes.normal.array;
  for (let i = 0; i < NV; i++) {
    const a = vI[i] * 3, f = vF[i], S = vS[i], m = S * 12, c = shards[S].c * 3, inn = f & 1, W = inn ? wQ : wP;
    let nx = wP[a] - wQ[a], ny = wP[a + 1] - wQ[a + 1], nz = wP[a + 2] - wQ[a + 2]; const x = W[a] - wP[c], y = W[a + 1] - wP[c + 1], z = W[a + 2] - wP[c + 2];
    if (f > 1) { const d = Math.hypot(nx, ny, nz) || 1; nx /= d; ny /= d; nz /= d; const k = x * nx + y * ny + z * nz; nx = x - k * nx; ny = y - k * ny; nz = z - k * nz; } else if (f === 1) { nx = -nx; ny = -ny; nz = -nz; }
    const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
    for (let e = 0; e < 3; e++) { p[i * 3 + e] = SM[m + e] * x + SM[m + 3 + e] * y + SM[m + 6 + e] * z + wP[c + e] + SM[m + 9 + e]; n[i * 3 + e] = SM[m + e] * nx + SM[m + 3 + e] * ny + SM[m + 6 + e] * nz; }
  }
  gS.attributes.position.needsUpdate = gS.attributes.normal.needsUpdate = true;
  { const P = gC.attributes.position.array, N = gC.attributes.normal.array, k = P.length / 3; evalB(tabC, P, k); evalB(tmpI, cC, k); for (let i = 0; i < k; i++) { const x = P[i * 3] - cC[i * 3], y = P[i * 3 + 1] - cC[i * 3 + 1], z = P[i * 3 + 2] - cC[i * 3 + 2], l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; } gC.attributes.position.needsUpdate = gC.attributes.normal.needsUpdate = true; }
  D.evalPoints(D.LPT, po, lp); D.smoothLines(lp); poseTubes(); poseFins(po.fr);
  for (const b of [legs, teeth, tong]) { D.evalPoints(b.t, po, b.g.attributes.position.array); b.g.attributes.position.needsUpdate = true; b.g.computeVertexNormals(); }
  eyeU.pw.value = 1.0 * ss(1.0, 1.14, t) + 1.4 * Math.exp(-(((t - 1.16) / 0.1) ** 2)) + 0.35 * Math.exp(-(((t - 3.5) / 0.14) ** 2)); eyes.forEach((m) => (m.material.uniforms.pw = eyeU.pw));
  D.EYES.forEach((e, i) => { const V = M.V, c = D.headPoint(po, ...e), n0 = V.norm([0.7, 0.16, 0.7 * Math.sign(e[2])]), h = po.head, n = V.norm([0, 1, 2].map((j) => h.T[j] * n0[0] + h.U[j] * n0[1] + h.B[j] * n0[2])), x = V.norm(V.cross(h.U, n)), y = V.cross(n, x), r = 0.092 * D.HS; eyes[i].matrix.set(x[0] * r * 1.25, y[0] * r * 0.95, n[0] * r * 0.62, c[0], x[1] * r * 1.25, y[1] * r * 0.95, n[1] * r * 0.62, c[1], x[2] * r * 1.25, y[2] * r * 0.95, n[2] * r * 0.62, c[2], 0, 0, 0, 1); eyes[i].matrixWorldNeedsUpdate = true; });
  poseBits(t);
  const c = M.orbit(t); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.position.set(...c.pos); cam.fov = c.fov; cam.lookAt(...c.look); cam.updateMatrixWorld(true);
  focus = Math.max(1.3, -V3(M.V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).z); if (t < 1.2) focus = mix(12, focus, ss(0.9, 1.2, t));
  // lights: the key follows the body, the hot point follows the cracks and then the mouth
  const mid = V3(po.fr(4).C).lerp(V3(po.head.C), 0.4); kl.target.position.copy(mid);
  const mc = (1 - (t + 0.18) / 1.12) * L; if (t < 1.1) { gl.position.copy(V3(po.fr(Math.max(0, mc)).C)).add(new THREE.Vector3(0, 0, 0.9)); gl.intensity = 9; } else { gl.position.copy(V3(po.head.C)).addScaledVector(V3(po.head.T), 1.5); gl.intensity = 0.7 + 26 * Math.exp(-(((t - 1.18) / 0.12) ** 2)) + (t > 3.58 ? 8 * ss(3.58, 3.72, t) * Math.exp(-Math.max(0, t - 3.72) * 4) : 0) ; }
}
const lk = new THREE.Vector3(), jl = [0, 0];
function draw(target, i, N, h) {
  cam.getWorldDirection(lk); rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); rcam.up.copy(cam.up); rcam.fov = cam.fov + 6; rcam.updateProjectionMatrix(); rcam.lookAt(cam.position.x + lk.x, -cam.position.y - lk.y, cam.position.z + lk.z); rcam.updateMatrixWorld(true);
  rU.rVP.value.copy(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); rU.uJ.value.set(h[1], h[2]);
  floor.visible = false; rU.tR.value = null; R.setRenderTarget(RR); R.render(s, rcam); floor.visible = true; rU.tR.value = RR.texture;
  R.shadowMap.autoUpdate = false; R.setRenderTarget(target); R.render(s, cam); R.shadowMap.autoUpdate = true;
}
let cost = 0;
window.renderFrame = async (F, q = 1) => {
  const t = M.sceneTime(F), rk = M.pace(F); if (M.SLOW) { M.film.F = F; M.film.t = t; }
  const N = Math.max(6, Math.round(56 * q)), sh = rk * mix(1 / 58, 1 / 200, ss(4.6, 4.92, t)), K = Math.min(N, Math.max(t > 1 ? 7 : 3, Math.min(14, Math.round(Math.abs(M.speed(t)) * rk * 1.1 + (t > 1.05 && t < 1.4 ? 4 : 0) + (t > 4.3 ? 5 : 0) + (t > 3.52 && t < 3.95 ? 14 : 0))))); let last = -1; cost = 0;
  await A.frame(t, { seed: F, camera: cam, N, aperture: 0.022, focus: () => focus, draw,
    jitter: (i, _, h) => { const k = Math.floor((i * K) / N); if (k !== last) { const a = performance.now(); pose(t + ((k + 0.5) / K - 0.5) * sh); cost += performance.now() - a; last = k; } kl.position.copy(kl.target.position).add(lk.set(-5.2 + h[2] * 1.5, 7.6, 6.4 + h[3] * 1.5)); },
    grade: { bloom: 0.11, threshold: 0.95, vig: 0.32, sat: 1.07, contrast: 1.06, exposure: 0.88, grain: 0.018, ca: 0.0008 } });
  if (window.DBG) console.log(t.toFixed(2), 'pose', K, cost.toFixed(0), 'ms');
};
console.log('shards', shards.length, 'vertices', NV, 'drops', PT.length);
window.ready = Promise.resolve();
