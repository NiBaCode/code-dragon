// LOGO AS A SOLID OBJECT: every separate shape of the subject becomes one piece with real thickness, light and shadow. Settings in config.js.
//   porcelain: glazed white front in the logo colour, gold sides; the pieces tumble in and settle
//   paper:     matte card with a cut edge; the pieces fold up like a pop-up book
//   flowers:   the shape is planted with small flowers that bloom from left to right
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { makeAccum } from 'accum';
import { loadSubject, fit, simplify, sharpen, area, inside } from '/lib/subject.js';
import C from './config.js';
const A = makeAccum(document.getElementById('c')), R = A.renderer, D = 10, MAT = C.material;
if (!['porcelain', 'paper', 'flowers'].includes(MAT)) throw Error("material must be 'porcelain', 'paper' or 'flowers'");
const cam = new THREE.PerspectiveCamera(30, 9 / 16, 0.1, 60), scene = new THREE.Scene(), logo = new THREE.Group();
cam.position.set(0, 0, D);
const rnd = ((s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(7);
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const settle = (x) => (x <= 0 ? 0 : 1 - Math.exp(-6.2 * x) * Math.cos(7.5 * x)); // arrives, passes the mark a little, comes back
const LOOK = {
  porcelain: { bg: '#2a0709', key: 2.3, env: 0.5, grade: { exposure: 0.95, bloom: 0.09, threshold: 0.95, vig: 0.32, sat: 1.05, contrast: 1.05, grain: 0.016 } },
  paper: { bg: '#e9dfcd', key: 2.7, env: 0.32, grade: { mode: 2, exposure: 0.86, bloom: 0.02, vig: 0.2, sat: 1.04, contrast: 1.05, grain: 0.016 } },
  flowers: { bg: '#8fc4dc', key: 3.0, env: 0.36, grade: { mode: 2, exposure: 0.9, bloom: 0.03, vig: 0.2, sat: 1.08, contrast: 1.05, grain: 0.016 } },
}[MAT];
const pm = new THREE.PMREMGenerator(R);
scene.environment = pm.fromScene(new RoomEnvironment(), 0.03).texture; scene.environmentIntensity = LOOK.env;
const key = new THREE.DirectionalLight(0xfff1df, LOOK.key); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.normalBias = 0.012; key.shadow.bias = -0.0004;
Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 4, bottom: -4, near: 1, far: 22 }); scene.add(key, key.target, logo);
// fibres on paper, faint relief on the wall
const grain = (m, k, f) => { m.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvO = position;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO; float h3(vec3 p){ p=fract(p*.1031); p+=dot(p,p.zyx+31.32); return fract((p.x+p.y)*p.z); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n{ vec3 q=vO*${f.toFixed(1)}; normal=normalize(normal+${k.toFixed(3)}*(vec3(n3(q),n3(q+9.),n3(q+21.))+vec3(n3(q*3.1),n3(q*3.1+9.),n3(q*3.1+21.))-1.)); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>\ndiffuseColor.rgb *= .94+.12*n3(vO*${(f * 0.6).toFixed(1)});`); }; return m; };
const wall = new THREE.Mesh(new THREE.PlaneGeometry(16, 20), grain(new THREE.MeshStandardMaterial({ color: C.background || LOOK.bg, roughness: MAT === 'porcelain' ? 0.6 : 0.95, envMapIntensity: MAT === 'porcelain' ? 0.08 : 1 }), 0.05, 30));
wall.receiveShadow = true; scene.add(wall);

let pieces = [], bloom = null;
async function setup() {
  const s = await loadSubject(C.subject), f = fit(s, C.place, cam), z = C.depth * f.u, b = C.bevel * f.u;
  logo.position.set(f.cx, f.cy, 0); const gap = (C.gap ?? (MAT === 'porcelain' ? 200 : 8)) * f.u;
  if (MAT === 'porcelain') wall.position.z = -z - gap; else { wall.position.set(-f.cx, -f.cy, -z - gap); logo.add(wall); } // paper and flowers rest on the wall, so it turns with them
  key.target.position.set(f.cx, f.cy, 0);
  const at = (p) => { const q = f.point(p); return new THREE.Vector2(q[0] - f.cx, q[1] - f.cy); };
  for (const g of s.groups) {
    const loops = g.loops(0).map((l) => sharpen(simplify(l, 0.5))), depth = loops.map((l, i) => loops.filter((o, j) => j !== i && inside(l[0], o)).length);
    loops.forEach((l, i) => {
      if (depth[i] % 2) return; // odd = a hole of its parent
      const sh = new THREE.Shape(l.map(at));
      loops.forEach((h, j) => { if (depth[j] === depth[i] + 1 && inside(h[0], l)) sh.holes.push(new THREE.Path(h.map(at))); });
      const geo = new THREE.ExtrudeGeometry(sh, { depth: z - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: MAT === 'porcelain' ? 5 : 1, curveSegments: 1 });
      geo.translate(0, 0, b - z); geo.computeBoundingBox();
      const c = geo.boundingBox.getCenter(new THREE.Vector3()), low = geo.boundingBox.min.y; if (MAT === 'paper') { c.y = low; c.z = -z; }
      geo.translate(-c.x, -c.y, -c.z);
      const m = new THREE.Mesh(geo, skin(g.color)); m.castShadow = m.receiveShadow = true;
      const pv = new THREE.Group(); pv.position.copy(c); pv.add(m); logo.add(pv);
      pieces.push({ pv, home: c.clone(), x: c.x, spin: [rnd() - 0.5, rnd() - 0.5, rnd() - 0.5], size: Math.abs(area(l)) });
    });
  }
  pieces.sort((a, b) => a.x - b.x);
  const n = pieces.length, last = Math.max(0, C.enter.to - C.enter.from - 0.7);
  pieces.forEach((p, i) => { p.on = C.enter.from + (n > 1 ? (last * i) / (n - 1) : 0); });
  if (MAT === 'flowers') plant(s, f);
  console.log('pieces', n, bloom ? '| flowers ' + bloom.all.length : '');
}
function skin(col) {
  const c = new THREE.Color(col);
  if (MAT === 'porcelain') { // front: glaze over the colour. Sides and bevel: polished gold
    const white = c.getHSL({}).l > 0.93;
    return [new THREE.MeshPhysicalMaterial({ color: white ? 0xf3f1ea : c, roughness: 0.42, clearcoat: 0.3, clearcoatRoughness: 0.12, envMapIntensity: 0.3 }), new THREE.MeshStandardMaterial({ color: 0xffb43a, metalness: 1, roughness: 0.2, envMapIntensity: 2.6 })];
  }
  if (MAT === 'paper') return [grain(new THREE.MeshStandardMaterial({ color: c, roughness: 0.92, flatShading: true }), 0.1, 60), grain(new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(0xffffff), 0.28), roughness: 0.95, flatShading: true }), 0.1, 60)];
  return grain(new THREE.MeshStandardMaterial({ color: c.clone().lerp(new THREE.Color(0x1c4a20), 0.8), roughness: 0.9 }), 0.25, 26);
}
// flowers: five cupped petals and a centre, one instanced mesh each
function plant(s, f) {
  const all = [], step = 17 * f.u, q = new THREE.Color();
  for (const g of s.groups) {
    const [x0, y0, x1, y1] = s.bounds, d = step / f.k;
    for (let y = y0; y < y1; y += d * 0.86) for (let x = x0; x < x1; x += d) {
      const px = x + (rnd() - 0.5) * d * 0.9, py = y + (rnd() - 0.5) * d * 0.9, e = -g.at(px, py);
      if (e < d * 0.28) continue;
      const w = f.point([px, py]), big = 0.8 + 0.55 * rnd(); q.set(g.color); const h = q.getHSL({});
      all.push({ p: [w[0] - f.cx, w[1] - f.cy, 0.004 + 0.03 * rnd()], r: step * big * 0.82, a: rnd() * 6.28, tx: (rnd() - 0.5) * 0.7, ty: (rnd() - 0.5) * 0.7, c: rnd() < 0.12 ? new THREE.Color(0xfff6ea) : new THREE.Color().setHSL((h.h + (rnd() - 0.5) * 0.045 + 1) % 1, Math.min(1, h.s * (0.85 + 0.25 * rnd())), Math.min(0.92, Math.max(0.12, h.l * (0.82 + 0.5 * rnd())))) });
    }
  }
  const pos = [], nor = [], ix = [], P = 5, U = 6, V = 5;
  for (let k = 0; k < P; k++) for (let i = 0; i <= U; i++) for (let j = 0; j <= V; j++) {
    const u = i / U, v = (j / V) * 2 - 1, wd = 0.62 * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.83)) ** 0.8, a = (k / P) * 6.28318 + (v * wd) / (0.35 + u * 0.75), rr = 0.1 + u * 0.9 * (1 - 0.1 * v * v), zz = 0.42 * u * u + 0.1 * v * v * u - 0.18 * u ** 5 + 0.015 * k;
    pos.push(Math.cos(a) * rr, Math.sin(a) * rr, zz); nor.push(0, 0, 1);
    if (i < U && j < V) { const o = k * (U + 1) * (V + 1) + i * (V + 1) + j; ix.push(o, o + V + 1, o + 1, o + 1, o + V + 1, o + V + 2); }
  }
  const pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); pg.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); pg.setIndex(ix); pg.computeVertexNormals();
  const petals = new THREE.InstancedMesh(pg, new THREE.MeshStandardMaterial({ roughness: 0.75, side: THREE.DoubleSide }), all.length), hearts = new THREE.InstancedMesh(new THREE.SphereGeometry(0.2, 10, 6).scale(1, 1, 0.7).translate(0, 0, 0.1), new THREE.MeshStandardMaterial({ color: 0xffc22e, roughness: 0.8 }), all.length);
  all.forEach((o, i) => petals.setColorAt(i, o.c)); petals.castShadow = petals.receiveShadow = hearts.receiveShadow = true; petals.frustumCulled = hearts.frustumCulled = false; logo.add(petals, hearts);
  const xs = all.map((o) => o.p[0]); let lo = 1e9, hi = -1e9; for (const x of xs) { lo = Math.min(lo, x); hi = Math.max(hi, x); }
  for (const o of all) o.on = C.enter.from + (C.enter.to - C.enter.from - 0.5) * ((o.p[0] - lo) / (hi - lo || 1)) * 0.85 + rnd() * 0.25;
  bloom = { all, petals, hearts };
}
const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), S = new THREE.Vector3(), X = new THREE.Vector3();
function update(t) {
  for (const p of pieces) {
    const x = (t - p.on) / 0.7, k = settle(x), far = 1 - k;
    if (MAT === 'porcelain') { p.pv.visible = x > 0; p.pv.position.copy(p.home).add(S.set(p.spin[0] * 1.6 * far, 1.1 * far, 3.4 * far)); p.pv.rotation.set(p.spin[0] * 7 * far, p.spin[1] * 9 * far, p.spin[2] * 5 * far); }
    else if (MAT === 'paper') { p.pv.visible = x > 0; p.pv.rotation.x = -1.5 * far; p.pv.scale.setScalar(Math.min(1, 0.2 + x * 4)); }
    else { const g = ss(C.enter.from - 0.1, C.enter.from + 0.5, t); p.pv.visible = g > 0; p.pv.scale.set(1, 1, Math.max(0.02, g)); }
  }
  if (bloom) {
    bloom.all.forEach((o, i) => {
      const k = Math.max(0.0001, settle((t - o.on) / 0.55)), w = 0.07 * Math.sin(t * 2.1 + o.p[0] * 2.4 + o.p[1] * 1.3);
      M4.compose(X.set(o.p[0], o.p[1], o.p[2]), Q.setFromEuler(E.set(o.tx + w, o.ty + w * 0.7, o.a + (1 - k) * 1.5)), S.setScalar(o.r * k));
      bloom.petals.setMatrixAt(i, M4); bloom.hearts.setMatrixAt(i, M4);
    });
    bloom.petals.instanceMatrix.needsUpdate = bloom.hearts.instanceMatrix.needsUpdate = true;
  }
  const calm = ss(0.4, 2.2, t); logo.rotation.y = C.sway * Math.sin((t / C.duration) * 6.283 - 0.9) * calm; logo.rotation.x = -0.05 * calm;
}
window.DURATION = C.duration;
window.ready = setup();
window.renderFrame = (t, q = 1) => A.frame(t, { scene, camera: cam, N: Math.max(6, Math.round(48 * q)), shutter: 1 / 60, update, aperture: 0.03, focus: () => D,
  jitter: (i, N, h) => { key.position.copy(key.target.position).add(S.set(-3.4 + h[2] * 1.3, 5.2 + h[1] * 0.8, 7 + h[3] * 1.3)); }, grade: LOOK.grade });
