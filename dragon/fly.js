// ENDLESS FLIGHT: the dragon flies sideways forever at the same spot of the frame; the world scrolls (dragon and camera move together along x).
// Same exports as flight.js (pose, camera, speed...): a scene switches to this flight by changing one import. Pure function of t: two worlds at the same t share the same pose, so you can cut between them.
// run: v speed of the world, P seconds per wave (the pose loops every P), W how deep the wave is, dist and fov the camera.
export * from './flight.js';
import { V, ss, mix, key, SN, MS, L } from './flight.js';
export const run = { v: 4.2, P: 1.5, S: 7.0, W: 1.72, t0: 0, x0: 0, y: 2.6, z: 0, dist: 10.4, fov: 50, side: 1.6 };
const W2 = Math.PI * 2;
export const runX = (t) => run.x0 + run.v * (t - run.t0);
export const speed = () => 7;
export const adv = (t) => t * 7;
export function camera(t) {
  const x = runX(t), h = 0.05 * Math.sin((t / run.P) * W2);
  return { pos: [x + run.side, run.y - 0.9, run.z + run.dist], look: [x - 0.25, run.y - 0.15 + h, run.z], roll: 0.012 * Math.sin((t / run.P) * Math.PI), fov: run.fov, focus: null };
}
export function pose(t) {
  const X0 = runX(t), ph = (t / run.P) * W2, C = [], TT = [], UU = [], BB = [];
  // the body is a wave travelling to the tail: angle th(m), then integrated backwards from the neck
  let x = 0, y = 0, sy = 0, sw = 0;
  for (let i = 0; i < SN; i++) {
    const m = i * MS, th = run.W * (0.3 + 0.7 * ss(0, 3.6, m)) * Math.sin(ph - (m / run.S) * W2);
    const z = 0.62 * ss(0.6, 4, m) * Math.sin(ph * 1 - (m / run.S) * W2 * 0.5 + 0.6);
    C.push([x, y, z]);
    x -= Math.cos(th) * MS; y -= Math.sin(th) * MS;
    if (m < L) { sy += y; sw++; }
  }
  const my = sy / sw;
  for (let i = 0; i < SN; i++) C[i] = [X0 + 0.4 + C[i][0], run.y + C[i][1] - my, run.z + C[i][2]];
  for (let i = 0; i < SN; i++) {
    const q = V.norm(V.add(C[Math.max(0, i - 1)], C[Math.min(SN - 1, i + 1)], -1));
    // the back stays on the same side of the curve, with a little roll to camera
    let U = [-q[1], q[0], 0.18 * Math.sin(ph - i * MS * 0.5)];
    U = V.norm(V.add(U, q, -V.dot(U, q)));
    TT.push(q); UU.push(U); BB.push(V.cross(q, U));
  }
  const fr = (m) => {
    const k = Math.min(SN - 1.001, Math.max(0, m / MS)), i = Math.floor(k), f = k - i;
    return { C: V.mix(C[i], C[i + 1], f), T: V.mix(TT[i], TT[i + 1], f), U: V.mix(UU[i], UU[i + 1], f), B: V.mix(BB[i], BB[i + 1], f), I: 1 };
  };
  // head: points forward and a little to the viewer, nods off the beat
  const f0 = fr(0), nod = 0.1 * Math.sin(ph - 0.9);
  let X = V.norm(V.mix(f0.T, V.norm([1, 0.02, 0.8]), 0.72));
  let Y = V.norm(V.add(V.mix(f0.U, [0, 1, 0], 0.75), X, -V.dot(V.mix(f0.U, [0, 1, 0], 0.75), X)));
  { const c = Math.cos(nod), s = Math.sin(nod), X2 = V.add(X.map((v) => v * c), Y, s), Y2 = V.add(Y.map((v) => v * c), X, -s); X = X2; Y = Y2; }
  const head = { C: f0.C, T: X, U: Y, B: V.cross(X, Y), I: 1 };
  const jaw = 0.3 + 0.16 * Math.sin(ph + 0.6);
  // legs: gallop in the air, one push per wave; the back pair is out of phase
  const legs = [];
  for (let i = 0; i < 4; i++) {
    const side = i % 2 ? 1 : -1, back = i > 1, f = fr(back ? L * 0.6 : 2.15), a = ph - (back ? 2.6 : 0) - (side > 0 ? 0.55 : 0);
    const reach = 0.5 + 0.5 * Math.sin(a), sw2 = Math.cos(a) * 0.25;
    const dir = (p, q) => { const v = V.mix(p, q, reach); return V.norm(V.add(V.add(f.T.map((n) => n * (v[0] + sw2)), f.U, v[1]), f.B, v[2] * side)); };
    const d1 = dir([-0.75, -0.6, 0.55], [0.7, -0.45, 0.6]), d2 = dir([-0.2, -0.95, 0.2], [0.95, -0.15, 0.25]), d3 = dir([0.1, -0.9, 0.15], [0.9, 0.2, 0.05]);
    const p0 = V.add(V.add(f.C, f.U, -0.18), f.B, side * 0.22), p1 = V.add(p0, d1, 0.78), p2 = V.add(p1, d2, 0.74);
    const mk = (C, X) => { let r = V.add(f.U, X, -V.dot(f.U, X)); if (Math.hypot(...r) < 0.2) r = V.add(f.T, X, -V.dot(f.T, X)); const Y = V.norm(r); return { C, T: X, U: Y, B: V.cross(X, Y), I: 1 }; };
    legs.push(mk(p0, d1), mk(p1, d2), mk(p2, d3));
  }
  return { t, u: L + t * 7, fr, head, jaw, legs, C, wind: 1 };
}
