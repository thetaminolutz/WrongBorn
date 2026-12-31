// People: one jointed puppet. head() draws a face, bust() a close-up with shoulders, body() a whole figure.
// Units: the origin of a head is between the eyes, a face is about 560 wide and 800 high.
const I = require('./ink.js'); const { shape, stroke, tone, hatch, oval, clamp, lerp, mix, dark, light, at, LINE } = I;

const SKIN = { // base, light, shade, deep
  pale: ['#a89c8f', '#d8cbbb', '#6a5f55', '#40382f'], tan: ['#93877a', '#c4b5a3', '#5b5148', '#362f29'], olive: ['#8a7f69', '#b5a88b', '#565040', '#322d24'],
  brown: ['#6f6452', '#998a70', '#474034', '#2a251e'], dark: ['#574c43', '#80715f', '#352e29', '#1e1a17'], grey: ['#8b8985', '#bdbab4', '#55534f', '#302f2d'], wood: ['#85693f', '#b8965a', '#523f26', '#2f2415'], shadow: ['#26231f', '#332f2a', '#1a1816', '#0f0e0d'],
};
const HAIR = { black: ['#191716', '#3b3836'], brown: ['#3a291c', '#66492f'], dark: ['#231c18', '#4a3d34'], grey: ['#6f6c68', '#9b9791'], white: ['#a9a69e', '#d6d2c8'], red: ['#6a2f1c', '#96502f'], blond: ['#a08650', '#cfb679'] };
const skinOf = (c) => Array.isArray(c.skin) ? c.skin : SKIN[c.skin || 'tan'], hairOf = (c) => Array.isArray(c.hairColor) ? c.hairColor : HAIR[c.hairColor || 'black'];

// ---------- eyes ----------
function eye(g, side, sk, e, c) {
  const k = e.eyes || 'open', L = e.look || [0, 0], W = 76, old = c.old;
  const socket = [[-W - 24, -14], [-W + 4, -76], [-6, -94], [W - 4, -82], [W + 18, -30], [W + 14, 34], [W - 14, 88], [22, 128], [-26, 130], [-W + 6, 92], [-W - 14, 40]];
  tone(g, socket, sk[2]); tone(g, [[-W + 6, 66], [-10, 78], [W - 8, 64], [W - 22, 98], [16, 130], [-30, 130], [-W + 14, 96]], sk[3]);
  if (side > 0) tone(g, [[W - 4, -46], [W + 36, -34], [W + 26, 24], [W, 84], [W - 20, 60]], sk[3], { soft: false });
  if (k === 'closed' || k === 'crying' || k === 'sleep') {
    tone(g, [[-W, 6], [-W * .5, -34], [0, -46], [W * .5, -34], [W, 6], [0, 34]], mix(sk[0], sk[2], .45));
    stroke(g, [[-W - 4, 2], [-W * .5, 26], [0, 35], [W * .5, 27], [W + 4, 3]], 9);
    for (const x of [-.7, -.35, 0, .35, .7]) stroke(g, [[x * W, 28 - Math.abs(x) * 16], [x * W * 1.15, 48 - Math.abs(x) * 14]], 4, LINE, { sketch: 0 });
    stroke(g, [[-W + 16, 60], [0, 76], [W - 16, 60]], 4); return;
  }
  const top = { wide: -72, open: -56, half: -16, tired: -8, angry: -44, narrow: -14, sad: -48, slit: -62 }[k] ?? -56, bot = { wide: 70, open: 52, half: 42, tired: 38, angry: 48, narrow: 30, sad: 52, slit: 46 }[k] ?? 52;
  const tilt = k === 'angry' ? side * -22 : k === 'sad' ? side * 18 : k === 'slit' ? side * -40 : 0; // inner end down or up
  const al = [[-W, 6 - tilt * .5, 1], [-W * .55, top * .72 - tilt * .5], [0, top], [W * .55, top * .72 + tilt * .5], [W, 6 + tilt * .5, 1], [W * .5, bot * .78], [0, bot], [-W * .5, bot * .78]];
  if (k === 'slit' || e.glow) { // the green-eyed one
    const gc = e.glow && e.glow !== true ? e.glow : '#3df01e'; g.save(); g.shadowColor = gc; g.shadowBlur = 46; tone(g, al, gc); g.restore();
    shape(g, al, { fill: gc, w: 6 }); tone(g, oval(L[0] * 22, 0, 11, Math.min(-top, bot) * .92), '#0b0f08'); return;
  }
  shape(g, al, { fill: '#f4f2ec', w: 7, sketch: .4, inside: (g) => {
    tone(g, [[-W, -90], [W, -90], [W, top * .55], [0, top * .5], [-W, top * .55]], '#c9c4ba');
    if (k === 'wide' || e.veins) for (let i = 0; i < 9; i++) { const a = i * .698 + side * .3, r = 30, C = Math.cos(a), S = Math.sin(a), j = i % 2 ? 9 : -9; stroke(g, [[C * 82, S * 74], [C * 66 - S * j, S * 60 + C * j], [C * 52 + S * j, S * 47 - C * j], [C * (r + 8), S * (r + 6)]], 3.4, '#26211f', { sketch: 0, soft: false }); }
    const ix = L[0] * 42, iy = L[1] * 26 + (k === 'half' || k === 'tired' ? 12 : 0), R = e.pupil || (k === 'wide' ? 20 : 25);
    tone(g, oval(ix, iy, R), c.iris || '#4a4a4b'); g.lineWidth = 4; g.strokeStyle = LINE; g.beginPath(); g.arc(ix, iy, R, 0, 7); g.stroke(); tone(g, oval(ix, iy, R * .5), '#0c0b0b'); tone(g, oval(ix - R * .32, iy - R * .36, R * .2), '#fff');
  } });
  stroke(g, al.slice(0, 5), 12, LINE, { sketch: .3 }); // heavy upper lid
  if (k !== 'half' && k !== 'tired') stroke(g, [[-W + 12, top - 6], [-8, top - 22], [W - 8, top - 4]], 4); else { tone(g, [[-W, 2], [-W * .6, -46], [0, -60], [W * .6, -46], [W, 2], [W * .5, top * .7], [0, top], [-W * .5, top * .7]], mix(sk[0], sk[2], .3)); stroke(g, al.slice(0, 5), 11, LINE, { sketch: .3 }); }
  stroke(g, [[-W + 14, bot + 18], [0, bot + 34], [W - 14, bot + 16]], 4.5); if (old) { stroke(g, [[-W + 20, bot + 42], [0, bot + 56], [W - 20, bot + 40]], 3.4); hatch(g, side * (W + 14) - (side < 0 ? 26 : 0), -20, 30, 4, 0, side < 0 ? 2.8 : .3, 2.4); }
}

// ---------- mouths ----------
const teeth = (g, x0, x1, y0, y1, n, bend = 0) => { for (let i = 1; i < n; i++) { const t = i / n, x = lerp(x0, x1, t), b = bend * Math.sin(t * 3.1416); stroke(g, [[x, y0 + b], [x, y1 + b]], 3.6, '#2a2523', { sketch: 0 }); } };
function mouth(g, sk, e, c) {
  const m = e.mouth || 'calm', lip = c.lips || mix(sk[2], '#5a3c38', .35), lipD = dark(lip, .35);
  if (m === 'none') return;
  if (m === 'grin' || m === 'creepy') {
    const w = m === 'creepy' ? 190 : 150, u = m === 'creepy' ? -62 : -40;
    const A = [[-w, u, 1], [-w * .5, u + 44], [0, u + 56], [w * .5, u + 44], [w, u, 1], [w * .66, u + 98], [0, u + 134], [-w * .66, u + 98]];
    shape(g, A, { fill: '#efece3', w: 9, inside: (g) => { teeth(g, -w, w, u + 30, u + 150, m === 'creepy' ? 15 : 12); tone(g, [[-w, u - 20], [w, u - 20], [w, u + 14], [0, u + 66], [-w, u + 14]], '#c9c5ba'); } });
    stroke(g, [[-w - 14, u - 22], [-w, u + 4], [-w + 4, u + 24]], 6); stroke(g, [[w + 14, u - 22], [w, u + 4], [w - 4, u + 24]], 6); stroke(g, [[-60, u + 158], [0, u + 170], [60, u + 158]], 5); return;
  }
  if (m === 'grit') {
    const A = [[-104, -12], [-60, -30], [0, -36], [60, -30], [104, -12], [108, 26], [60, 48], [0, 52], [-60, 48], [-108, 26]];
    shape(g, A, { fill: '#efece3', w: 9, inside: (g) => { teeth(g, -108, 108, -50, 70, 9); stroke(g, [[-120, 8], [0, 10], [120, 8]], 4, '#2a2523'); } }); return;
  }
  if (m === 'open' || m === 'scream' || m === 'o' || m === 'talk') {
    const [w, a, b] = { open: [84, -40, 62], scream: [104, -62, 118], o: [44, -34, 40], talk: [74, -22, 38] }[m];
    const O = [[-w, 4], [-w * .62, a * .82], [0, a], [w * .62, a * .82], [w, 4], [w * .72, b * .74], [0, b], [-w * .72, b * .74]];
    shape(g, O.map(([x, y]) => [x * 1.22, y * 1.16 + (y > 0 ? 10 : -9)]), { fill: lip, w: 7 });
    shape(g, O, { fill: '#1c0f0f', w: 5, sketch: 0, inside: (g) => { if (m !== 'o') { tone(g, [[-w * .72, a - 8], [w * .72, a - 8], [w * .6, a + (m === 'scream' ? 44 : 30)], [-w * .6, a + (m === 'scream' ? 44 : 30)]], '#ece8de', { soft: false }); teeth(g, -w * .6, w * .6, a - 10, a + (m === 'scream' ? 40 : 27), 5); } if (m !== 'talk') tone(g, oval(0, b + 6, w * .56, b * .42), '#5d3230'); } }); return;
  }
  const up = { calm: 0, smile: -20, sad: 22, tight: 4, kind: -13 }[m] ?? 0, w = m === 'tight' ? 82 : m === 'smile' ? 118 : 96;
  const T = m === 'tight' ? 12 : 30, B = m === 'tight' ? 18 : 44;
  tone(g, [[-w, up, 1], [-w * .42, -T], [-10, -T * .86], [0, -T * .6], [10, -T * .86], [w * .42, -T], [w, up, 1], [w * .4, 6 - up * .3], [0, 8 - up * .5], [-w * .4, 6 - up * .3]], lip);
  tone(g, [[-w, up, 1], [-w * .4, 5 - up * .3], [0, 8 - up * .5], [w * .4, 5 - up * .3], [w, up, 1], [w * .5, B * .8], [0, B], [-w * .5, B * .8]], lipD);
  tone(g, [[-w * .3, B * .42], [0, B * .34], [w * .3, B * .42], [0, B * .72]], light(lip, .16));
  stroke(g, [[-w - 8, up - 3], [-w * .4, 5 - up * .3], [0, 8 - up * .5], [w * .4, 5 - up * .3], [w + 8, up - 3]], 7.5); stroke(g, [[-w * .5, B + 10], [0, B + 17], [w * .5, B + 9]], 4.4); stroke(g, [[-w * .72, -T * .74], [-w * .3, -T - 6], [0, -T * .7], [w * .3, -T - 6], [w * .72, -T * .74]], 4);
  if (m === 'smile') { stroke(g, [[-w - 24, up - 24], [-w - 8, up], [-w - 14, up + 22]], 5); stroke(g, [[w + 24, up - 24], [w + 8, up], [w + 14, up + 22]], 5); }
}

// ---------- hair ----------
const CAP = [[-296, 40], [-318, -120], [-296, -300], [-210, -440], [-70, -512], [70, -512], [210, -440], [296, -300], [318, -120], [296, 40]];
const HAIRS = { // back(g), front(g); line: the hairline from left to right
  short: { line: [[264, -170], [236, -262], [150, -300], [60, -276], [-30, -262], [-120, -296], [-216, -250], [-264, -168]] },
  parted: { line: [[266, -150], [246, -250], [170, -318], [20, -330], [-90, -318], [-130, -350], [-190, -276], [-264, -150]], part: 1 },
  buzz: { line: [[262, -210], [226, -300], [120, -336], [0, -330], [-120, -336], [-226, -300], [-262, -210]], tight: 1 },
  bangs: { line: [[262, -96], [180, -118], [60, -112], [-60, -116], [-180, -110], [-262, -96]], sides: 300, wide: 40, strands: 1 },
  bob: { line: [[262, -96], [180, -120], [60, -112], [-60, -118], [-180, -110], [-262, -96]], sides: 330, wide: 56, strands: 1, back: 340 },
  long: { line: [[258, -130], [200, -262], [90, -336], [0, -372, 1], [-90, -336], [-200, -262], [-258, -130]], sides: 760, wide: 48, strands: 1, back: 780, part: 2 },
  pulled: { line: [[258, -160], [200, -274], [90, -330], [0, -342], [-90, -330], [-200, -274], [-258, -160]], part: 2 },
  spiky: { spikes: 1, line: [[262, -120], [214, -238], [170, -190], [120, -276], [60, -206], [6, -290], [-60, -204], [-116, -276], [-170, -192], [-220, -242], [-262, -120]] },
  curly: { curls: 1, line: [[266, -130], [230, -236], [150, -286], [60, -268], [-20, -290], [-110, -270], [-200, -262], [-266, -130]] },
  afro: { curls: 2, line: [[266, -150], [230, -250], [130, -300], [0, -312], [-130, -300], [-230, -250], [-266, -150]] },
  receding: { line: [[266, -120], [276, -230], [230, -330], [120, -430], [0, -442], [-120, -430], [-230, -330], [-276, -230], [-266, -120]], tight: 1 },
};
const extraHair = (c) => c.bun ? 'bun' : c.braids ? 'braids' : c.tail ? 'tail' : null;
function braid(g, x, y, len, col, side, tie = '#b3322a') {
  for (let i = 0; i < len / 62; i++) shape(g, [[x - 46, y + i * 62 + 18], [x - 8 + (i % 2 ? 22 : -22), y + i * 62 - 26], [x + 46, y + i * 62 + 14], [x + (i % 2 ? -24 : 24), y + i * 62 + 66]], { fill: col[0], w: 7, inside: (g) => stroke(g, [[x - 24, y + i * 62 + 24], [x + 18, y + i * 62 + 6]], 3, col[1], { sketch: 0 }) });
  const Y = y + Math.floor(len / 62) * 62 + 30; shape(g, [[x - 34, Y], [x + 34, Y], [x + 24, Y + 120], [x, Y + 92], [x - 24, Y + 124]], { fill: col[0], w: 7, soft: false }); shape(g, [[x, Y], [x - 78, Y - 36], [x - 84, Y + 34], [x, Y + 8], [x + 84, Y + 34], [x + 78, Y - 36]], { fill: tie, w: 7 });
}
function hairBack(g, c) {
  const h = HAIRS[c.hair], col = hairOf(c); if (!h) return;
  if (h.back) { const y = h.back; shape(g, [[-300, -300], [-346, 0], [-352, y * .6], [-330, y, 1], [-120, y - 10], [120, y - 6], [330, y, 1], [352, y * .6], [346, 0], [300, -300], [0, -480]], { fill: dark(col[0], .35), w: 9 }); }
  if (c.bun) shape(g, oval(0, -548, 104, 88), { fill: col[0], w: 9, inside: (g) => { stroke(g, [[-70, -560], [0, -590], [66, -548]], 4, col[1]); stroke(g, [[-50, -526], [10, -544], [60, -520]], 4, col[1]); } });
  if (c.tail) shape(g, [[210, -330], [360, -290], [420, -60], [396, 240], [330, 330], [300, 60], [250, -160]], { fill: col[0], w: 9 });
}
function hairFront(g, c, back = false) {
  const h = HAIRS[c.hair], col = hairOf(c); if (!h) return;
  const k = h.tight ? .955 : 1, wide = h.wide || 0, sd = h.sides; let cap = CAP.map(([x, y]) => [x * k + Math.sign(x) * wide * .5, y * k]);
  if (h.spikes) { cap = []; for (let i = 0; i <= 22; i++) { const a = Math.PI * (1.06 - i / 22 * 1.12), r = i % 2 ? 1.17 : .98; cap.push([-Math.cos(a) * -300 * r, -130 - Math.sin(a) * 372 * r, 1]); } }
  if (h.curls) { const n = 15, R = h.curls === 2 ? 1.3 : 1.06; cap = []; for (let i = 0; i <= n * 2; i++) { const a = Math.PI * (1.08 - i / n / 2 * 1.16), r = R * (i % 2 ? 1.05 : .95); cap.push([Math.cos(a) * 306 * r, -110 - Math.sin(a) * 392 * r]); } }
  const line = back ? (h.back || h.sides || c.braids ? [[300, 220], [200, 330], [0, 352], [-200, 330], [-300, 220]] : [[266, 20], [244, 150], [130, 196], [0, 206], [-130, 196], [-244, 150], [-266, 20]]) : h.line;
  let pts = cap.concat(line);
  if (sd && !back) { const a = cap[cap.length - 1], X = 300 + wide; pts = [[-X, sd, 1], [-X - 14, sd * .4], ...cap, [X + 14, sd * .4], [X, sd, 1], [X - 100, sd - 14, 1], [246, 120], ...h.line, [-246, 120], [-X + 100, sd - 14, 1]]; }
  const spiky = h.spikes;
  shape(g, spiky ? cap.concat(line.map((p) => [p[0], p[1], 1])) : pts, { fill: col[0], w: 10, inside: (g) => {
    tone(g, back ? [[-150, -420], [0, -450], [150, -420], [60, -340], [-60, -340]] : [[-150, -412], [0, -446], [160, -414], [90, -356], [-70, -350]], col[1], { seed: 3 });
    const S = h.strands || back ? [-230, -150, -70, 20, 100, 180, 250] : [-210, 210, 120]; for (const x of S) stroke(g, [[x * .72, -470], [x * .96, -330], [x * 1.05, back ? (h.back || h.sides ? 200 : 90) : -150]], 3.2, light(col[0], .28), { sketch: 0 });
    if (sd && !back) for (const s of [-1, 1]) stroke(g, [[s * 300, -100], [s * (312 + wide * .5), sd * .4], [s * (280 + wide * .5), sd]], 3.2, light(col[0], .28), { sketch: 0 });
    if (h.part === 1) stroke(g, [[-150, -350], [-130, -440], [-90, -500]], 5, light(col[0], .4)); if (h.part === 2 || back && c.braids) stroke(g, [[0, back ? 330 : -350], [4, -430], [0, -510]], 6, light(col[0], .5));
  } });
  if (c.clip && !back) shape(g, [[120, -262], [226, -214], [214, -176], [110, -222]], { fill: '#c23a30', w: 6, soft: false });
  if (c.flowers) for (let i = -3; i <= 3; i++) { const x = i * 76, y = -372 - 70 * Math.cos(i * .42); for (let p = 0; p < 5; p++) shape(g, oval(x + Math.cos(p * 1.257) * 22, y + Math.sin(p * 1.257) * 22, 17), { fill: '#eee9db', w: 3.5, sketch: 0 }); tone(g, oval(x, y, 11), '#c9a13a'); }
}
function headwear(g, c, back) {
  const w = c.wear; if (!w) return; const col = c.wearColor || '#7a3a30', d = dark(col, .4), trim = c.trim || '#d2a63f';
  if (w === 'veil') { // over the hair, open at the front
    if (back) return shape(g, [[-330, 640], [-352, 100], [-338, -230], [-236, -460], [0, -560], [236, -460], [338, -230], [352, 100], [330, 640]], { fill: col, w: 11, inside: (g) => tone(g, [[120, -520], [360, -300], [380, 640], [250, 640], [230, -160]], d) });
    shape(g, [[-330, 700, 1], [-356, 100], [-340, -240], [-236, -466], [0, -566], [236, -466], [340, -240], [356, 100], [330, 700, 1], [236, 660, 1], [270, 100], [262, -170], [170, -372], [0, -440], [-170, -372], [-262, -170], [-270, 100], [-236, 660, 1]], { fill: col, w: 10, inside: (g) => { tone(g, [[150, -500], [360, -300], [380, 700], [292, 700], [306, 0], [270, -260]], d); stroke(g, [[-300, 600], [-322, 80], [-296, -220]], 4, d); } });
    return stroke(g, [[-240, 656], [-272, 100], [-264, -170], [-172, -374], [0, -442], [172, -374], [264, -170], [272, 100], [240, 656]], 9, trim, { sketch: 0 });
  }
  if (w === 'hijab') { if (back) return shape(g, [[-330, 560], [-346, 60], [-310, -300], [0, -540], [310, -300], [346, 60], [330, 560]], { fill: col, w: 11 });
    return shape(g, [[-420, 640], [-350, 300], [-344, -60], [-300, -320], [-150, -496], [0, -530], [150, -496], [300, -320], [344, -60], [350, 300], [420, 640], [0, 700], [-420, 640], [-200, 470, 1], [-232, 250], [-258, 0], [-232, -210], [-120, -330], [0, -356], [120, -330], [232, -210], [258, 0], [232, 250], [110, 420], [0, 452], [-200, 470, 1]], { fill: col, w: 10, inside: (g) => { tone(g, [[180, -500], [360, -280], [420, 660], [250, 660], [262, 200], [268, -160]], d); stroke(g, [[-270, 420], [-60, 540], [210, 470]], 5); stroke(g, [[-320, 560], [-60, 640], [260, 560]], 5); } }); }
  if (w === 'wrap') { shape(g, [[-292, -150], [-330, -330], [-230, -520], [0, -590], [230, -520], [330, -330], [292, -150], [150, -232], [0, -254], [-150, -232]], { fill: col, w: 10, inside: (g) => { tone(g, [[120, -600], [360, -420], [320, -120], [180, -200]], d); for (let i = 0; i < 4; i++) stroke(g, [[-320, -190 - i * 84], [-60, -290 - i * 74], [300, -210 - i * 90]], 5); } }); if (!back) shape(g, [[30, -520], [-40, -620], [30, -680], [90, -600], [170, -650], [190, -560], [80, -500]], { fill: col, w: 9 }); return; }
  if (w === 'cap') { shape(g, [[-296, -190], [-300, -360], [-180, -500], [0, -540], [180, -500], [300, -360], [296, -190], [0, -236]], { fill: col, w: 10, inside: (g) => { tone(g, [[120, -560], [330, -400], [310, -170], [190, -200]], d); if (c.wearPattern) dots(g, c.wearPattern, -320, -560, 640, 400, 70); } }); if (!back && c.brim) shape(g, [[-300, -204], [0, -258], [300, -204], [330, -150], [0, -190], [-330, -150]], { fill: d, w: 9 }); return; }
  if (w === 'straw') return shape(g, [[-560, -190], [-260, -300], [-60, -590], [0, -610], [60, -590], [260, -300], [560, -190], [260, -236], [0, -250], [-260, -236]], { fill: c.wearColor || '#a48a52', w: 10, inside: (g) => { for (let i = -6; i < 7; i++) stroke(g, [[i * 6, -620], [i * 88, -170]], 4, dark(c.wearColor || '#a48a52')); } });
  if (w === 'fur') return shape(g, oval(0, -330, 370, 236, 30).map(([x, y], i) => [x * (i % 2 ? 1.05 : .96), Math.min(y, -186 - 40 * Math.cos(x / 250)) * (i % 2 ? 1.02 : .99)]), { fill: col, w: 10 });
}

// ---------- the head ----------
function dots(g, p, x, y, w, h, step = 110) { // cloth patterns
  const [kind, a, b] = Array.isArray(p) ? p : [p, '#1c1a19', '#b3322a'];
  if (kind === 'stripes') { for (let i = x; i < x + w; i += step) stroke(g, [[i, y], [i + 6, y + h]], step * .34, a, { sketch: 0 }); return; }
  if (kind === 'checks') { for (let i = x; i < x + w; i += step) stroke(g, [[i, y], [i, y + h]], 8, a, { sketch: 0 }); for (let j = y; j < y + h; j += step) stroke(g, [[x, j], [x + w, j]], 8, a, { sketch: 0 }); return; }
  let r = 0; for (let j = y; j < y + h; j += step * .8, r++) for (let i = x + (r % 2 ? step / 2 : 0); i < x + w; i += step) {
    if (kind === 'rings') { tone(g, oval(i, j, step * .37, step * .37, 16), a); tone(g, oval(i, j, step * .24, step * .24, 14), b); tone(g, oval(i, j, step * .12, step * .12, 10), a); }
    else if (kind === 'flowers') for (let q = 0; q < 5; q++) tone(g, oval(i + Math.cos(q * 1.257) * step * .13, j + Math.sin(q * 1.257) * step * .13, step * .1, step * .1, 8), a);
    else if (kind === 'diamonds') tone(g, [[i, j - step * .32], [i + step * .26, j], [i, j + step * .32], [i - step * .26, j]], a, { soft: false }); else tone(g, oval(i, j, step * .13, step * .13, 10), a);
  }
}
const faceShape = (c) => { const j = c.jaw ?? 1, l = c.long ?? 1; return [[-268, -120], [-266, 10], [-246, 140], [-204 * j, 262 * l], [-138 * j, 366 * l], [-62 * j, 420 * l], [0, 430 * l], [62 * j, 420 * l], [138 * j, 366 * l], [204 * j, 262 * l], [246, 140], [266, 10], [268, -120], [246, -290], [150, -396], [0, -426], [-150, -396], [-246, -290]]; };
function ear(g, s, sk) { shape(g, [[s * 250, -70], [s * 300, -104], [s * 346, -70], [s * 342, 30], [s * 312, 120], [s * 262, 140]], { fill: sk[0], w: 8, inside: (g) => tone(g, [[s * 276, -52], [s * 312, -66], [s * 324, -10], [s * 300, 70], [s * 278, 60]], sk[2]) }); }
function head(g, c, e = {}) {
  const sk = skinOf(c), t = clamp(e.turn || 0, -1, 1), back = e.back; // turn: -1 looks left, 1 right
  headwear(g, c, true); hairBack(g, c);
  if (back) { ear(g, -1, sk); ear(g, 1, sk); if (!c.hair || c.hair === 'bald' || !(HAIRS[c.hair] || {}).sides) shape(g, faceShape({ ...c, long: .84 }), { fill: sk[0], w: 10, inside: (g) => tone(g, [[120, -420], [280, -300], [280, 300], [170, 330], [200, 0]], sk[2]) }); if (c.hair && c.hair !== 'bald') hairFront(g, c, true); headwearBack(g, c); if (c.braids) for (const s of [-1, 1]) braid(g, s * 170, 330, 560, hairOf(c), s, c.tie); return; }
  if (t < .5) ear(g, 1, sk); if (t > -.5) ear(g, -1, sk);
  const face = faceShape(c).map(([x, y]) => [x + t * (y > 120 ? 34 : 10), y]);
  shape(g, face, { fill: sk[0], w: 11, seed: 5, inside: (g) => {
    g.save(); g.translate(t * 40, 0);
    const f = t > .3 ? -1 : 1; g.save(); g.scale(f, 1); // the shadow lies on the far side
    tone(g, [[132, -420], [168, -270], [180, -120], [244, -40], [228, 40], [204, 104], [216, 156], [152, 236], [170, 306], [120, 440], [420, 440], [420, -420]], sk[2], { soft: false });
    tone(g, [[-190, 200], [-150, 214], [-136, 290], [-110, 356], [-170, 330]], mix(sk[0], sk[2], .6), { soft: false });
    tone(g, [[-176, -226, 1], [-60, -252], [60, -236], [28, -176], [-60, -156], [-150, -172]], sk[1]); tone(g, [[-236, 66], [-168, 118], [-104, 140], [-170, 158], [-224, 130]], sk[1]); g.restore();
    tone(g, [[-18, -40], [6, 40], [12, 120], [-8, 156], [-30, 120], [-24, 40]], sk[1]); tone(g, [[30, -60], [60, 40], [78, 150], [40, 214], [10, 190], [28, 90]], sk[2]);
    tone(g, [[-76, 384], [0, 398], [76, 384], [40, 424], [-40, 424]], sk[2]);
    if (c.stubble || c.beard) tone(g, [[-300, 90], [-214, 150], [-130, 196], [0, 184], [130, 196], [214, 150], [300, 90], [260, 460], [-260, 460]], c.beard ? hairOf(c)[0] : sk[2], c.beard ? {} : { seed: 2 });
    g.restore();
  } });
  if (c.beard === 'long') shape(g, [[-226, 200], [-150, 210], [0, 196], [150, 210], [226, 200], [190, 420], [90, 600], [0, 660], [-90, 600], [-190, 420]], { fill: hairOf(c)[0], w: 9, inside: (g) => { for (let i = -3; i < 4; i++) stroke(g, [[i * 50, 230], [i * 44, 430], [i * 20, 620]], 4, hairOf(c)[1], { sketch: 0 }); } });
  g.save(); g.translate(t * 78, e.nod ? e.nod * 40 : 0); g.scale(1 - Math.abs(t) * .1, 1);
  for (const s of [-1, 1]) { const far = Math.sign(t) === s ? Math.abs(t) : 0; at(g, s * (134 - far * 14), 0, [1 - far * .3, 1], 0, (g) => eye(g, s, sk, e, c)); }
  // brows
  const b = { calm: [0, 0], up: [-26, -6], worried: [-14, 30], angry: [16, -34], sad: [-6, 36], one: [0, 0] }[e.brows || (e.eyes === 'angry' ? 'angry' : e.eyes === 'sad' || e.eyes === 'crying' ? 'sad' : e.eyes === 'wide' ? 'up' : 'calm')], th = c.brow || 1;
  for (const s of [-1, 1]) { const o = b[0] + (e.brows === 'one' && s > 0 ? -34 : 0), inn = -b[1]; tone(g, [[s * 48, -108 + o + inn, 1], [s * 54, -134 + o + inn], [s * 128, -158 + o], [s * 218, -118 + o - inn * .3, 1], [s * 130, -134 + o + 5 * th]], c.old ? hairOf(c)[1] : hairOf(c)[0] === HAIR.white[0] ? '#77736b' : '#1b1715', { w: 0 }); }
  if (c.old || e.brows === 'worried' || e.brows === 'up' || c.lines) for (let i = 0; i < 3; i++) stroke(g, [[-120 + i * 12, -196 - i * 30], [-10, -210 - i * 30], [116 - i * 14, -194 - i * 30]], 3.6);
  // nose
  const np = t * 26; stroke(g, [[-78, 122], [-94, 158], [-82, 196], [-48, 206]], 7); stroke(g, [[78, 122], [94, 158], [82, 196], [48, 206]], 7); tone(g, [[-60 + np, 200], [-38 + np, 176], [-12 + np, 198], [12 + np, 198], [38 + np, 176], [60 + np, 200], [36 + np, 208], [0 + np, 214], [-36 + np, 208]], '#1a1412');
  if (Math.abs(t) > .3) stroke(g, [[Math.sign(t) * 40, -20], [Math.sign(t) * 70, 90], [Math.sign(t) * 104, 160], [Math.sign(t) * 60, 204]], 7);
  if (c.old || e.mouth === 'grin' || e.mouth === 'creepy' || e.mouth === 'grit') for (const s of [-1, 1]) stroke(g, [[s * 104, 186], [s * 152, 236], [s * 164, 296]], 5);
  if (c.nose === 'stud') tone(g, oval(-84, 176, 9), '#dcb14a'); if (c.nose === 'ring') { g.lineWidth = 7; g.strokeStyle = '#d2a63f'; g.beginPath(); g.arc(-74, 214, 22, 0, 7); g.stroke(); }
  at(g, t * 16, 290 * (c.long ?? 1) + (c.long > 1.05 ? -6 : 0), .96, 0, (g) => mouth(g, sk, e, c));
  if (c.moustache) shape(g, [[-126, 262], [-60, 226], [0, 236], [60, 226], [126, 262], [60, 262], [0, 258], [-60, 262]], { fill: hairOf(c)[0], w: 6 });
  if (c.bindi) tone(g, oval(0, -122, 17, 19), '#c0281f'); if (c.freckles) for (let i = 0; i < 12; i++) tone(g, oval((i % 2 ? 1 : -1) * (90 + (i * 37) % 80), 130 + (i * 23) % 46, 5), sk[3]);
  if (c.glasses) for (const s of [-1, 1]) { g.lineWidth = 11; g.strokeStyle = LINE; g.beginPath(); g.ellipse(s * 134, 4, 114, 94, 0, 0, 7); g.stroke(); stroke(g, [[s * 22, -4], [0, -14]], 10); }
  if (c.marks) for (const s of [-1, 1]) for (let i = 0; i < 3; i++) stroke(g, [[s * (150 + i * 24), 150], [s * (144 + i * 24), 214]], 7, c.marks === true ? sk[3] : c.marks);
  if (e.tears) for (const s of [-1, 1]) { const p = e.tears === true ? .6 : e.tears; if (e.mascara) shape(g, [[s * 134 - 30, 62], [s * 134 - 20, 60 + 340 * p], [s * 134 - 6, 70 + 250 * p], [s * 134 + 10, 60 + 390 * p], [s * 134 + 30, 62]], { fill: '#151312', w: 0 }); else { tone(g, [[s * 134 - 13, 60], [s * 134 - 11, 90 + 210 * p], [s * 134 + 11, 90 + 210 * p], [s * 134 + 13, 60]], '#dfe6e8'); shape(g, [[s * 134, 70 + 210 * p], [s * 134 + 17, 116 + 210 * p], [s * 134, 134 + 210 * p], [s * 134 - 17, 116 + 210 * p]], { fill: '#eef3f4', w: 4, sketch: 0 }); } }
  if (e.sweat) shape(g, [[196, -260], [222, -206], [196, -184], [172, -208]], { fill: '#dfe8ea', w: 5 });
  g.restore();
  if (c.hair && c.hair !== 'bald' && c.wear !== 'hijab') hairFront(g, c); if (c.braids) for (const s of [-1, 1]) braid(g, s * 296, 190, 480, hairOf(c), s, c.tie);
  headwear(g, c, false);
  if (c.earrings) for (const s of [-1, 1]) if (s * t < .5) shape(g, oval(s * 306, 178, 17, 26), { fill: '#d2a63f', w: 5 });
  if (e.lines) burst(g, 0, -60, 420, 620, e.lines === true ? '#efece3' : e.lines);
}
function headwearBack(g, c) { if (!c.wear) return; if (['veil', 'hijab'].includes(c.wear)) { const col = c.wearColor || '#7a3a30'; shape(g, [[-330, 640], [-352, 100], [-338, -230], [-236, -470], [0, -566], [236, -470], [338, -230], [352, 100], [330, 640]], { fill: col, w: 11, inside: (g) => { tone(g, [[120, -520], [360, -300], [380, 640], [220, 640], [230, -160]], dark(col, .4)); for (const x of [-160, -40, 90]) stroke(g, [[x, -300], [x * 1.3, 100], [x * 1.5, 620]], 5); } }); } else headwear(g, c, true); }
function burst(g, x, y, r1, r2, col = '#efece3', n = 14, seed = 1, from = 0, to = 6.283) { const R = I.rng(seed); for (let i = 0; i < n; i++) { const a = from + (to - from) * (i + R() * .5) / n, a1 = r1 * (.95 + .2 * R()), a2 = lerp(r1, r2, .5 + .5 * R()), w = .018 + .012 * R(); tone(g, [[x + Math.cos(a) * a1, y + Math.sin(a) * a1], [x + Math.cos(a - w) * a2, y + Math.sin(a - w) * a2], [x + Math.cos(a + w) * a2, y + Math.sin(a + w) * a2]], col, { soft: false }); } }

// ---------- hands ----------
// hand(g, x, y, size, angle, pose, skin): the wrist is at x,y and the fingers point along the angle. flip mirrors the thumb.
function hand(g, x, y, s, r, pose = 'open', sk = SKIN.tan, flip = 1) {
  at(g, x, y, [s, s * flip], r, (g) => {
    const fing = (px, py, a, len, w) => at(g, px, py, 1, a, (g) => { shape(g, [[-14, -w], [len * .5, -w * .96], [len - w * .5, -w * .8], [len + w * .3, 0], [len - w * .5, w * .8], [len * .5, w * .96], [-14, w]], { fill: sk[0], w: 7, inside: (g) => tone(g, [[-20, w * .1], [len + 30, w * .15], [len + 30, w * 2], [-20, w * 2]], sk[2]) }); stroke(g, [[len * .52, -w * .5], [len * .56, w * .4]], 3, LINE, { sketch: 0 }); });
    if (pose === 'fist' || pose === 'grip') { if (pose === 'grip') fing(40, 64, .5, 96, 25); shape(g, [[-10, -62], [70, -84], [150, -72], [178, -10], [160, 62], [80, 84], [-10, 62]], { fill: sk[0], w: 9, inside: (g) => { tone(g, [[-20, 26], [90, 40], [200, 20], [190, 120], [-20, 120]], sk[2]); for (const y of [-34, 0, 34]) stroke(g, [[112, y - 4], [172, y]], 5); } }); return; }
    if (pose === 'point') { fing(120, -46, -.02, 190, 27); shape(g, [[-10, -62], [90, -84], [152, -70], [170, 0], [150, 64], [70, 82], [-10, 62]], { fill: sk[0], w: 9, inside: (g) => { tone(g, [[-20, 30], [190, 24], [180, 120], [-20, 120]], sk[2]); stroke(g, [[110, -6], [164, -2]], 5); stroke(g, [[104, 28], [158, 30]], 5); } }); fing(50, 40, .3, 100, 25); return; }
    const sp = pose === 'flat' ? .05 : .24; if (pose === 'flat') fing(30, 58, .55, 120, 25); else fing(26, 58, .95, 132, 26);
    [[116, -56, -1.5, 128], [138, -20, -.5, 156], [138, 20, .45, 150], [116, 54, 1.4, 112]].forEach(([a, b, k, l]) => fing(a, b, k * sp, l, 25));
    shape(g, [[-14, -54], [60, -80], [132, -72], [156, 0], [128, 74], [54, 82], [-14, 54]], { fill: sk[0], w: 8, sketch: .4, inside: (g) => { tone(g, [[-20, 34], [60, 44], [170, 40], [160, 120], [-20, 120]], sk[2]); stroke(g, [[34, -40], [84, 0], [70, 60]], 4); stroke(g, [[96, -50], [106, 0], [104, 40]], 4); } });
  });
}
// a tube between points (arm, leg): fill + shadow on one side
function limb(g, p, w0, w1, col, lw = 9, shadow = 1) {
  const c = I.curve(p, false, 24), n = c.length, A = [], B = [], M = []; c.forEach((q, i) => { const a = c[Math.max(0, i - 1)], b = c[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, w = lerp(w0, w1, i / (n - 1)) / 2, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; if (i % 2 && i !== n - 1) return; A.push([q[0] + nx * w, q[1] + ny * w]); B.unshift([q[0] - nx * w, q[1] - ny * w]); M.unshift([q[0] - nx * w * .1 * shadow, q[1] - ny * w * .1 * shadow]); });
  shape(g, A.concat(B), { fill: col, w: lw, inside: (g) => tone(g, (shadow > 0 ? A : B.slice().reverse()).map(([x, y], i, l) => [x, y]).concat(M), dark(col, .38), { soft: false }) });
}
function ik(ax, ay, bx, by, l1, l2, bend) { let d = Math.hypot(bx - ax, by - ay); const m = (l1 + l2) * .999; if (d > m) { bx = ax + (bx - ax) * m / d; by = ay + (by - ay) * m / d; d = m; } const k = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d || 1), -1, 1)) * bend, a = Math.atan2(by - ay, bx - ax) + k; return [[ax + Math.cos(a) * l1, ay + Math.sin(a) * l1], [bx, by]]; }

// ---------- clothes ----------
function chest(g, c, W, top, bot, full, back) { // torso from the shoulders down; W: half shoulder width
  const k = c.top || 'tee', col = c.topColor || '#5a6b5c', d = dark(col, .4), sk = skinOf(c), h = bot - top, wb = full ? W * .82 : W * 1.04;
  const B = full ? [[-W * .42, top - 26], [-W * .86, top + 14], [-W, top + 90], [-W * .9, top + h * .5], [-wb, bot, 1], [wb, bot, 1], [W * .9, top + h * .5], [W, top + 90], [W * .86, top + 14], [W * .42, top - 26]] : [[-W * .3, top - 60], [-W * .72, top + 40], [-W * .96, top + 190], [-wb, bot, 1], [wb, bot, 1], [W * .96, top + 190], [W * .72, top + 40], [W * .3, top - 60]];
  shape(g, B, { fill: col, w: full ? 13 : 11, inside: (g) => {
    if (c.pattern) dots(g, c.pattern, -W - 40, top - 60, W * 2 + 80, h + 120, full ? 130 : 150);
    g.globalAlpha = c.pattern ? .5 : 1; tone(g, [[W * .34, top - 90], [W * .5, top + h * .3], [W * .36, top + h * .6], [W * .46, bot + 20], [W * 1.4, bot + 20], [W * 1.4, top - 90]], d); g.globalAlpha = 1;
    const y = top - 40, n = full ? .72 : 1; if (back) return;
    if (k === 'tee' || k === 'dress' || k === 'robe') { if (k === 'robe') { for (const s of [1, -1]) shape(g, [[s * -190 * n, y - 30], [s * -90 * n, y - 40], [s * 60 * n, y + 330 * n], [s * -60 * n, y + 380 * n]], { fill: c.trim || light(col, .35), w: 8, soft: false }); } else { tone(g, [[-170 * n, y - 40], [170 * n, y - 40], [120 * n, y + 96 * n], [0, y + 138 * n], [-120 * n, y + 96 * n]], sk[0]); tone(g, [[40, y - 60], [170 * n, y - 40], [120 * n, y + 96 * n], [20, y + 130 * n], [70 * n, y + 30]], sk[2]); stroke(g, [[-176 * n, y - 30], [-120 * n, y + 96 * n], [0, y + 138 * n], [120 * n, y + 96 * n], [176 * n, y - 30]], 9, c.trim || LINE); } }
    if (k === 'suit' || k === 'shirt' || k === 'uniform' || k === 'coat') {
      if (k === 'suit') { shape(g, [[-150 * n, y - 40], [150 * n, y - 40], [0, y + 520 * n]], { fill: '#e6e2d6', w: 7, soft: false }); shape(g, [[-30 * n, y + 66 * n], [30 * n, y + 66 * n], [48 * n, y + 330 * n], [0, y + 420 * n], [-48 * n, y + 330 * n]], { fill: c.tie || '#7c2622', w: 7, soft: false }); shape(g, [[-34 * n, y + 40 * n], [34 * n, y + 40 * n], [24 * n, y + 92 * n], [-24 * n, y + 92 * n]], { fill: c.tie || '#7c2622', w: 7 });
        for (const s of [-1, 1]) { shape(g, [[s * 150 * n, y - 44], [s * 20, y + 540 * n], [s * 190 * n, y + 300 * n], [s * 150 * n, y + 240 * n], [s * 236 * n, y + 214 * n]], { fill: s > 0 ? d : col, w: 8, soft: false }); shape(g, [[s * 128 * n, y - 60], [0, y + 60 * n], [s * 96 * n, y + 150 * n], [s * 172 * n, y + 0]], { fill: s > 0 ? '#b3afa4' : '#e6e2d6', w: 7, soft: false }); } }
      else { stroke(g, [[0, y + 80 * n], [6, y + h * .5], [0, bot]], 6); for (let i = 1; i < 5; i++) tone(g, oval(16, y + 90 * n + i * 130 * n, 11), dark(col, .6)); for (const s of [-1, 1]) shape(g, [[s * 130 * n, y - 60], [0, y + 70 * n], [s * 110 * n, y + 176 * n], [s * 196 * n, y + 20]], { fill: c.trim || (s > 0 ? d : light(col, .12)), w: 8, soft: false }); if (k === 'uniform') shape(g, [[0, y + 96 * n], [-92 * n, y + 60 * n], [-84 * n, y + 170 * n], [0, y + 124 * n], [84 * n, y + 170 * n], [92 * n, y + 60 * n]], { fill: '#a32d28', w: 8 }); }
    }
    if (k === 'turtle') { shape(g, [[-130 * n, y - 90], [130 * n, y - 90], [150 * n, y + 40], [-150 * n, y + 40]], { fill: col, w: 8, inside: (g) => { for (let i = -5; i < 6; i++) stroke(g, [[i * 26, y - 90], [i * 28, y + 40]], 4); } }); }
    if (k === 'hoodie') { shape(g, [[-230 * n, y - 30], [0, y + 150 * n], [230 * n, y - 30], [150 * n, y + 180 * n], [0, y + 230 * n], [-150 * n, y + 180 * n]], { fill: d, w: 8 }); for (const s of [-1, 1]) stroke(g, [[s * 50, y + 210 * n], [s * 56, y + 400 * n]], 8, light(col, .5)); }
    if (k === 'shawl') for (let i = 0; i < 5; i++) stroke(g, [[-W, top + 120 + i * 120], [-W * .2, top + 60 + i * 130], [W * .7, top - 60 + i * 90]], 6, i ? LINE : c.trim || '#d2a63f');
    if (c.necklace) for (let i = -5; i <= 5; i++) shape(g, oval(i * 30, y + 150 * n - i * i * 5, 14), { fill: c.necklace === true ? '#d2a63f' : c.necklace, w: 4, sketch: 0 });
    if (full) for (let i = 0; i < 2; i++) stroke(g, [[-W * .5, top + h * (.42 + i * .22)], [-W * .1, top + h * (.46 + i * .22)], [W * .2, top + h * (.4 + i * .22)]], 5);
  } });
}
function neck(g, c, y1, w = 120, t = 0) { const sk = skinOf(c); shape(g, [[-w + t * 20, 250], [w + t * 20, 250], [w * .96, y1 - 30], [w * 1.3, y1 + 40], [-w * 1.3, y1 + 40], [-w * .96, y1 - 30]], { fill: sk[0], w: 9, inside: (g) => { tone(g, [[-w * 2, 240], [w * 2, 240], [w * 2, 420], [w * .4, 470], [-w * 2, 430]], sk[3]); tone(g, [[w * .3, 380], [w * 2, 380], [w * 2, y1 + 60], [w * .5, y1 + 60]], sk[2]); } }); }

// bust(g, person, { x, y, s, tilt, ...face }): close-up. x,y: between the eyes. s 1 = the face fills the width
function bust(g, c, o = {}) {
  at(g, o.x ?? 540, o.y ?? 700, (o.s ?? 1) * (c.size || 1), o.lean || 0, (g) => {
    const W = c.shoulder || (c.kid ? 430 : c.woman ? 500 : 590), t = o.turn || 0;
    if (c.wear === 'veil') shape(g, [[-330, 300], [-430, 620], [-W - 40, 900], [-W - 60, 1700], [W + 60, 1700], [W + 40, 900], [430, 620], [330, 300]], { fill: dark(c.wearColor || '#7a3a30', .25), w: 10 });
    if (o.back) { neck(g, c, 560); chest(g, c, W, 560, 1700, false, true); at(g, 0, 0, 1, o.tilt || 0, (g) => head(g, c, o)); return; }
    neck(g, c, 560, c.kid || c.woman ? 112 : 142, t); chest(g, c, W, 560, 1700, false, false); at(g, 0, 60, 1, o.tilt || 0, (g) => at(g, 0, -60, 1, 0, (g) => head(g, c, o)));
  });
  for (const h of o.hands || []) arm(g, c, h);
}
// arm: comes into the picture from `from` to `to` { from, to, s, pose, bend, flip }
function arm(g, c, h) { const s = h.s ?? 1, sk = skinOf(c), r = h.r ?? Math.atan2(h.to[1] - h.from[1], h.to[0] - h.from[0]), bare = h.bare; const m = [lerp(h.from[0], h.to[0], .5) + (h.bend || 0), lerp(h.from[1], h.to[1], .5) + (h.bendY || 0)]; const p = [h.from, m, h.to];
  limb(g, p, 150 * s, 96 * s, sk[0], 9 * Math.sqrt(s), h.flip || 1); if (!bare) { const q = [h.from, [lerp(h.from[0], m[0], .6), lerp(h.from[1], m[1], .6)], [lerp(m[0], h.to[0], .56), lerp(m[1], h.to[1], .56)]]; limb(g, q, 214 * s, 150 * s, c.sleeve || c.topColor || '#5a6b5c', 10 * Math.sqrt(s), h.flip || 1); }
  if (h.under) h.under(g); hand(g, h.to[0], h.to[1], s * .98, r, h.pose || 'open', sk, h.flip || 1); }

// body(g, person, { x, y, s, pose, L:[x,y], R:[x,y], ...face }): x,y is the ground between the feet. s 1 = 1000 px tall.
// L and R: where the hands are, in units of the figure (0,0 = the middle of the chest, 100 = about a head wide)
const POSES = { stand: { L: [-170, 250], R: [170, 250] }, hips: { L: [-150, 170], R: [150, 170] }, up: { L: [-210, -310], R: [210, -310] }, hug: { L: [120, 60], R: [160, 30] }, pray: { L: [-14, 60], R: [14, 60] }, face: { L: [-60, -190], R: [60, -190] }, reach: { L: [60, 90], R: [290, -10] }, walk: { L: [-150, 230], R: [170, 200], step: 1 }, sit: { L: [-90, 250], R: [90, 250], sit: 1 }, kneel: { L: [-90, 220], R: [90, 220], kneel: 1 }, point: { L: [-160, 240], R: [300, -60], hr: 'point' }, carry: { L: [-90, 90], R: [90, 90] } };
function body(g, c, o = {}) {
  const P = { ...POSES[o.pose || 'stand'], ...o }, H = c.kid ? .74 : 1, f = o.flip ? -1 : 1, S = (o.s ?? 1) * (c.size || 1), sk = skinOf(c), col = c.topColor || '#5a6b5c', leg = c.legColor || '#33363f', shoe = c.shoe || '#231d1a';
  const HS = c.kid ? .27 : .235, W = c.kid ? 76 : c.woman ? 88 : 108, hip = P.sit ? -250 : P.kneel ? -230 : c.kid ? -290 : -400, sh = hip - (c.kid ? 200 : 290), armL = c.kid ? 118 : 160, ll = -hip / 2;
  at(g, o.x ?? 540, o.y ?? 1500, [S * f, S], o.r || 0, (g) => {
    if (!o.noShadow && !P.air) { g.globalAlpha *= .45; tone(g, oval(0, 6, 190 * H + (P.kneel || P.sit ? 70 : 0), 26), '#15130f'); g.globalAlpha /= .45; }
    const st = P.step ? P.step * 70 : 0, legs = c.bottom || (c.woman ? 'skirt' : 'pants'), lc = legs === 'pants' ? leg : c.legs || sk[0];
    const foot = (x, y, d = 1) => shape(g, [[x - 26 * d, y - 40], [x + 22 * d, y - 40], [x + 70 * d, y - 14], [x + 72 * d, y + 6], [x - 32 * d, y + 6]], { fill: shoe, w: 6 });
    if (P.sit) { for (const s of [-1, 1]) { limb(g, [[s * 74 * H, hip + 70], [s * 78 * H, -24]], 74 * H, 58 * H, lc, 7); foot(s * 78 * H, 0, s); limb(g, [[s * 38 * H, hip - 20], [s * 76 * H, hip + 84]], 104 * H, 96 * H, lc, 7); } }
    else if (P.kneel) { for (const s of [1, -1]) { limb(g, [[s * 34 + 40, -40], [s * 24 - 130, -26]], 84 * H, 58 * H, lc, 7); shape(g, [[s * 24 - 120, -52], [s * 24 - 190, -44], [s * 24 - 196, 4], [s * 24 - 124, 4]], { fill: shoe, w: 6 }); limb(g, [[s * 34, hip - 6], [s * 34 + 46, -40]], 106 * H, 86 * H, lc, 7); } }
    else for (const s of [-1, 1]) { const fx = s * 48 * H + st * s, k = ik(s * 42 * H, hip, fx, -24, ll, ll, s > 0 ? .1 : -.1)[0]; limb(g, [[s * 42 * H, hip - 10], k, [fx, -24]], (legs === 'pants' ? 100 : 74) * H, (legs === 'pants' ? 74 : 50) * H, lc, 7); foot(fx, 0, P.step ? 1 : s); }
    if (c.wear === 'veil') shape(g, [[-70, sh - 60], [-W - 30, sh + 60], [-W - 40, hip + 90], [W + 40, hip + 90], [W + 30, sh + 60], [70, sh - 60]], { fill: dark(c.wearColor || '#7a3a30', .3), w: 7 });
    const hx = (P.lean || 0) * 100, armAt = (s, T, front) => { const ax = s * W * .86 + hx, ay = sh + 34, tx = T[0] * (c.kid ? .74 : 1) + hx, ty = sh + 130 + T[1] * (c.kid ? .74 : 1), [e, h] = [1, -1].map((q) => ik(ax, ay, tx, ty, armL, armL, q)).sort((u, v) => { const k = (e) => T[2] === undefined ? (e[0] - ax) * s * .45 + (e[1] - ay) : e[0] * T[2]; return k(v[0]) - k(u[0]); })[0]; limb(g, [e, h], 46 * H + 8, 34 * H + 6, c.bare ? sk[0] : mix(col, sk[0], c.short ? 1 : 0), 7, s); limb(g, [[ax, ay], [(ax + e[0]) / 2, (ay + e[1]) / 2], e], 66 * H + 6, 50 * H + 8, c.bare ? sk[0] : c.sleeve || col, 7, s); const a = Math.atan2(h[1] - e[1], h[0] - e[0]); hand(g, h[0], h[1], (c.kid ? .3 : .34), P[s < 0 ? 'rl' : 'rr'] ?? a, P[s < 0 ? 'hl' : 'hr'] || P.hands || 'open', sk, s); };
    const headAt = () => at(g, hx * 1.3 + (P.hx || 0), sh - (c.kid ? 116 : 112) + (P.hy || 0), HS, o.tilt || 0, (g) => head(g, c, o));
    if (P.behind) for (const s of [-1, 1]) if (P.behind === true || P.behind === s) armAt(s, s < 0 ? P.L : P.R);
    at(g, hx, sh, .235, 0, (g) => neck(g, c, 110 / .235 * .55 + 220, 100)); // short neck
    g.save(); if (P.lean) { const k = hx / (sh - hip); g.transform(1, 0, k, 1, -k * hip, 0); }
    if (legs !== 'pants') { const L = legs === 'long' ? -hip - 24 : -hip * .52, y1 = hip + L, w1 = W * (legs === 'long' ? 1.5 : 1.34); shape(g, [[-W * .8, hip - 30, 1], [W * .8, hip - 30, 1], [w1, y1 - 10, 1], [w1 * .4, y1 + 8], [-w1 * .4, y1 + 8], [-w1, y1 - 10, 1]], { fill: c.skirt || col, w: 7, inside: (g) => { if (c.pattern && !c.skirt) at(g, 0, 0, .5, 0, (g) => dots(g, c.pattern, -500, hip * 2 - 100, 1000, L * 2 + 200, 110)); tone(g, [[W * .24, hip - 40], [w1 * 1.2, hip - 40], [w1 * 1.2, y1 + 20], [w1 * .34, y1 + 20]], dark(c.skirt || col, .4)); for (const x of [-.6, -.2, .3]) stroke(g, [[x * W, hip], [x * w1 * 1.2, y1]], 5); if (c.trim) stroke(g, [[-w1, y1 - 14], [0, y1 + 2], [w1, y1 - 14]], 7, c.trim); } }); }
    g.save(); g.translate(0, sh); g.scale(.5, .5); chest(g, c, W * 2, 0, (hip - sh) * 2, true, o.back); g.restore(); g.restore();
    if (c.belt) shape(g, [[-W * .8, hip - 34], [W * .8, hip - 34], [W * .8, hip - 8], [-W * .8, hip - 8]], { fill: c.belt, w: 5, soft: false });
    if (o.handsFirst) { for (const s of [-1, 1]) if (!P.behind || P.behind === -s) armAt(s, s < 0 ? P.L : P.R); headAt(); } else { headAt(); if (P.behind !== true) for (const s of [-1, 1]) if (P.behind !== s) armAt(s, s < 0 ? P.L : P.R); }
  });
}
module.exports = { SKIN, HAIR, HAIRS, head, bust, body, hand, arm, limb, burst, dots, ik, skinOf, hairOf, eye };
