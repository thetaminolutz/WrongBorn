// The film: turns a story and its word times into pictures.
const I = require('./ink.js'), P = require('./people.js'), L = require('./places.js'), A = require('./props.js'), G = require('./globe.js'), D = require('./drama.js');
const { clamp, lerp, text } = I; const FPS = 30, POSE = 15; // drawn on twos: 15 poses a second
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, back = (x) => { x = clamp(x); return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); };
// what a scene gets: s.t seconds since the cut, s.d length, s.p 0..1
function scene(g, t, d, o) {
  const s = { g, t, d, p: clamp(t / d), I, P, L, A };
  s.key = (list) => { let v = list[0][1], a = v; for (let i = 0; i < list.length; i++) if (t >= list[i][0]) { a = i ? list[i - 1][1] : list[i][1]; v = list[i][1]; const k = i ? back((t - list[i][0]) / .2) : 1; if (k !== 1) v = Array.isArray(v) ? v.map((x, j) => typeof x === 'number' ? lerp(a[j], x, k) : x) : typeof v === 'number' ? lerp(a, v, k) : v; } return v; }; // poses: [[0, a], [.4, b]], snaps with a little overshoot
  s.to = (a, b, t0 = 0, t1 = d) => { const k = ease((t - t0) / (t1 - t0)); return Array.isArray(a) ? a.map((x, i) => lerp(x, b[i], k)) : lerp(a, b, k); }; // glides
  s.pop = (t0 = 0) => t < t0 ? 0 : back((t - t0) / .22); // grows into the picture
  s.after = (t0) => t >= t0; s.swap = (rate = 4, n = 2) => Math.floor(t * rate) % n; s.sway = (amp = 1, sp = 3, ph = 0) => amp * Math.sin(t * sp + ph); s.shiver = (amp = 6) => (Math.floor(t * POSE) % 2 ? 1 : -1) * amp;
  s.blink = (a = 'open', ph = 0) => ((t + ph) % 2.3) > 2.16 ? 'closed' : a;
  // short names
  s.bust = (c, o = {}) => P.bust(g, c, { tilt: s.sway(.014, 2.4, I.hash(c.id || c.hair) % 7), ...o }); s.body = (c, o = {}) => P.body(g, c, { tilt: s.sway(.02, 2.6, I.hash(c.id || c.hair) % 7), ...o }); s.arm = (c, h) => P.arm(g, c, h); s.back = (c, o = {}) => s.bust(c, { back: 1, ...o });
  s.burst = (x, y, r1 = 260, r2 = 520, col, n) => P.burst(g, x, y, r1, r2, col, n, Math.floor(t * 8) % 3);
  for (const k of ['sky', 'ground', 'mountains', 'hills', 'skyline', 'wires', 'tree', 'forest', 'window', 'door', 'planks', 'stones', 'roof', 'house', 'boatHouse', 'room', 'table', 'tabletop', 'plain', 'path', 'lantern', 'sign']) s[k] = (...a) => L[k](g, ...a);
  s.rain = (n) => L.rain(g, t, n); s.snow = (n) => L.rain(g, t, n || 60, 1); for (const k in A) s['_' + k] = s[k] = s[k] || ((...a) => A[k](g, ...a));
  s.text = (str, x, y, size, o) => text(g, str, x, y, size, o); s.at = (x, y, sc, r, f) => I.at(g, x, y, sc, r, () => f(g));
  s.dark = (k = .5) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = `rgba(6,7,4,${k})`; g.fillRect(0, 0, g.canvas.width, g.canvas.height); g.restore(); };
  return s;
}
const CAM = { in: (p) => [1 + .07 * p, 0, 0], out: (p) => [1.08 - .07 * p, 0, 0], left: (p) => [1.07, 30 - 60 * p, 0], right: (p) => [1.07, -30 + 60 * p, 0], up: (p) => [1.07, 0, -34 + 68 * p], down: (p) => [1.07, 0, 34 - 68 * p], fast: (p) => [1 + .2 * ease(p), 0, 0], still: () => [1, 0, 0] };
function shot(g, S, t) { // S.beats and S.act: see drama.js
  const o = S.o || {}, tt = Math.floor(t * POSE + 1e-6) / POSE, p = clamp(tt / S.d); let [z, x, y] = (CAM[o.cam || (S.i % 3 === 1 ? 'out' : 'in')] || CAM.in)(p); const K = (D.ACTS[S.act] || D.ACTS.calm).k, [bz, bx, by] = D.camera(S.beats, S.a + t, S.act); z = 1 + (z - 1) * K + bz + .012; x = x * K + bx; y = y * K + by;
  if (o.shake && tt >= (o.shakeAt || 0) && tt < (o.shakeAt || 0) + (o.shake === true ? .4 : o.shake)) { x += (Math.floor(tt * POSE) % 2 ? 1 : -1) * 16; y += (Math.floor(tt * POSE) % 3 - 1) * 12; z += .02; }
  if (o.punch && tt >= o.punch) z += .16 * back((tt - o.punch) / .2);
  const [fx, fy] = o.focus || [540, 860]; g.save(); g.translate(fx + x, fy + y); g.scale(z, z); g.translate(-fx, -fy); const q = scene(g, tt, S.d, o), b = S.beats.find((x) => x[1] < S.b); q.beat = b ? b[1] - S.a : S.d / 2; S.draw(q); g.restore();
  if (o.flash && t < .1) { g.fillStyle = 'rgba(240,238,225,.75)'; g.fillRect(0, 0, 1080, 1920); }
}
function caption(g, s, [k, col, glow, dx, dy] = [1, '#fbfaf5', 0, 0, 0]) { let z = 104; g.font = `${z}px "Serif"`; const w = g.measureText(s).width; z *= Math.min(k, 860 / w, k > 1 ? 980 / w : 9); g.save(); g.translate(dx, dy); g.font = `${z}px "Serif"`; g.textAlign = 'center'; g.lineJoin = 'round'; g.shadowColor = 'rgba(0,0,0,.95)'; g.shadowBlur = 12; g.shadowOffsetX = 5; g.shadowOffsetY = 7; g.strokeStyle = 'rgba(14,11,9,.92)'; g.lineWidth = 7; if (glow) { g.shadowColor = 'rgba(214,24,8,.95)'; g.shadowBlur = 46; g.shadowOffsetX = g.shadowOffsetY = 0; g.strokeText(s, 540, 1206); } g.strokeText(s, 540, 1206); g.shadowBlur = 5; g.fillStyle = col; g.fillText(s, 540, 1206); g.restore(); }
// plan: { dur, named, placed, start, shots: [{ a, b }], captions: [[a, b, text]] } from voice.py
function movie(story, plan) {
  let act = 'calm'; const shots = story.shots.map(([txt, a, b], i) => ({ act: act = (typeof a === 'object' && a.act) || act, beats: (plan.beats || []).filter((x) => x[0] === i).map((x) => [x[1], x[2]]), o: typeof a === 'function' ? {} : a, draw: typeof a === 'function' ? a : b, i, a: plan.shots[i][0], b: plan.shots[i][1], d: plan.shots[i][1] - plan.shots[i][0] }));
  shots.forEach((s, i) => { const n = shots[i + 1]; if (n) for (const b of n.beats) if (b[0] === 'doom' && b[1] - s.b < .1) s.beats.push(b); }); // so that its black moment falls into the shot before
  const meta = { at: story.at, country: story.country, place: story.place, named: plan.named, placed: plan.placed }, XF = .3;
  return { dur: plan.dur, frames: Math.round(plan.dur * FPS), draw(g, f) {
    const t = f / FPS; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1;
    if (t < plan.start) { G.draw(g, t, meta); G.grey(g, clamp((t - plan.grey) / .12)); const k = clamp((t - (plan.start - XF)) / XF); if (k > 0) { const c = this.tmp || (this.tmp = I.createCanvas(1080, 1920)), h = c.getContext('2d'); h.setTransform(1, 0, 0, 1, 0, 0); shot(h, shots[0], 0); D.over(h, shots[0].act, shots[0].a, []); g.globalAlpha = k; g.drawImage(c, 0, 0); g.globalAlpha = 1; } return; }
    if (t >= plan.loop) { G.draw(g, 0, { ...meta, named: 99 }); return; } // back to the start, so the video loops
    let S = shots[0]; for (const x of shots) if (t + 1e-6 >= x.a) S = x; shot(g, S, t - S.a); if (D.over(g, S.act, D.near(S.beats, t) ? t : S.a + Math.floor((t - S.a) * POSE + 1e-6) / POSE, S.beats)) return; // the black moment before a big beat
    const c = plan.captions.find((x) => t + 1e-6 >= x[0] && t < x[1]); if (c) caption(g, c[2], D.words(S.beats, t));
  }, key(f) { // frames with the same key look the same, so they are drawn once
    const t = f / FPS; if (t < plan.start || t >= plan.loop) return 'f' + (t >= plan.loop ? 'end' : f); let S = shots[0]; for (const x of shots) if (t + 1e-6 >= x.a) S = x; const c = plan.captions.findIndex((x) => t + 1e-6 >= x[0] && t < x[1]); if (D.near(S.beats, t)) return 'f' + f; return `${S.i}|${Math.floor((t - S.a) * POSE + 1e-6)}|${c}|${S.o.flash && t - S.a < .1 ? 1 : 0}`; } };
}
module.exports = { FPS, movie, scene, shot, caption, G };
