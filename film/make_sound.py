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
if __name__ == '__main__': os.makedirs(OUT, exist_ok=True); bed(); fx(); print(sorted(os.listdir(OUT)))
