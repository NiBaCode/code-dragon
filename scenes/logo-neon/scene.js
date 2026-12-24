// LOGO IN NEON: glass tubes bent along the outlines of the subject, on a wall lit only by them. Settings in config.js.
import * as THREE from 'three';
import { makeAccum, halton } from 'accum';
import { NL, COMMON } from '/lib/light.js';
import { loadSubject, loadLines, fit, bend, linear } from '/lib/subject.js';
import C from './config.js';
const A = makeAccum(document.getElementById('c')), W = 1080, H = 1920, D = 10;
const cam = new THREE.PerspectiveCamera(30, W / H, 0.1, 60), scene = new THREE.Scene();
cam.position.set(0, 0, D);
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const ss = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
const U = {
  LP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -50, 0, 1)) }, LC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uT: { value: 0 }, uFog: { value: 0.0016 }, uSeed: { value: 0 }, uAmb: { value: C.ambient }, uCore: { value: C.core }, uWall: { value: new THREE.Vector3(...C.wall.color) }, uBrick: { value: C.wall.brick },
};
const WALL = -0.17; // the wall sits behind the tubes, which stand on little supports
let tubes = [], total = 0;

// one tube: points -> glass, with both ends bent back into the wall when it is a closed loop
function build(pts, closed, r) {
  let p = pts.map(([x, y]) => new THREE.Vector3(x, y, 0));
  if (closed) { // open the loop on a straight run near the bottom, so the joint never sits on a corner
    const n = p.length, a1 = new THREE.Vector3(), a2 = new THREE.Vector3(), ys = p.map((q) => q.y), lo = Math.min(...ys), hi = Math.max(...ys);
    const cost = p.map((_, i) => { let s = 0; for (let k = -8; k <= 8; k++) { const b = p[(i + k + 9 * n) % n]; s += a1.copy(b).sub(p[(i + k - 1 + 9 * n) % n]).angleTo(a2.copy(p[(i + k + 1 + 9 * n) % n]).sub(b)); } return s + (0.05 * (p[i].y - lo)) / (hi - lo || 1); });
    const i = cost.indexOf(cost.reduce((a, b) => Math.min(a, b))); p = [...p.slice(i), ...p.slice(0, i), p[i].clone()];
    const a = p[0].clone(), t = p[1].clone().sub(a).normalize(), e = p.length - 1, dip = [0.02, 0.3, 1].map((k) => k * -WALL);
    p[0] = a.clone().addScaledVector(t, r * 1.15); p[e] = a.clone().addScaledVector(t, -r * 1.15);
    p = p.filter((q, j) => j === 0 || j === e || q.distanceTo(a) > r * 1.6);
    const h = p[0], l = p[p.length - 1];
    p = [...dip.slice().reverse().map((z) => new THREE.Vector3(h.x, h.y, -z)), ...p, ...dip.map((z) => new THREE.Vector3(l.x, l.y, -z))];
  }
  const SEG = 14, pos = [], nor = [], along = [], ix = [], N = new THREE.Vector3(0, 0, 1), B = new THREE.Vector3(), T = new THREE.Vector3(), q = new THREE.Vector3();
  let len = 0;
  p.forEach((c, i) => {
    T.copy(p[Math.min(i + 1, p.length - 1)]).sub(p[Math.max(i - 1, 0)]).normalize();
    if (i === 0 && Math.abs(T.z) > 0.9) N.set(1, 0, 0);
    N.addScaledVector(T, -N.dot(T)).normalize(); B.crossVectors(T, N);
    if (i) len += c.distanceTo(p[i - 1]);
    const cap = !closed && (i === 0 || i === p.length - 1) ? 0.35 : 1;
    for (let j = 0; j <= SEG; j++) { const a = (j / SEG) * 6.283185; q.copy(N).multiplyScalar(Math.cos(a)).addScaledVector(B, Math.sin(a)); nor.push(q.x, q.y, q.z); pos.push(c.x + q.x * r * cap, c.y + q.y * r * cap, c.z + q.z * r * cap); along.push(len, c.z); }
    if (i) for (let j = 0; j < SEG; j++) { const o = (i - 1) * (SEG + 1) + j; ix.push(o, o + 1, o + SEG + 1, o + 1, o + SEG + 2, o + SEG + 1); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('aS', new THREE.Float32BufferAttribute(along, 2)); g.setIndex(ix);
  return { g, p: p.filter((v) => v.z > -0.01), len };
}
const vs = (s) => `out vec3 vP, vN; out vec2 vS; ${s ? 'in vec2 aS;' : ''} void main(){ vS=${s ? 'aS' : 'vec2(0.)'}; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`;
const glass = (col) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: { ...U, col: { value: new THREE.Vector3(...col) }, pw: { value: 0 } }, side: THREE.DoubleSide, vertexShader: vs(1),
  fragmentShader: COMMON + /* glsl */ `uniform vec3 col; uniform float pw, uAmb, uCore; in vec3 vP, vN; in vec2 vS; out vec4 o;
  void main(){ vec3 v=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,v)<0.) n=-n; float nv=max(dot(n,v),0.), F=.04+.96*pow(1.-nv,5.);
    float core=pow(nv,11.), end=smoothstep(${(WALL * 0.75).toFixed(3)}, -.012, vS.y);
    vec3 em=(col*(.42+.62*nv)+mix(col,vec3(1.),uCore)*core*.85)*pw*end; em*=.97+.06*vn(vec2(vS.x*9.,uT*1.3));
    vec3 g=shade(vP,n,v,vec3(.012),.14,.05,0.)*.5+vec3(.010,.013,.017)*uAmb*(.5+2.5*F)+vec3(.05,.06,.075)*uAmb*pow(max(dot(n,normalize(vec3(-.5,.75,.6))),0.),40.);
    o=vec4(em+min(g,vec3(.6))*(1.-.6*min(pw,1.)),1.); }` });

const around = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + Math.hypot(q[0] - p[0], q[1] - p[1]); }, 0);
async function setup() {
  const lines = !!C.subject.lines, s = lines ? await loadLines(C.subject.lines, C.subject.colors) : await loadSubject(C.subject), f = fit(s, C.place, cam), r = C.tube * f.u, px = f.u / f.k, raw = [];
  if (lines) for (const l of s.lines) raw.push({ color: l.color, closed: l.closed, pts: bend(l.pts, 2.2 * px, C.corner * px, l.closed) });
  else for (const g of s.groups) {
    for (let k = 0; k < (C.rows || 1); k++) { // the outside of the first tube follows the edge of the logo exactly
      const ins = g.loops((C.tube + k * C.gap) * px);
      if (!k && ins.length < g.loops(0).length) console.log('NOTE:', g.color, 'has parts thinner than the tube, which disappear. Lower `tube`, or use a bolder logo.');
      for (const l of ins) if (around(l) > C.tube * 10 * px) raw.push({ color: g.color, closed: true, pts: bend(l, 2.2 * px, C.corner * px) });
    }
    if (C.face > 0) scene.add(face(g, f));
  }
  tubes = raw.map((q, i) => { const w = q.pts.map(f.point), t = build(w, q.closed, r), col = linear(q.color), m = new THREE.Mesh(t.g, glass(col)), min = (e, k) => w.reduce((a, p) => Math.min(a, k * p[e]), 1e9); m.frustumCulled = false; scene.add(m); supports(t.p, r); return { ...t, col, m, i, left: min(0, 1), top: min(1, -1), color: q.color }; });
  const by = C.ignite.order === 'file' ? 'i' : C.ignite.order, order = [...tubes].sort((a, b) => a[by] - b[by] || a.i - b.i), last = Math.max(0, C.ignite.to - C.ignite.from - 0.2);
  order.forEach((t, i) => { t.on = C.ignite.from + (order.length > 1 ? (last * i) / (order.length - 1) : 0); });
  for (const t of tubes) { t.at = total; total += t.len; }
  console.log('tubes', tubes.length, '| glass', (total / f.u).toFixed(0), 'px | on at', order.map((t) => t.on.toFixed(2)).join(' '), 's');
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), wallMat); wall.position.z = WALL; scene.add(wall);
}
// faint coloured glow between the tubes, only inside the shape
const faces = [];
function face(g, f) {
  const d = new Uint8Array(g.W * g.H); for (let i = 0; i < d.length; i++) d[i] = Math.max(0, Math.min(255, 128 - g.sd[i] * 40));
  const tx = new THREE.DataTexture(d, g.W, g.H, THREE.RedFormat); tx.minFilter = tx.magFilter = THREE.LinearFilter; tx.unpackAlignment = 1; tx.needsUpdate = true;
  const a = f.point([0, 0]), b = f.point([g.W, g.H]), m = new THREE.Mesh(new THREE.PlaneGeometry(b[0] - a[0], a[1] - b[1]), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { t: { value: tx }, col: { value: new THREE.Vector3(...linear(g.color)) }, pw: { value: 0 } }, vertexShader: 'varying vec2 v; void main(){ v=vec2(uv.x,1.-uv.y); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'uniform sampler2D t; uniform vec3 col; uniform float pw; varying vec2 v; void main(){ gl_FragColor=vec4(col*pw*smoothstep(.4,.6,texture2D(t,v).r),1.); }' }));
  m.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, -0.03); m.renderOrder = 5; faces.push({ m, color: g.color }); return m;
}
// supports: small clear pins from the tube to the wall
const pinG = new THREE.CylinderGeometry(1, 1.5, 1, 10).rotateX(Math.PI / 2), pinM = glass([0, 0, 0]);
Object.assign(pinM, { transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.ConstantAlphaFactor, blendDst: THREE.OneMinusConstantAlphaFactor, blendAlpha: 0.3 });
pinG.setAttribute('aS', new THREE.Float32BufferAttribute(new Float32Array(pinG.attributes.position.count * 2), 2));
function supports(p, r) {
  const step = 0.42; let run = step * 0.5;
  for (let i = 1; i < p.length; i++) { run += p[i].distanceTo(p[i - 1]); if (run < step) continue; run = 0; const m = new THREE.Mesh(pinG, pinM); m.scale.set(r * 0.45, r * 0.45, -WALL); m.position.set(p[i].x, p[i].y, WALL / 2 - r * 0.6); scene.add(m); }
}
const wallMat = new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, uniforms: U, vertexShader: vs(0),
  fragmentShader: COMMON + /* glsl */ `uniform vec3 uWall; uniform float uBrick, uAmb; in vec3 vP, vN; in vec2 vS; out vec4 o;
  vec3 cell(vec2 p){ vec2 q=p/vec2(.46,.155); float row=floor(q.y); q.x+=mod(row,2.)*.5+.04*h11(row+40.); vec2 id=vec2(floor(q.x),row)+40., f=fract(q); vec2 e=min(f,1.-f)*vec2(.46,.155); float wob=.004*(vn(p*22.)-.5)+.003*(vn(p*60.)-.5); return vec3(min(e.x,e.y)+wob, id); }
  float hgt(vec2 p){ vec3 c=cell(p); float b=smoothstep(.006,.019,c.x)*uBrick, tilt=(h21(c.yz)-.5)*.35*uBrick; return b*(1.+tilt)*.011+.0045*fbm(p*15.)+.0016*vn(p*95.)+.006*fbm(p*3.)*(1.-uBrick*.6); }
  void main(){ vec2 p=vP.xy; float e=.0028; float h=hgt(p); vec3 n=normalize(vec3(h-hgt(p+vec2(e,0.)),h-hgt(p+vec2(0.,e)),e)); vec3 c=cell(p), v=normalize(cameraPosition-vP);
    float joint=(1.-smoothstep(.006,.017,c.x))*uBrick; float tone=mix(1.,.62+.76*h21(c.yz),uBrick)*(.72+.56*fbm(p*5.)); vec3 al=uWall*tone*mix(1.,.55,joint); float ro=.5+.22*vn(p*9.);
    vec3 s=shade(vP,n,v,al*.32,ro,.035,0.); vec3 amb=al*uAmb*vec3(.10,.13,.17)*(.55+.6*n.y+.45*n.z)*exp(-dot(p*vec2(.45,.22),p*vec2(.45,.22)));
    o=vec4(s+amb+air(cameraPosition,vP),1.); }` });

const strike = (t, on, id) => { const a = t - on; if (a < 0) return 0; if (a < 0.17) return hash(Math.floor(a * 60), id + 3) > 0.45 ? 1.25 : 0.05; return 1 + 0.75 * Math.exp(-(a - 0.17) * 9); };
function level(b, t) { const calm = ss(C.ignite.to, C.ignite.to + 0.8, t), w = C.breath.amount * calm; return strike(t, b.on, b.i) * (1 + w * Math.sin(((t - C.ignite.to) / C.breath.every) * 6.283185)); }
const P = new THREE.Vector3();
// every pass the lights slide along the glass: averaged, the wall is lit by continuous tubes and not by dots
function lights(i) {
  const j = halton(i + 1, 3);
  for (let k = 0; k < NL; k++) {
    const s = ((k + j) / NL) * total; let b = tubes[tubes.length - 1];
    for (const q of tubes) if (s >= q.at && s < q.at + q.len) { b = q; break; }
    const f = Math.min(0.9999, (s - b.at) / b.len) * (b.p.length - 1), a = Math.floor(f); P.copy(b.p[a]).lerp(b.p[Math.min(a + 1, b.p.length - 1)], f - a);
    const I = (0.34 * C.wall.light * total * b.now) / NL;
    U.LP.value[k].set(P.x, P.y, 0, 0.004); U.LC.value[k].set(b.col[0] * I, b.col[1] * I, b.col[2] * I);
  }
}
function update(t) {
  U.uT.value = t;
  for (const b of tubes) { b.now = level(b, t); b.m.material.uniforms.pw.value = b.now; }
  for (const f of faces) { const s = tubes.filter((b) => b.color === f.color), len = s.reduce((a, b) => a + b.len, 0); f.m.material.uniforms.pw.value = len ? (C.face * s.reduce((a, b) => a + b.now * b.len, 0)) / len : 0; }
  cam.position.set(0, 0, D * (1 + C.push * (1 - ss(0, C.duration, t)))); // ends exactly on the size set in config.js
}
window.DURATION = C.duration;
window.ready = setup();
window.renderFrame = (t, q = 1) => A.frame(t, { scene, camera: cam, N: Math.max(6, Math.round(64 * q)), update, jitter: lights, aperture: 0.012, focus: () => cam.position.z,
  grade: { mode: 2, exposure: 1, bloom: 0.05, threshold: 0.35, sat: 1, contrast: 1.02, vig: 0.2, grain: 0.018, ca: 0 } });
