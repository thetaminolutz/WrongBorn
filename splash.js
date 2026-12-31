// Opening animation: a blue glow swerves through the dark, gathers into an iris, and the white of an eye stretches out of it,
// right in front of you. It swings over and draws back.
// Its needle stops in the wrong direction and trembles, blood creeps into the white, black rays close in. Then it snaps north:
// everything bursts into the colours of the rainbow, the letters are thrown on and turn the right way up. A lid with
// long lashes falls, dark against the light, the light is sucked in and the home screen bounces out of complete darkness.
// Once per app start; a tap skips it.
(() => {
  // iPhones run page scripts at 60 frames a second at most. A canvas drawn by a worker with its own timer is not held
  // back by that and reaches 120. engine(canvas, post, nextFrame) returns its message handler. It is sent to the worker
  // as text, so it can only use what is inside it. Without worker canvases it runs right here instead.
  function pacer() {
    const STEP = 1000 / 120, soon = new MessageChannel();
    let run = null, due = 0;
    const check = () => {
      const now = performance.now();
      if (!run) return;
      if (now >= due - .2) { const f = run; run = null; return f(now); }
      if (due - now > 6) setTimeout(check, due - now - 2); // timers wait 4 ms at least; the rest is counted down
      else soon.port2.postMessage(0);
    };
    soon.port1.onmessage = check;
    return (f) => { const now = performance.now(); due += STEP; if (due < now - STEP) due = now; run = f; check(); };
  }
  window.offMain = (engine, canvas, onmessage, here) => {
    try {
      if (here) throw 0;
      const code = `const nextFrame = (${pacer})(), engine = ${engine}; let on;
        onmessage = (e) => on ? on(e.data) : (on = engine(e.data, (m) => postMessage(m), nextFrame));`;
      const worker = new Worker(URL.createObjectURL(new Blob([code], { type: 'text/javascript' })));
      const off = canvas.transferControlToOffscreen();
      worker.onmessage = (e) => onmessage(e.data);
      worker.postMessage(off, [off]);
      return { post: (m, move = []) => worker.postMessage(m, move), stop: () => worker.terminate() };
    } catch {
      return { post: engine(canvas, onmessage, (f) => requestAnimationFrame(f)), stop() {} };
    }
  };

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  function scene(canvas, post, nextFrame) {
    const WAKE = 1.2, SWING = 1.85, SNAP = 3.3, OUT = 4.35, SHUT = .44, END = OUT + SHUT + .46; // seconds
    const W = 330, H = 177, R = 78.5, HALF = W / 2 - 1, LOW = 20, PAD = 24; // the eye's size on a 430 px wide screen; closed, the lids meet LOW under the middle
    const LETTERS = [[0, 129], [146, 225], [237, 346], [360, 446], [465, 555], [575, 655], [668, 777], [791, 870], [886, 972]]; // where each letter stands in wordmark.webp
    const sheet = (a, b) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(a, b) : Object.assign(document.createElement('canvas'), { width: a, height: b }));
    const screen = canvas.getContext('2d'), tiny = sheet(46, 32), small = tiny.getContext('2d'), mist = sheet(16, 11), faint = mist.getContext('2d'), AIR = .3; // the light around the eye is drawn at this size and blown up: soft and cheap
    let k, dpr, midX, midY, w, h, eye, iris, needle, word, part, g, sky, air, t0 = 0;
    const clamp = (x) => Math.max(0, Math.min(1, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, x) => a + (b - a) * x;
    const spring = (t, f = 9, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t)); // swings a little past its end
    const dice = (i, n = 1) => { const x = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return x - Math.floor(x); }; // always the same chance
    // the worst moment: from 0 to 1 while the needle is stuck, gone with the snap
    const fear = (t) => soft((t - SNAP + .8) / .7) * (t < SNAP ? 1 : Math.exp(-14 * (t - SNAP)));
    const thump = (x) => (x <= 0 ? 0 : x / .07 * Math.exp(1 - x / .07)); // one stroke of a heart
    // how far the lids are apart: they fall faster and faster
    const lids = (t) => 1 - clamp((t - OUT - .06) / (SHUT - .06)) ** 2.1;
    // from the round glow (0) to the eye (1): it stretches a little too far
    const form = (t) => { const c = soft((t - WAKE - .02) / .8) - 1; return 1 + 2.3 * c ** 3 + 1.3 * c ** 2; };
    // the pendulum: -1 is left, 1 right
    const swing = (t) => { const s = clamp((t - WAKE - .28) / (SWING - .28)); return -Math.cos(2.5 * Math.PI * s) * (1 - s * s) ** 1.15; };
    const arc = (s, x) => { if (Math.abs(s) < .5) return s * (1 - (x / HALF) ** 2); const r = (HALF * HALF + s * s) / (2 * Math.abs(s)); return Math.sign(s) * (Math.sqrt(r * r - x * x) - r + Math.abs(s)); };
    const top = (v, x) => -arc(mix(-LOW, H / 2, v), x), low = (v, x) => arc(mix(LOW, H / 2, v), x), STEPS = 40, at = (i) => -HALF + HALF * i / (STEPS / 2);
    const upper = (g, v, join) => { for (let i = 0; i <= STEPS; i++) g[i || join ? 'lineTo' : 'moveTo'](at(i), top(v, at(i))); };
    const back = (g, y, v) => { for (let i = STEPS; i >= 0; i--) g.lineTo(at(i), y(v, at(i))); };
    // the outline on the way from a circle around the iris to the eye
    const morph = (g, m, cx, cy, r) => { for (let i = 0; i < STEPS * 2; i++) { const n = i < STEPS ? i : STEPS * 2 - i, a = Math.PI * n / STEPS, up = i < STEPS ? -1 : 1, x = at(n); g[i ? 'lineTo' : 'moveTo'](mix(cx - r * Math.cos(a), x, m), mix(cy + up * r * Math.sin(a), up < 0 ? top(1, x) : low(1, x), m)); } g.closePath(); };
    const glow = (q, c, x, y, rx, ry, a) => { if (a < .004) return; q.save(); q.translate(x, y); q.scale(1, ry / rx); const G = q.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [o, f] of [[0, 1], [.3, .62], [.6, .22], [.82, .06], [1, 0]]) G.addColorStop(o, `rgba(${c}, ${a * f})`); q.fillStyle = G; q.fillRect(-rx, -rx, rx * 2, rx * 2); q.restore(); };
    // fine veins from the corners and the lids towards the iris
    const VEINS = Array.from({ length: 18 }, (_, i) => {
      const side = i % 2 ? 1 : -1, end = i < 10; let x = side * (end ? 158 : 30 + 90 * dice(i, 2)), y = end ? (dice(i) - .5) * 12 : (i % 4 < 2 ? 1 : -1) * 84, a = Math.atan2((dice(i, 3) - .5) * (end ? 120 : 60) - y, side * 62 - x);
      const line = [[x, y]]; for (let n = 0; n < 7; n++) { a += (dice(i * 9 + n, 4) - .5) * .9; x += Math.cos(a) * 11; y += Math.sin(a) * 11; line.push([x, y]); } return line;
    });
    // The light behind the eye with black rays in it: they close in with the fear and are blown away by the snap.
    function light(t, v, zoom, x, y) {
      const q = air, u = t - SNAP, hit = u > 0 ? 1 - Math.exp(-5 * u) : 0, bad = fear(t), gone = soft((t - OUT - SHUT - .1) / .26), last = soft((t - OUT + .1) / .35), size = (1 - .9 * gone) * zoom;
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalCompositeOperation = 'source-over'; q.clearRect(0, 0, sky.width, sky.height);
      q.setTransform(AIR * k, 0, 0, AIR * k, (midX + x * k) * AIR, (midY + y * k) * AIR); q.scale(size, size); q.globalCompositeOperation = 'lighter';
      const on = (1 - gone) * (clamp(v) * (u > 0 ? .15 : mix(.27, .5, bad)) + (u > 0 ? .75 * Math.exp(-3.6 * u) : 0) + .2 * last) + .3 * Math.sin(Math.PI * gone), far = (105 + 70 * hit) * (1 - .8 * bad), wide = 235 + 190 * hit;
      if (on > .004) {
        for (const [i, c] of [[0, '255, 40, 70'], [1, '255, 150, 40'], [2, '60, 220, 120'], [3, '40, 150, 255'], [4, '130, 80, 255'], [5, '255, 50, 170']]) { const a = i * Math.PI / 3 + t * .55; glow(q, c, Math.cos(a) * far * 1.25, Math.sin(a) * far, wide, wide * 1.15, on * (i ? 1 - .97 * bad : 1 + .7 * bad)); }
        const show = soft((t - WAKE - .15) / .5) * (1 - soft((u - .35) / .5)), near = mix(168 + 20 * Math.sin(t * 2.6), 100, bad) + 1100 * hit;
        if (show > .004) {
          q.globalCompositeOperation = 'destination-out'; q.fillStyle = `rgba(0, 0, 0, ${show})`; q.beginPath();
          for (let i = 0; i < 34; i++) {
            const a = (i + .75 * dice(i)) * Math.PI / 17 + t * .1, r = near * (.72 + .75 * dice(i, 2)) * (1 + .07 * bad * Math.sin(t * 60 + i * 5)), b = (.022 + .075 * dice(i, 3)) * (1 + .9 * bad), R2 = 1500, c = Math.cos(a), n = Math.sin(a);
            q.moveTo(c * r * 1.45, n * r); q.lineTo(Math.cos(a - b) * R2 * 1.2, Math.sin(a - b) * R2); q.lineTo(Math.cos(a + b) * R2 * 1.2, Math.sin(a + b) * R2);
          }
          q.fill();
        }
      }
      q.globalCompositeOperation = 'lighter';
      // two waves run out of it
      for (const late of [0, .1]) {
        const n = (u - late) / .7; if (n <= 0 || n >= 1) continue;
        const e = 1 - (1 - n) ** 2.6, far = 90 + 760 * e, thin = mix(.3, .1, e), G = q.createRadialGradient(0, 0, far * (1 - thin), 0, 0, far), c = late ? '110, 120, 255' : '255, 150, 90', a = (1 - n) ** 1.6;
        for (const [o, f] of [[0, 0], [.55, .16], [.86, .55], [.95, 1], [1, 0]]) G.addColorStop(o, `rgba(${o === .95 ? '255, 236, 220' : c}, ${a * f})`); q.fillStyle = G; q.beginPath(); q.arc(0, 0, far, 0, 7); q.fill();
      }
    }
    function drawEye(t, v) { // on its own sheet, so that it can fade and blur as one
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, part.width, part.height); g.scale(part.width / (W + PAD * 2), part.height / (H + PAD * 2)); g.translate(W / 2 + PAD, H / 2 + PAD); g.imageSmoothingQuality = 'high';
      const side = swing(t), wide = R * mix(.42, 1, spring(t - WAKE + .1, 6, 5.5)), m = form(t);
      g.save(); g.beginPath(); if (m < 1 || t < WAKE + .82) morph(g, m, 62 * side, -8 * side * side, wide); else { upper(g, v); back(g, low, v); g.closePath(); } g.clip();
      const still = soft((t - WAKE - SWING + .05) / .2); // from here on it is the picture of the logo
      if (still < 1) { const G = g.createLinearGradient(0, -H / 2, 0, H / 2); G.addColorStop(0, '#e6ebf5'); G.addColorStop(.55, '#dde4f1'); G.addColorStop(1, '#aeb8cb'); g.fillStyle = G; g.fillRect(-W / 2, -H, W, H * 2); }
      if (still > 0) { g.globalAlpha = still; g.drawImage(eye, -W / 2, -H / 2, W, H); g.globalAlpha = 1; }
      const bad = fear(t);
      if (bad > .01) { // blood creeps in
        for (const x of [-1, 1]) glow(g, '190, 20, 30', x * 160, 0, 130, 100, .5 * bad);
        g.strokeStyle = '#b3121f'; g.lineCap = g.lineJoin = 'round';
        VEINS.forEach((line, i) => { const n = clamp(bad * 1.5 - dice(i, 6) * .5) * (line.length - 1); g.lineWidth = i < 10 ? 1.7 : 1.1; g.globalAlpha = .75 * clamp(bad * 3); g.beginPath(); g.moveTo(...line[0]); for (let m = 1; m <= Math.ceil(n); m++) { const f = Math.min(1, n - m + 1), [a, b] = line[m - 1], [c, d] = line[m]; g.lineTo(mix(a, c, f), mix(b, d, f)); } g.stroke(); });
        g.globalAlpha = 1;
      }
      // it swings like a pendulum: let go on the left, over to the right, a little back, and to rest looking at you; at the
      // sides it is a bit higher, leans over and gets narrower, because the eyeball is round
      g.save(); g.translate(62 * side, -8 * side * side); g.rotate(-.24 * side); g.scale(1 - .09 * side * side, 1);
      if (still < 1) { const G = g.createRadialGradient(0, 4, wide * .9, 0, 4, wide * 1.25); G.addColorStop(0, `rgba(30, 45, 80, ${.34 * (1 - still)})`); G.addColorStop(1, 'rgba(30, 45, 80, 0)'); g.fillStyle = G; g.beginPath(); g.arc(0, 4, wide * 1.25, 0, 7); g.fill(); }
      g.save(); g.rotate(-3.6 * (1 - soft((t - WAKE + .4) / (SWING + .4)))); g.drawImage(iris, -wide * 1.011, -wide * 1.011, wide * 2.022, wide * 2.022); g.restore();
      // the needle races, stops in the wrong direction, trembles, and snaps north
      if (bad > .01) { g.fillStyle = `rgba(20, 0, 8, ${.42 * bad})`; g.beginPath(); g.arc(0, 0, wide, 0, 7); g.fill(); }
      const u = t - SNAP, stop = clamp((t - WAKE + .4) / (SNAP - .3 - WAKE + .4)), WRONG = 2.45;
      const a = u < 0 ? WRONG - Math.PI * 9 * (1 - stop) ** 2.1 + (.03 + .09 * bad) * Math.sin(t * 95) * soft((stop - .97) / .03) : WRONG * Math.exp(-7.5 * u) * Math.cos(12 * u);
      g.rotate(a); g.globalAlpha = soft((t - WAKE - .12) / .3); g.shadowColor = 'rgba(20, 40, 90, .45)'; g.shadowBlur = 9 * k * dpr; g.shadowOffsetY = 3 * k * dpr; g.drawImage(needle, -wide * .23, -wide * .735, wide * .46, wide * 1.471); g.shadowColor = 'transparent'; g.globalAlpha = 1;
      g.restore();
      if (t > OUT) { // the shadow of the falling lid; the eye goes dark before the lids meet: no line is left
        g.strokeStyle = '#04060c'; for (const b of [54, 34, 18]) { g.globalAlpha = .24 * clamp(1.05 - v); g.lineWidth = b; g.beginPath(); upper(g, v); g.stroke(); }
        g.globalAlpha = 1 - soft((v - .05) / .42); g.fillStyle = '#000'; g.fillRect(-W, -H, W * 2, H * 2);
      }
      g.restore(); g.globalAlpha = 1;
    }

    // The falling lid, black against the light. Its lashes sprout, come towards you on the way down and point down in the end.
    function lashes(q, t, v) {
      const grow = soft((t - OUT + .2) / .24); if (grow <= 0) return;
      const late = t - OUT - SHUT, turn = mix(-1, 1, soft(1 - lids(t - .025))) - (late > 0 ? .3 * Math.exp(-9 * late) * Math.sin(24 * late) : 0);
      const dark = 1 - soft((late - .1) / .2), G = q.createLinearGradient(0, -H / 2, 0, LOW); G.addColorStop(0, `rgb(${46 * dark}, ${20 * dark}, ${44 * dark})`); G.addColorStop(.45, `rgb(${22 * dark}, ${9 * dark}, ${24 * dark})`); G.addColorStop(1, '#000');
      q.lineCap = q.lineJoin = 'round'; q.strokeStyle = '#000';
      q.beginPath(); upper(q, 1); back(q, top, v); q.closePath(); q.fillStyle = G; q.fill();
      const fold = soft((.72 - v) / .5); // the fold in the lid
      if (fold > .01) { q.globalAlpha = .8 * fold; q.lineWidth = 3; q.beginPath(); for (let i = 5; i <= 35; i++) { const x = at(i); q[i > 5 ? 'lineTo' : 'moveTo'](x, mix(top(1, x), top(v, x), .3)); } q.stroke(); q.globalAlpha = 1; }
      q.lineCap = 'butt'; q.lineWidth = 8 * grow; q.beginPath(); upper(q, v); q.stroke();
      q.fillStyle = '#000'; q.beginPath();
      for (let i = 0; i < 17; i++) { // thick at the root, bent outwards, every second one shorter
        const f = i / 8 - 1, x = f * HALF * .96, y = top(v, x), long = (62 + 14 * Math.abs(f) + 8 * dice(i, 12) - 15 * (i % 2)) * grow, dx = (f * .95 + (dice(i, 13) - .5) * .14) * long, dy = turn * long * (1 - .42 * f * f), b = (4.6 - i % 2) * grow * (dx < 0 ? -1 : 1);
        q.moveTo(x - b, y); q.bezierCurveTo(x - b * .8 + dx * .06, y + dy * .5, x - b * .3 + dx * .42, y + dy * .92, x + dx, y + dy); q.bezierCurveTo(x + b * .5 + dx * .4, y + dy * .74, x + b * .9 + dx * .08, y + dy * .36, x + b, y); q.closePath();
      }
      q.fill();
    }

    function frame(now) {
      t0 ||= now;
      const q = screen, t = (now - t0) / 1000, v = lids(t), m = t < WAKE ? 0 : form(t), u = t - SNAP, bad = fear(t), blow = u > 0 ? Math.exp(-7 * u) : 0, out = soft((t - OUT) / SHUT);
      // the camera: close up, slowly back, a little nearer again with the fear, thrown back by the snap, pulled in at the end
      const zoom = 1 + .7 * (1 - soft((t - WAKE - .15) / 1.6)) + .07 * bad + (u > 0 ? .24 * Math.min(1, u / .035) * Math.exp(-6.5 * u) * Math.cos(9 * u) : 0) + .08 * out;
      const late = t - OUT - SHUT, shake = 2.6 * bad ** 2 + 11 * blow + (late > 0 ? 5 * Math.exp(-11 * late) : 0), jx = shake * Math.sin(t * 83), jy = shake * Math.sin(t * 71 + 1.3);
      q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, canvas.width, canvas.height); q.imageSmoothingQuality = 'high';
      light(t, m, zoom, jx, jy);
      // The glow: it swerves through the dark with a tail, its heart beats, and it settles where the iris will be.
      const pulse = thump(t - .1) + .7 * thump(t - .31) + thump(t - .86) + .7 * thump(t - 1.07), side = swing(t), dream = soft(t / .35) * (1 - soft((t - WAKE - .15) / .75));
      if (dream > .004) for (let i = 6; i >= 0; i--) {
        const n = Math.max(0, t - i * .042), home = soft((n - WAKE + .32) / .42), round = soft((n - WAKE + .3) / .5), f = 1 - i / 7;
        const x = mix(66 * Math.sin(n * 5.2) - 24 * Math.sin(n * 11), 62 * side, home), y = mix(LOW * .4 + 24 * Math.sin(n * 6.8 + .9), -8 * side * side, home), big = (1 + .28 * pulse) * (.55 + .45 * f);
        glow(air, i % 2 ? '120, 90, 255' : '70, 150, 255', x, y, mix(92, 122, round) * big, mix(42, 122, round) * big, dream * (i ? .2 * f * (1 - .7 * round) : .75));
        if (!i) glow(air, '200, 228, 255', x, y, mix(34, 62, round) * big, mix(18, 62, round) * big, dream * (.55 + .25 * pulse));
      }
      q.imageSmoothingQuality = 'low'; q.drawImage(sky, 0, 0, canvas.width, canvas.height); q.imageSmoothingQuality = 'high'; // blown up it is soft anyway
      q.setTransform(dpr * k, 0, 0, dpr * k, (midX + jx * k) * dpr, (midY + jy * k) * dpr);
      // sparks, thrown out by the snap
      if (u > 0 && u < .8) { q.save(); q.globalCompositeOperation = 'lighter'; q.lineCap = 'round'; for (let i = 0; i < 44; i++) { const n = u / (.4 + .4 * dice(i, 7)); if (n >= 1) continue; const a = (i + dice(i, 8)) * Math.PI / 22, reach = 240 + 330 * dice(i, 9), e = 1 - (1 - n) ** 3, f = 1 - (1 - Math.max(0, n - .13)) ** 3, c = Math.cos(a) * 1.05, d = Math.sin(a); q.strokeStyle = `hsla(${i * 360 / 44 + 10}, 100%, 66%, ${(1 - n) ** .8})`; q.lineWidth = 1.2 + 2.6 * dice(i, 10) * (1 - n); q.beginPath(); q.moveTo(c * (60 + reach * f), d * (60 + reach * f)); q.lineTo(c * (60 + reach * e), d * (60 + reach * e)); q.stroke(); } q.restore(); }
      // The eye comes out of the glow: first as a haze, then blurred, then clear.
      const seen = soft((t - WAKE + .02) / .3);
      if (seen > .004 && v > .004) {
        drawEye(t, v);
        const b = clamp(1 - (t - WAKE - .2) / .6), haze = clamp(1 - (t - WAKE - .02) / .42), x = -(W / 2 + PAD) * zoom, y = -(H / 2 + PAD) * zoom;
        if (b < 1) { q.globalAlpha = seen * (1 - b * b); q.drawImage(part, x, y, -2 * x, -2 * y); }
        if (b > 0) { small.clearRect(0, 0, 46, 32); small.imageSmoothingQuality = 'high'; small.drawImage(part, 0, 0, 46, 32); q.globalAlpha = seen * Math.min(1, b * 1.6) * (1 - haze * haze); q.drawImage(tiny, x, y, -2 * x, -2 * y); }
        if (haze > 0) { faint.clearRect(0, 0, 16, 11); faint.imageSmoothingQuality = 'high'; faint.drawImage(tiny, 0, 0, 16, 11); q.globalAlpha = seen * Math.min(1, haze * 1.5); q.drawImage(mist, x, y, -2 * x, -2 * y); }
        q.globalAlpha = 1;
      }
      if (dream > .01 && t > WAKE - .05) { q.globalCompositeOperation = 'lighter'; glow(q, '150, 205, 255', 62 * side * zoom, -8 * side * side * zoom, 118 * zoom, 118 * zoom, .85 * dream * dream * seen); q.globalCompositeOperation = 'source-over'; } // the iris still glows
      if (t > OUT - .2) { q.save(); q.scale(zoom, zoom); lashes(q, t, v); q.restore(); }
      // the letters are thrown on from the front, the wrong way up, and turn right; the two compasses spin
      LETTERS.forEach(([a, b], i) => {
        const n = u - .1 - i * .055, off = soft((t - OUT + .16 - i * .012) / .24), size = clamp(n / .1) * (1 - off); if (n <= 0 || size <= .01) return;
        const m = 330 / word.width, turn = (i === 2 || i === 6 ? 4 : i % 2 ? 1 : -1) * Math.PI, near = 1 + 2.6 * (1 - clamp(n / .17)) ** 2 - .16 * Math.sin(clamp((n - .17) / .22) * Math.PI);
        q.save(); q.globalAlpha = size; q.translate((-165 + (a + b) / 2 * m) * (1 - .8 * off), 156 - 120 * off); q.rotate(turn * (1 - spring(n, 10, 7))); q.scale(near * (1 - .6 * off), near * (1 - .6 * off)); q.drawImage(word, a, 0, b - a, word.height, (a - b) / 2 * m, -word.height / 2 * m, (b - a) * m, word.height * m); q.restore();
      });
      if (u > 0 && u < .3) { q.globalCompositeOperation = 'lighter'; glow(q, '255, 226, 200', 0, 0, 760, 760, .95 * Math.exp(-13 * u)); q.globalCompositeOperation = 'source-over'; } // one flash out of the eye
      if (t < END) return nextFrame(frame);
      post('done');
    }
    return (m) => {
      ({ k, dpr, midX, midY, w, h, eye, iris, needle, word } = m); canvas.width = w * dpr; canvas.height = h * dpr;
      part = sheet(Math.round((W + PAD * 2) * k * dpr), Math.round((H + PAD * 2) * k * dpr)); g = part.getContext('2d');
      sky = sheet(Math.ceil(w * AIR), Math.ceil(h * AIR)); air = sky.getContext('2d'); nextFrame(frame);
    };
  }

  const el = document.createElement('div');
  el.className = 'splash';
  el.setAttribute('aria-hidden', 'true');
  const canvas = el.appendChild(document.createElement('canvas'));
  document.body.append(el);
  // On the home screen iOS grows the app to the full screen a moment later (see style.css): aim for that from the start.
  const tall = navigator.standalone && innerWidth === screen.width ? Math.max(innerHeight, screen.height) : innerHeight;
  const at = tall - Math.max(tall * .46, 444); // the middle of the eye: where the main button will be, see --home-y in style.css
  const k = Math.min(innerWidth, 430) / 430, w = innerWidth, h = Math.ceil(tall);
  canvas.style.cssText = `position:absolute;left:0;top:0;width:${w}px;height:${h}px`;

  let over = false;
  function finish() {
    if (over) return;
    over = true;
    document.body.classList.add('arriving');
    el.classList.add('done');
    dispatchEvent(new Event('splashdone'));
    setTimeout(() => { el.remove(); show.stop(); }, 250);
    setTimeout(() => document.body.classList.remove('arriving'), 1700);
  }
  const show = window.offMain(scene, canvas, finish);
  const picture = (name) => fetch(`icons/${name}.webp?v=1`).then((r) => r.blob()).then((b) => createImageBitmap(b));
  Promise.all(['eye', 'iris', 'needle', 'wordmark'].map(picture)).then(([eye, iris, needle, word]) => {
    if (!over) show.post({ k, w, h, midX: w / 2, midY: at, dpr: Math.min(devicePixelRatio, 3), eye, iris, needle, word });
  }, finish);
  el.addEventListener('pointerdown', finish);
  setTimeout(finish, 7000);
})();
