// Ink: hand-drawn shapes. Every shape is a list of points or an SVG path; it gets a shaky brush outline and flat tones.
const { createCanvas, GlobalFonts, Path2D } = require('@napi-rs/canvas');
const path = require('path');
const F = path.join(__dirname, 'fonts/');
GlobalFonts.registerFromPath(F + 'patrick-hand.woff2', 'Hand');
GlobalFonts.registerFromPath(F + 'eb-garamond-700.woff2', 'Serif');
const LINE = '#120f0e';

// --- numbers ---
const hash = (s) => { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const rng = (seed) => { let a = typeof seed === 'number' ? seed >>> 0 : hash(seed); return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a + (b - a) * t;
const hex = (c) => { c = c.replace('#', ''); if (c.length === 3) c = [...c].map((x) => x + x).join(''); return [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16)); };
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return '#' + A.map((x, i) => Math.round(lerp(x, B[i], t)).toString(16).padStart(2, '0')).join(''); };
const dark = (c, t = .35) => mix(c, '#15120f', t), light = (c, t = .25) => mix(c, '#f4ead6', t);

// --- points ---
// curve: smooth line through points. A point with a third value 1 is a hard corner.
function curve(p, closed = true, step = 14) {
  const n = p.length, out = []; if (n < 2) return p.slice();
  const at = (i) => closed ? p[(i + n) % n] : p[clamp(i, 0, n - 1)], last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = at(i), b = at(i + 1), z = a[2] ? a : at(i - 1), c = b[2] ? b : at(i + 2);
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), k = Math.max(1, Math.round(L / step));
    for (let j = 0; j < k; j++) {
      const t = j / k, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((d) => .5 * (2 * a[d] + (b[d] - z[d]) * t + (2 * z[d] - 5 * a[d] + 4 * b[d] - c[d]) * t2 + (3 * a[d] - z[d] - 3 * b[d] + c[d]) * t3)));
    }
  }
  if (!closed) out.push(p[n - 1].slice(0, 2));
  return out;
}
function poly(p, closed = true, step = 26) { // straight edges
  const out = [], n = p.length; for (let i = 0; i < (closed ? n : n - 1); i++) { const a = p[i], b = p[(i + 1) % n], k = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / step)); for (let j = 0; j < k; j++) out.push([lerp(a[0], b[0], j / k), lerp(a[1], b[1], j / k)]); }
  if (!closed) out.push(p[n - 1].slice(0, 2)); return out;
}
const oval = (x, y, rx, ry = rx, n = 26, r = 0) => Array.from({ length: n }, (_, i) => { const a = i / n * 6.28318, c = Math.cos(a) * rx, s = Math.sin(a) * ry; return [x + c * Math.cos(r) - s * Math.sin(r), y + c * Math.sin(r) + s * Math.cos(r)]; });
const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const wave = (R, amp) => { // slow noise along a line
  const a = R() * 6.28, b = R() * 6.28, c = R() * 6.28, f = .006 + R() * .006; return (s) => amp * (.6 * Math.sin(s * f * 2.1 + a) + .3 * Math.sin(s * f * 5.3 + b) + .22 * Math.sin(s * f * 13 + c)); };
function push(pts, off) { // moves points sideways by off(length along the line)
  let s = 0; return pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); const o = off(s); return [p[0] - (b[1] - a[1]) / L * o, p[1] + (b[0] - a[0]) / L * o]; }); }
const toPath = (pts, closed = true, P = new Path2D()) => { pts.forEach((p, i) => i ? P.lineTo(p[0], p[1]) : P.moveTo(p[0], p[1])); if (closed) P.closePath(); return P; };
function ribbon(P, pts, width) { // a brush line whose width changes
  if (pts.length < 2) return; let s = 0; const A = [], B = [];
  let total = 0; for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
  pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; if (i) s += Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]); const w = width(s, total) / 2, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; A.push([p[0] + nx * w, p[1] + ny * w]); B.push([p[0] - nx * w, p[1] - ny * w]); });
  toPath(A.concat(B.reverse()), true, P);
}
function brush(pts, closed, w, seed, sketch = 1) {
  const R = rng(seed), P = new Path2D(), n = pts.length; if (n < 2) return P;
  const loop = closed ? pts.concat([pts[0], pts[1 % n]]) : pts, m = push(loop, wave(R, w * .22)), wn = wave(R, 1), taper = (s, L) => closed ? 1 : clamp(Math.min(s, L - s) / Math.min(L * .3, w * 7) + .25);
  ribbon(P, m, (s, L) => w * (1 + .42 * wn(s)) * taper(s, L));
  if (sketch) { // loose second lines that start and end somewhere on the way
    const N = Math.max(1, Math.round(loop.length / 26 * sketch)); for (let k = 0; k < N; k++) { const len = Math.round(loop.length * (.16 + .26 * R())), a = Math.floor(R() * Math.max(1, loop.length - len)), part = loop.slice(a, a + len + 2); if (part.length < 3) continue; const o = (R() < .5 ? -1 : 1) * w * (.75 + .8 * R()), wv = wave(R, w * .5); ribbon(P, push(part, (s) => o + wv(s)), (s, L) => w * .34 * clamp(Math.min(s, L - s) / (L * .3) + .1)); }
  }
  return P;
}

// --- drawing, with a cache because the parts stay the same while they move ---
const cache = new Map();
const memo = (key, make) => { let v = cache.get(key); if (!v) { if (cache.size > 9000) cache.clear(); v = make(); cache.set(key, v); } return v; };
const keyOf = (p) => typeof p === 'string' ? p : p.map((a) => a.map((v) => Math.round(v * 2) / 2).join()).join(';');
// shape(g, points, { fill, w, line, soft, seed, sketch, inside(g) }): soft = curved (default), inside draws clipped to the shape
function shape(g, pts, o = {}) {
  const soft = o.soft !== false, closed = o.closed !== false, w = o.w ?? 7, id = keyOf(pts) + '|' + soft + closed, seed = o.seed ?? hash(id);
  const base = memo(id, () => soft ? curve(pts, closed) : poly(pts, closed));
  if (o.fill && closed) {
    const P = memo(id + 'f', () => toPath(base)); g.fillStyle = o.fill; g.fill(P);
    if (o.inside) { g.save(); g.clip(P); o.inside(g); g.restore(); }
  }
  if (w && o.line !== null) { const B = memo(`${id}b${w}|${seed}|${o.sketch ?? 1}`, () => brush(base, closed, w, seed, o.sketch ?? 1)); g.fillStyle = o.line || LINE; g.fill(B); }
}
const stroke = (g, pts, w = 5, line = LINE, o = {}) => shape(g, pts, { ...o, closed: false, w, line });
const tone = (g, pts, fill, o = {}) => shape(g, pts, { ...o, fill, w: 0 });
function hatch(g, x, y, len, n, gap, ang, w = 2, line = LINE, a = .5) { const k = `h${[len, n, gap, ang, w]}`; const P = memo(k, () => { const R = rng(k), P = new Path2D(); for (let i = 0; i < n; i++) { const l = len * (.55 + .5 * R()), o = i * gap, dx = Math.cos(ang), dy = Math.sin(ang); ribbon(P, [[o - dy * 0, R() * 6], [o + dx * l * .5 + R() * 3, dy * l * .5], [o + dx * l, dy * l]], (s, L) => w * clamp(Math.min(s, L - s) / (L * .4) + .1)); } return P; }); g.save(); g.translate(x, y); g.globalAlpha *= a; g.fillStyle = line; g.fill(P); g.restore(); }
function text(g, s, x, y, size, o = {}) {
  g.save(); g.translate(x, y); if (o.rot) g.rotate(o.rot); g.font = `${size}px "${o.font || 'Hand'}"`; g.textAlign = o.align || 'center'; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
  if (o.edge) { g.strokeStyle = o.edge; g.lineWidth = o.edgeW || size * .2; g.strokeText(s, 0, 0); }
  if (o.bold) { g.strokeStyle = o.fill || LINE; g.lineWidth = size * o.bold; g.strokeText(s, 0, 0); }
  g.fillStyle = o.fill || LINE; g.fillText(s, 0, 0); g.restore();
}
const at = (g, x, y, s, r, f) => { g.save(); g.translate(x, y); if (r) g.rotate(r); if (Array.isArray(s)) g.scale(s[0], s[1]); else g.scale(s, s); f(g); g.restore(); };
module.exports = { createCanvas, Path2D, LINE, hash, rng, clamp, lerp, mix, dark, light, curve, poly, oval, box, shape, stroke, tone, hatch, text, at, memo, brush, ribbon, toPath, push, wave };
