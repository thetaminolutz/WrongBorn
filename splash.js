// Opening animation: something moves behind closed lids, the eye peeks, then wakes up slowly: blurred, looking around, the
// globe turning. Its needle stops in the wrong direction, trembles and snaps north, the letters turn the right way up,
// the lids fall shut into complete darkness and the home screen bounces in. Plays once per app start; a tap skips it.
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
    const PEEK = .7, WAKE = 1.2, SWING = 1.85, SNAP = 3.1, OUT = 4.15, SHUT = .42, END = OUT + SHUT + .08; // seconds
    const W = 330, H = 177, R = 78.5, HALF = W / 2 - 1, LOW = 20, PAD = 24; // the eye's size on a 430 px wide screen; closed, the lids meet LOW under the middle
    const LETTERS = [[0, 129], [146, 225], [237, 346], [360, 446], [465, 555], [575, 655], [668, 777], [791, 870], [886, 972]]; // where each letter stands in wordmark.webp
    const sheet = (a, b) => (typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(a, b) : Object.assign(document.createElement('canvas'), { width: a, height: b }));
    const screen = canvas.getContext('2d'), tiny = sheet(46, 32), small = tiny.getContext('2d');
    let k, dpr, midX, midY, w, h, eye, iris, needle, word, part, g, t0 = 0;
    const clamp = (x) => Math.max(0, Math.min(1, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); }, mix = (a, b, x) => a + (b - a) * x;
    const spring = (t, f = 9, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t)); // swings a little past its end
    // how far the lids are apart: a short peek, a slow heavy opening that goes a little too wide, and shut
    function lids(t) {
      if (t < WAKE) return .2 * soft((t - PEEK) / .2) * (1 - soft((t - PEEK - .24) / .18));
      const c = soft((t - WAKE) / .95) - 1;
      return (1 + 2.3 * c ** 3 + 1.3 * c ** 2) * (1 - soft((t - OUT) / SHUT));
    }
    const arc = (s, x) => { if (Math.abs(s) < .5) return s * (1 - (x / HALF) ** 2); const r = (HALF * HALF + s * s) / (2 * Math.abs(s)); return Math.sign(s) * (Math.sqrt(r * r - x * x) - r + Math.abs(s)); };
    const upper = (v) => { for (let i = 0; i <= 40; i++) { const x = -HALF + HALF * i / 20; g[i ? 'lineTo' : 'moveTo'](x, -arc(mix(-LOW, H / 2, v), x)); } };
    const lower = (v) => { for (let i = 40; i >= 0; i--) { const x = -HALF + HALF * i / 20; g.lineTo(x, arc(mix(LOW, H / 2, v), x)); } };
    const glow = (c, x, y, rx, ry, a) => { if (a < .004) return; const q = screen; q.save(); q.translate(x, y); q.scale(1, ry / rx); const G = q.createRadialGradient(0, 0, 0, 0, 0, rx); for (const [o, f] of [[0, 1], [.3, .62], [.6, .22], [.82, .06], [1, 0]]) G.addColorStop(o, `rgba(${c}, ${a * f})`); q.fillStyle = G; q.fillRect(-rx, -rx, rx * 2, rx * 2); q.restore(); };

    function drawEye(t, v) { // on its own sheet, so that it can fade and blur as one
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, part.width, part.height); g.scale(part.width / (W + PAD * 2), part.height / (H + PAD * 2)); g.translate(W / 2 + PAD, H / 2 + PAD); g.imageSmoothingQuality = 'high';
      g.save(); g.beginPath(); upper(v); lower(v); g.closePath(); g.clip();
      const still = soft((t - WAKE - SWING + .05) / .2); // from here on it is the picture of the logo
      if (still < 1) { const G = g.createLinearGradient(0, -H / 2, 0, H / 2); G.addColorStop(0, '#e6ebf5'); G.addColorStop(.55, '#dde4f1'); G.addColorStop(1, '#aeb8cb'); g.fillStyle = G; g.fillRect(-W / 2, -H, W, H * 2); }
      if (still > 0) { g.globalAlpha = still; g.drawImage(eye, -W / 2, -H / 2, W, H); g.globalAlpha = 1; }
      // it swings like a pendulum: let go on the left, over to the right, a little back, and to rest looking at you; at the
      // sides it is a bit higher, leans over and gets narrower, because the eyeball is round
      const s = clamp((t - WAKE - .28) / (SWING - .28)), side = -Math.cos(2.5 * Math.PI * s) * (1 - s * s) ** 1.15, wide = R * mix(.8, 1, spring(t - WAKE - .1, 8, 6));
      g.save(); g.translate(62 * side, -8 * side * side); g.rotate(-.24 * side); g.scale(1 - .09 * side * side, 1);
      if (still < 1) { const G = g.createRadialGradient(0, 4, wide * .9, 0, 4, wide * 1.25); G.addColorStop(0, `rgba(30, 45, 80, ${.34 * (1 - still)})`); G.addColorStop(1, 'rgba(30, 45, 80, 0)'); g.fillStyle = G; g.beginPath(); g.arc(0, 4, wide * 1.25, 0, 7); g.fill(); }
      g.save(); g.rotate(-3.6 * (1 - soft((t - PEEK) / (WAKE + SWING - PEEK)))); g.drawImage(iris, -wide * 1.011, -wide * 1.011, wide * 2.022, wide * 2.022); g.restore();
      // the needle races, stops in the wrong direction, trembles, and snaps north
      const u = t - SNAP, stop = clamp((t - PEEK) / (SNAP - .3 - PEEK)), WRONG = 2.45;
      const a = u < 0 ? WRONG - Math.PI * 9 * (1 - stop) ** 2.1 + (stop === 1 ? .035 * Math.sin(t * 95) : 0) : WRONG * Math.exp(-7.5 * u) * Math.cos(12 * u);
      g.rotate(a); g.shadowColor = 'rgba(20, 40, 90, .45)'; g.shadowBlur = 9 * k * dpr; g.shadowOffsetY = 3 * k * dpr; g.drawImage(needle, -wide * .23, -wide * .735, wide * .46, wide * 1.471); g.shadowColor = 'transparent';
      g.restore();
      g.strokeStyle = '#04060c'; for (const b of [54, 34, 18]) { g.globalAlpha = .2 * clamp(1.05 - v); g.lineWidth = b; g.beginPath(); upper(v); g.stroke(); } // the shadow of the upper lid
      g.restore(); g.globalAlpha = 1;
    }

    function frame(now) {
      t0 ||= now;
      const q = screen, t = (now - t0) / 1000, v = lids(t), end = soft((t - OUT) / (SHUT * .9)), hit = t > SNAP ? Math.exp(-7 * (t - SNAP)) : 0;
      q.setTransform(dpr, 0, 0, dpr, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, w, h); q.translate(midX, midY); q.scale(k, k); q.imageSmoothingQuality = 'high';
      // behind the closed lids: a blue light that wanders like in a dream
      const dream = soft(t / .45) * (1 - soft((t - WAKE) / .4)) * (1 - .55 * clamp(v / .2)); glow('80, 150, 255', 40 * Math.sin(t * 5.2) - 16 * Math.sin(t * 11), LOW * .6, 112, 46, .6 * dream);
      // the rainbow leaks out as soon as there is a gap
      const leak = (1 - end) * (.55 * clamp(v / .2) * (1 - soft((t - WAKE - .6) / .9)) + .2 * clamp(v) + .28 * hit), tall = 46 + 118 * clamp(v), s = Math.sin(t * 1.6) * 18;
      glow('255, 62, 128', -96 + s, 0, 190, tall, leak); glow('255, 168, 66', 100 + s, 6, 180, tall, leak * .85); glow('112, 92, 255', s * -1.4, -14, 230, tall * 1.15, leak * .8);
      // falling shut it goes dark before the lids meet: no line is left
      const seen = t < WAKE ? clamp(v / .1) : t < OUT ? clamp(v / .12) : soft((v - .1) / .55);
      if (v > .004 && seen > .004) {
        drawEye(t, v);
        const z = 1 + .012 * soft((t - WAKE) / 2) + .07 * hit * Math.sin(Math.min(1, (t - SNAP) * 9) * Math.PI), b = clamp(1 - (t - WAKE - .12) / .6), x = -(W / 2 + PAD) * z, y = -(H / 2 + PAD) * z; // waking up, it sees and is seen blurred
        if (b < 1) { q.globalAlpha = seen * (1 - b * b); q.drawImage(part, x, y, -2 * x, -2 * y); }
        if (b > 0) { small.clearRect(0, 0, 46, 32); small.imageSmoothingQuality = 'high'; small.drawImage(part, 0, 0, 46, 32); q.globalAlpha = seen * Math.min(1, b * 1.6); q.drawImage(tiny, x, y, -2 * x, -2 * y); }
        q.globalAlpha = 1;
      }
      // the letters come in the wrong way up and turn right, the two compasses spin
      LETTERS.forEach(([a, b], i) => {
        const n = t - SNAP - .02 - i * .05, p = spring(n, 10, 7), out = soft((t - OUT + .04 - i * .014) / .24), size = clamp(n / .14) * (1 - out); if (n <= 0 || size <= .01) return;
        const m = 300 / word.width, turn = (i === 2 || i === 6 ? 4 : i % 2 ? 1 : -1) * Math.PI;
        q.save(); q.globalAlpha = size; q.translate(-150 + (a + b) / 2 * m, 152 + 22 * (1 - p) - 26 * out); q.rotate(turn * (1 - p)); q.scale(mix(.5, 1, size), mix(.5, 1, size)); q.drawImage(word, a, 0, b - a, word.height, (a - b) / 2 * m, -word.height / 2 * m, (b - a) * m, word.height * m); q.restore();
      });
      if (t < END) return nextFrame(frame);
      post('done');
    }
    return (m) => {
      ({ k, dpr, midX, midY, w, h, eye, iris, needle, word } = m); canvas.width = w * dpr; canvas.height = h * dpr;
      part = sheet(Math.round((W + PAD * 2) * k * dpr), Math.round((H + PAD * 2) * k * dpr)); g = part.getContext('2d'); nextFrame(frame);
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
  const k = Math.min(innerWidth, 430) / 430, w = innerWidth, h = Math.ceil(at + 200 * k);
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
