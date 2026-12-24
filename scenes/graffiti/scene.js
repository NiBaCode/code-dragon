// GRAFFITI, 5 s film. A spray can paints the dragon on the wall; the drawing swells, peels off, flies; the roar paints the whole wall.
import * as THREE from 'three';
import { makeAccum } from 'accum';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')), R = A.renderer,
  s = new THREE.Scene(), cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 80),
  { ss, mix, L } = M, ZW = M.ZS, PI = Math.PI, PI2 = PI * 2,
  V3 = (a) => new THREE.Vector3(...a), vec = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), col = (h) => new THREE.Color(h);
const rnd = ((q) => () => { q = (q + 0x6d2b79f5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; })(21);
const rv = () => vec(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize(), pick = (a) => a[Math.floor(rnd() * a.length)];
const NOISE = `float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i=0;i<4;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }
`;
const RED = col(0xff1230), MAG = col(0xff2fa0), ORG = col(0xff7a00), YE = col(0xffc400), CY = col(0x10d8e8), INK = col(0x050507), WH = col(0xffffff), VIO = col(0x7a3cff), BLU = col(0x1f4bff);
// ================= TIMING =================
const front = (t) => M.key(t, [[-0.1, L * 0.9], [0, L * 0.84], [0.5, L * 0.42], [0.9, -0.4], [1.0, -2.8], [1.05, -6]]);
const pop = (u) => (u <= 0 ? 0 : u >= 1.6 ? 1 : 1 - Math.exp(-5 * u) * Math.cos(8.5 * u));
const infl = (m, t) => pop((t - 1.0 - Math.max(-1.5, m) * 0.016) * 4.2);
const relief = (z, m, t) => { const z0 = z - ZW; if (z0 > 1.2) return z; const f = ZW + 0.035 + 0.05 * Math.max(0, z0 + 0.5), g = Math.max(ZW + 0.02 + 0.03 * Math.max(0, z0 + 0.6), z + 0.14 * (1 - ss(0.3, 1.1, z0))), k = t > 2.6 ? 1 : infl(m, t); return f + (g - f) * k; };
// ================= UNIFORMS =================
const U = { L: { value: vec() }, sh: { value: null }, shM: { value: new THREE.Matrix4() }, uT: { value: 0 }, fr: { value: 0 }, grid: { value: null }, art: { value: null }, tR: { value: null }, rVP: { value: new THREE.Matrix4() }, uJ: { value: new THREE.Vector2() }, sd: { value: 0 } };
const SHADOW = `uniform sampler2D sh; uniform mat4 shM; float shad(vec3 p){ vec4 q = shM*vec4(p,1.); if (q.w < .5) return 1.; vec3 u = q.xyz/q.w*.5+.5; if (u.x<0.||u.x>1.||u.y<0.||u.y>1.) return 1.; return step(u.z - .0016, texture2D(sh, u.xy).r); }\n`;
const BR = `vec3 brick(vec2 p, out float h, out vec2 bid){ vec2 q = p/vec2(.52,.19); q.x += .5*mod(floor(q.y),2.); bid = floor(q); vec2 f = fract(q); vec2 d = min(f,1.-f)*vec2(.52,.19);
  float w = .010 + .004*vn(vec3(p*18.,1.)); float e = smoothstep(w, w+.012, min(d.x,d.y)); h = e*(.85 + .3*h13(vec3(bid,2.))) + .12*fbm(vec3(p*22.,4.)); return vec3(e); }
float bh(vec2 p){ float h; vec2 b; brick(p,h,b); return h; }\n`;
const REV = `float rev(float mm, float lag, vec3 p){ float k = mm - fr - lag + (vn(p*vec3(5.,5.,1.))-.5)*.9; return k - .55*h13(floor(vec3(p.xy*150.,3.))); }\n`;
const VSH = (o) => `attribute float mm, fill, lag, ow; attribute vec2 bu; attribute vec3 color; varying vec3 vP, vN, vC; varying float vM, vF, vL; varying vec2 vB; void main(){ vC = color; vM = mm; vF = fill; vL = lag; vB = bu; vec3 n = normalize(normal); vec4 w = modelMatrix*vec4(position,1.); vN = normalize(mat3(modelMatrix)*n); ${o ? `w.xyz += vN*.036*ow; w.z = max(w.z, ${(ZW + 0.018).toFixed(3)});` : ''} vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; ${o ? 'if (ow < .01) gl_Position = vec4(9.);' : ''} }`;
const paint = (o = {}) => new THREE.ShaderMaterial({ side: 2, uniforms: U, vertexShader: VSH(false), fragmentShader: `precision highp float; varying vec3 vP, vN, vC; varying float vM, vF, vL; varying vec2 vB; uniform vec3 L; uniform float uT, fr; ${NOISE}${BR}${SHADOW}${REV}
  vec3 fade(float q){ vec3 c = mix(vec3(1.,.02,.05), vec3(1.,.16,.0), smoothstep(.0,.2,q)); c = mix(c, vec3(1.,.02,.32), smoothstep(.2,.4,q)); c = mix(c, vec3(.22,.05,1.), smoothstep(.42,.62,q)); return mix(c, vec3(.0,.62,.86), smoothstep(.66,.9,q)); }
  void main(){ if (rev(vM, vL, vP) < 0.) discard; vec3 N = normalize(vN), V = normalize(cameraPosition - vP), l = normalize(L - vP); if (dot(N,V) < 0.) N = -N;
    float wal = smoothstep(${(ZW + 0.2).toFixed(2)}, ${(ZW + 0.08).toFixed(2)}, vP.z)*(1.-smoothstep(1.,1.2,uT)*.6); float h; vec2 b; vec3 e = brick(vP.xy, h, b);
    float fine = h13(floor(vP*190.)), mid = fbm(vP*7.); float nl = dot(N,l), S = wal > .3 ? 1. : shad(vP + N*.03); vec3 c = vC;
    // colour wave: the body repaints itself from head to tail
    float w = (uT-2.68)*24. - 2. - vM + (vn(vP*5.)-.5)*1.2, k2 = smoothstep(0.,.25, w - .3*fine)*vF; vec3 c2 = fade(vM/${L.toFixed(2)}); vec2 g = vec2(vB.x*7.2 + .5*mod(floor(vB.y*7.2),2.), vB.y*7.2); float dr = .44*smoothstep(1.02,.25,vB.y)*smoothstep(-.1,.2,vB.y); c2 = mix(c2, min(c2*1.0+vec3(.55,.5,.3),vec3(1.)), smoothstep(dr, dr-.08, length(fract(g)-.5)));
    c = mix(c, c2, k2); float ed = vF*smoothstep(.9,.0,abs(w-.2))*step(.0,uT-2.6);
    float k = nl*mix(1.,S,.85) + (fine-.5)*.36 + (mid-.5)*.3; vec3 dark = c*c*.5*vec3(.8,.55,1.2) + vec3(.02,.0,.05)*vF, lit = min(c*1.15 + .05, vec3(1.));
    vec3 o = mix(dark, c, smoothstep(.02,.26,k)); o = mix(o, lit, smoothstep(.55,.8,k)); ${o.shine ? 'o = mix(o, vec3(1.), .9*smoothstep(.945,.975, dot(N, normalize(l+V+vec3(-.1,.25,0.))) + (fine-.5)*.03));' : ''}
    float rim = pow(1. - max(dot(N,V),0.), 3.)*(1.-wal); o += vec3(.1,.75,1.)*rim*.5*smoothstep(-.2,.6,-N.x+.2)*step(.05,vF); o = mix(o, vec3(1.), ed*.9*step(fine,.8));
    o = mix(o, o*(.35 + .65*e.x)*(.75 + .4*vn(vec3(vP.xy*26.,9.))), wal*.85);
    gl_FragColor = vec4(o*(.42 + .70*mix(.5,1.,S)), 1.); }` });
const inkM = new THREE.ShaderMaterial({ side: 1, uniforms: U, vertexShader: VSH(true), fragmentShader: `precision highp float; varying vec3 vP; varying float vM, vL; uniform float fr; ${NOISE}${REV} void main(){ if (rev(vM, vL + .7, vP) < 0.) discard; gl_FragColor = vec4(.0025,.0025,.003,1.); }` });
const depM = new THREE.ShaderMaterial({ side: 2, vertexShader: 'void main(){ gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'void main(){ gl_FragColor = vec4(gl_FragCoord.z,0.,0.,1.); }' });
const pm = paint({ shine: 1 }), pm2 = paint(), cast = new THREE.Scene(); cast.background = new THREE.Color(1, 1, 1);
const OMB = []; const add = (g, m, sh = true) => { const o = new THREE.Mesh(g, m); o.frustumCulled = false; s.add(o); if (sh) { const c = new THREE.Mesh(g, depM); c.frustumCulled = false; cast.add(c); OMB.push(c); } return o; };
const BA = (a, n) => new THREE.BufferAttribute(a instanceof Float32Array ? a : new Float32Array(a), n);
const geo = (n, C, m, F, lag, ow, bu, ix) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', BA(new Float32Array(n * 3), 3)); g.setAttribute('normal', BA(new Float32Array(n * 3), 3)); g.setAttribute('color', BA(C, 3)); g.setAttribute('mm', BA(m, 1)); g.setAttribute('fill', BA(F, 1)); g.setAttribute('lag', BA(lag, 1)); g.setAttribute('ow', BA(ow, 1)); g.setAttribute('bu', BA(bu, 2)); g.setIndex(ix); return g; };
// ================= SKIN =================
const sa = D.SURF.attr, sp = D.SURF.pts, nS = D.SURF.n; let gK;
{
  const C = [], m = [], F = [], lg = [], ow = [], bu = [];
  for (let i = 0; i < nS; i++) {
    const pt = sa[i * 3], al = sa[i * 3 + 1], v = sa[i * 3 + 2], kd = sp[i * 6], a = Math.abs(v - 0.5) * 2, dor = 1 - a; let c, f = 0; // dor 0 back, 1 belly
    if (pt === 0) { c = dor > 0.68 ? YE.clone().lerp(ORG, 0.3) : RED.clone().lerp(MAG, ss(5, 12, al)).lerp(ORG, 0.45 * ss(0.4, 0.68, dor)); f = dor > 0.68 ? 0 : 1; }
    else if (pt === 1) { c = a < 0.3 ? col(0x3a0418) : RED.clone().lerp(ORG, 0.75 * ss(0.62, 0.95, a) * ss(0.5, 0.9, al)).lerp(YE, 0.8 * ss(0.8, 0.98, a) * ss(0.7, 1.0, al)); }
    else if (pt === 1.25) c = a > 0.62 ? col(0x3a0418) : a < 0.25 ? YE.clone().lerp(ORG, 0.4) : RED.clone();
    else if (pt === 2) { c = RED.clone().lerp(MAG, kd >= 16 ? 0.7 : 0); f = 1; } else if (pt === 3) c = col(0xfffdf2); else c = MAG.clone();
    C.push(c.r, c.g, c.b); m.push(pt === 0 ? al : pt === 2 ? (kd >= 16 ? L * 0.6 : 2.15) - 0.3 * ((kd - 10) % 3) : -sp[i * 6 + 1] - 0.1); F.push(f); lg.push(0); ow.push(pt === 3 ? 0.35 : pt === 4 ? 0.4 : 1); bu.push(pt === 0 ? al : 0, pt === 0 ? dor * 1.4 : 9);
  }
  gK = geo(nS, C, m, F, lg, ow, bu, new THREE.BufferAttribute(D.SURF.index, 1));
}
add(gK, pm); add(gK, inkM, false);
// ================= LINES: ink and locks =================
const SI = 7, look = (l) => { const k = l.part + '/' + l.tone;
  if (l.part === 'occhio' || l.part === 'lingua') return null;
  if (l.tone === 'horn') return [l.part === 'corna' ? 2.6 : 2.1, (q) => YE.clone().lerp(WH, 0.6 * q), 1]; if (l.tone === 'mane') return [2.3, (q) => CY.clone().lerp(VIO, q * 0.95), 1]; if (l.tone === 'whisk') return [2.4, (q) => CY.clone().lerp(BLU, q * 0.7), 1];
  if (l.part === 'fiamma' || k === 'testa/fin') return [2.3, (q) => YE.clone().lerp(ORG, q * 0.8), 1]; if (l.tone === 'tooth') return [1.0, () => INK, 0];
  return [l.part === 'squame' ? 0.8 : l.part === 'squame-testa' ? 0.75 : l.part === 'cipiglio' ? 1.5 : l.tone === 'naris' ? 1.8 : 1.15, () => INK, 0]; };
const TL = D.LINES.map((l) => [l, look(l)]).filter((e) => e[1]), nT = TL.reduce((a, [l]) => a + l.n, 0) * SI, lp = new Float32Array((D.LPT.length / 6) * 3), TM = new Float32Array(nT); let gT;
{
  const C = [], F = [], lg = [], ow = [], bu = [], ix = []; let o = 0;
  for (const [l, [, c, w]] of TL) { for (let i = 0; i < l.n; i++) { const q = i / (l.n - 1), k = c(q), P = (l.start + i) * 6, kd = D.LPT[P], m = kd === 0 ? D.LPT[P + 1] : kd < 3 ? -D.LPT[P + 1] * (l.part === 'criniera' || l.part === 'baffi' ? 0.3 : 1) - 0.1 : l.m; for (let j = 0; j < SI; j++) { TM[o + i * SI + j] = m; C.push(k.r, k.g, k.b); F.push(0); lg.push(w ? 0.2 : 1.1); ow.push(w ? 0.7 : 0); bu.push(0, 9); if (i < l.n - 1) { const a = o + i * SI + j, b = o + i * SI + ((j + 1) % SI); ix.push(a, b, a + SI, b, b + SI, a + SI); } } } o += l.n * SI; }
  gT = geo(nT, C, TM, F, lg, ow, bu, ix);
}
add(gT, pm); add(gT, inkM, false);
// solid crests
const CL = D.LINES.filter((l) => l.part === 'cresta'), nC = CL.reduce((a, l) => a + l.n, 0); let gC;
{ const C = [], m = [], ix = []; let o = 0; for (const l of CL) { for (let i = 0; i < l.n; i++) { const k = YE.clone().lerp(ORG, Math.abs((2 * i) / (l.n - 1) - 1)); C.push(k.r, k.g, k.b); m.push(l.m); } for (let i = 0; i < (l.n - 1) / 2; i++) ix.push(o + i, o + i + 1, o + l.n - 1 - i, o + i + 1, o + l.n - 2 - i, o + l.n - 1 - i); o += l.n; } const z = new Float32Array(nC); gC = geo(nC, C, m, z, z, z, new Float32Array(nC * 2).fill(9), ix); }
add(gC, pm2);
// ================= EYES =================
const pw = { value: 0 }, eyes = [-1, 1].map((d) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 28), new THREE.ShaderMaterial({ uniforms: { pw, sd: { value: d } }, vertexShader: 'varying vec3 vO; void main(){ vO=position; gl_Position=projectionMatrix*viewMatrix*modelMatrix*vec4(position,1.); }',
  fragmentShader: `precision highp float; uniform float pw, sd; varying vec3 vO; ${NOISE} void main(){ vec3 q=normalize(vO); float r=length(q.xy), sl=smoothstep(.11,.15,abs(q.x)/(1.02-min(abs(q.y)*1.1,1.))); float N=sd*q.x, cc=clamp(N*.77,-1.,1.), ey=q.y+.42*N, top=(ey>0.?.60:.82)*pw, e=abs(ey)/(top*sqrt(1.-cc*cc+1e-4)*(1.-.3*abs(cc))+1e-3); vec3 ir=mix(vec3(1.,.92,.06),vec3(1.,.30,.0),smoothstep(.15,.6,ey+ (h13(floor(vO*40.))-.5)*.3)); float hl=smoothstep(.19,.15,length(q.xy-vec2(-.26,.12))); gl_FragColor=vec4(mix(mix(ir*sl*1.1,vec3(1.),hl), mix(vec3(.003), mix(vec3(.62,.004,.02),vec3(.30,.0,.02),h13(floor(vO*46.))*.8)*(.6+.6*q.y+.3*q.z), smoothstep(1.28,1.36,e)), smoothstep(.88,.94,e)),1.); }` })); m.frustumCulled = false; m.matrixAutoUpdate = false; s.add(m); return m; });
// ================= SPRAY CAN =================
const can = new THREE.Group(); can.scale.setScalar(1.35); s.add(can);
{
  const cc = new THREE.Group(); cast.add(cc); can.ombra = cc;
  const part = (g, c) => { const n = g.attributes.position.count, C = new Float32Array(n * 3), one = new Float32Array(n).fill(1); for (let i = 0; i < n; i++) { const k = typeof c === 'function' ? c(g.attributes.position.getY(i)) : c; C.set([k.r, k.g, k.b], i * 3); } g.setAttribute('color', BA(C, 3)); g.setAttribute('mm', BA(new Float32Array(n).fill(99), 1)); g.setAttribute('fill', BA(new Float32Array(n), 1)); g.setAttribute('lag', BA(new Float32Array(n), 1)); g.setAttribute('ow', BA(one, 1)); g.setAttribute('bu', BA(new Float32Array(n * 2).fill(9), 2)); for (const m of [pm, inkM]) { const o = new THREE.Mesh(g, m); o.frustumCulled = false; can.add(o); } cc.add(new THREE.Mesh(g, depM)); };
  const cyl = (r0, r1, h, y, c) => { const g = new THREE.CylinderGeometry(r0, r1, h, 32, 1); g.translate(0, y, 0); part(g, c); };
  cyl(0.24, 0.24, 0.3, -0.98, CY); cyl(0.242, 0.242, 0.34, -0.66, MAG); cyl(0.24, 0.24, 0.16, -0.41, YE); cyl(0.255, 0.255, 0.05, -1.14, col(0xc8ccd4)); cyl(0.255, 0.255, 0.045, -0.32, col(0xc8ccd4)); cyl(0.12, 0.235, 0.14, -0.23, col(0xe6e9ee)); cyl(0.085, 0.1, 0.17, -0.09, WH); { const g = new THREE.CylinderGeometry(0.028, 0.028, 0.09, 12); g.rotateX(PI / 2); g.translate(0, -0.03, -0.1); part(g, INK); }
}
const mist = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), new THREE.MeshBasicMaterial(), 420); mist.frustumCulled = false; for (let i = 0; i < 420; i++) mist.setColorAt(i, RED); s.add(mist);
const canAt = (t) => { const m = front(t), p = M.path(L - Math.max(0, m)), q = M.path(L - Math.max(0, m) + 0.1), a = Math.atan2(q[1] - p[1], q[0] - p[0]), k = Math.max(0, -m), w = Math.sin(t * 27) * (m < 0 ? 0.3 : 0.15); return vec(p[0] + Math.cos(a) * k * 0.62 - Math.sin(a) * w, p[1] + Math.sin(a) * k * 0.62 + Math.cos(a) * w, ZW + 0.95); };
// ================= WALL =================
const GX = 192, GY = 288, WX = 4.6, WY0 = -0.6, WY1 = 9.4;
{
  const n0 = M.pose(0), h = n0.head, P = []; for (let m = L; m > 0; m -= 0.06) { const p = M.path(L - m); P.push([p[0], p[1], m]); } for (let x = 0; x < 1.75; x += 0.06) P.push([h.C[0] + h.T[0] * x, h.C[1] + h.T[1] * x + 0.12, -x]);
  const d = new Float32Array(GX * GY * 4); for (let j = 0; j < GY; j++) for (let i = 0; i < GX; i++) { const x = -WX + ((i + 0.5) / GX) * 2 * WX, y = WY0 + ((j + 0.5) / GY) * (WY1 - WY0); let b = 1e9, bm = 0; for (const p of P) { const e = (x - p[0]) ** 2 + (y - p[1]) ** 2; if (e < b) { b = e; bm = p[2]; } } d.set([Math.sqrt(b), bm, bm < 0 ? 0.52 * Math.sqrt(Math.max(0, 1 - (Math.max(0, -bm - 0.9) / 0.95) ** 2)) : D.R(bm), 1], (j * GX + i) * 4); }
  const T = new THREE.DataTexture(d, GX, GY, THREE.RGBAFormat, THREE.FloatType); T.magFilter = T.minFilter = THREE.LinearFilter; T.needsUpdate = true; U.grid.value = T;
}
{
  const W = 2048, H = Math.round((W * (WY1 - WY0)) / (2 * WX)), c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d'), K = W / (2 * WX), gx = (x) => (x + WX) * K, gy = (y) => H - (y - WY0) * K;
  const cloud = (cx, cy, r, c1, c2) => { const b = Array.from({ length: 11 }, (_, i) => { const a = (i / 11) * PI2; return [cx + Math.cos(a) * r * 1.5, cy + Math.sin(a) * r * 0.8, r * (0.5 + 0.18 * rnd())]; }); for (const [k, f] of [[0.1, '#050507'], [0, c1], [-0.09, c2]]) { g.fillStyle = f; g.beginPath(); for (const [x, y, q] of b) { g.moveTo(gx(x), gy(y)); g.arc(gx(x), gy(y), (q + k) * K, 0, 7); } g.fill(); g.fillRect(gx(cx - r * 1.4), gy(cy + r * 0.7), r * 2.8 * K, r * 1.4 * K); } };
  cloud(-3.3, 0.45, 0.95, '#ffffff', '#5a20e0'); cloud(3.3, 0.5, 1.0, '#ffffff', '#1f3bff'); cloud(-1.1, 0.12, 0.8, '#ffffff', '#1f3bff'); cloud(1.4, 0.1, 0.75, '#ffffff', '#5a20e0');
  const star = (x, y, r, k) => { for (const [e, f] of [[1.35, '#050507'], [1, k]]) { g.fillStyle = f; g.beginPath(); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI2 + 0.2, q = (i % 2 ? 0.3 : 1) * r * e; g.lineTo(gx(x + Math.cos(a) * q), gy(y + Math.sin(a) * q)); } g.fill(); } };
  star(-2.75, 5.3, 0.4, '#ffffff'); star(2.75, 5.5, 0.32, '#ffc400'); star(-2.6, 3.2, 0.22, '#10d8e8'); star(2.9, 2.8, 0.26, '#ff2fa0'); star(1.9, 7.3, 0.26, '#ffffff');
  const T = new THREE.CanvasTexture(c); T.anisotropy = 8; U.art.value = T;
}
const BURST = `float burst(vec2 p, out vec3 c){ vec2 q = p - vec2(.1,3.9); float a = atan(q.y,q.x), r = length(q), w = uT - 3.63; float ray = a*18./6.28318 + .15*sin(r*1.3); float R = w*17. - 1.2*vn(vec3(a*7.,1.,2.)) - 1.6*pow(vn(vec3(a*19.,3.,5.)),3.) ; float in1 = w > 0. ? smoothstep(-.05,.05,R - r - .35*h13(floor(vec3(p*90.,1.)))) : 0.;
  float f = abs(fract(ray)-.5)*2.; c = mix(vec3(.004,.05,.62), vec3(.0,.55,.80), smoothstep(.46,.50,f)); vec2 g = fract(mat2(.8,.6,-.6,.8)*p*4.2)-.5; float dr = .46*smoothstep(1.2,5.5,r); c = mix(c, mix(vec3(.02,.02,.30), vec3(.9,1.,1.), step(.5,f)), smoothstep(dr,dr-.06,length(g))*.9); c = mix(c, vec3(1.,.72,.0), smoothstep(2.5,2.42,r + .3*sin(a*14.))); c = mix(c, vec3(.003), smoothstep(.09,.06,abs(r + .3*sin(a*14.) - 2.5))); c = mix(c, vec3(1.), smoothstep(.9,.0,R-r)*step(0.,R-r)*.8); return in1; }\n`;
const wall = add(new THREE.PlaneGeometry(40, 30), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `precision highp float; varying vec3 vP; uniform vec3 L; uniform float uT, fr; uniform sampler2D grid, art; ${NOISE}${BR}${SHADOW}${REV}${BURST}
  void main(){ vec2 p = vP.xy; float h; vec2 b; vec3 e = brick(p,h,b); float ep = .006; vec3 N = normalize(vec3((h - bh(p+vec2(ep,0.)))*1.1, (h - bh(p+vec2(0.,ep)))*1.1, 1.)); float r = h13(vec3(b,1.)), g = fbm(vec3(p*3.,2.)), f = fbm(vec3(p*24.,5.));
    vec3 br = mix(vec3(.19,.17,.18), vec3(.31,.25,.25), r)*(.7 + .6*f), mo = vec3(.16,.155,.16)*(.8+.4*f), c = mix(mo, br, e.x); c = mix(c, vec3(.36,.37,.39)*(.75+.4*f), .55*smoothstep(.46,.6,g)*(.6+.4*e.x)); float tex = (.66 + .5*f)*(.42+.58*e.x), gr = h13(floor(vec3(p*170.,3.)));
    vec3 bc; float bi = burst(p, bc); c = mix(c, bc*tex, bi*.96);
    vec2 uv = vec2((p.x+${WX.toFixed(2)})/${(2 * WX).toFixed(2)}, (p.y - (${WY0.toFixed(2)}))/${(WY1 - WY0).toFixed(2)}); vec2 wb = (vec2(vn(vec3(p*9.,1.)), vn(vec3(p*9.,8.)))-.5)*.004;
    if (uv.x > 0. && uv.x < 1. && uv.y > 0. && uv.y < 1.) { vec4 q = texture2D(grid, uv + wb); float on = step(0., rev(q.y, -.5, vec3(p,0.))), on2 = step(0., rev(q.y, .9, vec3(p,0.))), d = q.x - q.z;
      c = mix(c, vec3(.02,.46,.66)*tex*1.2, on*smoothstep(1.0,.0,d + (gr-.5)*.5 + (g-.5)*.8)*.85*(1.-bi));
      vec4 aa = texture2D(art, uv + wb*.4); vec3 ac = pow(aa.rgb/max(aa.a,.01), vec3(2.2)); c = mix(c, ac*tex*1.15, smoothstep(.15,.85,aa.a)*.96);
      float n = (vn(vec3(p*7.,3.))-.5)*.03; d += n; float tp = smoothstep(.02,.12,q.z);
      c = mix(c, vec3(.004), on2*smoothstep(.215,.20,d)*tp); c = mix(c, vec3(1.)*tex*1.2, on2*smoothstep(.165,.15,d)*tp); c = mix(c, vec3(.004), on2*smoothstep(.075,.06,d));
      vec3 gh = mix(vec3(1.,.55,.0), vec3(1.,.10,.0), smoothstep(1.,4.,p.y)); gh = mix(gh, vec3(1.,.01,.22), smoothstep(3.8,6.4,p.y)); vec2 hg = vec2(q.y*5.2 + .5*mod(floor(q.x*5.2+.5),2.), q.x*5.2+.5); gh = mix(gh, vec3(.004), smoothstep(.27,.21,length(fract(hg)-.5))*smoothstep(-.02,-.12,d)); gh = mix(gh, vec3(1.), smoothstep(.035,.02,abs(d+.10))*step(.45,vn(vec3(q.y*.9,1.,1.))));
      c = mix(c, gh*tex*1.15, on2*smoothstep(.012,.0,d)); }
    vec3 l = normalize(L - vP), V = normalize(cameraPosition - vP); float S = shad(vP + vec3(0.,0.,.05)), nl = max(dot(N,l),0.), spot = .30 + .70*smoothstep(7.,1.5,length(p - vec2(.1,4.))); spot = mix(spot, 1., bi*.6);
    vec3 o = c*(.17 + 2.15*nl*mix(.12,1.,S)*spot) + pow(max(dot(N,normalize(l+V)),0.),40.)*.06*S*spot; gl_FragColor = vec4(o,1.); }` }), false); wall.position.set(0, 14, ZW);
// drips: they grow from the moment the paint arrives
const DR = []; for (let i = 0; i < 88; i++) { const m = -1.2 + (L * 0.97 + 1.2) * rnd(), p = m < 0 ? vec(...M.path(L)).add(vec(-m * 0.8, 0.1, 0)) : V3(M.path(L - m)), r = m < 0 ? 0.42 : D.R(m); DR.push({ m, x: p.x + (rnd() - 0.5) * 0.5, y: p.y - r - 0.1, l: 0.25 + 1.5 * rnd() ** 2.2, w: 0.012 + 0.016 * rnd(), c: pick([CY, CY, MAG, RED, INK, WH, YE]), t0: 0 }); }
for (const d of DR) { let t = 0; while (t < 1.05 && front(t) > d.m) t += 0.01; d.t0 = t + 0.05 + 0.5 * rnd(); }
const drM = new THREE.InstancedMesh(new THREE.CapsuleGeometry(1, 1, 6, 12), new THREE.MeshPhysicalMaterial({ roughness: 0.25, clearcoat: 1 }), DR.length * 2); drM.frustumCulled = false; DR.forEach((d, i) => { drM.setColorAt(i * 2, d.c); drM.setColorAt(i * 2 + 1, d.c); }); s.add(drM);
// ================= WET ASPHALT =================
const RR = new THREE.WebGLRenderTarget(540, 960, { type: THREE.HalfFloatType }), rcam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 60);
const floor = add(new THREE.PlaneGeometry(60, 40), new THREE.ShaderMaterial({ uniforms: U, vertexShader: 'varying vec3 vP; void main(){ vec4 w = modelMatrix*vec4(position,1.); vP = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
  fragmentShader: `precision highp float; varying vec3 vP; uniform float uT; uniform vec3 L; uniform vec2 uJ; uniform sampler2D tR; uniform mat4 rVP; ${NOISE}${SHADOW}
  void main(){ vec2 p = vP.xz; float f = fbm(vec3(p*30.,1.)), pd = smoothstep(.42,.56,fbm(vec3(p*.75,4.))); vec3 c = vec3(.022,.023,.03)*(.6+.9*f); float w = uT-3.68, d = length(p-vec2(.2,-1.)); float n = fbm(vec3(p*1.5,9.)), sp = smoothstep(.54,.57,n)*(w>0.?smoothstep(0.,.4,w*13.-d):0.); vec3 k = mix(vec3(1.,.02,.30), vec3(.0,.55,.80), step(.5,vn(vec3(p*.8,2.)))); k = mix(k, vec3(1.,.6,.0), step(.66,vn(vec3(p*1.1,7.)))); c = mix(c, k*(.7+.4*f), sp);
    vec4 q = rVP*vec4(vP,1.); vec2 uv = q.xy/q.w*.5+.5; vec3 V = normalize(cameraPosition-vP); vec2 j = (uJ-.5)*mix(vec2(.05,.12), vec2(.006,.02), max(pd,sp*.6))*(.6+.8*vn(vP*6.)) + (vec2(vn(vP*9.),vn(vP*9.+5.))-.5)*.006; vec3 rf = min(texture2D(tR, uv+j).rgb, vec3(2.)); float F = .10 + .85*pow(1.-max(V.y,0.),4.); F *= mix(.22,1.,max(pd,sp*.5));
    float S = shad(vP+vec3(0.,.05,0.)); gl_FragColor = vec4(c*(.35+.95*S) + rf*F*.9, 1.); }` }), false); floor.rotation.x = -PI / 2; floor.position.set(0, 0, 10);
// ================= DROPS =================
const pc = new Map(), pz = (t) => { const k = Math.round(t * 30); if (!pc.has(k)) pc.set(k, M.pose(k / 30)); return pc.get(k); }, PT = [], GR = 6.5, DK = 1.6;
for (let i = 0; i < 1500; i++) { const pw0 = i < 420, m = 0.2 + (L - 0.8) * rnd() ** 0.8, t0 = pw0 ? 1.02 + m * 0.016 + 0.12 * rnd() : 1.2 + 3.5 * rnd() ** 1.3, a = pz(t0 - 1 / 30), b = pz(t0 + 1 / 30), f = pz(t0).fr(m), an = rnd() * PI2, n = V3(f.U).multiplyScalar(Math.cos(an)).addScaledVector(V3(f.B), Math.sin(an)), v = V3(b.fr(m).C).sub(V3(a.fr(m).C)).multiplyScalar(15 * 0.5).addScaledVector(n, 0.6 + 2.2 * rnd()); if (pw0) v.add(vec(0, 1.2 * rnd(), 1.5 + 3.5 * rnd())); const p = V3(f.C).addScaledVector(n, D.R(m)); p.z = Math.max(p.z, ZW + 0.15); PT.push({ t0, p, v, c: pick([RED, RED, MAG, CY, YE, INK, WH]), z: 0.012 + 0.05 * rnd() ** 3 }); }
{ const b = pz(3.7), hp = V3(D.headPoint(b, 0.95, -0.14, 0)), T = V3(b.head.T), Uu = V3(b.head.U), B = V3(b.head.B); for (let i = 0; i < 640; i++) { const a = rnd() * PI2, q = rnd() ** 0.6; PT.push({ t0: 3.62 + 0.45 * rnd() ** 1.4, p: hp, v: T.clone().multiplyScalar(3 + 8.5 * rnd()).addScaledVector(Uu, Math.cos(a) * q * 5.5 + 2).addScaledVector(B, Math.sin(a) * q * 5.5), c: pick([CY, CY, YE, MAG, MAG, BLU]), z: 0.016 + 0.06 * rnd() ** 2.2 }); } }
const posAt = (o, e, v) => { const d = (1 - Math.exp(-DK * e)) / DK; return v.copy(o.p).addScaledVector(o.v, d).setY(o.p.y + o.v.y * d - 0.5 * GR * e * e); };
for (const o of PT) { const v = vec(); let e = 0; while (e < 4 && posAt(o, e, v).y > 0.01) e += 0.02; o.tl = e; }
const PM = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 2), new THREE.MeshPhysicalMaterial({ roughness: 0.18, clearcoat: 1 }), PT.length); PM.frustumCulled = false; PT.forEach((o, i) => PM.setColorAt(i, o.c)); s.add(PM);
const dl = new THREE.DirectionalLight(0xffffff, 3); dl.position.set(-3, 5, 4); s.add(dl, new THREE.HemisphereLight(0xffffff, 0x556688, 1.7));
// ================= SPLASHES ON THE LENS =================
const LS = [[-0.9, 0.98, 0.2, 3.84, 0], [0.86, 0.72, 0.15, 3.9, 1], [-1.02, 0.2, 0.13, 3.95, 2], [0.98, 1.45, 0.2, 3.88, 3], [-0.35, 1.62, 0.13, 3.98, 1], [1.02, -0.35, 0.16, 4.0, 0], [-0.95, -1.05, 0.17, 3.92, 3], [0.7, -1.5, 0.15, 4.02, 2], [0.42, 1.66, 0.05, 4.05, 0], [-0.62, -1.62, 0.09, 4.04, 1], [-0.72, 0.62, 0.05, 3.9, 0], [0.68, 0.42, 0.045, 3.94, 1]];
const lens = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { uT: U.uT, b: { value: LS.map((l) => new THREE.Vector4(l[0], l[1], l[2], l[3])) }, k: { value: LS.map((l) => [col(0x10d8e8), col(0xff2fa0), col(0xffc400), col(0x2f5bff)][l[4]]) } }, vertexShader: 'varying vec2 vU; void main(){ vU = position.xy*vec2(1.,1.7778); gl_Position = vec4(position.xy,0.,1.); }',
  fragmentShader: `precision highp float; varying vec2 vU; uniform float uT; uniform vec4 b[12]; uniform vec3 k[12]; ${NOISE} float fld(vec2 p, out vec3 c){ float F = 0., best = 0.; c = vec3(0.); for (int i=0;i<12;i++){ float e = uT - b[i].w; if (e < 0.) continue; vec2 d = p - b[i].xy; float a = atan(d.y,d.x), fi = float(i), r = b[i].z*.72*(1.-exp(-e*26.))*(1. + (.42*sin(a*3.+fi*2.)*sin(a*2.-fi)+.22*sin(a*5.+fi*4.))*.5); float f = r*r/dot(d,d);
    for (int j=0;j<3;j++){ float fj = float(j), x = (h13(vec3(fi,fj,1.))-.5)*b[i].z*1.3, len = b[i].z*(1.+3.*h13(vec3(fi,fj,2.)))*(1.-exp(-max(e-.08,0.)*1.7)), rr = b[i].z*(.10+.07*h13(vec3(fi,fj,4.))); float y = clamp(d.y, -len-b[i].z*.6, 0.); vec2 q = d - vec2(x,y); float rt = rr*(1.+.7*smoothstep(-len*.5,-len-b[i].z*.6,y)); f += rt*rt/dot(q,q)*step(.02,e)*.9; }
    if (f > best) { best = f; c = k[i]; } F += f; } return F; }
  void main(){ vec3 c, c2; float f = fld(vU, c); if (f < .9) discard; float e = .006, fx = fld(vU+vec2(e,0.),c2), fy = fld(vU+vec2(0.,e),c2); float H = min(1.-1./f, .55); vec3 n = normalize(vec3((H - min(1.-1./fx,.55))*.35/e*.25, (H - min(1.-1./fy,.55))*.35/e*.25, 1.)); float sp = pow(max(dot(n, normalize(vec3(-.5,.75,.75))),0.), 34.); vec3 o = c*(.62+.4*n.y+.1*n.z)*mix(.55,1.,smoothstep(1.,1.5,f)) + sp*1.3; gl_FragColor = vec4(o, smoothstep(.92,1.04,f)*.97); }` })), lsS = new THREE.Scene(), lsC = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); lens.frustumCulled = false; lsS.add(lens);
// ================= POSE =================
const X = new THREE.Matrix4(), q1 = new THREE.Quaternion(), q2 = new THREE.Quaternion(), v = vec(), w = vec(), sc = vec(), UP = vec(0, 1, 0), HID = new THREE.Matrix4().makeScale(0, 0, 0); let focus = 8, kk = 0;
function pose(t) {
  const po = M.pose(t); po.fr = ((f) => (m) => { const r = f(m); r.I = 1; return r; })(po.fr); po.head.I = 1; po.legs.forEach((l) => (l.I = 1)); U.uT.value = t; U.fr.value = front(t); OMB.forEach((o) => (o.visible = t > 1.0));
  { const p = gK.attributes.position.array, m = gK.attributes.mm.array; D.evalPoints(sp, po, p); gK.attributes.position.needsUpdate = true; gK.computeVertexNormals(); for (let i = 0; i < nS; i++) p[i * 3 + 2] = relief(p[i * 3 + 2], m[i], t); }
  D.evalPoints(D.LPT, po, lp); D.smoothLines(lp);
  { const p = gT.attributes.position.array, nn = gT.attributes.normal.array; let o = 0;
    for (const [l, [k, , sf]] of TL) { let nx = 0.3, ny = 0.9, nz = 0.31; const rel = t < 2.7; for (let i = 0; i < l.n; i++) { const c = (l.start + i) * 3, a = (l.start + Math.max(0, i - 1)) * 3, b = (l.start + Math.min(l.n - 1, i + 1)) * 3; let tx = lp[b] - lp[a], ty = lp[b + 1] - lp[a + 1], tz = lp[b + 2] - lp[a + 2], q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q; let d = nx * tx + ny * ty + nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); if (q < 0.02) { nx = ty; ny = -tx; nz = 0.1; d = nz * tz; nx -= d * tx; ny -= d * ty; nz -= d * tz; q = Math.hypot(nx, ny, nz); } nx /= q; ny /= q; nz /= q;
      const bx = ty * nz - tz * ny, by = tz * nx - tx * nz, bz = tx * ny - ty * nx, f = i / (l.n - 1), r = l.r * k * (D.TAPER[l.part] ? 1 - 0.85 * f ** 1.6 : sf ? 1 : 0.35 + 0.65 * Math.sin(PI * Math.min(0.92, Math.max(0.08, f)))), m = TM[o / 3];
      for (let j = 0; j < SI; j++, o += 3) { const h = (j / SI) * PI2, cc = Math.cos(h), sn = Math.sin(h), A1 = nx * cc + bx * sn, B1 = ny * cc + by * sn, C1 = nz * cc + bz * sn; nn[o] = A1; nn[o + 1] = B1; nn[o + 2] = C1; p[o] = lp[c] + A1 * r; p[o + 1] = lp[c + 1] + B1 * r; const z = lp[c + 2] + C1 * r; p[o + 2] = rel ? relief(z, m, t) : z; } } }
    gT.attributes.position.needsUpdate = gT.attributes.normal.needsUpdate = true; }
  { const p = gC.attributes.position.array, m = gC.attributes.mm.array; let o = 0; for (const l of CL) for (let i = 0; i < l.n; i++, o++) { const c = (l.start + i) * 3; p[o * 3] = lp[c]; p[o * 3 + 1] = lp[c + 1]; p[o * 3 + 2] = relief(lp[c + 2], m[o], t) - 0.004; } gC.attributes.position.needsUpdate = true; gC.computeVertexNormals(); }
  pw.value = (t < 1.02 ? 0.75 : 1 - 0.85 * Math.exp(-(((t - 1.08) / 0.035) ** 2))) * (1 - 0.22 * ss(3.2, 3.5, t) + 0.3 * ss(3.58, 3.66, t));
  const eg = ss(0.95, 0.99, t), kz = mix(0.12, 1, infl(-0.6, t));
  D.EYES.forEach((e, i) => { const V = M.V, c = D.headPoint(po, ...e), sg = Math.sign(e[2]), n0 = V.norm([0.7, 0.16, 0.7 * sg]), h = po.head, n = V.norm([0, 1, 2].map((j) => h.T[j] * n0[0] + h.U[j] * n0[1] + h.B[j] * n0[2])), x = V.norm(V.cross(h.U, n)), y = V.cross(n, x), r = 0.135 * D.HS * eg; eyes[i].visible = eg > 0; eyes[i].matrix.set(x[0] * r * 1.25, y[0] * r * 0.95, n[0] * r * 0.62, c[0], x[1] * r * 1.25, y[1] * r * 0.95, n[1] * r * 0.62, c[1], x[2] * r * 1.25 * kz, y[2] * r * 0.95 * kz, n[2] * r * 0.62 * kz, relief(c[2], -0.6, t) + (kz < 0.9 ? 0.03 : 0), 0, 0, 0, 1); eyes[i].matrixWorldNeedsUpdate = true; });
  // spray can: paints, then gets thrown away and bounces
  const TF = 0.99; let spray = t < TF;
  if (spray) { const p = canAt(t), a = canAt(t - 0.02), b = canAt(t + 0.02); can.position.copy(p); can.rotation.set(-0.12, 0, Math.max(-0.7, Math.min(0.7, -(b.x - a.x) * 1.1))); }
  else { const e = t - TF, p = canAt(TF), vx = 3.2, vy = 3.4, g = 11, y0 = p.y, fl = (vy + Math.sqrt(vy * vy + 2 * g * (y0 - 0.3))) / g; let y, x = p.x + vx * e, z = p.z + 4.6 * e; if (e < fl) y = y0 + vy * e - 0.5 * g * e * e; else { const e2 = e - fl, v2 = 4.2, f2 = (2 * v2) / g; y = 0.3 + (e2 < f2 ? v2 * e2 - 0.5 * g * e2 * e2 : 0); } can.position.set(x, y, z); can.rotation.set(-e * 9, e * 4, -e * 7); can.visible = e < 2.2; }
  if (t < TF) can.visible = true; can.ombra.scale.copy(can.scale); can.ombra.position.copy(can.position); can.ombra.rotation.copy(can.rotation); can.ombra.visible = can.visible;
  mist.visible = spray; if (spray) { const p = can.position; let sd = (Math.round(t * 3000) * 7919) % 100003; const h = () => (sd = (sd * 48271 + 11) % 2147483647) / 2147483647, c = front(t) < 0 ? RED : pick([RED, MAG]); for (let i = 0; i < 420; i++) { const q = h() ** 0.8, a = h() * PI2, r = Math.sqrt(h()) * (0.02 + 0.42 * q), z = (0.004 + 0.014 * h() ** 2) * (0.6 + q); mist.setMatrixAt(i, X.compose(v.set(p.x + Math.cos(a) * r, p.y - 0.03 + Math.sin(a) * r, p.z - 0.15 - q * 0.75), q1.identity(), sc.set(z, z, z))); } mist.instanceMatrix.needsUpdate = true; }
  DR.forEach((d, i) => { const e = t - d.t0; if (e < 0) { drM.setMatrixAt(i * 2, HID); return drM.setMatrixAt(i * 2 + 1, HID); } const l = d.l * (1 - Math.exp(-1.5 * e)), k = ss(0, 0.1, e); drM.setMatrixAt(i * 2, X.compose(v.set(d.x, d.y - l / 2, ZW + 0.02), q1.identity(), sc.set(d.w * k, l / 3 + 0.01, 0.018))); drM.setMatrixAt(i * 2 + 1, X.compose(v.set(d.x, d.y - l, ZW + 0.025), q1, sc.set(d.w * 1.7 * k, d.w * 1.5 * k, 0.03))); }); drM.instanceMatrix.needsUpdate = true;
  PT.forEach((o, i) => { const e = t - o.t0; if (e < 0) return PM.setMatrixAt(i, HID); const z = o.z * ss(0, 0.05, e); if (e >= o.tl) { posAt(o, o.tl, v).setY(0.006); if (v.z < ZW + 0.1) return PM.setMatrixAt(i, HID); const k = 1 + 1.4 * ss(0, 0.08, e - o.tl); return PM.setMatrixAt(i, X.compose(v, q1.identity(), sc.set(o.z * k, o.z * 0.18, o.z * k))); } posAt(o, e, v); if (v.z < ZW + 0.05) v.z = ZW + 0.05; w.copy(o.v).multiplyScalar(Math.exp(-DK * e)); w.y -= GR * e; const sp2 = 1 + Math.min(2, w.length() * 0.14); q1.setFromUnitVectors(UP, w.normalize()); PM.setMatrixAt(i, X.compose(v, q1, sc.set(z / Math.sqrt(sp2), z * sp2, z / Math.sqrt(sp2)))); }); PM.instanceMatrix.needsUpdate = true;
  const c = M.orbit(t); cam.up.set(Math.sin(c.roll), Math.cos(c.roll), 0); cam.position.set(...c.pos); cam.position.y += 0.35 * (1 - ss(3.9, 4.8, t)); cam.fov = c.fov; const lk = 0.9 * (1 - ss(0.4, 1.3, t)); cam.lookAt(c.look[0], c.look[1] + lk, c.look[2]); cam.updateMatrixWorld(true);
  focus = Math.max(1.3, -V3(M.V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).z); if (t < 1.2) focus = mix(12, focus, ss(0.9, 1.2, t));
  mid.copy(V3(po.fr(4).C).lerp(V3(po.head.C), 0.4));
}
const mid = vec(), lk2 = vec(), shRT = new THREE.WebGLRenderTarget(2048, 2048, { type: THREE.FloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), scam = new THREE.PerspectiveCamera(58, 1, 2, 30); U.sh.value = shRT.texture;
function draw(target, i, N, h) {
  U.L.value.copy(mid).add(v.set(-4.6 + h[2] * 0.8, 6.0 + h[3] * 0.8, 8.2)); scam.position.copy(U.L.value); scam.lookAt(mid); scam.updateMatrixWorld(true); U.shM.value.multiplyMatrices(scam.projectionMatrix, scam.matrixWorldInverse); R.setRenderTarget(shRT); R.render(cast, scam);
  cam.getWorldDirection(lk2); rcam.position.set(cam.position.x, -cam.position.y, cam.position.z); rcam.up.copy(cam.up); rcam.fov = cam.fov + 6; rcam.updateProjectionMatrix(); rcam.lookAt(cam.position.x + lk2.x, -cam.position.y - lk2.y, cam.position.z + lk2.z); rcam.updateMatrixWorld(true); U.rVP.value.copy(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse); U.uJ.value.set(h[1], h[2]);
  floor.visible = false; U.tR.value = null; R.setRenderTarget(RR); R.render(s, rcam); floor.visible = true; U.tR.value = RR.texture; R.setRenderTarget(target); R.render(s, cam);
  if (U.uT.value > 3.8) { R.autoClear = false; R.render(lsS, lsC); R.autoClear = true; }
}
console.log('skin', nS, 'lines', nT, 'drops', PT.length);
window.renderFrame = async (F, q = 1) => {
  const t = M.sceneTime(F), rk = M.pace(F); if (M.SLOW) { M.film.F = F; M.film.t = t; }
  const N = Math.max(6, Math.round(56 * q)), sh = rk * mix(1 / 58, 1 / 200, ss(4.6, 4.92, t)), K = Math.min(N, Math.max(5, Math.min(14, Math.round(Math.abs(M.speed(t)) * rk * 1.1 + (t > 4.3 ? 5 : 0) + (t > 3.52 && t < 3.95 ? 14 : 0) + (t < 1.4 ? 4 : 0))))); let last = -1;
  await A.frame(t, { seed: F, camera: cam, scene: s, N, aperture: 0.03, focus: () => focus, draw, jitter: (i) => { const k = Math.floor((i * K) / N); if (k !== last) { pose(t + ((k + 0.5) / K - 0.5) * sh); last = k; } }, grade: { bloom: 0.04, vig: 0.3, sat: 1.06, contrast: 1.08, mode: 0, exposure: 0.98, grain: 0.025 } });
};
window.ready = Promise.resolve();
