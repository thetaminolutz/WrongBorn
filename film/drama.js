// The drama: every mood has its own light, and every beat hits the picture at the moment its word is spoken.
const I = require('./ink.js'), P = require('./people.js'); const { clamp, lerp } = I;
const ease = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, pop = (x) => { x = clamp(x); return 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2); }, rnd = (n) => { const x = Math.sin(n * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
// mul: the colour of the light, a: how strong, grey: how much colour goes, flick: how much the light trembles, k: how fast the camera is, vig: how dark the corners are
const ACTS = {
  calm: { mul: '#d9dcc6', a: .3, grey: 0, fog: .5, flick: .03, k: 1.1, vig: .55 }, dread: { mul: '#a9c69a', a: .55, grey: .1, fog: 1, flick: .13, k: 1.5, vig: .85 }, panic: { mul: '#ff8a70', a: .6, grey: 0, fog: .3, flick: .2, k: 2, vig: .9 },
  sorrow: { mul: '#93acd6', a: .75, grey: .35, fog: .9, flick: .04, k: 1.3, vig: .8 }, truth: { mul: '#a5d08f', a: .5, grey: .1, fog: 1.1, flick: .12, k: 1.7, vig: .95 } };
const pulse = (u) => { u = ((u % .86) + .86) % .86; return Math.exp(-Math.pow((u - .04) / .07, 2)) + .7 * Math.exp(-Math.pow((u - .31) / .07, 2)); }; // the same rhythm as sound/heart.flac
const all = (g, col, op = 'source-over', a = 1) => { g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = op; g.globalAlpha = a; g.fillStyle = col; g.fillRect(0, 0, 1080, 1920); g.restore(); };
const edge = (g, col, r0, r1, a, y = 860) => { const G = g.createRadialGradient(540, y, r0, 540, y, r1); G.addColorStop(0, `rgba(${col},0)`); G.addColorStop(1, `rgba(${col},${clamp(a)})`); all(g, G); };
// what the camera does on top of its own move: [zoom, x, y]
function camera(beats, t, act) {
  let z = 0, x = 0, y = 0; const jolt = (n, a) => { x += (rnd(n) * 2 - 1) * a; y += (rnd(n + 50) * 2 - 1) * a * .8; }, n = Math.floor(t * 30 + 1e-6);
  for (const [kind, at] of beats) { const u = t - at; if (u < 0) continue;
    if (kind === 'shock') { z += .17 * pop(u / .13) + .05 * ease(u / 1.5); if (u < .6) jolt(n, 46 * (1 - u / .6)); }
    if (kind === 'doom') { z += .09 * pop(u / .12) + .12 * ease(u / 2); if (u < .45) jolt(n, 26 * (1 - u / .45)); }
    if (kind === 'panic') { z += .13; jolt(Math.floor(n / 2), 24); } if (kind === 'thunder') { z += .05; if (u < .7) jolt(n, 18 * (1 - u / .7)); }
    if (kind === 'glitch') { z += .06; if (u < .45) x += (rnd(Math.floor(n / 2)) * 2 - 1) * 50; } if (kind === 'heart') z += .02 + .035 * pulse(u); if (kind === 'sad') z += .1 * ease(u / 2.5); if (kind === 'whisper') z += .08 * ease(u / 1.5);
  } if (act === 'panic') jolt(Math.floor(n / 2) + 9, 5); return [z, x, y];
}
let A, B; const copy = (g) => { A = A || I.createCanvas(1080, 1920); const a = A.getContext('2d'); a.globalCompositeOperation = 'copy'; a.drawImage(g.canvas, 0, 0); return A; };
function split(g, d) { // red to one side, blue to the other, as if the picture tears
  copy(g); B = B || I.createCanvas(1080, 1920); const b = B.getContext('2d'); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, 1080, 1920);
  for (const [col, dx] of [['#ff0000', -d], ['#00ffff', d]]) { b.globalCompositeOperation = 'copy'; b.drawImage(A, 0, 0); b.globalCompositeOperation = 'multiply'; b.fillStyle = col; b.fillRect(0, 0, 1080, 1920); g.globalCompositeOperation = 'lighter'; g.drawImage(B, dx, 0); } g.restore();
}
const tear = (g, n) => { copy(g); g.save(); g.setTransform(1, 0, 0, 1, 0, 0); for (let i = 0; i < 9; i++) { const y = rnd(n + i) * 1900, h = 20 + rnd(n + i + 30) * 150, dx = (rnd(n + i + 60) * 2 - 1) * 190; g.drawImage(A, 0, y, 1080, h, dx, y, 1080, h); } g.restore(); };
// everything that lies over the picture, below the caption. t: seconds of the film, beats: of this shot
function over(g, act, t, beats) {
  const M = ACTS[act] || ACTS.calm, n = Math.floor(t * 15 + 1e-6), f = Math.floor(t * 30 + 1e-6);
  if (M.grey) all(g, '#808080', 'saturation', M.grey); all(g, M.mul, 'multiply', M.a);
  for (let i = 0; i < 4; i++) { const x = ((i * 390 + t * (22 + i * 9)) % 1700) - 310, y = 1560 + i * 95 + 26 * Math.sin(t * .7 + i * 2), G = g.createRadialGradient(0, 0, 20, 0, 0, 520); G.addColorStop(0, `rgba(196,206,186,${.12 * M.fog})`); G.addColorStop(1, 'rgba(196,206,186,0)'); g.save(); g.translate(x, y); g.scale(1, .34); g.fillStyle = G; g.fillRect(-520, -520, 1040, 1040); g.restore(); }
  g.save(); for (let i = 0; i < 26; i++) { const v = 16 + 30 * rnd(i + 5), x = (rnd(i) * 1080 + 40 * Math.sin(t * (.4 + rnd(i + 9)) + i)) % 1080, y = 1920 - ((rnd(i + 20) * 1920 + t * v) % 1920); g.globalAlpha = (.12 + .3 * rnd(i + 40)) * (.5 + .5 * Math.sin(t * 2.2 + i * 3)); g.fillStyle = '#efe8cf'; g.beginPath(); g.arc(x, y, 2 + 4 * rnd(i + 70), 0, 7); g.fill(); } g.restore();
  if (M.flick) all(g, '#040503', 'source-over', M.flick * (rnd(n) > .82 ? 1.8 : rnd(n + 3)));
  edge(g, '5,6,4', 430, 1230, M.vig); if (act === 'panic') edge(g, '190,18,6', 330, 1150, .28 + .28 * pulse(t * 1.5));
  for (const [kind, at] of beats) { const u = t - at;
    if (kind === 'doom' && u < 0 && u > -.12) { all(g, '#000'); return 1; } if (u < 0) continue;
    if (kind === 'shock') { if (u < .42) split(g, 34 * (1 - u / .42)); if (u < .9) P.burst(g, 540, 780, 640, 1500, '#f3eee0', 26, 1 + f % 5); edge(g, '176,14,4', 380, 1180, .75 * Math.exp(-u * 1.1)); if (u < .075) all(g, '#fffdf4', 'source-over', .92); else if (u > .1 && u < .14) all(g, '#c21a08', 'source-over', .55); }
    if (kind === 'doom') { if (u < .24) split(g, 24 * (1 - u / .24)); edge(g, '0,0,0', 300, 1050, .85 * ease(u / 1.1)); if (u < .05) all(g, '#fffdf4', 'source-over', .6); const h = 170 * pop(u / .22); g.fillStyle = '#000'; g.fillRect(0, 0, 1080, h); g.fillRect(0, 1920 - h, 1080, h); }
    if (kind === 'panic') { P.burst(g, 540, 780, 660, 1500, '#160403', 24, 1 + n % 6); all(g, '#d01505', 'source-over', .13 + .09 * Math.sin(u * 14)); /* never more than three flashes a second: faster ones are dangerous for some people */ if (n % 4 === 0) split(g, 16); }
    if (kind === 'thunder') { const k = u < .06 ? .85 : u < .13 ? .1 : u < .2 ? .7 : u < .5 ? .3 * (1 - (u - .2) / .3) : 0; if (k) all(g, '#dfe9ff', 'source-over', k); }
    if (kind === 'glitch' && u < .5) { tear(g, Math.floor(f / 2)); split(g, 22 * (1 - u / .5)); } if (kind === 'heart') edge(g, '168,12,4', 260, 1080, .62 * pulse(u)); if (kind === 'sad') edge(g, '16,28,58', 260, 1150, .75 * ease(u / 1.4)); if (kind === 'whisper') edge(g, '0,0,0', 200, 900, .8 * ease(u / .9));
  } return 0;
}
// how a caption looks while a beat is on: [size, colour, glow, x, y]
function words(beats, t) { for (const [kind, at] of beats) { const u = t - at; if (u < -.05) continue; const f = Math.floor(t * 30 + 1e-6);
  if (kind === 'shock' || kind === 'panic') return [1.22 + .4 * (1 - ease(u / .14)), kind === 'panic' ? '#ffd53d' : '#ff4a2e', 0, (rnd(f) * 2 - 1) * (u < .7 || kind === 'panic' ? 9 : 0), (rnd(f + 7) * 2 - 1) * (u < .7 || kind === 'panic' ? 9 : 0)]; if (kind === 'doom') return [1.24 + .5 * (1 - ease(u / .16)), '#ffffff', 1, 0, 0]; } return [1, '#fbfaf5', 0, 0, 0]; }
const near = (beats, t) => beats.some(([k, at]) => t > at - .2 && t < at + (k === 'panic' ? 9 : 1)); // here every frame is different
module.exports = { ACTS, camera, over, words, near };
