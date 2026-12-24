// SUBJECT: turns a logo file (SVG, PNG, JPG, WebP) or a word into clean outlines the scenes can bend into tubes or extrude.
// The file is drawn once on a hidden canvas, split by flat colour, and traced with sub-pixel accuracy: nothing is redrawn by hand.
//   const s = await loadSubject({ src: 'logo.svg' })          // or { text: 'HELLO', font: '700 Arial' } or { text, fontFile: 'MyFont.ttf' }
//   s.groups = [{ color: '#ff003c', loops(inset) }]            // closed loops in source pixels, y down; outer loops and holes
//   const p = fit(s, { x: 540, y: 430, width: 620 }, camera)   // p.point([x, y]) -> [X, Y] on the plane z = 0, p.k = world units per source pixel
//   const l = await loadLines('sign.svg')                      // single-stroke SVG: every path becomes one open tube
import { SVGLoader } from 'three/addons/loaders/SVGLoader.js';
const SIZE = 1400, PAD = 48;
export const rgb = (h) => { const n = parseInt(h.replace('#', ''), 16); return [n >> 16, (n >> 8) & 255, n & 255]; };
export const linear = (h) => rgb(h).map((c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; });
const hex = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

async function image(src) {
  const r = await fetch(src);
  if (!r.ok) throw Error('logo file not found: ' + src);
  let blob = await r.blob();
  const svg = /\.svg$/i.test(src);
  if (svg) {
    const d = new DOMParser().parseFromString(await blob.text(), 'image/svg+xml').documentElement;
    if (d.nodeName !== 'svg') throw Error('this SVG does not parse: ' + src);
    const vb = (d.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    const w = vb[2] || parseFloat(d.getAttribute('width')) || 1000, h = vb[3] || parseFloat(d.getAttribute('height')) || 1000, k = 2000 / Math.max(w, h);
    if (!vb[2]) d.setAttribute('viewBox', `0 0 ${w} ${h}`);
    d.setAttribute('width', w * k); d.setAttribute('height', h * k);
    blob = new Blob([new XMLSerializer().serializeToString(d)], { type: 'image/svg+xml' });
  }
  const im = new Image();
  im.src = URL.createObjectURL(blob);
  await im.decode();
  if (!svg && Math.max(im.naturalWidth, im.naturalHeight) < 500) console.log('WARNING: the logo is only', im.naturalWidth, 'x', im.naturalHeight, 'px. Edges will be soft: use an SVG or a larger PNG.');
  return im;
}
const surface = (w, h) => { const c = document.createElement('canvas'); c.width = Math.ceil(w); c.height = Math.ceil(h); return c.getContext('2d', { willReadFrequently: true }); };

async function draw(o) {
  if (o.src) {
    const im = await image(o.src), k = SIZE / Math.max(im.naturalWidth, im.naturalHeight), g = surface(im.naturalWidth * k + PAD * 2, im.naturalHeight * k + PAD * 2);
    g.imageSmoothingQuality = 'high';
    g.drawImage(im, PAD, PAD, im.naturalWidth * k, im.naturalHeight * k);
    return { g, blur: Math.max(1, k), box: [PAD, PAD, im.naturalWidth * k, im.naturalHeight * k] };
  }
  if (!o.text) throw Error('give the subject a src (file) or a text');
  let [, weight, family] = (o.font || '700 Arial').match(/^(\d+)?\s*(.*)$/);
  if (o.fontFile) { const f = new FontFace('subject-font', `url(${o.fontFile})`, { weight: '100 900' }); await f.load(); document.fonts.add(f); family = 'subject-font'; }
  const css = `${weight || 700} 300px "${family.replace(/"/g, '')}"`, lines = o.text.split('\n');
  let g = surface(10, 10); g.font = css; g.letterSpacing = (o.spacing || 0) * 300 + 'px';
  const w = Math.max(...lines.map((l) => g.measureText(l).width)), lh = 300 * (o.leading || 1), h = 300 * 1.5 + lh * (lines.length - 1), k = Math.min(3, SIZE / w);
  g = surface(w * k + PAD * 4, h * k + PAD * 2);
  g.scale(k, k); g.font = css; g.letterSpacing = (o.spacing || 0) * 300 + 'px'; g.textAlign = o.align || 'center'; g.fillStyle = o.color || '#ffffff';
  const x = (PAD * 2) / k + (g.textAlign === 'center' ? w / 2 : 0);
  lines.forEach((l, i) => g.fillText(l, x, PAD / k + 320 + i * lh));
  return { g, blur: 1, box: null };
}

// exact distance to the edge in pixels, negative inside (Felzenszwalb transform with grey-level start)
function distance(f, W, H) {
  const INF = 1e12, N = Math.max(W, H), d = new Float64Array(N), v = new Int32Array(N), z = new Float64Array(N + 1), s = new Float64Array(N);
  const run = (a, off, step, n) => {
    for (let i = 0; i < n; i++) s[i] = a[off + i * step];
    let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF;
    for (let q = 1; q < n; q++) {
      let r;
      do { const p = v[k]; r = (s[q] - s[p] + q * q - p * p) / (q - p) / 2; } while (r <= z[k] && --k > -1);
      k++; v[k] = q; z[k] = r; z[k + 1] = INF;
    }
    k = 0;
    for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; const p = v[k]; d[q] = (q - p) * (q - p) + s[p]; }
    for (let i = 0; i < n; i++) a[off + i * step] = d[i];
  };
  const out = new Float64Array(W * H), inn = new Float64Array(W * H);
  for (let i = 0; i < f.length; i++) { const a = f[i]; if (a >= 0.999) { out[i] = 0; inn[i] = INF; } else if (a <= 0.001) { out[i] = INF; inn[i] = 0; } else { const e = 0.5 - a; out[i] = e > 0 ? e * e : 0; inn[i] = e < 0 ? e * e : 0; } }
  for (const a of [out, inn]) { for (let x = 0; x < W; x++) run(a, x, W, H); for (let y = 0; y < H; y++) run(a, y * W, 1, W); }
  const r = new Float32Array(W * H);
  for (let i = 0; i < r.length; i++) r[i] = Math.sqrt(out[i]) - Math.sqrt(inn[i]);
  return r;
}
// marching squares: closed loops where the distance field crosses `level`
function contours(sd, W, H, level) {
  const next = new Map(), pt = new Map();
  const cross = (x0, y0, x1, y1) => { const a = sd[y0 * W + x0] - level, b = sd[y1 * W + x1] - level, k = a / (a - b); return [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k]; };
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const i = y * W + x, n = (sd[i] < level) + (sd[i + 1] < level) + (sd[i + W] < level) + (sd[i + W + 1] < level);
    if (n === 0 || n === 4) continue;
    const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], s = c.map(([a, b]) => sd[b * W + a] < level);
    const id = [2 * i, 2 * (i + 1) + 1, 2 * (i + W), 2 * i + 1];
    for (let k = 0; k < 4; k++) if (s[k] && !s[(k + 1) % 4]) {
      let j = (k + 1) % 4;
      while (!(!s[j] && s[(j + 1) % 4])) j = (j + 1) % 4;
      next.set(id[k], id[j]);
      pt.set(id[k], cross(...c[k], ...c[(k + 1) % 4]));
    }
  }
  const loops = [];
  while (next.size) {
    const start = next.keys().next().value, l = [];
    let e = start;
    while (next.has(e)) { l.push(pt.get(e)); const n = next.get(e); next.delete(e); e = n; }
    if (e === start && l.length > 8) loops.push(l);
  }
  return loops;
}
export const area = (l) => l.reduce((s, p, i) => { const q = l[(i + 1) % l.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;
export const inside = (p, l) => { let c = false; for (let i = 0, j = l.length - 1; i < l.length; j = i++) if (l[i][1] > p[1] !== l[j][1] > p[1] && p[0] < ((l[j][0] - l[i][0]) * (p[1] - l[i][1])) / (l[j][1] - l[i][1]) + l[i][0]) c = !c; return c; };
// drops the points that do not bend the line (keeps real corners)
export function simplify(l, eps = 0.5) {
  const keep = new Uint8Array(l.length), go = (a, b) => {
    const A = l[a], B = l[b % l.length], dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy); let m = 0, k = -1;
    for (let i = a + 1; i < b; i++) { const p = l[i], e = L > 1e-6 ? Math.abs((p[0] - A[0]) * dy - (p[1] - A[1]) * dx) / L : Math.hypot(p[0] - A[0], p[1] - A[1]); if (e > m) { m = e; k = i; } }
    if (m > eps) { keep[k] = 1; go(a, k); go(k, b); }
  };
  let far = 0, m = 0;
  l.forEach((p, i) => { const e = Math.hypot(p[0] - l[0][0], p[1] - l[0][1]); if (e > m) { m = e; far = i; } });
  keep[0] = keep[far] = 1; go(0, far); go(far, l.length);
  return l.filter((_, i) => keep[i]);
}
// tracing leaves two points a hair apart on a sharp corner: puts the single corner back where the two sides meet
export function sharpen(l, near = 3) {
  const o = l.map((p) => p.slice());
  for (let i = 0; i < o.length && o.length > 3; i++) {
    const n = o.length, a = o[(i + n - 1) % n], b = o[i], j = (i + 1) % n, c = o[j], d = o[(i + 2) % n];
    if (Math.hypot(c[0] - b[0], c[1] - b[1]) > near) continue;
    const ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - d[0], vy = c[1] - d[1], det = ux * vy - uy * vx, m = [(b[0] + c[0]) / 2, (b[1] + c[1]) / 2];
    const k = Math.abs(det) > 1e-9 ? ((d[0] - a[0]) * vy - (d[1] - a[1]) * vx) / det : 0, x = [a[0] + ux * k, a[1] + uy * k];
    o[i] = Math.abs(det) > 0.02 * Math.hypot(ux, uy) * Math.hypot(vx, vy) && Math.hypot(x[0] - m[0], x[1] - m[1]) < near ? x : m;
    o.splice(j, 1); i--;
  }
  return o;
}
// even spacing, then rounds the corners a little: `soft` in the same units as the points
export function bend(l, step, soft, closed = true) {
  const n0 = l.length, seg = closed ? n0 : n0 - 1, cum = [0];
  for (let i = 0; i < seg; i++) { const a = l[i], b = l[(i + 1) % n0]; cum.push(cum[i] + Math.hypot(b[0] - a[0], b[1] - a[1])); }
  const n = Math.max(8, Math.round(cum[seg] / step)), o = [];
  let k = 0;
  for (let i = 0; i < (closed ? n : n + 1); i++) { const u = (i / n) * cum[seg]; while (k < seg - 1 && cum[k + 1] < u) k++; const f = (u - cum[k]) / (cum[k + 1] - cum[k] || 1), a = l[k], b = l[(k + 1) % n0]; o.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]); }
  for (let r = 0; r < Math.round((soft / step) ** 2 * 2); r++) { const c = o.map((p) => p.slice()), m = o.length; for (let i = closed ? 0 : 1; i < (closed ? m : m - 1); i++) { const a = c[(i + m - 1) % m], b = c[(i + 1) % m]; o[i] = [(a[0] + b[0] + 2 * c[i][0]) / 4, (a[1] + b[1] + 2 * c[i][1]) / 4]; } }
  return o;
}

/* o: src | text (+ font, fontFile, spacing, leading, align, color), single: '#hex' ignores the colours of the file (gradients, photos of a logo),
   colors: { '#from': '#to' } swaps a colour (e.g. black letters that must read on a dark wall) */
export async function loadSubject(o) {
  const { g, blur, box } = await draw(o), W = g.canvas.width, H = g.canvas.height, px = g.getImageData(0, 0, W, H).data, n = W * H;
  const at = (x, y) => { const i = (Math.round(y) * W + Math.round(x)) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; };
  let bg = null;
  if (box) { const m = 6, c = [at(box[0] + m, box[1] + m), at(box[0] + box[2] - m, box[1] + m), at(box[0] + m, box[1] + box[3] - m), at(box[0] + box[2] - m, box[1] + box[3] - m)]; if (c.every((p) => p[3] > 250 && dist(p, c[0]) < 24)) bg = c[0].slice(0, 3); }
  // flat colours: the frequent ones, merged when close
  const hist = new Map();
  let solid = 0;
  for (let i = 0; i < n; i++) { if (px[i * 4 + 3] < 250) continue; solid++; const k = ((px[i * 4] >> 3) << 10) | ((px[i * 4 + 1] >> 3) << 5) | (px[i * 4 + 2] >> 3); const h = hist.get(k) || [0, 0, 0, 0]; h[0]++; for (let e = 0; e < 3; e++) h[e + 1] += px[i * 4 + e]; hist.set(k, h); }
  let cl = bg ? [bg] : [];
  const cand = [...hist.values()].sort((a, b) => b[0] - a[0]).filter((h) => h[0] > Math.max(120, solid * (bg ? 0.0008 : 0.003))).map((h) => [h[1] / h[0], h[2] / h[0], h[3] / h[0]]);
  if (!o.single) for (const c of cand) if (cl.length < 10 && cl.every((q) => dist(q, c) > 48)) cl.push(c);
  const groups = [], add = (f, color) => {
    const sd = distance(f, W, H), min = 30 * blur;
    const memo = {};
    if (!contours(sd, W, H, 0).some((l) => Math.abs(area(l)) > min)) return;
    groups.push({ color, sd, W, H, at: (x, y) => sd[Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))], loops: (inset = 0) => (memo[inset] ??= contours(sd, W, H, -inset).filter((l) => Math.abs(area(l)) > min)) });
  };
  if (o.single) {
    const f = new Float32Array(n);
    for (let i = 0; i < n; i++) f[i] = (px[i * 4 + 3] / 255) * (bg ? Math.min(1, dist([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], bg) / 90) : 1);
    add(f, o.single);
  } else for (let k = bg ? 1 : 0; k < cl.length; k++) {
    const f = new Float32Array(n), pure = new Float32Array(n);
    for (let i = 0; i < n; i++) if (px[i * 4 + 3] > 128 && dist([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], cl[k]) < 30) pure[i] = 1;
    const near = distance(pure, W, H); // blends between two other colours can look like this one: only count pixels next to a pure one
    for (let i = 0; i < n; i++) {
      if (near[i] > blur * 1.5 + 1.5) continue;
      const c = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]], a = px[i * 4 + 3] / 255, d = dist(c, cl[k]); let e = 1e9;
      for (let j = 0; j < cl.length; j++) if (j !== k) e = Math.min(e, dist(c, cl[j]));
      f[i] = a * (e > 1e8 ? 1 : e / (d + e));
    }
    const h = hex(cl[k]), sw = Object.entries(o.colors || {}).find(([a]) => dist(rgb(a), cl[k]) < 30);
    add(f, sw ? sw[1] : h);
  }
  if (!groups.length) throw Error('no shape found: is the logo empty, or the same colour as its background?');
  let bounds = [1e9, 1e9, -1e9, -1e9];
  for (const q of groups) for (const l of q.loops(0)) for (const [x, y] of l) bounds = [Math.min(bounds[0], x), Math.min(bounds[1], y), Math.max(bounds[2], x), Math.max(bounds[3], y)];
  console.log('subject:', groups.length, 'colours', groups.map((q) => q.color + ' (' + q.loops(0).length + ' outlines)').join(', '), '|', bg ? 'background ' + hex(bg) + ' removed' : 'transparent background');
  return { groups, bounds };
}
// single-stroke SVG: tubes follow the drawn line itself
export async function loadLines(src, colors = {}) {
  const r = await fetch(src);
  if (!r.ok) throw Error('logo file not found: ' + src);
  const lines = [];
  let bounds = [1e9, 1e9, -1e9, -1e9];
  for (const p of new SVGLoader().parse(await r.text()).paths) {
    const s = p.userData.style, col = s.stroke && s.stroke !== 'none' ? s.stroke : s.fill, h = '#' + p.color.clone().setStyle(col).getHexString();
    for (const sp of p.subPaths) { const q = sp.getPoints(24).map((v) => [v.x, v.y]), e = q[q.length - 1], closed = Math.hypot(q[0][0] - e[0], q[0][1] - e[1]) < 1e-3 || sp.autoClose; if (closed && q.length > 3 && Math.hypot(q[0][0] - e[0], q[0][1] - e[1]) < 1e-3) q.pop(); if (q.length > 1) lines.push({ color: colors[h] || h, pts: q, closed }); for (const [x, y] of q) bounds = [Math.min(bounds[0], x), Math.min(bounds[1], y), Math.max(bounds[2], x), Math.max(bounds[3], y)]; }
  }
  if (!lines.length) throw Error('no paths in ' + src);
  return { lines, bounds };
}
// place = centre and width on the 1080 x 1920 frame, in pixels. The camera must look straight at the plane z = 0
export function fit(s, place, cam) {
  const [x0, y0, x1, y1] = s.bounds, u = (2 * Math.abs(cam.position.z) * Math.tan((cam.fov * Math.PI) / 360)) / 1920, k = Math.min(place.width / (x1 - x0), (place.height || 1e9) / (y1 - y0)) * u;
  const cx = (place.x - 540) * u + cam.position.x, cy = (960 - place.y) * u + cam.position.y;
  return { k, u, cx, cy, w: (x1 - x0) * k, h: (y1 - y0) * k, point: ([x, y]) => [cx + (x - (x0 + x1) / 2) * k, cy - (y - (y0 + y1) / 2) * k] };
}
