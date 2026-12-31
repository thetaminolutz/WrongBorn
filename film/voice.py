"""Speaks the story, checks every part by listening to it, finds the time of every word, plans the cuts and captions, and mixes the sound.
py/bin/python voice.py work/<name>            again only for some parts: voice.py work/<name> 2 5"""
import sys, os, re, json, time, logging, warnings, difflib, numpy as np, torch, torchaudio, soundfile as sf, sherpa_onnx
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.ndimage import maximum_filter1d, minimum_filter1d, uniform_filter1d
from transformers import Wav2Vec2ForCTC
logging.disable(logging.WARNING); warnings.filterwarnings('ignore'); os.environ['HF_HUB_DISABLE_PROGRESS_BARS'] = '1'
HERE = os.path.dirname(os.path.abspath(__file__)); D = sys.argv[1]; again = sys.argv[2:]; M = os.environ.get('MODELS', os.environ.get('WRONGBORN', '/opt/wrongborn') + '/models') + '/'; T0 = time.time()
import transformers; transformers.utils.logging.disable_progress_bar(); torch.set_num_threads(os.cpu_count()); P = json.load(open(D + '/script.json')); parts = P['parts']; os.makedirs(D + '/takes', exist_ok=True); SR = 44100
VOICE = P.get('voice') or 'Thaddeus'; RATE = float(P.get('rate') or 15.4)  # RATE: letters per second
KEY = f'{VOICE}|{RATE}|'

# ---- ears: one model writes down what it hears, the other one finds the time of each word
asr = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=M + 'ears/base.en-encoder.int8.onnx', decoder=M + 'ears/base.en-decoder.int8.onnx', tokens=M + 'ears/base.en-tokens.txt', num_threads=os.cpu_count())
W = Wav2Vec2ForCTC.from_pretrained(M + 'align').eval(); VO = json.load(open(M + 'align/vocab.json')); r16 = lambda x: torchaudio.functional.resample(torch.tensor(x, dtype=torch.float32), SR, 16000)
def hear(x): s = asr.create_stream(); s.accept_waveform(16000, np.pad(r16(x).numpy(), 16000)); asr.decode_stream(s); return s.result.text.strip()
ONES = 'zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen seventeen eighteen nineteen'.split(); TENS = '- - twenty thirty forty fifty sixty seventy eighty ninety'.split()
def number(n): return ONES[n] if n < 20 else (TENS[n // 10] + (' ' + ONES[n % 10] if n % 10 else '')) if n < 100 else (number(n // 100) + ' hundred' + (' ' + number(n % 100) if n % 100 else '')) if n < 1000 else number(n // 1000) + ' thousand' + (' ' + number(n % 1000) if n % 1000 else '')
SAME = {b: g.split()[0] for g in ("would wood", "there their theyre", "to too two", "its it's", "your you're youre", "here hear", "no know", "son sun", "one won", "for four fore", "ate eight", "by buy bye", "grey gray", "mom mum", "knew new", "night knight", "week weak", "whole hole", "red read", "sea see", "through threw", "wait weight", "piece peace", "dying dyeing", "okay ok") for b in g.replace("'", '').split()}
def norm(s): return [SAME.get(w, w) for w in re.sub("[^a-z ]", '', re.sub(r'\d+', lambda m: ' ' + number(int(m[0]) % 1000000) + ' ', re.sub(r'(?<=\d),(?=\d)', '', s.lower())).replace('-', ' ')).split()]  # as it sounds
NAMES = set(norm(' '.join(P.get('names', []))))
# a name may be spelled in another way by the ears, as long as it sounds alike
name = lambda a, b: bool(NAMES & set(a)) and difflib.SequenceMatcher(None, ''.join(a), ''.join(b)).ratio() > .6
def wrong(want, got): a, b = norm(want), norm(got); return [' '.join(a[i:j]) + ' > ' + ' '.join(b[k:l]) for t, i, j, k, l in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes() if t != 'equal' and ''.join(a[i:j]) != ''.join(b[k:l]) and not name(a[i:j], b[k:l])]
def words(x, text):
    y = r16(x); y = (y - y.mean()) / (y.std() + 1e-7)
    with torch.no_grad(): lp = W(y[None]).logits.log_softmax(-1)
    ws = [re.sub("[^A-Z']", '', w.upper()) or 'A' for w in text.split()]; T = []; o = []
    for i, w in enumerate(ws):
        for c in w: T.append(VO[c]); o.append(i)
        if i < len(ws) - 1: T.append(VO['|']); o.append(-1)
    al, sc = torchaudio.functional.forced_align(lp, torch.tensor([T]), blank=0); k = len(y) / 16000 / lp.shape[1]; R = [[9e9, 0] for _ in ws]; S = []
    for s, i in zip(torchaudio.functional.merge_tokens(al[0], sc[0].exp()), o):
        if i >= 0: R[i][0] = min(R[i][0], s.start * k); R[i][1] = max(R[i][1], s.end * k); S.append(s.score)
    return R, float(np.mean(S))
def trim(x, most=.36):  # no silence around it, and no pause inside longer than this
    e = np.convolve(np.abs(x), np.ones(900) / 900, 'same'); k = np.where(e > .02 * e.max())[0]; x = x[max(0, k[0] - 1800):k[-1] + 4200]; e = np.convolve(np.abs(x), np.ones(900) / 900, 'same'); q = e < .02 * e.max(); out = []; a = 0; edges = np.flatnonzero(np.diff(np.concatenate([[0], q.astype(int), [0]])))
    for b, c in zip(edges[::2], edges[1::2]):
        if c - b > most * SR and c < len(x) - 10: m = int((c - b - most * SR) / 2); mid = (b + c) // 2; out.append(x[a:mid - m]); a = mid + m
    return np.concatenate(out + [x[a:]])

# ---- voice
file = lambda p: f"{D}/takes/{p['id']}.wav"
def fresh(p): return str(p['id']) not in again and os.path.exists(file(p)) and os.path.exists(file(p) + '.txt') and open(file(p) + '.txt').read() == KEY + p['say']
todo = [p for p in parts if not fresh(p)]
if todo:
    from transformers import AutoProcessor, Zonos3MiniForConditionalGeneration; from safetensors.torch import load_file
    pr = AutoProcessor.from_pretrained(M + 'zonos'); m = Zonos3MiniForConditionalGeneration.from_pretrained(M + 'zonos').eval(); codes = load_file(f'{M}zonos/voices/{VOICE}.safetensors')['codes']; print(f'voice ready after {time.time() - T0:.0f}s', flush=True)
    def speak(p, seed):
        i = pr.apply_chat_template([{'role': 'user', 'content': [{'type': 'audio'}, {'type': 'text', 'text': p['say']}]}], tokenize=True, return_dict=True, processor_kwargs={'language': 'en', 'text_normalization': False, 'speaker_audio_codes': [codes], **({} if len(p['say'].split()) < 5 else {'condition_values': {'speaking_rate': RATE, 'fmax': 21000.}})}); torch.manual_seed(seed)
        with torch.no_grad(): o = m.generate(**i, return_dict_in_generate=True)
        a = pr.decode(o.audio_sequences, o.sequences); return torch.as_tensor(a[0] if isinstance(a, (list, tuple)) else a).float().squeeze().numpy()
    for p in todo:
        best = None; a = time.time(); n0 = len(p['say'].split())
        for n in range(4):
            x = speak(p, 7 + n * 13 + p['id'] + (int(time.time()) if str(p['id']) in again else 0))
            if len(x) < SR * .3 or np.abs(x).max() < .02: continue
            x = trim(x); bad = wrong(p['say'], hear(x)); _, sc = words(x, p['say']); pace = n0 / (len(x) / SR); v = len(bad) + max(0, .8 - sc) * 10 + (3 if n0 > 6 and not 2 < pace < 4.8 else 0)
            if best is None or v < best[0]: best = (v, x, bad, sc, pace)
            if v < .5: break
        v, x, bad, sc, pace = best; sf.write(file(p), x, SR); open(file(p) + '.txt', 'w').write(KEY + p['say']); print(f"{p['id']}: {len(x) / SR:.1f}s, {n + 1} take(s), {time.time() - a:.0f}s of work, clear {sc:.2f}" + (f"   CHECK {bad}" if bad else ''), flush=True)

# ---- when is what: the globe first, then the story
STOP = P['stop']; at = {}; clips = []; ENDS = {}; t = .06; plan = {}
def lay(p, t):
    x, _ = sf.read(file(p)); w, _ = words(x, p['say']); y = sosfilt(butter(2, 70, 'high', fs=SR, output='sos'), x); y[:200] *= np.linspace(0, 1, 200); y[-1500:] *= np.linspace(1, 0, 1500); loud = np.abs(y) > .06 * np.abs(y).max(); y = y * (.12 / np.sqrt(np.mean(y[loud] ** 2))); clips.append((t, y)); at[p['id']] = [[t + a, t + b] for a, b in w]; return t + len(x) / SR
lay(parts[0], t); e = lay(parts[1], max(STOP + .05, at[parts[0]['id']][-1][1] + .3)); c = at[parts[1]['id']]; k = P['countryWords']; plan['named'] = max(STOP, c[0][0] - .06); plan['placed'] = c[k][0] - .04 if len(c) > k else plan['named']; plan['grey'] = e + .02; plan['start'] = plan['grey'] + 1.0; t = plan['start'] + .12
shots = []; caps = []; beats = []
for p in parts[2:]:
    e = lay(p, t); w = at[p['id']]; j = 0
    for s in p['shots']:
        show = s['text'].split(); n = len(show); ww = w[j:j + n]; j += n; shots.append(ww[0][0] - .05); g = []
        for kind, when in s.get('beat', []):  # on a word, or some seconds after the cut
            if isinstance(when, str):
                k = [i for i, q in enumerate(show) if norm(q) == norm(when)]
                if not k: raise SystemExit(f'beat: there is no word "{when}" in "{s["text"]}"')
                when = ww[k[-1]][0] - .02 - shots[-1]
            beats.append([len(shots) - 1, kind, round(shots[-1] + when, 3)])
        for i, q in enumerate(show):
            g.append(i); line = ' '.join(show[a] for a in g); nxt = show[i + 1] if i < n - 1 else ''
            if not nxt or re.search(r'[.,?!:;…]["\'”’]?$', q) or len(g) >= 4 or len(line + ' ' + nxt) > 20: caps.append([ww[g[0]][0] - .03, ww[g[-1]][1], re.sub(r'^["“\']+|[.,:;"”…]+$', '', line)]); g = []
    t = e + p['gap']
shots[0] = plan['start']; END = at[parts[-1]['id']][-1][1] + .55
for a, b in zip(caps, caps[1:]): a[1] = b[0] if b[0] - a[1] < .45 else a[1] + .12   # a caption stays until the next one, except over a pause
caps[-1][1] = END; plan.update(beats=beats, shots=[[round(a, 3), round(b, 3)] for a, b in zip(shots, shots[1:] + [END])], captions=[[round(a, 3), round(b, 3), s] for a, b, s in caps], loop=round(END, 3), dur=round(END + .1, 3)); json.dump(plan, open(D + '/plan.json', 'w'))

# ---- mix: a clear voice in front, behind it music that follows the moods and jumps up wherever nobody speaks
n = int(plan['dur'] * SR); v = np.zeros(n); snd = {}; tt = np.arange(n) / SR; sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); band = lambda x, a, b, o=2: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0); rms = lambda x: np.sqrt(np.mean(x ** 2))
for s, y in clips: a = int(s * SR); q = min(len(y), n - a); v[a:a + q] += y[:q]
def follow(x, up=.03, down=.25): e = uniform_filter1d(maximum_filter1d(np.abs(x), int(down * SR)), int(up * 2 * SR)); return e
v = v - .38 * band(v, 180, 420, 1) + .55 * band(v, 2300, 5200, 1) + .35 * sosfilt(butter(1, 7500, 'high', fs=SR, output='sos'), v)  # less mud, more consonants
hiss = follow(band(v, 5500, 10000), .004, .012); v -= band(v, 5500, 10000) * np.clip(1 - .035 / np.maximum(hiss, 1e-6), 0, .6)      # but no sharp s
e = follow(v, .012, .05); v *= np.where(e > .10, (np.maximum(e, 1e-6) / .10) ** -.45, 1); talk = np.clip(follow(v, .05, .3) / .07, 0, 1); v *= .12 / rms(v[np.abs(v) > .02])
def hall(x, sec, tone): r = np.random.default_rng(4); k = int(sec * SR); h = sosfilt(butter(2, [250, tone], 'band', fs=SR, output='sos'), r.normal(size=(k, 2)), axis=0) * np.exp(-np.arange(k) / SR * 6.9 / sec)[:, None]; return np.stack([fftconvolve(x, h[:, c] / np.sqrt((h[:, c] ** 2).sum()))[:n] for c in (0, 1)], 1)
fx = np.zeros((n, 2))
def put(name, t, gain, end=None):
    if name not in snd: x, _ = sf.read(f'{HERE}/sound/{name}.flac', always_2d=True); snd[name] = x if x.shape[1] == 2 else np.repeat(x, 2, 1)
    x = snd[name]; a = int(t * SR); x = x[max(0, -a):]; a = max(0, a); x = x[:int((end - t) * SR)] if end else x; q = min(len(x), n - a)
    if q > 0: y = x[:q] * gain; k = min(1500, q); y[-k:] *= np.linspace(1, 0, k)[:, None]; fx[a:a + q] += y
for i, a in enumerate(P['ticks']): put('tick', a, .16 + .10 * i / len(P['ticks']))
put('land', STOP - .02, .42); put('boom', STOP - .02, .22); put('riser', plan['grey'] - .02, .30); put('swell', plan['start'] - 1.6, .22); put('hit', plan['start'], .34); put('boom', plan['start'], .30)
# what a beat sounds like: [sound, seconds from the beat, loudness]. The same beats shake the picture in drama.js
BEATS = {'shock': [('swell', -1.6, .24), ('stab', 0, .40), ('boom', 0, .50)], 'doom': [('swell', -1.6, .26), ('boom', 0, .62), ('braam', 0, .36)], 'panic': [('scrape', 0, .24), ('stab', 0, .22), ('drop', .1, .2)], 'sad': [('wail', 0, .26), ('boom', 0, .16)], 'thunder': [('thunder', 0, .62)], 'glitch': [('glitch', 0, .30), ('drop', 0, .24)], 'heart': [('heart', 0, .62)], 'whisper': [('whisper', 0, .34)]}
all_shots = [s for p in parts[2:] for s in p['shots']]; echo = np.zeros(n); hush = np.ones(n); quiet = 0
for i, (s, (a, b)) in enumerate(zip(all_shots, plan['shots'])):
    for name, dt, gain in s['fx']: put(name, a + dt, .38 * gain, b + .3 if name in ('rain', 'wind', 'crickets', 'type') else None)
    if not s['fx'] and not s['beat'] and i: put('whip' if s.get('cam') == 'fast' else 'whoosh', a - .22 if s.get('cam') == 'fast' else a - .1, .30 if s.get('cam') == 'fast' else .13)  # no cut without a sound
    for j, kind, at_ in plan['beats']:
        if j != i: continue
        for name, dt, gain in BEATS[kind]:
            for r in range(int((b - at_) / 1.72) + 1 if name == 'heart' else 1): put(name, at_ + dt + r * 1.72, gain)
        if kind in ('doom', 'shock'): hush *= 1 - sm((tt - at_ + .42) / .12) * (1 - sm((tt - at_) / .5)) * (.97 if kind == 'doom' else .7)     # the music holds its breath
        if kind in ('doom', 'sad'): x0, x1 = int((b - .9) * SR), int((b + .2) * SR); echo[x0:x1] += v[x0:x1] * sm(np.arange(len(v[x0:x1])) / SR / .3)  # the last words ring in the dark
# the moods: each has its music, the eerie one from the beginning lies under all of them
LOUD = {'calm': 0, 'dread': .062, 'panic': .080, 'sorrow': .064, 'truth': .074}; music = np.zeros((n, 2)); bed = sf.read(HERE + '/sound/bed.flac')[0]; a = int(plan['start'] * SR); bed = bed / rms(bed); moods = [[plan['start'], 'calm']]
for s, (x, _) in zip(all_shots, plan['shots']):
    if s.get('act') and s['act'] != moods[-1][1]: moods.append([x, s['act']])
for (x0, act), x1 in zip(moods, [m[0] for m in moods[1:]] + [plan['dur']]):
    if x0 > plan['start']: put('swell', x0 - 1.6, .16); put('boom', x0, .20)
    if not LOUD[act]: continue
    m = sf.read(f'{HERE}/sound/{act}.ogg')[0]; m = m / rms(m) * LOUD[act]; k = int(min(n - 1, (x1 + 1.2) * SR)) - int(x0 * SR); u = np.arange(k) / SR; m = np.tile(m, (k // len(m) + 1, 1))[:k]; music[int(x0 * SR):int(x0 * SR) + k] += m * (sm(u / .12) * sm((k / SR - u) / 1.2))[:, None]
low = np.interp(tt, *zip(*[q for (x0, act) in moods for q in ((x0 - .3, None), (x0 + .5, .045 if act == 'calm' else .026)) if q[1] is not None] or [(0, .045)])); music[a:] += bed[:n - a] * low[a:, None] * sm((tt[a:] - plan['start']) / .5)[:, None]
music[:a] += bed[SR * 40:SR * 40 + a] * .022 * sm((plan['grey'] - tt[:a]) / .3)[:, None]; music *= (hush * sm((plan['dur'] - tt) / .3))[:, None] * P.get('music', 1)
# while he speaks: music lower, and lowest exactly where words are understood
music -= band(music, 700, 5200, 1) * (.72 * talk)[:, None]; music *= (1.25 - .62 * talk)[:, None]; fx -= band(fx, 900, 5200, 1) * (.5 * talk)[:, None]; fx *= (1.05 - .33 * talk)[:, None]
x = v[:, None] * 1.0 + hall(v, .4, 4800) * .035 + hall(echo, 2.6, 3200) * .30 + fx + music; x *= 1.62; peak = maximum_filter1d(np.abs(x).max(1), int(.006 * SR)); gain = np.minimum(1, .80 / np.maximum(peak, 1e-6)); gain = uniform_filter1d(minimum_filter1d(gain, int(.05 * SR)), int(.05 * SR)); x = np.tanh(x * gain[:, None] * .9) / np.tanh(.9 * .8) * .80; x *= .86 / max(.86, np.abs(x).max()); sf.write(D + '/mix.wav', x, SR)
# can every word still be understood with all this around it?
if os.environ.get('CHECK', '1') == '1':
    bad = []
    for p in parts[2:]: c = at[p['id']]; y = x[int(max(0, c[0][0] - .1) * SR):int((c[-1][1] + .1) * SR)].mean(1); _, sc = words(y, p['say']); (sc < .72) and bad.append(f"{p['id']}: {sc:.2f}")
    print('every part is clear in the mix' if not bad else 'hard to understand in the mix (fewer beats or less music there): ' + ', '.join(bad))
print(f"{plan['dur']:.1f} seconds, {len(shots)} shots, moods {' '.join(m[1] for m in moods)}, done after {time.time() - T0:.0f}s" + ('   TOO SHORT: TikTok pays only for more than a minute' if plan['dur'] < 63 else ''))
