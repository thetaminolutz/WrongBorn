// Opening animation: the eye of the logo opens, its needle spins and settles, it blinks shut and the home screen bounces in.
// Plays once per app start; a tap skips it.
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
    const g = canvas.getContext('2d'), OUT = 1.95, SHUT = .17, END = OUT + SHUT + .12, W = 330, H = 177, R = 78.5; // the eye's size on a 430 px wide screen
    let k, dpr, midX, midY, w, h, eye, iris, needle, word, t0 = 0;
    const clamp = (x) => Math.max(0, Math.min(1, x)), soft = (x) => { x = clamp(x); return x * x * (3 - 2 * x); };
    const spring = (t, f = 9, d = 6.5) => (t <= 0 ? 0 : 1 - Math.exp(-d * t) * Math.cos(f * t)); // swings a little past its end
    const lid = (v) => { const a = W / 2 - 1, y = Math.max(.01, v) * H / 2, r = (a * a + y * y) / (2 * y), b = Math.asin(Math.min(1, a / r)); g.beginPath(); g.arc(0, r - y, r, -Math.PI / 2 - b, -Math.PI / 2 + b); g.arc(0, y - r, r, Math.PI / 2 - b, Math.PI / 2 + b); g.closePath(); };
    function frame(now) {
      t0 ||= now;
      const t = (now - t0) / 1000, open = Math.min(1.02, spring(t - .12, 9, 9)) * (1 - soft((t - OUT) / SHUT)), gone = clamp((t - OUT - SHUT + .03) / .1);
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, w, h); g.translate(midX, midY); g.scale(k, k); g.imageSmoothingQuality = 'high';
      if (t > .1 && gone < 1) {
        const wide = soft((t - .06) / .16) * (1 - gone);
        g.save(); g.scale(wide, 1); lid(open); g.clip();
        g.drawImage(eye, -W / 2, -H / 2, W, H);
        // the needle: fast at first, then it swings around north like a real one
        const a = t < 1.05 ? -Math.PI * 7 * (1 - t / 1.05) ** 2 - .9 * soft(t / 1.05) * (1 - t / 1.05) : 0, swing = t >= 1.05 ? .34 * Math.exp(-5 * (t - 1.05)) * Math.sin(15 * (t - 1.05)) : 0;
        g.drawImage(iris, -R * 1.011, -R * 1.011, R * 2.022, R * 2.022);
        g.save(); g.rotate(a + swing); g.shadowColor = 'rgba(20, 40, 90, .45)'; g.shadowBlur = 9 * k * dpr; g.shadowOffsetY = 3 * k * dpr; g.drawImage(needle, -R * .23, -R * .735, R * .46, R * 1.471); g.restore();
        g.shadowColor = 'transparent';
        g.restore();
        if (open < .5) { g.globalAlpha = 1 - open * 2; lid(Math.max(open, .012)); g.save(); g.scale(wide, 1); g.strokeStyle = '#DDE6F4'; g.lineWidth = 3; g.stroke(); g.restore(); g.globalAlpha = 1; }
      }
      const s = spring(t - .62, 10, 8) * (1 - soft((t - OUT + .06) / .18));
      if (s > .01) { const b = 300 * s, c = b * word.height / word.width; g.drawImage(word, -b / 2, 152 - c / 2, b, c); }
      if (t < END) return nextFrame(frame);
      post('done');
    }
    return (m) => { ({ k, dpr, midX, midY, w, h, eye, iris, needle, word } = m); canvas.width = w * dpr; canvas.height = h * dpr; nextFrame(frame); };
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
  setTimeout(finish, 4500);
})();
