// Shared by all worlds: turns the pose of the dragon into solid geometry (skin, tubes, crests, teeth, eyes).
import * as THREE from 'three';
import * as D from '/dragon/anatomy.js';
export const TONES = ['scale', 'belly', 'fin', 'mane', 'whisk', 'naris', 'horn', 'eye', 'tooth', 'tongue'];
export const seeded = (s) => () => {
  s = (s + 0x6d2b79f5) | 0;
  let t = Math.imul(s ^ (s >>> 15), 1 | s);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export function points(po) {
  const lp = new Float32Array((D.LPT.length / 6) * 3);
  D.evalPoints(D.LPT, po, lp);
  D.smoothLines(lp);
  return lp;
}
export const linePts = (lp, l) =>
  Array.from({ length: l.n }, (_, i) => new THREE.Vector3().fromArray(lp, (l.start + i) * 3));
const geo = (pos, idx, col, uv) => {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  if (col) g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(col), 3));
  if (uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
};
export function skin(po, colour) {
  const pos = new Float32Array(D.SURF.n * 3);
  D.evalPoints(D.SURF.pts, po, pos);
  const col = [],
    uv = [],
    a = D.SURF.attr;
  for (let i = 0; i < D.SURF.n; i++) {
    const c = colour(a[i * 3], a[i * 3 + 1], a[i * 3 + 2], i);
    col.push(c.r, c.g, c.b);
    uv.push(a[i * 3 + 1], a[i * 3 + 2]);
  }
  const g = geo(pos, Array.from(D.SURF.index), col, uv);
  g.setAttribute('part', new THREE.BufferAttribute(Float32Array.from({ length: D.SURF.n }, (_, i) => a[i * 3]), 1));
  return g;
}
export function tubes(lp, pick, colour, rs = 1, sides = 7) {
  const pos = [],
    idx = [],
    col = [],
    uv = [];
  for (const l of D.LINES) {
    const k = pick(l);
    if (!k) continue;
    const p = linePts(lp, l),
      o = pos.length / 3,
      n = p.length;
    let N = new THREE.Vector3(0.3, 0.9, 0.31);
    for (let i = 0; i < n; i++) {
      const T = p[Math.min(n - 1, i + 1)].clone().sub(p[Math.max(0, i - 1)]);
      if (T.lengthSq() < 1e-12) T.set(0, 0, 1);
      T.normalize();
      N.addScaledVector(T, -N.dot(T));
      if (N.lengthSq() < 1e-4) N.set(T.y, -T.x, 0.1).addScaledVector(T, -N.dot(T));
      N.normalize();
      const B = T.clone().cross(N),
        q = i / (n - 1),
        tp = D.TAPER[l.part] ? 1 - 0.85 * q ** 1.6 : 1,
        r = l.r * rs * k * tp,
        c = colour(l, q);
      for (let j = 0; j < sides; j++) {
        const a = (j / sides) * Math.PI * 2;
        const v = p[i].clone().addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
        pos.push(v.x, v.y, v.z);
        col.push(c.r, c.g, c.b);
        uv.push(q, j / sides);
        if (i < n - 1) {
          const A = o + i * sides + j,
            A2 = o + i * sides + ((j + 1) % sides);
          idx.push(A, A2, A + sides, A2, A2 + sides, A + sides);
        }
      }
    }
  }
  return geo(pos, idx, col, uv);
}
// solid crests: the closed line becomes a blade
export function fins(lp, colour, parts = ['cresta', 'fiamma']) {
  const pos = [],
    idx = [],
    col = [];
  for (const l of D.LINES) {
    if (!parts.includes(l.part) || l.part === 'fiamma') continue;
    const p = linePts(lp, l),
      o = pos.length / 3,
      n = p.length;
    p.forEach((v, i) => {
      pos.push(v.x, v.y, v.z);
      const c = colour(l, 1 - Math.abs((2 * i) / (n - 1) - 1));
      col.push(c.r, c.g, c.b);
    });
    for (let i = 0; i < (n - 1) / 2; i++) idx.push(o + i, o + i + 1, o + n - 1 - i, o + i + 1, o + n - 2 - i, o + n - 1 - i);
  }
  return geo(pos, idx, col);
}
// teeth: every tip of the zigzag becomes a pyramid
export function teeth(lp, po) {
  const pos = [],
    idx = [];
  for (const l of D.LINES) {
    if (l.part !== 'denti' || l.r > 0.0095 * 0.9) continue;
    const p = linePts(lp, l);
    const hc = new THREE.Vector3(...po.head.C).addScaledVector(new THREE.Vector3(...po.head.T), 0.9);
    for (let i = 1; i < p.length - 1; i += 2) {
      const o = pos.length / 3,
        mid = p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.5),
        inn = hc.clone().sub(mid).normalize().multiplyScalar(0.07).add(mid),
        out = mid.clone().multiplyScalar(2).sub(inn).lerp(mid, 0.5);
      for (const v of [p[i - 1], out, p[i + 1], inn, p[i]]) pos.push(v.x, v.y, v.z);
      idx.push(o, o + 1, o + 4, o + 1, o + 2, o + 4, o + 2, o + 3, o + 4, o + 3, o, o + 4);
    }
  }
  const g = geo(pos, idx).toNonIndexed();
  g.computeVertexNormals();
  return g;
}
export function eyes(po, r = 0.13) {
  return D.EYES.map((e) => {
    const p = D.headPoint(po, ...e, false);
    return { p: new THREE.Vector3(p[0], p[1], p[2]), r };
  });
}
export const lookCam = (cam, pos, look, fov, roll = 0) => {
  cam.up.set(Math.sin(roll), Math.cos(roll), 0);
  cam.position.set(...pos);
  cam.fov = fov;
  cam.lookAt(...look);
};
export const NOISE = `
float h13(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx+31.32); return fract((p.x+p.y)*p.z); }
float vn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(mix(h13(i),h13(i+vec3(1,0,0)),f.x),mix(h13(i+vec3(0,1,0)),h13(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(h13(i+vec3(0,0,1)),h13(i+vec3(1,0,1)),f.x),mix(h13(i+vec3(0,1,1)),h13(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float s = 0., a = .5; for (int i=0;i<5;i++){ s += a*vn(p); p = p*2.03+7.1; a *= .5; } return s; }
`;
// eyelid: a cap that cuts the eye from above, lower near the nose (angry look)
export function lid(po, e, i, f, r, cut = 0.2) {
  const s = i ? 1 : -1,
    U = new THREE.Vector3(...po.head.U),
    B = new THREE.Vector3(...po.head.B),
    ax = U.addScaledVector(B, -s * 0.62).addScaledVector(f, 0.12).normalize(),
    g = new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.acos(cut));
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), ax));
  g.translate(e.p.x, e.p.y, e.p.z);
  return g;
}
export const isJaw = (i) => D.SURF.pts[i * 6] === 2;
