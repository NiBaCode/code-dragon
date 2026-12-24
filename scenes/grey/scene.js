// Test bench: same flight and anatomy with a plain grey material (t >= 10: fixed views of the head to check the modelling)
import * as THREE from 'three';
import { makeAccum } from 'accum';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
const A = makeAccum(document.getElementById('c')),
  s = new THREE.Scene(),
  cam = new THREE.PerspectiveCamera(50, 9 / 16, 0.05, 100);
s.background = new THREE.Color(0.05, 0.055, 0.06);
s.add(new THREE.HemisphereLight(0xffffff, 0x334455, 1.6));
const k = new THREE.DirectionalLight(0xffffff, 3);
k.position.set(3, 6, 6);
s.add(k);
const g = new THREE.BufferGeometry(),
  pos = new Float32Array(D.SURF.n * 3);
g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
g.setIndex(new THREE.BufferAttribute(D.SURF.index, 1));
const mesh = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x777777, roughness: 0.6, side: 2 }));
mesh.frustumCulled = false;
s.add(mesh);
const col = {
  scale: 0xff4422,
  belly: 0xffaa33,
  fin: 0xffcc44,
  mane: 0x22ddbb,
  whisk: 0x22ddbb,
  naris: 0xffcc44,
  horn: 0xffe0a0,
  eye: 0xffffff,
  tooth: 0xffffff,
  tongue: 0xff5588,
};
const lp = new Float32Array((D.LPT.length / 6) * 3),
  li = [],
  lc = new Float32Array(lp.length),
  c = new THREE.Color();
for (const l of D.LINES) {
  c.set(col[l.tone]);
  for (let i = 0; i < l.n; i++) {
    c.toArray(lc, (l.start + i) * 3);
    if (i) li.push(l.start + i - 1, l.start + i);
  }
}
const lg = new THREE.BufferGeometry();
lg.setAttribute('position', new THREE.BufferAttribute(lp, 3));
lg.setAttribute('color', new THREE.BufferAttribute(lc, 3));
lg.setIndex(li);
const lm = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ vertexColors: true }));
lm.frustumCulled = false;
s.add(lm);
const fl = new THREE.GridHelper(40, 40, 0x445566, 0x223344);
s.add(fl);
function update(t) {
  let view = 0;
  if (t >= 10) {
    view = Math.floor(t - 9);
    t = 2.0 + (t % 1);
  }
  const po = M.pose(t);
  D.evalPoints(D.SURF.pts, po, pos);
  g.attributes.position.needsUpdate = true;
  g.computeVertexNormals();
  D.evalPoints(D.LPT, po, lp);
  D.smoothLines(lp);
  lg.attributes.position.needsUpdate = true;
  if (view) {
    const h = po.head,
      a = [0, [0.6, 0.25, 4.2], [4.6, 0.3, 0.2], [3, 1, 3]][view],
      c0 = new THREE.Vector3(...h.C).addScaledVector(new THREE.Vector3(...h.T), view === 1 ? 0.6 : 0.4),
      v = (p, k) => c0.addScaledVector(new THREE.Vector3(...p), k),
      look = c0.clone();
    v(h.T, a[0]);
    v(h.U, a[1]);
    v(h.B, a[2]);
    cam.position.copy(c0);
    cam.up.set(...h.U);
    cam.fov = 50;
    cam.lookAt(look);
  } else {
    const q = M.camera(t);
    cam.up.set(Math.sin(q.roll), Math.cos(q.roll), 0);
    cam.position.set(...q.pos);
    cam.fov = q.fov;
    cam.lookAt(...q.look);
  }
}
window.renderFrame = (t, q = 1) =>
  A.frame(t, { scene: s, camera: cam, N: Math.max(4, (24 * q) | 0), shutter: 1 / 60, update, grade: { bloom: 0.02 } });
window.ready = Promise.resolve();
console.log(
  'L',
  M.L.toFixed(2),
  'path',
  M.PATHLEN.toFixed(1),
  'lines',
  D.LINES.length,
  'points',
  D.LPT.length / 6,
  'exit',
  M.EXIT()
    .map((x) => x.toFixed(1))
    .join(' '),
);
