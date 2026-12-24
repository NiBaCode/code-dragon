// The alley: boxes and cylinders with procedural materials. No lettering: the signs are abstract shapes.
import * as THREE from 'three';
import { COMMON } from '/lib/light.js';
import { path, L, ZS } from '/dragon/flight.js';
import { spline } from '/dragon/anatomy.js';
let sd = 5;
const rnd = () => {
    sd = (sd + 0x6d2b79f5) | 0;
    let t = Math.imul(sd ^ (sd >>> 15), 1 | sd);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  },
  rr = (a, b) => a + (b - a) * rnd();
const P = [],
  N = [],
  M = [],
  I = [];
const addGeo = (g, m, mat) => {
  g.applyMatrix4(m);
  const p = g.attributes.position,
    n = g.attributes.normal,
    o = P.length / 3,
    id = rnd();
  for (let i = 0; i < p.count; i++) {
    P.push(p.getX(i), p.getY(i), p.getZ(i));
    N.push(n.getX(i), n.getY(i), n.getZ(i));
    M.push(mat, id);
  }
  const ix = g.index.array;
  for (const k of ix) I.push(k + o);
};
const box = (x, y, z, w, h, d, mat, rz = 0, rx = 0) =>
  addGeo(
    new THREE.BoxGeometry(w, h, d),
    new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, 0, rz))),
    mat,
  );
const cyl = (a, b, r, mat, seg = 8) => {
  const A = new THREE.Vector3(...a),
    B = new THREE.Vector3(...b),
    d = B.clone().sub(A),
    l = d.length();
  addGeo(
    new THREE.CylinderGeometry(r, r, l, seg),
    new THREE.Matrix4().compose(
      A.add(B).multiplyScalar(0.5),
      new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()),
      new THREE.Vector3(1, 1, 1),
    ),
    mat,
  );
};
// materials: 0 brick 1 concrete 2 painted metal 3 shutter 4 steel 5 glass 6 rubber 7 tiles 8 awning 9 lit window
const WX = 3.35;
for (const s of [-1, 1]) {
  let z = 9;
  while (z > -36) {
    const w = rr(3.6, 5.2),
      off = rr(0, 0.35),
      mat = [0, 1, 7, 0, 1][Math.floor(rnd() * 5)],
      zc = z - w / 2,
      fx = s * (WX + off),
      out = -s;
    box(s * (WX + off + 1), 9, zc, 2, 18, w, mat);
    box(fx + out * 0.06, 3.12, zc, 0.24, 0.22, w, 1);
    box(fx + out * 0.05, 6.4, zc, 0.18, 0.14, w, 1);
    box(fx + out * 0.05, 9.6, zc, 0.18, 0.14, w, 1);
    // ground floor
    if (rnd() < 0.75) {
      box(fx + out * 0.02, 1.35, zc, 0.1, 2.7, w * 0.62, 3);
      for (const e of [-1, 1]) box(fx + out * 0.08, 1.4, zc + e * w * 0.33, 0.2, 2.8, 0.14, 2);
      box(fx + out * 0.16, 2.78, zc, 0.36, 0.3, w * 0.66, 2);
      if (rnd() < 0.7) {
        box(fx + out * 0.55, 2.62, zc, 1.05, 0.035, w * 0.7, 8, s * 0.32);
        for (let k = -3; k <= 3; k++) box(fx + out * 1.04, 2.36, zc + (k * w * 0.68) / 7, 0.03, 0.2, w * 0.09, 8);
      }
    } else {
      box(fx + out * 0.02, 1.15, zc, 0.12, 2.3, 1.1, 2);
      box(fx + out * 0.05, 1.9, zc - 1.2, 0.1, 0.9, 0.9, 5);
      box(fx + out * 0.2, 0.09, zc, 0.6, 0.18, 1.5, 1);
    }
    box(fx + out * 0.12, 0.07, zc, 0.5, 0.14, w, 1);
    // windows and air conditioners
    for (const y of [4.75, 7.95, 11.1])
      for (const e of [-1, 1]) {
        const zz = zc + e * w * 0.24,
          lit = rnd() < 0.2;
        if (rnd() < 0.12) continue;
        box(fx + out * 0.03, y, zz, 0.08, 1.35, 1.05, lit ? 9 : 5);
        for (const f of [-1, 1]) {
          box(fx + out * 0.07, y, zz + f * 0.56, 0.16, 1.5, 0.08, 2);
          box(fx + out * 0.07, y + f * 0.71, zz, 0.18, 0.08, 1.2, 2);
        }
        box(fx + out * 0.08, y, zz, 0.06, 1.35, 0.045, 2);
        box(fx + out * 0.08, y + 0.2, zz, 0.06, 0.045, 1.05, 2);
        if (rnd() < 0.4)
          for (let b = -4; b <= 4; b++)
            cyl([fx + out * 0.24, y - 0.7, zz + b * 0.13], [fx + out * 0.24, y + 0.7, zz + b * 0.13], 0.011, 4, 5);
        if (rnd() < 0.62) {
          const yy = y - 1.08,
            xx = fx + out * 0.34;
          box(xx, yy, zz, 0.46, 0.58, 0.86, 2);
          cyl([xx + out * 0.22, yy, zz + 0.1], [xx + out * 0.245, yy, zz + 0.1], 0.23, 6, 20);
          for (let q = 0; q < 6; q++)
            cyl(
              [xx + out * 0.25, yy - 0.22 + q * 0.088, zz - 0.13],
              [xx + out * 0.25, yy - 0.22 + q * 0.088, zz + 0.33],
              0.007,
              4,
              4,
            );
          box(xx, yy - 0.32, zz, 0.5, 0.05, 0.7, 4);
          cyl([xx, yy - 0.2, zz - 0.45], [fx, yy - 0.75, zz - 0.5], 0.025, 6, 6);
        }
      }
    // pipes and cables along the wall
    for (let q = 0; q < 2 + rnd() * 2; q++) {
      const zz = zc + rr(-0.48, 0.48) * w,
        r = rr(0.035, 0.085),
        x = fx + out * (r + 0.09);
      cyl([x, 0, zz], [x, 17, zz], r, rnd() < 0.5 ? 4 : 2, 10);
      for (let y = 0.7; y < 15; y += 1.9) cyl([x, y, zz], [x, y + 0.07, zz], r * 1.35, 4, 10);
    }
    const yc = rr(3.4, 3.8);
    cyl([fx + out * 0.16, yc, z], [fx + out * 0.16, yc + rr(-0.1, 0.1), z - w], 0.022, 6, 6);
    cyl([fx + out * 0.13, yc + 0.12, z], [fx + out * 0.13, yc + 0.1, z - w], 0.016, 6, 6);
    box(fx + out * 0.14, rr(3.5, 4), zc + rr(-1, 1), 0.2, 0.42, 0.3, 2);
    // objects on the ground
    if (rnd() < 0.8) {
      const zz = zc + rr(-0.35, 0.35) * w,
        n = 1 + Math.floor(rnd() * 3);
      for (let q = 0; q < n; q++)
        box(fx + out * rr(0.45, 0.6), 0.2 + q * 0.36, zz + rr(-0.06, 0.06), 0.55, 0.34, 0.46, rnd() < 0.5 ? 8 : 2);
      if (rnd() < 0.6) cyl([fx + out * 0.55, 0, zz + 0.75], [fx + out * 0.55, 0.95, zz + 0.75], 0.17, 4, 16);
    }
    z -= w;
  }
}
box(0, 9, -37, 12, 22, 1, 1);
for (let i = 0; i < 26; i++) box(rr(-3, 3), rr(3, 15), -36.45, 0.8, 1.1, 0.1, rnd() < 0.4 ? 9 : 5);
for (let i = 0; i < 17; i++) {
  const z0 = rr(1, -26),
    y0 = z0 > -7 ? rr(10.5, 13) : rr(7.5, 12.5),
    y1 = y0 + rr(-1, 1),
    sag = rr(0.3, 1),
    z1 = z0 + rr(-1.6, 1.6);
  let p;
  for (let k = 0; k <= 14; k++) {
    const f = k / 14,
      q = [-3.4 + 6.8 * f, y0 + (y1 - y0) * f - sag * 4 * f * (1 - f), z0 + (z1 - z0) * f];
    if (p) cyl(p, q, 0.013 + 0.008 * (i % 3), 6, 5);
    p = q;
  }
}
// frame of the dragon sign
const FZ = ZS - 0.42;
for (let x = -2.45; x <= 2.46; x += 0.98)
  box(x, 4.5, FZ, Math.abs(x) > 2.4 ? 0.1 : 0.045, 8.2, Math.abs(x) > 2.4 ? 0.1 : 0.045, 4);
for (let y = 0.45; y <= 8.7; y += 1.36) box(0, y, FZ - 0.04, y < 1 || y > 8.4 ? 5 : 6.8, 0.06, 0.06, 4);
for (const s of [-1, 1])
  for (const y of [1.81, 4.53, 7.25]) {
    box(s * 2.9, y, FZ, 1.1, 0.1, 0.12, 4);
    cyl([s * 2.45, y, FZ], [s * 3.4, y + 1.1, FZ - 0.6], 0.022, 4, 6);
  }
export const BRACK = [];
for (let u = 0.3; u < L; u += 0.55) {
  const p = path(u);
  cyl([p[0], p[1], FZ], [p[0], p[1], ZS - 0.1], 0.016, 4, 6);
  cyl([p[0], p[1], ZS - 0.16], [p[0], p[1], ZS - 0.1], 0.034, 6, 8);
  BRACK.push([p[0], p[1], ZS - 0.1, u]);
}
box(-2.1, 0.8, FZ + 0.1, 0.42, 0.5, 0.22, 2);
box(2.1, 8.1, FZ + 0.1, 0.36, 0.42, 0.22, 2);
for (let i = 0; i < 9; i++) {
  const a = BRACK[(i * 3 + 1) % BRACK.length],
    b = BRACK[(i * 3 + 4) % BRACK.length];
  let p;
  for (let k = 0; k <= 10; k++) {
    const f = k / 10,
      q = [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f - 0.9 * f * (1 - f), FZ + 0.08];
    if (p) cyl(p, q, 0.008, 6, 4);
    p = q;
  }
}
// ---- smaller signs: static tube lines ----
export const SIGNS = [],
  SLINES = []; // SLINES: {tone, r, pts, sign}
const circ = (r, a0 = 0, a1 = 360, n = 30) =>
  Array.from({ length: n }, (_, i) => {
    const a = ((a0 + ((a1 - a0) * i) / (n - 1)) * Math.PI) / 180;
    return [Math.cos(a) * r, Math.sin(a) * r];
  });
const SH = [
  () => [
    ['teal', circ(0.36, 20, 370)],
    ['teal', circ(0.25, 200, 545)],
    ['warm', circ(0.12, 0, 330)],
  ],
  () =>
    [0, 1, 2, 3].map((k) => [
      k % 2 ? 'warm' : 'teal',
      spline(
        Array.from({ length: 7 }, (_, i) => [-0.36 + i * 0.12, -0.45 + k * 0.3 + (i % 2 ? 0.07 : -0.07)]),
        30,
      ),
    ]),
  () => [
    [
      'gold',
      [
        [0.1, 0.62],
        [-0.22, 0.05],
        [0.02, 0.05],
        [-0.12, -0.62],
        [0.26, 0.12],
        [0.03, 0.12],
        [0.2, 0.62],
      ].flatMap((p, i, a) => (i ? [[(p[0] + a[i - 1][0]) / 2, (p[1] + a[i - 1][1]) / 2], p] : [p])),
    ],
  ],
  () => [
    [
      'warm',
      spline(
        [
          [-0.36, -0.05],
          [-0.3, -0.3],
          [-0.1, -0.42],
          [0.1, -0.42],
          [0.3, -0.3],
          [0.36, -0.05],
        ],
        24,
      ),
    ],
    [
      'warm',
      [
        [-0.38, -0.02],
        [0, -0.02],
        [0.38, -0.02],
      ],
    ],
    [
      'teal',
      spline(
        [
          [-0.14, 0.08],
          [-0.2, 0.2],
          [-0.08, 0.32],
          [-0.14, 0.46],
        ],
        16,
      ),
    ],
    [
      'teal',
      spline(
        [
          [0.08, 0.08],
          [0.02, 0.2],
          [0.14, 0.32],
          [0.08, 0.5],
        ],
        16,
      ),
    ],
  ],
  () =>
    [0.4, 0.26, 0.13].map((r, i) => [
      i % 2 ? 'warm' : 'pink',
      [
        [0, r * 1.4],
        [r, 0],
        [0, -r * 1.4],
        [-r, 0],
        [-0.02, r * 1.36],
      ].flatMap((p, i, a) => (i ? [[(p[0] + a[i - 1][0]) / 2, (p[1] + a[i - 1][1]) / 2], p] : [p])),
    ]),
  () =>
    [-0.24, 0, 0.24].map((x, i) => [
      i === 1 ? 'teal' : 'gold',
      [
        [x, -0.6],
        [x, 0],
        [x, 0.6 - 0.15 * i],
      ],
    ]),
];
const mini = (x, y, z, k, sc, tone2) => {
  const id = SIGNS.length,
    sh = SH[k](),
    s = Math.sign(x);
  SIGNS.push({ p: [x, y, z + 0.35], tone: tone2 || sh[0][0], id });
  box(x, y, z - 0.07, 0.98 * sc, 1.45 * sc, 0.12, 2);
  box(x, y + 0.75 * sc, z - 0.07, 1.04 * sc, 0.07, 0.2, 4);
  box(x, y - 0.75 * sc, z - 0.07, 1.04 * sc, 0.07, 0.2, 4);
  for (const e of [-0.45, 0.45]) box(x + s * 0.7, y + e * sc, z - 0.07, 0.9, 0.05, 0.05, 4);
  for (const [tone, pts] of sh)
    SLINES.push({ tone, r: 0.02 * Math.sqrt(sc), sign: id, pts: pts.map((p) => [x + p[0] * sc, y + p[1] * sc, z + 0.05]) });
};
mini(-2.55, 3.6, -1.6, 0, 1);
mini(2.6, 4.7, -2.6, 1, 1.05);
mini(2.55, 2.75, 1.2, 3, 0.8);
mini(-2.75, 6.9, -2.6, 2, 1.1);
mini(2.75, 6.9, -3.4, 4, 1.1);
mini(-2.7, 5.4, 1.4, 5, 0.9);
mini(-2.75, 3.2, -11, 5, 1.3);
mini(2.75, 5.2, -13, 5, 1.5);
mini(-2.75, 7.5, -17, 5, 1.6);
// scroll clouds on the dragon frame (they stay when it leaves)
{
  const id = SIGNS.length;
  SIGNS.push({ p: [0, 5, ZS + 0.4], tone: 'teal', id, frame: 1 });
  const cl = (x, y, k, f) => {
    for (const [o, m] of [
      [0, 1],
      [0.13, 0.72],
    ])
      SLINES.push({
        tone: 'teal',
        r: 0.018,
        sign: id,
        pts: spline(
          [
            [-0.75, -0.12],
            [-0.35, -0.2 + o],
            [0.1, -0.12],
            [0.33, 0.1],
            [0.18, 0.32],
            [-0.06, 0.24],
            [0.0, 0.06],
            [0.12, 0.12],
          ].map((p) => [x + p[0] * k * f * m, y + p[1] * k * m + o * 0.3, ZS - 0.02]),
          30,
        ),
      });
  };
  cl(1.35, 6.25, 0.9, 1);
  cl(-1.45, 4.25, 0.95, -1);
  cl(1.5, 2.25, 0.95, 1);
  for (let k = 0; k < 3; k++)
    SLINES.push({
      tone: k === 1 ? 'warm' : 'teal',
      r: 0.018,
      sign: id,
      pts: spline(
        Array.from({ length: 11 }, (_, i) => [-2.1 + i * 0.42, 0.3 + k * 0.14 + (i % 2 ? 0.07 : -0.05), ZS - 0.1]),
        60,
      ),
    });
}
// ---- geometry and materials ----
export function world(U) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('aM', new THREE.Float32BufferAttribute(M, 2));
  g.setIndex(new THREE.BufferAttribute(new Uint32Array(I), 1));
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: U,
    vertexShader: `in vec2 aM; out vec3 vP, vN; flat out vec2 vM; void main(){ vP=position; vN=normal; vM=aM; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader:
      COMMON +
      /* glsl */ `in vec3 vP, vN; flat in vec2 vM; out vec4 o; int mt;
    float H(vec2 q){ if(mt==0){ vec2 b=q/vec2(.24,.08); b.x+=.5*mod(floor(b.y),2.); vec2 f=fract(b), e=smoothstep(vec2(0.),vec2(.07,.17),f)*smoothstep(vec2(0.),vec2(.07,.17),1.-f); return e.x*e.y*(.8+.35*h21(floor(b)))+.25*vn(q*46.); }
      if(mt==7){ vec2 f=fract(q/.15); vec2 e=smoothstep(vec2(0.),vec2(.05),f)*smoothstep(vec2(0.),vec2(.05),1.-f); return e.x*e.y+.12*h21(floor(q/.15)); }
      if(mt==3) return .9*pow(.5+.5*sin(q.y*62.8),.6)+.1*vn(q*20.);
      if(mt==8) return .35*sin(q.x*30.)*.5+.2*vn(q*30.);
      if(mt==2||mt==4) return .35*fbm(q*22.)+.1*vn(q*70.);
      if(mt==5||mt==9) return .05*vn(q*3.); if(mt==6) return .1*vn(q*30.); return .6*fbm(q*7.)+.25*vn(q*40.); }
    void main(){ mt=int(vM.x+.5); vec3 n=normalize(vN), v=normalize(cameraPosition-vP), an=abs(n), tx, ty; vec2 q; if(an.x>.6){ q=vP.zy; tx=vec3(0,0,1); ty=vec3(0,1,0);} else if(an.z>.6){ q=vP.xy; tx=vec3(1,0,0); ty=vec3(0,1,0);} else { q=vP.xz; tx=vec3(1,0,0); ty=vec3(0,0,1);}
      float e=.004, h=H(q), bk=mt==0?.012:mt==3?.016:mt==7?.007:.006; float far=clamp(1.-distance(cameraPosition,vP)/26.,.15,1.); vec2 g=(vec2(H(q+vec2(e,0.)),H(q+vec2(0.,e)))-h)/e*bk*far; n=normalize(n-tx*g.x-ty*g.y);
      float id=vM.y, dirt=fbm(q*1.7+id*30.), drip=smoothstep(.45,.75,fbm(vec2(q.x*7.,q.y*.45)+id*9.)); vec3 al=vec3(.1); float ro=.5, f0=.04; vec3 em=vec3(0.);
      if(mt==0) al=mix(vec3(.13,.07,.05),vec3(.2,.13,.1),h)*(.5+dirt); else if(mt==1) al=vec3(.17,.165,.155)*(.45+dirt); else if(mt==2){ al=mix(vec3(.10,.13,.13),vec3(.2,.19,.17),step(.55,id))*(.5+.8*dirt); ro=.36; f0=.1; } else if(mt==3){ al=vec3(.13,.14,.14)*(.5+.8*dirt); ro=.33; f0=.22; } else if(mt==4){ al=mix(vec3(.07,.07,.07),vec3(.17,.08,.04),smoothstep(.45,.65,dirt)); ro=.34; f0=.25; } else if(mt==5){ al=vec3(.012); ro=.09; f0=.07; } else if(mt==6){ al=vec3(.02); ro=.4; } else if(mt==7){ al=vec3(.2,.22,.2)*(.55+.6*dirt)*(.85+.3*h21(floor(q/.15))); ro=.2; f0=.06; } else if(mt==8){ al=mix(vec3(.18,.05,.03),vec3(.05,.13,.12),step(.5,id))*(.5+dirt); ro=.5; } else { al=vec3(.01); ro=.12; float bl=.45+.55*smoothstep(.2,.6,fract(q.y*13.)); em=vec3(1.,.47,.16)*.11*bl*(.35+.9*vn(q*2.5+id*20.)); }
      if(mt!=5&&mt!=9) ro=mix(ro,.17,drip*.75); al*=mix(1.,.7,drip); float ao=.55+.45*smoothstep(0.,1.1,vP.y); ao*=mix(.75,1.,smoothstep(0.,.35,abs(abs(vP.x)-3.35)));
      vec3 c=shade(vP,n,v,al*1.5,ro,f0,0.)*ao+al*vec3(.06,.13,.15)*(.5+.5*n.y+.3)+em; o=vec4(fogged(c,vP),1.); }`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  return me;
}
export function ground(U) {
  const g = new THREE.PlaneGeometry(9, 60, 1, 1);
  g.rotateX(-Math.PI / 2);
  g.translate(0, 0, -20);
  const m = new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: U,
    vertexShader: `out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader:
      COMMON +
      /* glsl */ `in vec3 vP; out vec4 o; uniform sampler2D tR; uniform mat4 rVP; uniform float uRain, uRainV; uniform vec4 uRing; uniform vec2 uJ;
    float asph(vec2 q){ return vn(q*95.)*.55+vn(q*43.)*.6+.7*fbm(q*5.); }
    float slab(vec2 q){ float g=smoothstep(.045,.015,abs(abs(q.x)-1.25)); return g; }
    vec2 rip(vec2 q){ vec2 s=vec2(0.); for(int L=0;L<3;L++){ vec2 c=q*(3.2+float(L)*1.3)+float(L)*7.3, i=floor(c), f=fract(c); vec2 r=h22(i+float(L)*31.); float per=.55+r.x*.6, ph=uRain/per+r.y*9., k=floor(ph), a=fract(ph); vec2 r2=h22(i+k*7.7+float(L)*3.); vec2 d=f-(.3+.4*r2); float l=length(d), w=a*.42, e=(l-w)*34.; s+=d/(l+1e-3)*sin(e)*exp(-e*e*.12)*(1.-a)*(1.-a); } return s; }
    void main(){ vec2 q=vP.xz; vec3 v=normalize(cameraPosition-vP); float dist=distance(cameraPosition,vP), e=.006; float h=asph(q), fa=1./(1.+dist*.12);
      float lvl=fbm(q*vec2(.62,.42)+3.7)+.10*fbm(q*3.)-.09*smoothstep(1.2,.2,abs(q.x+.2))-.13*smoothstep(-1.,2.5,q.y); float pud=smoothstep(.62,.52,lvl);
      vec2 gr=(vec2(asph(q+vec2(e,0.)),asph(q+vec2(0.,e)))-h)/e*.005*fa; vec2 rp=rip(q)*.055*fa*uRainV; rp+=.004*vec2(vn(q*5.+uT)-.5,vn(q*5.-uT+9.)-.5);
      vec2 rd=q-uRing.xy; float rl=length(rd), er=(rl-uRing.z)*2.6; vec2 ring=rd/(rl+.01)*sin(er*3.)*exp(-er*er*.35)*uRing.w;
      vec2 g=mix(gr,rp,pud)+ring*mix(.5,1.,pud); float sl=slab(q); vec3 n=normalize(vec3(-g.x,1.,-g.y));
      // reflection: random roughness per pass, averaged by all the passes
      vec2 u=fract(uJ+vec2(h21(gl_FragCoord.xy),h21(gl_FragCoord.yx+31.7))); float ro=mix(.085,.008,pud); float rr=ro*sqrt(-log(max(1.-u.x,1e-3))); vec3 nr=normalize(n+vec3(cos(u.y*6.2832),0.,sin(u.y*6.2832))*rr);
      vec3 R=reflect(-v,nr); R.y=abs(R.y)+.01; vec4 c4=rVP*vec4(vP+R*5.5,1.); vec2 uv=c4.xy/c4.w*.5+.5; vec3 ref=min(texture(tR,clamp(uv,.002,.998)).rgb,vec3(14.));
      float F=.03+.97*pow(1.-max(dot(nr,v),0.),4.4); vec3 al=mix(vec3(.045,.047,.05)*(.55+.7*h),vec3(.012,.014,.015),pud)*(1.-.6*sl);
      vec3 c=shade(vP,n,v,al*.7,mix(.42,.2,pud),.03,0.)*(1.-.55*pud)+ref*F*mix(1.5,1.5,pud); o=vec4(fogged(c,vP),1.); }`,
  });
  const me = new THREE.Mesh(g, m);
  me.frustumCulled = false;
  return me;
}
