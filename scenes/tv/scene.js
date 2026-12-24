// WALL OF TVs, 5 s film. The dragon is a signal jumping from screen to screen; it breaks through the wall and becomes real; the roar cracks every screen, and at the end yours too.
import * as THREE from 'three';
import { makeAccum } from 'accum';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')), R = A.renderer,
  s = new THREE.Scene(), back = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 80),
  { ss, mix, L } = M, PI = Math.PI, PI2 = PI * 2, V3 = (a) => new THREE.Vector3(...a), vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = (h) => new THREE.Color(h);
s.background = col(0x010103);
const rnd = ((q) => () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(8);
const rv = () => vec(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
const NOISE = `float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i=0;i<4;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }
`;
// ================= TIMING AND WALL =================
const ZT = -1.25, ZP = -2.0, TB = 2.56, TR = 3.64, TC = 4.8, HOLE = vec(-0.42, 5.42, ZT); // wall, back of the hole, breakthrough, roar, viewer's glass
M.opt.warp = (p) => [p[0], p[1], p[2] - 0.55 + 1.15 * ss(-1.55, -1.0, p[2]) - 0.6 * ss(-0.6, 0.9, p[2])];
const BAR = [0xe8e8e8, 0xf0e000, 0x00e0e8, 0x00d828, 0xe818e0, 0xf01818, 0x1828f0].map((h) => { const c = col(h); return vec(c.r, c.g, c.b); });
const U = { uT: { value: 0 }, uF: { value: 0 }, bars: { value: BAR }, sig: { value: null }, VP: { value: new THREE.Matrix4() }, Z: { value: vec(0.5, 0.7, 1) }, Zc: { value: new THREE.Vector2() }, hd: { value: new THREE.Vector2() }, tR: { value: null }, rVP: { value: new THREE.Matrix4() }, uJ: { value: new THREE.Vector2() }, hl: { value: vec() } };
const BA = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
const VS = 'attribute vec3 tn; attribute vec3 color; varying vec3 vP, vN, vC, vA; void main(){ vC = color; vA = tn; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }';
// ================= DRAGON: colour-bar skin =================
const LIGHT = `vec3 l1 = normalize(vec3(-3.,6.,5.) - vP), l2 = normalize(vec3(4.5,1.5,4.) - vP), h1 = normalize(l1+V), h2 = normalize(l2+V); float d1 = max(dot(N,l1),0.), d2 = max(dot(N,l2),0.), nv = max(dot(N,V),0.);`;
const mat = (skin, behind) => new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: VS, fragmentShader: `precision highp float; varying vec3 vP, vN, vC, vA; uniform float uT, uF; uniform vec3 bars[7]; ${NOISE}
  void main(){ ${behind ? `if (uT > ${TB.toFixed(2)} && vP.z > ${ZT.toFixed(2)}) discard;` : `if (vP.z < ${ZP.toFixed(2)}) discard;`} vec3 N = normalize(vN), V = normalize(cameraPosition - vP); if (dot(N,V) < 0.) N = -N; vec3 c = vC; ${LIGHT}
    ${skin ? `if (vA.x > .5) { float q = vA.x > 1.5 ? vA.y : vA.y/.42 + (uT > 2.6 ? (uT-2.6)*2.2 : 0.); c = bars[int(mod(floor(q), 7.))]*.86; }
    float scan = .62 + .38*sin(vP.y*230.); vec3 ph = .75 + .25*vec3(sin(vP.x*330.), sin(vP.x*330.+2.09), sin(vP.x*330.+4.18));
    vec3 o = c*(.26 + .95*d1 + .38*d2)*mix(1., scan, .45)*ph + pow(max(dot(N,h1),0.),70.)*1.2 + pow(max(dot(N,h2),0.),40.)*vec3(.5,.7,1.)*.8 + c*.2;` : `vec3 o = c*(.52 + .66*d1 + .25*d2) + pow(max(dot(N,h1),0.),50.)*.5;`}
    o += pow(1.-nv,3.)*vec3(.22,.5,1.)*${skin ? '1.1' : '.25'}; ${behind ? 'o *= 1.45;' : `float e = smoothstep(.34,.0,vP.z - (${ZP.toFixed(2)})); o += e*vec3(.6,.9,1.)*2.4*(.35+.65*h13(floor(vec3(vP.xy*46.,uF)))); o += vec3(.7,.85,1.)*exp(-max(uT-${TB.toFixed(2)},0.)*9.)*.25;`}
    gl_FragColor = vec4(o,1.); }` });
const both = (g, skin) => [[s, false], [back, true]].forEach(([sc, b]) => { const o = new THREE.Mesh(g, mat(skin, b)); o.frustumCulled = false; sc.add(o); if (!b) front.push(o); }), front = [];
const geo = (n, C, tn, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', BA(new Float32Array(n * 3), 3)); g.setAttribute('normal', BA(new Float32Array(n * 3), 3)); g.setAttribute('color', BA(C, 3)); g.setAttribute('tn', BA(tn, 3)); g.setIndex(ix); return g; };
const sa = D.SURF.attr, sp = D.SURF.pts, nS = D.SURF.n; let gK;
{
  const C = [], T = [];
  for (let i = 0; i < nS; i++) {
    const pt = sa[i * 3], al = sa[i * 3 + 1], v = sa[i * 3 + 2], a = Math.abs(v - 0.5) * 2, inn = col(0x16000a); let c = col(0xffffff), k = 0, q = 0;
    if (pt === 0) { if (1 - a > 0.72) c = col(0x08080c); else { k = 1; q = al; } }
    else if (pt === 1) { if (a < 0.3) c = inn; else { k = 2; q = a > 0.72 ? 5.5 : a > 0.56 ? 4.5 : a > 0.44 ? 6.5 : 2.5; } }
    else if (pt === 1.25) { if (a > 0.62) c = inn; else { k = 2; q = a < 0.22 ? 1.5 : a < 0.4 ? 3.5 : 6.5; } }
    else if (pt === 2) { k = 1; q = al * 3; } else if (pt === 3) c = col(0xffffff).multiplyScalar(1.4); else c = col(0xff2a90);
    C.push(c.r, c.g, c.b); T.push(k, q, 0);
  }
  gK = geo(nS, C, T, new THREE.BufferAttribute(D.SURF.index, 1));
}
both(gK, true);
const SI = 7, look = (l) => { const W = col(0xf4f6ff).multiplyScalar(1.45), K = col(0x040407);
  if (l.part === 'occhio' || l.part === 'lingua') return null;
  if (l.tone === 'horn') return [l.part === 'corna' ? 2.6 : 2.1, (q) => W.clone().lerp(col(0x7fb4ff), 1 - q), 1]; if (l.tone === 'mane') return [1.9, (q) => col(0x18e8ff).lerp(col(0xff20d8), q * 0.95), 1]; if (l.tone === 'whisk') return [2.3, (q) => col(0x18e8ff).lerp(col(0xff20d8), q * 0.8), 1];
  if (l.part === 'fiamma' || (l.part === 'testa' && l.tone === 'fin')) return [2.1, () => W, 1]; if (l.part === 'ventre') return [1.2, () => W, 0]; if (l.tone === 'tooth') return [0.8, () => K, 0]; if (l.part === 'zampe' && l.tone !== 'scale') return [1.5, () => W, 0];
  return [l.part === 'squame' ? 0.8 : l.part === 'squame-testa' ? 0.7 : l.part === 'cipiglio' ? 1.5 : l.tone === 'naris' ? 1.7 : 1.1, () => (l.part === 'cresta' ? W : K), 0]; };
const TL = D.LINES.map((l) => [l, look(l)]).filter((e) => e[1]), nT = TL.reduce((a, [l]) => a + l.n, 0) * SI, lp = new Float32Array((D.LPT.length / 6) * 3); let gT;
{ const C = [], ix = []; let o = 0; for (const [l, [, c]] of TL) { for (let i = 0; i < l.n; i++) { const k = c(i / (l.n - 1)); for (let j = 0; j < SI; j++) { C.push(k.r, k.g, k.b); if (i < l.n - 1) { const a = o + i * SI + j, b = o + i * SI + ((j + 1) % SI); ix.push(a, b, a + SI, b, b + SI, a + SI); } } } o += l.n * SI; } gT = geo(nT, C, new Float32Array(nT * 3), ix); }
both(gT, false);
const CL = D.LINES.filter((l) => l.part === 'cresta'), nC = CL.reduce((a, l) => a + l.n, 0); let gC;
{ const C = [], ix = []; let o = 0; for (const l of CL) { for (let i = 0; i < l.n; i++) { const k = col(0xf4f8ff).lerp(col(0x2060ff), Math.abs((2 * i) / (l.n - 1) - 1)); C.push(k.r, k.g, k.b); } for (let i = 0; i < (l.n - 1) / 2; i++) ix.push(o + i, o + i + 1, o + l.n - 1 - i, o + i + 1, o + l.n - 2 - i, o + l.n - 1 - i); o += l.n; } gC = geo(nC, C, new Float32Array(nC * 3), ix); }
both(gC, false);
// eyes
const pw = { value: 1 }, eyes = [-1, 1].map((d) => { const m = new THREE.ShaderMaterial({ uniforms: { pw, sd: { value: d } }, vertexShader: 'varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader: `precision highp float; uniform float pw, sd; varying vec3 vO; ${NOISE} void main(){ vec3 q=normalize(vO); float r=length(q.xy), sl=smoothstep(.11,.15,abs(q.x)/(1.02-min(abs(q.y)*1.1,1.))); float N=sd*q.x, cc=clamp(N*.77,-1.,1.), ey=q.y+.42*N, top=(ey>0.?.60:.82)*pw, e=abs(ey)/(top*sqrt(1.-cc*cc+1e-4)*(1.-.3*abs(cc))+1e-3); vec3 ir=mix(vec3(1.,.86,.0),vec3(1.,.42,.0),smoothstep(.2,.6,ey)); float hl=smoothstep(.19,.15,length(q.xy-vec2(-.26,.12))); vec3 lid=vec3(.02,.05,.75)*(.55+.6*q.y+.35*q.z)+pow(max(dot(q,normalize(vec3(-.3,.7,.6))),0.),30.)*.6; gl_FragColor=vec4(mix(mix(ir*sl*1.5,vec3(1.6),hl), mix(vec3(.003), lid, smoothstep(1.24,1.32,e)), smoothstep(.88,.94,e)),1.); }` }); return [s, back].map((sc) => { const o = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), m); o.frustumCulled = false; o.matrixAutoUpdate = false; sc.add(o); return o; }); });
// ================= TV SETS =================
const sigRT = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, samples: 4 }); U.sig.value = sigRT.texture;
const shell = [0x2a2a2e, 0x5a3a24, 0x1a1a1d, 0x9a9284, 0x6a2418, 0x24404a].map((h) => new THREE.MeshStandardMaterial({ color: h, roughness: 0.42, metalness: 0.05 })), bez = new THREE.MeshStandardMaterial({ color: 0x0a0a0c, roughness: 0.25 }), chrome = new THREE.MeshStandardMaterial({ color: 0xb8bcc4, roughness: 0.25, metalness: 0.6 });
const cap = (w, h) => { const g = new THREE.PlaneGeometry(w, h, 20, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) / (w / 2), y = p.getY(i) / (h / 2); p.setZ(i, 0.05 * (1 - 0.5 * x * x - 0.5 * y * y)); } g.computeVertexNormals(); return g; };
const SCR = `precision highp float; varying vec2 vUv; varying vec3 vP, vN; uniform sampler2D sig; uniform mat4 VP; uniform vec3 Z; uniform vec2 Zc, hd; uniform float uT, uF; uniform vec3 bars[7]; uniform vec4 off, st; uniform vec3 tint; uniform vec3 ctr; uniform vec2 asp; ${NOISE}
  vec4 S(vec2 u){ u = Zc + (u-Z.xy)/Z.z; return texture2D(sig, clamp(u, .001, .999)); }
  float crack(vec2 p, out float cell){ vec2 c = vec2(h13(vec3(off.w,3.,1.)),h13(vec3(off.w,4.,1.)))-.5; p -= c*asp*.5; float a = atan(p.y,p.x), r = length(p), n = 11., q = (a/6.28318+.5)*n + .12*sin(r*9.+off.w) ; float i = floor(q), f = abs(fract(q)-.5); float wd = .006/(r*6.28/n+.03); float l = smoothstep(.5-wd*1.6, .5-wd*.4, f); float rr = r*7. + 1.2*h13(vec3(mod(i,n),off.w,7.)), fr2 = abs(fract(rr)-.5); l = max(l, smoothstep(.455,.49,fr2)*step(.35,h13(vec3(mod(i,n),floor(rr),off.w)))); cell = h13(vec3(mod(i,n),floor(rr+.5),off.w)); return l; }
  void main(){ vec2 e = abs(vUv - .5)*2.; float r = pow(pow(e.x,7.) + pow(e.y,7.), 1./7.); if (r > 1.) discard;
    float w = uT - st.x, rw = uT - ${TR.toFixed(2)} - length(ctr.xy - vec2(.5,2.9))/13., brk = step(0., rw), cell = 0., cr = 0.; if (brk > .5 || st.z > 0.) cr = crack((vUv-.5)*asp, cell);
    vec4 q = VP*vec4(vP,1.), k4 = VP*vec4(ctr,1.); vec2 u = q.xy/q.w*.5+.5, k = k4.xy/k4.w*.5+.5; float near = exp(-pow(length((k-hd)*vec2(9.,16.))/2.1,2.)); u = k + (u-k)*off.z + off.xy;
    float ln = floor(vUv.y*40.), tear = step(.955 - .16*near - .25*exp(-max(rw,0.)*4.)*brk, h13(vec3(floor(vUv.y*11.), off.w, uF)))*(h13(vec3(floor(vUv.y*11.),uF,5.))-.5)*.10; u.x += tear + (h13(vec3(ln, off.w, uF))-.5)*.0018; u += brk*(cell-.5)*.022;
    float ca = .0022 + .004*near; vec4 s0 = S(u); vec3 c = vec3(S(u + vec2(ca,0.)).r, s0.g, S(u - vec2(ca,0.)).b)*tint; float al = s0.a;
    vec2 gp = u*vec2(4.5,8.) + vec2(0., uT*.7), gu = abs(fract(gp)-.5); float gr = smoothstep(.455,.495,max(gu.x,gu.y)); vec3 bg = mix(vec3(.006,.015,.13), vec3(.10,.006,.13), u.y)*(.8+.4*sin(vUv.y*9.+off.w-uT*5.)) + gr*vec3(.03,.16,.30);
    float sn = h13(floor(vec3(vUv*vec2(130.,100.), off.w + uF*7.))); vec3 snow = vec3(sn*sn)*vec3(.85,.93,1.1), smp = bars[int(clamp(floor(vUv.x*7.),0.,6.))]*(vUv.y < .22 ? (vUv.x<.6?.08:1.) : .75), blu = vec3(.02,.08,.9);
    vec3 o = st.y < .5 ? mix(bg, c, al) : st.y < 1.5 ? mix(snow*.9, c, al*.85) : st.y < 2.5 ? mix(blu, c, al*.8) : mix(smp, c, al);
    vec3 pre = st.w < .5 ? vec3(0.) : st.w < 1.5 ? snow*.55 : st.w < 2.5 ? smp*.8 : blu*.7;
    float opn = smoothstep(.0,.13,w), ay = abs(vUv.y-.5)*2., mk = step(ay, .012 + opn*opn*1.02)*step(e.x, smoothstep(-.02,.04,w)*1.1); o = w < -.02 ? pre : mix(vec3(0.), mix(vec3(1.5,1.7,2.), o, smoothstep(.05,.2,w)), mk);
    o = mix(o, mix(snow*vec3(.22,.16,.95), c*1.1, al), brk); o += brk*vec3(1.3,1.5,1.8)*exp(-max(rw,0.)*9.);
    o += near*step(0.,w)*vec3(.04,.10,.2)*(1.-al)*(1.-brk);
    if (st.z > 0.) { float ht = smoothstep(st.z-.34, st.z-.02, uT); o = mix(o, vec3(1.1,1.4,1.8), ht*ht*.85); cr *= smoothstep(st.z-.22, st.z-.05, uT); o = mix(o, vec3(.0), cr*.9); if (uT > st.z) o = snow*.25*exp(-(uT-st.z)*3.) + cr*vec3(.25,.3,.4); }
    else o = mix(o, mix(vec3(.01), vec3(1.2,1.4,1.7), step(.55,cell)), cr*brk*.8);
    o += sn*.02 + vec3(.010,.016,.04); o *= .64 + .36*sin(vUv.y*40.*6.2832); float m = mod(floor(vUv.x*150.), 3.); o *= vec3(m<.5?1.35:.8, m>.5&&m<1.5?1.35:.8, m>1.5?1.35:.8); o *= 1. - .55*pow(r, 6.);
    vec3 N = normalize(vN), V = normalize(cameraPosition - vP), Rr = reflect(-V, N); float g = smoothstep(.02,.0,abs(Rr.x + Rr.y*.5 - .28))*.10 + smoothstep(.35,.6,Rr.y)*.05; gl_FragColor = vec4(o*1.75 + g*vec3(.7,.85,1.), 1.); }`;
const TV = []; let yy = 0;
{ const c0 = M.camera(0.5), k = new THREE.PerspectiveCamera(c0.fov, 9 / 16, 0.05, 80); k.position.set(...c0.pos); k.position.y += 0.3; k.lookAt(c0.look[0], c0.look[1] + 0.9, c0.look[2]); k.updateMatrixWorld(true); const S = [], q0 = vec(0, 4.15, -6).project(k); for (let e = 0.2; e < 1.6; e += 0.2) { const h = M.pose(0.5).head, p = V3(M.V.add(h.C, h.T, e)).project(k); S.push([((p.x - q0.x) * 0.66 + 0.5) * 9, ((p.y - q0.y) * 0.66 + 0.555) * 16, 0]); } for (let m = 0; m < L; m += 0.15) { const p = V3(M.path(L - m)).project(k); S.push([((p.x - q0.x) * 0.5 * 1.32 + 0.5) * 9, ((p.y - q0.y) * 0.5 * 1.32 + 0.555) * 16, m]); }
  while (yy < 9.4) { const h = 0.56 + 0.22 * rnd(); let x = -5.2 - rnd() * 0.6; while (x < 5.4) { const w = h * (1.15 + 0.3 * rnd()), tv = { x: x + w / 2, y: yy + h / 2, w, h }; const p = vec(tv.x, tv.y, ZT).project(k), a = (p.x * 0.5 + 0.5) * 9, b = (p.y * 0.5 + 0.5) * 16; let bd = 9, bm = 0; for (const q of S) { const d = Math.hypot(q[0] - a, q[1] - b); if (d < bd) { bd = d; bm = q[2]; } } tv.d = bd; tv.on = bd < 1.15 ? -0.22 + (1 - bm / L) * 0.9 : 0.25 + 0.85 * rnd(); if (bd > 1.15 && rnd() < 0.3) tv.on = -1; TV.push(tv); x += w + 0.015; } yy += h + 0.015; } }
const FALL = [], WALL = new THREE.Group(); s.add(WALL);
for (const tv of TV) {
  const g = new THREE.Group(), dz = (rnd() - 0.5) * 0.22, side = rnd() < 0.25 ? 0.19 * tv.w : 0, sw = tv.w - side - 0.075, sh = tv.h - 0.08, sx = -side / 2, hit = Math.hypot((tv.x - HOLE.x) / 1.5, (tv.y - HOLE.y) / 0.95) < 1;
  const add = (ge, m, x, y, z) => { const o = new THREE.Mesh(ge, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new RoundedBoxGeometry(tv.w, tv.h, 0.9, 3, 0.05), shell[Math.floor(rnd() * 6)], 0, 0, -0.45); add(new RoundedBoxGeometry(sw + 0.035, sh + 0.035, 0.05, 3, 0.02), bez, sx, 0, 0);
  if (side) { const cx = tv.w / 2 - side / 2 - 0.02; for (let i = 0; i < 2; i++) add(new THREE.CylinderGeometry(0.034, 0.038, 0.05, 20), chrome, cx, tv.h * (0.3 - i * 0.2), 0.03).rotation.x = PI / 2; for (let i = 0; i < 5; i++) add(new THREE.BoxGeometry(side * 0.55, 0.012, 0.02), bez, cx, -tv.h * 0.1 - i * 0.04, 0.005); }
  const far = tv.d > 2.2 && tv.d < 90 && !(tv.y < 6.6 && Math.abs(tv.x) < 2.1), r = rnd(), mode = far ? (r < 0.2 ? 1 : r < 0.32 ? 2 : r < 0.5 ? 3 : 0) : 0, r2 = rnd(), pre = r2 < 0.24 ? 1 : r2 < 0.36 ? 2 : r2 < 0.44 ? 3 : 0;
  g.position.set(tv.x, tv.y, ZT + dz); g.rotation.set((rnd() - 0.5) * 0.03, (rnd() - 0.5) * 0.09, (rnd() - 0.5) * 0.018);
  const tb = hit ? TB + 0.05 * rnd() : 0;
  add(cap(sw, sh), new THREE.ShaderMaterial({ uniforms: { ...U, off: { value: new THREE.Vector4((rnd() - 0.5) * 0.007, (rnd() - 0.5) * 0.005, 0.96 + rnd() * 0.06, rnd() * 99) }, st: { value: new THREE.Vector4(tv.on, mode, tb, pre) }, tint: { value: vec(0.95 + 0.2 * rnd(), 0.95 + 0.15 * rnd(), 0.95 + 0.25 * rnd()) }, ctr: { value: g.position.clone() }, asp: { value: new THREE.Vector2(sw, sh) } }, vertexShader: 'varying vec2 vUv; varying vec3 vP, vN; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; vN = normalize(mat3(modelMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: SCR }), sx, 0, 0.035);
  WALL.add(g); tv.g = g;
  if (hit) { const dx = tv.x - HOLE.x, sg = dx > 0 ? 1 : -1; FALL.push({ g, t0: tb, p: g.position.clone(), q: g.quaternion.clone(), v: vec(dx * 1.5 + sg * (2.6 + 1.8 * rnd()), 0.6 + 1.6 * rnd() + (tv.y - HOLE.y), 3.4 + 2.6 * rnd()), ax: vec(rnd() - 0.2, rnd() - 0.5, rnd() - 0.5).normalize(), w: 5 + 5 * rnd(), h: tv.h / 2, end: new THREE.Quaternion().setFromEuler(new THREE.Euler(rnd() < 0.5 ? -PI / 2 : 0, (rnd() - 0.5) * 2, 0, 'YXZ')) }); }
}
console.log('tv', TV.length, 'broken', FALL.length, 'lines', nT);
// the back of the hole: electric snow
const hole = new THREE.Mesh(new THREE.PlaneGeometry(5, 3.8), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: `precision highp float; varying vec3 vP; uniform float uT, uF; ${NOISE} void main(){ vec2 p = vP.xy - vec2(${HOLE.x},${HOLE.y}); float r = length(p*vec2(.8,1.1)), a = atan(p.y,p.x); float n = fbm(vec3(p*3.,uT*3.)), sn = h13(floor(vec3(vP.xy*42.,uF))); float bolt = pow(1.-abs(2.*fbm(vec3(cos(a)*2.,sin(a)*2.,r*2.-uT*7.))-1.),9.); vec3 c = vec3(.10,.30,.9)*(.5+n) + vec3(.6,.85,1.)*bolt*1.6 + sn*vec3(.10,.16,.26); c *= 1.1*smoothstep(1.9,.3,r) + 1.6*exp(-max(uT-${TB},0.)*8.); gl_FragColor = vec4(c,1.); }` })); hole.position.set(HOLE.x, HOLE.y, ZP); s.add(hole);
// ================= GLOSSY FLOOR =================
const RR = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType }), rcam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 60);
const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `precision highp float; varying vec3 vP; uniform vec2 uJ; uniform sampler2D tR; uniform mat4 rVP; ${NOISE} void main(){ vec2 p = vP.xz; vec4 q = rVP*vec4(vP,1.); vec2 uv = q.xy/q.w*.5+.5; vec3 V = normalize(cameraPosition-vP); float w = smoothstep(.40,.60,fbm(vec3(p*.8,4.))); vec2 j = (uJ-.5)*mix(vec2(.035,.11), vec2(.006,.02), w)*(.6+.8*vn(vP*6.)) + (vec2(vn(vP*7.),vn(vP*7.+5.))-.5)*.006; vec3 rf = min(texture2D(tR, uv+j).rgb, vec3(3.)); float F = .20 + .80*pow(1.-max(V.y,0.),3.); gl_FragColor = vec4(vec3(.006,.007,.012) + rf*F*mix(.5,.95,w), 1.); }` })); floor.rotation.x = -PI / 2; floor.position.set(0, 0, 10); s.add(floor);
// ================= GLASS AND SPARKS =================
const DK = 1.1, GR = 7.5, posAt = (o, e, v) => { const d = (1 - Math.exp(-DK * e)) / DK; return v.copy(o.p).addScaledVector(o.v, d).setY(o.p.y + o.v.y * d - 0.5 * GR * e * e); }, G1 = [];
for (let i = 0; i < 850; i++) { const a = rnd() * PI2, q = Math.sqrt(rnd()); G1.push({ t0: TB + 0.05 * rnd(), p: HOLE.clone().add(vec(Math.cos(a) * q * 1.2, Math.sin(a) * q * 0.85, 0.15)), v: vec(Math.cos(a) * q * 4.5, Math.sin(a) * q * 3.5 + 1.5, 1.5 + 8.5 * rnd() ** 1.4), z: 0.03 + 0.2 * rnd() ** 3 }); }
{ const vis = TV.filter((v) => Math.abs(v.x) < 3.2 && v.y < 7.2); for (let i = 0; i < 1300; i++) { const v = vis[Math.floor(rnd() * vis.length)], p = vec(v.x + (rnd() - 0.5) * v.w * 0.7, v.y + (rnd() - 0.5) * v.h * 0.7, ZT + 0.2); G1.push({ t0: TR + Math.hypot(v.x - 0.5, v.y - 2.9) / 13 + 0.02 * rnd(), p, v: vec((rnd() - 0.5) * 2.4 + v.x * 0.5, (rnd() - 0.3) * 2.6, 0.8 + 6.5 * rnd() ** 1.8), z: 0.025 + 0.16 * rnd() ** 3 }); } }
for (const o of G1) { const v = vec(); let e = 0; while (e < 3 && posAt(o, e, v).y > 0.02) e += 0.02; o.tl = e; o.ax = rv(); o.w = 4 + 14 * rnd(); o.r = rnd() * 6; o.s = 0.6 + rnd(); }
const gg = new THREE.BufferGeometry(); gg.setAttribute('position', BA([-0.5, -0.4, 0, 0.55, -0.25, 0, 0.05, 0.6, 0], 3)); gg.computeVertexNormals();
const GM = new THREE.InstancedMesh(gg, new THREE.ShaderMaterial({ side: 2, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec3 vP, vN; varying float vI; void main(){ vec4 w = instanceMatrix*vec4(position,1.); vI = fract(float(gl_InstanceID)*.618); vP = w.xyz; vN = normalize(mat3(instanceMatrix)*normal); gl_Position = projectionMatrix*viewMatrix*w; }', fragmentShader: 'varying vec3 vP, vN; varying float vI; void main(){ vec3 N = normalize(vN), V = normalize(cameraPosition - vP), R = reflect(-V,N); float a = pow(max(dot(R, normalize(vec3(-.5,.7,.6))),0.),14.), b = pow(max(dot(R, normalize(vec3(.8,-.1,.5))),0.),10.); gl_FragColor = vec4(vec3(.05,.08,.11) + a*vec3(1.6) + b*mix(vec3(.1,.8,1.4), vec3(1.4,.2,1.1), vI), 1.); }' }), G1.length); GM.frustumCulled = false; s.add(GM);
const SP = []; for (let i = 0; i < 420; i++) { const a = rnd() * PI2, q = 0.5 + 0.5 * rnd(); SP.push({ t0: TB + (i < 300 ? 0.08 * rnd() : 0.2 + 1.9 * rnd()), p: HOLE.clone().add(vec(Math.cos(a) * 1.15 * q, Math.sin(a) * 0.85 * q, 0.1)), v: vec(Math.cos(a) * (2 + 5 * rnd()), Math.sin(a) * 4 + 2, 1 + 6 * rnd()).multiplyScalar(i < 300 ? 1 : 0.4), l: 0.35 + 0.6 * rnd() }); }
const SM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.011, 1, 3, 6), new THREE.MeshBasicMaterial({ blending: THREE.AdditiveBlending, transparent: true, depthWrite: false }), SP.length); SM.frustumCulled = false; for (let i = 0; i < SP.length; i++) SM.setColorAt(i, (i % 3 ? col(0x9fdcff) : col(0xffc060)).multiplyScalar(2.6)); s.add(SM);
// ================= LIGHTS =================
s.add(new THREE.HemisphereLight(0x99bbff, 0x442255, 0.75)); const kl = new THREE.DirectionalLight(0xdfe8ff, 0.5); kl.position.set(-3, 5, 6); s.add(kl);
for (const [x, y, z, c, i] of [[-2.8, 5.2, 1.2, 0x30c8ff, 24], [2.9, 2.4, 1.0, 0xff30c0, 22], [0, 0.6, 1.6, 0x3050ff, 14]]) { const l = new THREE.PointLight(c, i, 12); l.position.set(x, y, z); s.add(l); }
const hL = new THREE.PointLight(0xbfe8ff, 0, 7), bL = new THREE.PointLight(0xcfeaff, 0, 14); bL.position.set(HOLE.x, HOLE.y, ZT + 1.1); s.add(hL, bL);
// ================= POSE =================
const X = new THREE.Matrix4(), q1 = new THREE.Quaternion(), v = vec(), w = vec(), sc = vec(), UP = vec(0, 1, 0), HID = new THREE.Matrix4().makeScale(0, 0, 0); let focus = 8, need = true;
function pose(t) {
  const po = M.pose(t); po.fr = ((f) => (m) => { const r = f(m); r.I = 1; return r; })(po.fr); po.head.I = 1; po.legs.forEach((l) => (l.I = 1)); U.uT.value = t; need = true;
  D.evalPoints(sp, po, gK.attributes.position.array); gK.attributes.position.needsUpdate = true; gK.computeVertexNormals(); D.evalPoints(D.LPT, po, lp); D.smoothLines(lp);
  { const p = gT.attributes.position.array, nn = gT.attributes.normal.array; let o = 0;
    for (const [l, [k, , sf]] of TL) { let nx = 0.3, ny = 0.9, nz = 0.31; for (let i = 0; i < l.n; i++) { const c = (l.start + i) * 3, a = (l.start + Math.max(0, i - 1)) * 3, b = (l.start + Math.min(l.n - 1, i + 1)) * 3; let tx = lp[b] - lp[a], ty = lp[b + 1] - lp[a + 1], tz = lp[b + 2] - lp[a + 2], q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q; let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); if (q < 0.02) { nx = ty; ny = -tx; nz = 0.1; d = nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); } nx /= q; ny /= q; nz /= q;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, f = i / (l.n - 1), r = l.r * k * (D.TAPER[l.part] ? 1 - 0.85 * f ** 1.6 : sf ? 1 : 0.35 + 0.65 * Math.sin(PI * Math.min(0.92, Math.max(0.08, f))));
      for (let j = 0; j < SI; j++, o += 3) { const h = (j / SI) * PI2, cc = Math.cos(h), sn = Math.sin(h), A1 = nx * cc + bx * sn, B1 = ny * cc + by * sn, C1 = nz * cc + bz * sn; nn[o] = A1; nn[o + 1] = B1; nn[o + 2] = C1; p[o] = lp[c] + A1 * r; p[o + 1] = lp[c + 1] + B1 * r; p[o + 2] = lp[c + 2] + C1 * r; } } }
    gT.attributes.position.needsUpdate = gT.attributes.normal.needsUpdate = true; }
  { const p = gC.attributes.position.array; let o = 0; for (const l of CL) for (let i = 0; i < l.n * 3; i++) p[o++] = lp[l.start * 3 + i]; gC.attributes.position.needsUpdate = true; gC.computeVertexNormals(); }
  pw.value = (1 - 0.9 * Math.exp(-(((t - 1.06) / 0.04) ** 2))) * (1 - 0.22 * ss(3.2, 3.5, t) + 0.3 * ss(3.58, 3.66, t));
  D.EYES.forEach((e, i) => { const V = M.V, c = D.headPoint(po, ...e), sg = Math.sign(e[2]), n0 = V.norm([0.7, 0.16, 0.7 * sg]), h = po.head, n = V.norm([0, 1, 2].map((j) => h.T[j] * n0[0] + h.U[j] * n0[1] + h.B[j] * n0[2])), x = V.norm(V.cross(h.U, n)), y = V.cross(n, x), r = 0.135 * D.HS; for (const o of eyes[i]) { o.matrix.set(x[0] * r * 1.25, y[0] * r * 0.95, n[0] * r * 0.62, c[0], x[1] * r * 1.25, y[1] * r * 0.95, n[1] * r * 0.62, c[1], x[2] * r * 1.25, y[2] * r * 0.95, n[2] * r * 0.62, c[2], 0, 0, 0, 1); o.matrixWorldNeedsUpdate = true; } });
  const fv = t >= TB; front.forEach((o) => (o.visible = fv)); eyes.forEach(([a, b]) => { a.visible = fv && po.head.C[2] > ZP; b.visible = !(fv && po.head.C[2] > ZT); }); hole.visible = fv;
  for (const o of FALL) { const e = t - o.t0; if (e <= 0) { o.g.position.copy(o.p); o.g.position.z += 0.16 * ss(-0.25, 0, e); o.g.quaternion.copy(o.q); o.g.rotateZ(0.05 * Math.sin(t * 90) * ss(-0.3, 0, e)); continue; }
    const g = 13, fl = (o.v.y + Math.sqrt(o.v.y ** 2 + 2 * g * (o.p.y - o.h))) / g, z = (e2) => o.p.z + (o.v.z * (1 - Math.exp(-1.1 * e2))) / 1.1, x = (e2) => o.p.x + (o.v.x * (1 - Math.exp(-0.7 * e2))) / 0.7; let y = o.p.y + o.v.y * e - 0.5 * g * e * e; q1.setFromAxisAngle(o.ax, o.w * Math.min(e, fl + 0.4)); o.g.quaternion.copy(o.q).premultiply(q1); if (e > fl) { const e2 = e - fl, v2 = 2.6, f2 = (2 * v2) / g; y = o.h + (e2 < f2 ? v2 * e2 - 0.5 * g * e2 * e2 : 0); o.g.quaternion.slerp(o.end, ss(0, f2, e2)); } o.g.position.set(x(Math.min(e, fl + 0.5)), y, z(Math.min(e, fl + 0.5))); }
  G1.forEach((o, i) => { const e = t - o.t0; if (e < 0) return GM.setMatrixAt(i, HID); const f = Math.min(e, o.tl), z = o.z; posAt(o, f, v); if (e >= o.tl) { v.y = 0.012; q1.setFromAxisAngle(vec(1, 0, 0), -PI / 2 + 0.15 * Math.sin(o.r)); } else q1.setFromAxisAngle(o.ax, o.r + o.w * f); GM.setMatrixAt(i, X.compose(v, q1, sc.set(z, z * o.s, z))); }); GM.instanceMatrix.needsUpdate = true;
  SP.forEach((o, i) => { const e = t - o.t0; if (e < 0 || e > o.l) return SM.setMatrixAt(i, HID); posAt(o, e, v); if (v.y < 0.02) return SM.setMatrixAt(i, HID); w.copy(o.v).multiplyScalar(Math.exp(-DK * e)); w.y -= GR * e; const k = 1 - e / o.l; SM.setMatrixAt(i, X.compose(v, q1.setFromUnitVectors(UP, sc.copy(w).normalize()), sc.set(k, Math.min(0.4, w.length() * 0.035), k))); }); SM.instanceMatrix.needsUpdate = true;
  const c = M.orbit(t), kb = t > TB ? Math.exp(-(t - TB) * 7) : 0; cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.position.set(c.pos[0] + 0.05 * kb * Math.sin(t * 83), c.pos[1] + 0.3 * (1 - ss(3.9, 4.8, t)) + 0.05 * kb * Math.sin(t * 67), c.pos[2]); cam.fov = c.fov; const up = 0.9 * (1 - ss(2.7, 3.5, t)); cam.lookAt(c.look[0], c.look[1] + up, c.look[2]); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
  U.VP.value.copy(cam.projectionMatrix).multiply(cam.matrixWorldInverse.copy(cam.matrixWorld).invert());
  { const k = 1 - ss(1.35, 2.4, t); v.set(0, 4.15, -6).applyMatrix4(U.VP.value); const x = v.x * 0.5 + 0.5, y = v.y * 0.5 + 0.5, z = 1 + 0.32 * k; U.Zc.value.set(x, y); U.Z.value.set(mix(x, 0.5, k), mix(y, 0.555, k), z); v.set(...po.head.C).applyMatrix4(U.VP.value); U.hd.value.set((v.x * 0.5 + 0.5 - x) * z + U.Z.value.x, (v.y * 0.5 + 0.5 - y) * z + U.Z.value.y); }
  const fd = -V3(M.V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse).z, wd = -vec(0, 3, ZT).applyMatrix4(cam.matrixWorldInverse).z; focus = Math.max(1.3, mix(wd, fd, ss(TB, TB + 0.25, t)));
  hL.position.set(po.head.C[0], po.head.C[1], Math.max(ZT + 0.8, po.head.C[2] + 0.4)); hL.intensity = t < TB ? 0 : 7; bL.intensity = t < TB - 0.3 ? 0 : 26 * ss(TB - 0.3, TB, t) * (t > TB ? 0.35 + 2.4 * Math.exp(-(t - TB) * 7) : 1);
}
// ================= THE VIEWER'S GLASS =================
const TMP = new THREE.WebGLRenderTarget(1080, 1920, { type: THREE.HalfFloatType, depthBuffer: true }), glass = A.mk(`uniform sampler2D t; uniform float uT; ${NOISE}
  void main(){ vec2 p = (vUv - vec2(.47,.47))*vec2(1.,1.7778); float e = uT - ${TC.toFixed(2)}, r = length(p), a = atan(p.y,p.x), n = 15.; float q = (a/6.28318+.5)*n + .16*sin(r*4.+1.) + .30*(h13(vec3(floor(r*6.),3.,3.))-.5)*smoothstep(.1,.4,r); float i = mod(floor(q),n), f = .5-abs(fract(q)-.5); float jr = h13(vec3(i,2.,9.)); float rr = pow(r*cos((fract(q)-.5)*6.28318/n)*(1.+(fract(q)-.5)*(jr-.5)*.5)*7.,.75)*1.5 + jr*1.3, k = floor(rr), g = .5-abs(fract(rr)-.5), hr = h13(vec3(i,k,5.)); float reach = smoothstep(0.,.05,e)*2.2*(.55+.45*jr); float on = step(r, reach);
    vec2 cr = vec2(h13(vec3(i,k,1.)), h13(vec3(i,k,2.)))-.5; vec2 uv = vUv + on*cr*.045*smoothstep(.02,.25,r); vec3 c = vec3(texture2D(t, uv+cr*.004*on).r, texture2D(t, uv).g, texture2D(t, uv-cr*.004*on).b); c *= 1. + on*(hr-.5)*.45; c += on*step(.86,hr)*vec3(.10,.13,.17);
    float px = f*r*6.28318/n, l1 = smoothstep(.0045,.0012,px), dr = g/(1.5*.75*pow(7.,.75)*pow(max(r,.01),-.25)), l2 = smoothstep(.0045,.0012,dr)*step(.42,h13(vec3(i,k+step(.5,fract(rr)),8.))); float l = max(l1,l2)*on; c = mix(c, vec3(1.05,1.15,1.3)*(.45+.9*h13(vec3(i,k,3.))), l*.9); float sh = (smoothstep(.012,.0,px)*on)*.35; c *= 1.-sh*(1.-l); c += smoothstep(.05,.0,r)*on*.9*vec3(.9,1.,1.1); gl_FragColor = vec4(c,1.); }`, { t: { value: TMP.texture }, uT: U.uT });
const lk2 = vec();
function draw(target, i, N, h) {
  if (need) { need = false; const j = [cam.position.clone(), cam.projectionMatrix.clone()]; cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.position.copy(basePos); cam.updateMatrixWorld(true); U.sig.value = null; R.setRenderTarget(sigRT); R.setClearColor(0, 0); R.clear(); R.render(back, cam); R.setClearColor(0, 1); U.sig.value = sigRT.texture; cam.position.copy(j[0]); cam.projectionMatrix.copy(j[1]); cam.projectionMatrixInverse.copy(j[1]).invert(); cam.updateMatrixWorld(true); }
  cam.getWorldDirection(lk2); rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); rcam.up.copy(cam.up); rcam.fov = cam.fov + 6; rcam.updateProjectionMatrix(); rcam.lookAt(cam.position.x + lk2.x, -cam.position.y - lk2.y, cam.position.z + lk2.z); rcam.updateMatrixWorld(true); U.rVP.value.copy(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); U.uJ.value.set(h[1], h[2]);
  if (i % 2 === 0) { floor.visible = false; U.tR.value = null; R.setRenderTarget(RR); R.render(s, rcam); floor.visible = true; U.tR.value = RR.texture; }
  const cr = U.uT.value > TC; R.setRenderTarget(cr ? TMP : target); R.render(s, cam); if (cr) A.blit(glass, target);
}
const basePos = vec();
window.renderFrame = async (F, q = 1) => {
  const t = M.sceneTime(F), rk = M.pace(F); if (M.SLOW) { M.film.F = F; M.film.t = t; }
  U.uF.value = Math.round(F * 30) % 97;
  const N = Math.max(6, Math.round(56 * q)), sh = rk * mix(1 / 58, 1 / 200, ss(4.6, 4.92, t)), K = Math.min(N, Math.max(5, Math.min(14, Math.round(Math.abs(M.speed(t)) * rk * 1.1 + (t > 4.3 ? 5 : 0) + (t > 3.52 && t < 3.95 ? 14 : 0) + (t > 2.5 && t < 2.8 ? 6 : 0))))); let last = -1;
  await A.frame(t, { seed: F, camera: cam, scene: s, N, aperture: 0.025, focus: () => focus, draw, jitter: (i) => { const k = Math.floor((i * K) / N); if (k !== last) { pose(t + ((k + 0.5) / K - 0.5) * sh); basePos.copy(cam.position); last = k; } }, grade: { bloom: 0.09, threshold: 0.95, vig: 0.4, sat: 1.1, contrast: 1.06, exposure: 0.95, ca: 0.0025 } });
};
window.ready = Promise.resolve();
