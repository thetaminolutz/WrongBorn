"""Makes the eerie music and the sound effects once -> sound/*.flac. Everything is computed here, nothing is sampled."""
import numpy as np, soundfile as sf, os
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'sound'); R = np.random.default_rng(11)
f = lambda n: 440 * 2 ** ((n - 69) / 12); bp = lambda x, a, b, o=2: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0); lp = lambda x, a, o=2: sosfilt(butter(o, a, fs=SR, output='sos'), x, axis=0); hp = lambda x, a, o=2: sosfilt(butter(o, a, 'high', fs=SR, output='sos'), x, axis=0)
sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
def slow(n, rate, depth):  # a wandering line, for tape flutter
    k = int(n / SR * rate) + 4; return depth * np.interp(np.arange(n) / SR * rate, np.arange(k), R.normal(size=k))
def verb(x, sec, wet, tone=4500):
    n = int(sec * SR); ir = lp(R.normal(size=(n, 2)), tone) * np.exp(-np.arange(n) / SR * 6.9 / sec)[:, None]; ir /= np.sqrt((ir ** 2).sum(0)); d = x if x.ndim == 2 else np.stack([x, x], 1)
    return np.pad(d, ((0, n), (0, 0))) + wet * np.stack([fftconvolve(np.pad(d[:, c], (0, n)), ir[:, c])[:len(d) + n] for c in (0, 1)], 1)
def save(name, x, peak=.8): x = x / np.abs(x).max() * peak; sf.write(f'{OUT}/{name}.flac', x, SR, subtype='PCM_16')

def bed(sec=150):
    n = int(sec * SR); t = np.arange(n) / SR; out = np.zeros((n, 2)); wow = slow(n, 1.3, .006) + slow(n, .35, .010) + .004 * np.sin(2 * np.pi * .9 * t)
    # the floor: a very low, slowly breathing drone
    for note, a in ((26, 1.0), (33, .34), (38, .30)):
        for d in (-.13, .11):
            ph = 2 * np.pi * np.cumsum(f(note) * (1 + d * .012 + wow * .4)) / SR; w = np.sin(ph) + .3 * np.sin(2 * ph + 1) + .12 * np.sin(3 * ph); out += (a * .30 * w * (.75 + .25 * np.sin(2 * np.pi * t / 13 + note)))[:, None] * (1 + d * np.array([1, -1]) * 2)
    # the middle: notes too close to each other, warped like an old tape
    for i, (note, a) in enumerate(((50, .17), (51, .10), (55, .15), (57, .13), (62, .07), (66, .08))):
        g = .55 + .45 * np.sin(2 * np.pi * t / (9.5 + i * 2.3) + i * 1.7); ph = 2 * np.pi * np.cumsum(f(note) * (1 + 1.6 * wow + slow(n, .8, .004))) / SR; w = np.sin(ph) + .22 * np.sin(2 * ph + i) + .1 * np.sin(3 * ph); p = .5 + .35 * np.sin(i * 2.1); out += (a * g * w)[:, None] * np.array([p, 1 - p]) * 1.6
    # the top: a glass note that slides a half step down and up again, about every eight seconds
    bar = 7.9; hi = np.zeros(n)
    for k in range(int(sec / bar) + 1):
        for off, seq, a in ((0, (85, 86, 85), .060), (3.4, (73, 74, 72), .05), (5.3, (90, 89), .022)):
            s = int((k * bar + off + R.uniform(-.2, .2)) * SR); m = int(3.9 * SR); 
            if s < 0 or s + m > n: continue
            u = np.arange(m) / m; cur = np.interp(u, np.linspace(0, 1, len(seq) * 2), np.repeat([f(q) for q in seq], 2)); ph = 2 * np.pi * np.cumsum(cur * (1 + 1.3 * wow[s:s + m] + .0035 * np.sin(2 * np.pi * 5.1 * np.arange(m) / SR))) / SR
            hi[s:s + m] += a * sm(u / .3) * sm((1 - u) / .45) * (np.sin(ph) + .16 * np.sin(2.76 * ph))
    air = bp(R.normal(size=(n, 2)), 300, 1400) * (.010 + .010 * sm(np.sin(2 * np.pi * t / 17)))[:, None]
    x = verb(out * .55 + air, 1.6, .25)[:n] + verb(hi, 3.6, .9, 6000)[:n]; x = hp(x, 24); L = int(6 * SR); x[:L] = x[:L]  # loud enough at once, because the music starts with the story
    save('bed', x, .7)

def fx():
    e = lambda n, k: np.exp(-np.arange(n) / SR * k); N = lambda s: int(s * SR); no = lambda s: R.normal(size=N(s)); tone = lambda fr, s: np.sin(2 * np.pi * np.cumsum(np.broadcast_to(fr, (N(s),))) / SR)
    save('tick', verb(bp(no(.05), 1500, 5200) * e(N(.05), 190) + .5 * tone(1900, .05) * e(N(.05), 150) + .5 * tone(620, .05) * e(N(.05), 120), .12, .12), .8)
    save('land', verb(tone(np.linspace(92, 44, N(1.2)), 1.2) * e(N(1.2), 4.2) + .10 * lp(no(1.2), 700) * e(N(1.2), 16) + .15 * (tone(f(74), 1.2) + .6 * tone(f(81), 1.2)) * e(N(1.2), 5), 1.4, .3), .8)
    s = 1.0; u = np.linspace(0, 1, N(s)); r = sum(a * tone(f(q) * (1 + .010 * np.sin(2 * np.pi * 9 * u * s) + .012 * u), s) for q, a in ((64, .5), (65, .4), (69, .35), (70, .3), (76, .25), (77, .22), (82, .14))) * sm(u) ** 1.4 * (.75 + .25 * np.sin(2 * np.pi * 11 * u)); r += .35 * bp(no(s), 400, 5000) * u ** 3; r += .6 * tone(np.linspace(38, 60, N(s)), s) * u; r[-N(.012):] *= np.linspace(1, 0, N(.012)); save('riser', r, .8)
    save('hit', verb(tone(np.linspace(74, 32, N(1.6)), 1.6) * e(N(1.6), 3) + .2 * lp(no(1.6), 300) * e(N(1.6), 9), 2.2, .5), .85)
    w = lambda s, a, b: (lambda x, u: bp(x, a, b) * np.sin(np.pi * u ** .7) ** 2)(no(s), np.linspace(0, 1, N(s)))
    save('whoosh', w(.34, 500, 3800), .6); k = tone(np.linspace(190, 110, N(.16)), .16) * e(N(.16), 34) + .4 * lp(no(.16), 1400) * e(N(.16), 80); g = np.zeros(N(.75)); [g.__setitem__(slice(N(a), N(a) + len(k)), g[N(a):N(a) + len(k)] + k * v) for a, v in ((0, 1), (.22, .85), (.44, .95))]; save('knock', verb(g, .5, .22), .8)
    save('thud', verb(tone(np.linspace(120, 48, N(.5)), .5) * e(N(.5), 13) + .3 * lp(no(.5), 500) * e(N(.5), 40), .6, .2), .8)
    c = np.zeros(N(1.3)); p = 0
    while p < len(c) - 900: v = p / len(c); c[p] = R.uniform(.5, 1) * np.sin(np.pi * v) ** .6; p += int(SR / (55 + 80 * np.sin(np.pi * v) + R.uniform(-9, 9)))
    save('creak', verb(bp(c, 500, 2600, 1), .8, .3), .5); h = np.zeros(N(1.7)); b = tone(np.linspace(66, 40, N(.3)), .3) * e(N(.3), 15); [h.__setitem__(slice(N(a), N(a) + len(b)), h[N(a):N(a) + len(b)] + b * v) for a, v in ((0, 1), (.27, .7), (.86, 1), (1.13, .7))]; save('heart', h, .9)
    save('bell', verb(sum(a * tone(520 * q, 2.6) * e(N(2.6), d) for q, a, d in ((.5, .5, 1.2), (1, 1, 1.6), (1.19, .6, 2.2), (1.56, .4, 3), (2, .5, 3.4), (2.74, .25, 5))), 2, .4), .6)
    save('paper', bp(no(.3), 1800, 9000) * (np.abs(slow(N(.3), 60, 1)) + .1) * np.sin(np.pi * np.linspace(0, 1, N(.3))), .5); sh = np.zeros(N(.3)); [sh.__setitem__(slice(N(a), N(a) + N(.03)), bp(no(.03), 1500, 8000) * e(N(.03), 160)) for a in (0, .09)]; save('shutter', sh, .6)
    y = np.zeros(N(1.6)); p = 0
    while p < 1.5: q = bp(no(.03), 1800, 7000) * e(N(.03), 190); y[N(p):N(p) + len(q)] += q * R.uniform(.5, 1); p += R.uniform(.08, .17)
    save('type', y, .45); n = N(9); tt = np.arange(n) / SR; q = lp(hp(R.normal(size=(n, 2)), 900), 7000); save('rain', q * (sm(tt / .5) * sm((9 - tt) / 1.5))[:, None], .35); wi = sum(bp(R.normal(size=(n, 2)), a, a * 1.5) * (.5 + .5 * np.sin(2 * np.pi * tt / b + b))[:, None] for a, b in ((220, 5), (430, 3.4), (800, 7))); save('wind', wi * (sm(tt / .8) * sm((9 - tt) / 1.5))[:, None], .45)
    cr = np.zeros(n)
    for a in np.arange(0, 8.6, .62):
        for j in range(3): z = tone(4300, .045) * np.sin(np.pi * np.linspace(0, 1, N(.045))); s0 = N(a + j * .066); cr[s0:s0 + len(z)] += z
    save('crickets', verb(cr, .6, .3) * .5, .25); sp = tone(np.linspace(900, 1300, N(.5)) * (1 + .05 * np.sin(np.arange(N(.5)) / SR * 80)), .5) * e(N(.5), 6); save('sting', verb(sum(tone(f(q) * (1 + .004 * np.sin(np.arange(N(1.3)) / SR * 44)), 1.3) for q in (68, 69, 75, 81)) * e(N(1.3), 3.4), 1.6, .5), .6)

# ---- the drama: music for each mood, and the big effects
def drama():
    global R
    R = np.random.default_rng(23); N = lambda s: int(s * SR); T = lambda s: np.arange(N(s)) / SR; ex = lambda s, k: np.exp(-T(s) * k); no = lambda s, c=1: R.normal(size=(N(s), c)) if c > 1 else R.normal(size=N(s))
    def saw(fr, s, ph=0): n = N(s); c = ph + np.cumsum(np.broadcast_to(fr, (n,))) / SR; dt = np.maximum(np.broadcast_to(fr, (n,)) / SR, 1e-6); x = c % 1; y = 2 * x - 1; a = x < dt; b = x > 1 - dt; u = x / dt; w = (x - 1) / dt; return y - np.where(a, u + u - u * u - 1, 0) - np.where(b, w * w + w + w + 1, 0)
    def strings(note, s, att=.3, rel=.4, bright=2200, voices=5, trem=0, slide=0):  # an orchestra section: many slightly wrong players
        t = T(s); out = np.zeros((len(t), 2))
        for v in range(voices):
            vib = 1 + .0045 * np.sin(2 * np.pi * (5.2 + R.uniform(-.6, .6)) * t + R.uniform(0, 6)) * sm(t / .5); y = saw(f(note + slide * sm(t / s)) * vib * (1 + R.uniform(-.006, .006)), s, R.uniform()); p = R.uniform(.2, .8)
            if trem: y = y * (.45 + .55 * np.abs(np.sin(np.pi * (trem + R.uniform(-.7, .7)) * t + R.uniform(0, 3))))
            out += y[:, None] * np.array([p, 1 - p])
        return lp(out, bright) / voices * (sm(t / att) * sm((s - t) / rel))[:, None]
    def choir(note, s, att=.8, rel=1, vowel=((620, 1), (1060, .5), (2500, .16)), voices=7, slide=0):
        t = T(s); d = np.zeros((len(t), 2))
        for v in range(voices): p = R.uniform(.15, .85); d += saw(f(note + slide * sm(t / s)) * (1 + .007 * np.sin(2 * np.pi * R.uniform(4.4, 5.9) * t + R.uniform(0, 6))) * (1 + R.uniform(-.008, .008)), s, R.uniform())[:, None] * np.array([p, 1 - p])
        d += .5 * no(s, 2); return sum(a * bp(d, q * .86, q * 1.16, 1) for q, a in vowel) / voices * 2.2 * (sm(t / att) * sm((s - t) / rel))[:, None]
    def drum(lo=46, s=1.4, k=3.6, snap=.35): t = T(s); y = np.sin(2 * np.pi * np.cumsum(lo * (1 + 1.6 * np.exp(-t * 26))) / SR) * ex(s, k) + snap * lp(no(s), 900) * ex(s, 26); return np.tanh(y * 1.6)
    def keys(note, s=3.2, soft=1): t = T(s); return sum(a * np.sin(2 * np.pi * f(note) * q * t + i) * np.exp(-t * d) for i, (q, a, d) in enumerate(((1, 1, 1.5), (2.003, .45, 2.3), (3.01, .22, 3.6), (4.03, .12, 5.5), (6.3, .05 * soft, 11)))) * np.minimum(1, t / .003)
    def brass(notes, s, open_=1500): t = T(s); y = sum(saw(f(q) * (1 + R.uniform(-.004, .004)), s, R.uniform()) for q in notes for _ in range(3)); e = sm(t / .05) * np.exp(-t * 1.1); lo = lp(y, 260); hi = lp(y, open_); m = np.exp(-t * 2.4) * sm(t / .09); return np.tanh((lo * (1 - m) + hi * m) * e * .5)
    def track(sec): return np.zeros((N(sec), 2))
    def add(x, at, y, g=1, pan=.5):  # laid in a circle, so every piece of music can be repeated without a seam
        y = y if y.ndim == 2 else y[:, None] * np.array([1 - pan, pan]) * 1.41; idx = (N(at) + np.arange(len(y))) % len(x); np.add.at(x, idx, y * g)
    def ring(x, sec, wet, tone=5000): y = verb(np.concatenate([x, x]), sec, wet, tone); return y[len(x):2 * len(x)]
    def music(name, x, peak=.85):
        x = hp(np.concatenate([x, x]), 28)[len(x):]; x = np.tanh(x / np.sqrt((x ** 2).mean()) * .16 * 1.5) / 1.5; x = x / np.abs(x).max() * peak
        with sf.SoundFile(f'{OUT}/{name}.ogg', 'w', SR, 2, format='OGG', subtype='VORBIS') as h:
            for a in range(0, len(x), SR): h.write(x[a:a + SR].astype('float32'))
    # dread: a heart, two low notes a half step apart that come closer and closer, violins that hold their breath
    x = track(32); 
    for b in range(16): add(x, b * 2, drum(50, .5, 11, .1), .55); add(x, b * 2 + .3, drum(46, .5, 12, .1), .36)
    for bar in range(4):
        for k in range(16): add(x, bar * 8 + k * .5, strings(38 if k % 4 < 2 else 39, .34, .015, .16, 900, 4), (.25 + .75 * k / 15) * .85); add(x, bar * 8 + k * .5, strings(26 if k % 4 < 2 else 27, .4, .02, .2, 420, 3), (.3 + .7 * k / 15) * .9)
        add(x, bar * 8, strings(74 + bar % 2, 8, 5, .5, 3800, 5, trem=11), .20); add(x, bar * 8, strings(75 + bar % 2, 8, 6, .4, 3800, 5, trem=12), .20); add(x, bar * 8 + 7.96, drum(38, 2.2, 2.2, .3), .9)
    music('dread', ring(x, 2.4, .35))
    # panic: running strings, war drums, everything climbs
    x = track(60 / 138 * 32); q = 60 / 138 / 4; run = (38, 38, 39, 38, 41, 38, 39, 38, 44, 38, 43, 38, 41, 39, 38, 37)
    for k in range(128):
        add(x, k * q, strings(run[k % 16] + 12, .11, .006, .05, 2600, 3), .95 if k % 4 == 0 else .6, .5); add(x, k * q, strings(run[k % 16], .12, .006, .05, 1200, 3), .7)
        if k % 16 in (0, 3, 6, 10, 12, 14): add(x, k * q, drum(58 if k % 16 else 42, .7 if k % 16 else 1.4, 6 if k % 16 else 3.4, .5), 1.1 if k % 16 == 0 else .62)
        if k % 2 == 0: add(x, k * q, bp(no(.05), 5000, 11000) * ex(.05, 90), .22, .3 + .4 * (k % 4 == 0))
    for b in range(4): L = 32 * q; add(x, b * L, strings(68 + b * 2, L, .6, .1, 5200, 6, trem=14, slide=5), .36); add(x, b * L, strings(69 + b * 2, L, .6, .1, 5200, 6, trem=15, slide=5), .32); add(x, b * L, choir(57 + b, L, .2, .4), .55); add(x, b * L, brass((26, 38, 45 + b % 2), 1.8, 1900), .6)
    music('panic', ring(x, 1.6, .28))
    # sorrow: a music box that has forgotten half of its lullaby, over slow low strings
    x = track(32); chords = ((38, 53, 57, 62), (34, 53, 58, 62), (31, 55, 58, 62), (33, 52, 57, 61)); tune = ((0, 74), (1, 77), (2, 76), (3, 74), (4, 70), (5.5, 74), (6.5, 72), (8, 74), (9, 79), (10, 77), (11, 74), (12, 73), (13.5, 76), (14.4, 69))
    for r in range(2):
        for c, ch in enumerate(chords):
            for m, n in enumerate(ch): add(x, r * 16 + c * 4 - .3, strings(n, 4.9, 1.2, 1.3, 1300 if m else 500, 5), .42 if m else .7, )
            add(x, r * 16 + c * 4 - .2, choir(ch[3], 4.8, 1.4, 1.4, ((340, 1), (780, .3), (2300, .05))), .55)
        for a, n in tune: add(x, r * 16 + a + R.uniform(-.03, .05), keys(n + (R.uniform(-.12, .12)), 3.2), .30 if r == 0 or a % 4 else .24, .5 + .2 * np.sin(a)); add(x, r * 16 + a + .02, keys(n - 12, 3, 0), .12, .5)
    music('sorrow', ring(x, 3.4, .55))
    # truth: slow giant steps, a clock, a choir that should not be there
    x = track(24)
    for b in range(4): add(x, b * 6, brass((26, 33, 38, 39 if b % 2 else 38), 5, 1300), .95); add(x, b * 6, drum(36, 2.6, 1.7, .4), 1.25); add(x, b * 6 + 3, drum(44, 1.4, 3, .3), .7); add(x, b * 6 + 4.5, drum(50, 1, 4, .3), .4); add(x, b * 6, choir(50 + (b % 2), 6.6, 1.2, 1.2), 1.0); add(x, b * 6, choir(56 + (b % 2), 6.6, 2, 1.2), .8); add(x, b * 6 + 2, strings(80, 4, 2.6, .15, 5000, 5, trem=13, slide=1), .22)
    for k in range(48): add(x, k * .5, bp(no(.03), 2200, 6200) * ex(.03, 210), .34 if k % 2 else .5, .4 + .2 * (k % 2))
    music('truth', ring(x, 3.6, .5))
    # effects
    t = T(3.4); save('boom', verb(np.tanh(2.4 * (np.sin(2 * np.pi * np.cumsum(30 + 52 * np.exp(-t * 7)) / SR) * np.exp(-t * 1.5) + .5 * lp(no(3.4), 420) * np.exp(-t * 11) + .22 * lp(no(3.4), 3400) * np.exp(-t * 38))), 2.6, .45), .92)
    save('braam', verb(np.tanh(1.5 * (brass((26, 26.07, 33, 38, 38.1, 45), 3.6, 2400) + .5 * brass((14, 26), 3.6, 500))), 3, .4), .9)
    s = 1.6; u = np.linspace(0, 1, N(s)); w = hp(no(s, 2), 1500) * (u ** 4)[:, None] * .5 + strings(62, s, .01, .01, 5000, 5, trem=16, slide=12) * (u ** 2)[:, None] + strings(63, s, .01, .01, 5000, 5, trem=17, slide=12) * (u ** 2)[:, None] + (np.sin(2 * np.pi * np.cumsum(40 + 60 * u) / SR) * u ** 2 * .3)[:, None]; w[-N(.01):] *= np.linspace(1, 0, N(.01))[:, None]; save('swell', w, .8)
    save('stab', verb(sum(strings(n, .55, .004, .4, 7000, 5, slide=-.3) for n in (74, 75, 81, 82, 86, 87)) + .5 * brass((38, 39), .55, 3000)[:, None], 1.6, .4), .85)
    s = 2.4; t = T(s); y = sum(lp(no(s), 160 + 80 * i) * np.exp(-((t - a) / b) ** 2 * (1 if True else 0)) * g for i, (a, b, g) in enumerate(((.1, .12, 1.3), (.42, .22, .9), (.9, .35, .8), (1.5, .5, .5)))); crack = hp(no(s), 900) * (np.exp(-t * 30) + .6 * np.exp(-np.abs(t - .09) * 50)); save('thunder', verb(np.tanh(3 * y) + .5 * crack, 3, .5), .9)
    s = 1.0; t = T(s); y = np.zeros(N(s)); p = 0
    while p < N(s) - 3000: L = int(R.uniform(500, 2800)); y[p:p + L] = R.choice([0, 1, 1]) * np.sign(np.sin(2 * np.pi * R.choice([55, 110, 440, 1760, 3300]) * t[:L])) * R.uniform(.2, .8) + R.choice([0, .4]) * R.normal(size=L); p += L
    save('glitch', bp(y, 80, 7000) * np.exp(-t * 3.4), .6)
    s = 3.0; t = T(s); save('ring', (np.sin(2 * np.pi * 5200 * t) + .6 * np.sin(2 * np.pi * 5236 * t)) * sm(t / .05) * np.exp(-t * 1.2) + .25 * np.sin(2 * np.pi * 988 * t) * np.exp(-t * 1.6), .35)
    save('wail', verb(choir(74, 2.6, .5, 1.1, ((700, 1), (1150, .6), (2800, .25)), 5, slide=-3) + choir(75, 2.6, .8, 1, ((700, 1), (1150, .6), (2800, .25)), 5, slide=-2), 3.2, .8), .7)
    s = 2.2; t = T(s); syl = np.clip(np.sin(2 * np.pi * 3.7 * t) + .4 * np.sin(2 * np.pi * 6.1 * t + 1), 0, 1); W = np.stack([sum(bp(no(s), q * .8, q * 1.25) * a for q, a in ((900, .5), (2100, 1), (4200, .9), (7000, .5))) * np.roll(syl, k) for k in (0, 5200)], 1); save('whisper', verb(W * (sm(t / .3) * sm((s - t) / .5))[:, None], 1.4, .5, 7000), .5)
    s = 1.8; t = T(s); fr = 620 + 260 * slow(N(s), 9, .5) + 900 * t / s; save('scrape', verb(sum(np.sin(2 * np.pi * np.cumsum(fr * q) / SR) * a for q, a in ((1, .5), (2.41, .6), (3.87, .5), (5.33, .3))) * (.4 + .6 * np.abs(slow(N(s), 40, 1))) * sm(t / .1) * sm((s - t) / .4), 1.8, .5), .55)
    s = 1.3; t = T(s); save('drop', verb(np.sin(2 * np.pi * np.cumsum(420 * np.exp(-t * 3.2) + 28) / SR) * np.exp(-t * 1.2), 1.5, .3), .8)
    save('clock', verb(np.concatenate([np.concatenate([bp(no(.03), a, a * 2.2) * ex(.03, 170), np.zeros(N(.47))]) for a in (2400, 1700) * 3]), .5, .25), .6)
    s = .5; u = np.linspace(0, 1, N(s)); save('whip', bp(no(s, 2), 250, 5200) * (np.sin(np.pi * u ** 1.6) ** 3)[:, None], .7)

if __name__ == '__main__':
    import sys; os.makedirs(OUT, exist_ok=True)
    if 'drama' not in sys.argv: bed(); fx()
    drama(); print(sorted(os.listdir(OUT)))
