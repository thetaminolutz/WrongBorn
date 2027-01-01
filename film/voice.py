"""Speaks the story, checks every part by listening to it, finds the time of every word, plans the cuts and captions, and mixes the sound.
py/bin/python voice.py work/<name>            again only for some parts: voice.py work/<name> 2 5"""
import sys, os, re, json, time, logging, warnings, difflib, numpy as np, torch, torchaudio, soundfile as sf, sherpa_onnx
from scipy.signal import butter, sosfilt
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
lay(parts[0], t); e = lay(parts[1], max(STOP + .06, at[parts[0]['id']][-1][1] + .3)); c = at[parts[1]['id']]; k = P['countryWords']; plan['named'] = STOP; plan['placed'] = c[k][0] - .04 if len(c) > k else plan['named']; plan['grey'] = e + .10; plan['start'] = plan['grey'] + 1.2; t = plan['start'] + .03
shots = []; caps = []
for p in parts[2:]:
    e = lay(p, t); w = at[p['id']]; j = 0
    for s in p['shots']:
        show = s['text'].split(); n = len(show); ww = w[j:j + n]; j += n; shots.append(ww[0][0] - .05); g = []
        for i, q in enumerate(show):
            g.append(i); line = ' '.join(show[a] for a in g); nxt = show[i + 1] if i < n - 1 else ''
            if not nxt or re.search(r'[.,?!:;…]["\'”’]?$', q) or len(g) >= 4 or len(line + ' ' + nxt) > 20: caps.append([ww[g[0]][0] - .03, ww[g[-1]][1], re.sub(r'^["“\']+|[.,:;"”…]+$', '', line)]); g = []
    t = e + p['gap']
shots[0] = plan['start']; END = at[parts[-1]['id']][-1][1] + .55
for a, b in zip(caps, caps[1:]): a[1] = b[0] if b[0] - a[1] < .45 else a[1] + .12   # a caption stays until the next one, except over a pause
caps[-1][1] = END; plan.update(shots=[[round(a, 3), round(b, 3)] for a, b in zip(shots, shots[1:] + [END])], captions=[[round(a, 3), round(b, 3), s] for a, b, s in caps], loop=round(END, 3), dur=round(END + .1, 3)); json.dump(plan, open(D + '/plan.json', 'w'))

CALM = .35  # how loud the music is in the first 15 seconds, 1 is as loud as later
# ---- mix: a clear, dry voice in front. The globe is the loud moment, behind the story the eerie music goes on evenly
n = int(plan['dur'] * SR); v = np.zeros(n); snd = {}; tt = np.arange(n) / SR; sm = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1)); band = lambda x, a, b, o=2: sosfilt(butter(o, [a, b], 'band', fs=SR, output='sos'), x, axis=0); rms = lambda x: np.sqrt(np.mean(x ** 2))
for s, y in clips: a = int(s * SR); q = min(len(y), n - a); v[a:a + q] += y[:q]
follow = lambda x, up, down: uniform_filter1d(maximum_filter1d(np.abs(x), int(down * SR)), int(up * 2 * SR))
v = v - .38 * band(v, 180, 420, 1) + .55 * band(v, 2300, 5200, 1) + .35 * sosfilt(butter(1, 7500, 'high', fs=SR, output='sos'), v)  # less mud, more consonants
hiss = follow(band(v, 5500, 10000), .004, .012); v -= band(v, 5500, 10000) * np.clip(1 - .035 / np.maximum(hiss, 1e-6), 0, .6)      # but no sharp s
e = follow(v, .012, .05); v *= np.where(e > .10, (np.maximum(e, 1e-6) / .10) ** -.45, 1); talk = np.clip(follow(v, .05, .2) / .07, 0, 1); v *= .12 / rms(v[np.abs(v) > .02])
fx = np.zeros((n, 2))
def load(name): x, _ = sf.read(f'{HERE}/sound/{name}.flac', always_2d=True); return x if x.shape[1] == 2 else np.repeat(x, 2, 1)
def put(name, t, gain, end=None):
    if name not in snd: snd[name] = load(name)
    x = snd[name]; a = max(0, int(t * SR)); x = x[:int((end - t) * SR)] if end else x; q = min(len(x), n - a)
    if q > 0: y = x[:q] * gain; k = min(1500, q); y[-k:] *= np.linspace(1, 0, k)[:, None]; fx[a:a + q] += y
for i, a in enumerate(P['ticks']): put('tick2' if i % 2 else 'tick', a, .34 + .16 * (i / len(P['ticks'])) ** 2)
put('land', STOP, .85); put('swell', plan['grey'], .24, plan['start'])
for i, s in enumerate(s for p in parts[2:] for s in p['shots']):
    for name, dt, gain in s['fx']: put(name, plan['shots'][i][0] + dt, .42 * gain, plan['shots'][i][1] + .3 if name in ('rain', 'wind', 'crickets', 'type') else None)
bed = load('bed'); tense = load('tense'); a = int(plan['start'] * SR); long = lambda x, k: np.tile(x, (k // len(x) + 1, 1))[:k]
music = np.zeros((n, 2)); music[a:] = long(bed / rms(bed), n - a) * .052 + long(tense / rms(tense), n - a) * .034; music[a:] *= sm((tt[a:] - plan['start']) / .12)[:, None]
music[:a] += bed[SR * 40:SR * 40 + a] / rms(bed) * .022 * sm((plan['grey'] - .06 - tt[:a]) / .06)[:, None]; music *= sm((plan['dur'] - tt) / .3)[:, None] * P.get('music', 1)
music *= (CALM + (1 - CALM) * sm((tt - 15) / 4))[:, None]  # the first 15 seconds belong to the voice; then the music comes up so slowly that nobody notices
music -= band(music, 900, 4500, 1) * (.5 * talk)[:, None]; music *= (1.12 - .34 * talk)[:, None]; fx -= band(fx, 900, 4500, 1) * (.35 * talk)[:, None]  # a little room for the words
x = (v[:, None] + fx + music) * 1.62; peak = maximum_filter1d(np.abs(x).max(1), int(.006 * SR)); gain = np.minimum(1, .80 / np.maximum(peak, 1e-6)); gain = uniform_filter1d(minimum_filter1d(gain, int(.05 * SR)), int(.05 * SR)); x = np.tanh(x * gain[:, None] * .9) / np.tanh(.72) * .80; x *= .86 / max(.86, np.abs(x).max()); sf.write(D + '/mix.wav', x, SR)
bad = []  # can every word still be understood with all this around it?
for p in parts[2:]: c = at[p['id']]; y = x[int(max(0, c[0][0] - .1) * SR):int((c[-1][1] + .1) * SR)].mean(1); _, sc = words(y, p['say']); (sc < .72) and bad.append(f"{p['id']}: {sc:.2f}")
print('every part is clear in the mix' if not bad else 'hard to understand in the mix: ' + ', '.join(bad))
print(f"{plan['dur']:.1f} seconds, {len(shots)} shots, done after {time.time() - T0:.0f}s" + (f"   TOO {'SHORT' if plan['dur'] < 65 else 'LONG'}: it has to be 65 to 75 seconds, {'add' if plan['dur'] < 65 else 'take out'} about {abs(plan['dur'] - 70) * 3.1:.0f} words" if not 65 <= plan['dur'] <= 75 else ''))
