import json, re, difflib, unicodedata, numpy as np, librosa, soundfile as sf
from faster_whisper import WhisperModel
m = WhisperModel("small", device="cpu", compute_type="int8")
TXT = json.load(open("text.json"))
norm = lambda s: re.sub(r"[^a-z ]", "", unicodedata.normalize("NFD", s.lower()).encode("ascii", "ignore").decode())
squash = lambda s: re.sub(r"(.)\1+", r"\1", norm(s))
out = {}
for k, text in TXT.items():
    cands = []
    for s in (2, 7, 11):
        y, sr = librosa.load(f"{k}_{s}.wav", sr=None)
        _, (a, b) = librosa.effects.trim(y, top_db=38)
        y = y[max(0, a - int(.03 * sr)): b + int(.12 * sr)]
        y16 = librosa.resample(y, orig_sr=sr, target_sr=16000)
        seg, _ = m.transcribe(y16, language="es", word_timestamps=True, initial_prompt=None)
        W = [(w.word.strip(), float(w.start), float(w.end)) for x in seg for w in x.words]
        heard = " ".join(w[0] for w in W)
        sim = difflib.SequenceMatcher(None, squash(text), squash(heard)).ratio()
        f0 = librosa.yin(y16, fmin=70, fmax=500, sr=16000); e = librosa.feature.rms(y=y16)[0][:len(f0)]; v = f0[:len(e)][e > e.max() * .15]
        exc = float(np.percentile(v, 90))
        rate = len(y) / sr / max(1, len(text))       # demasiado largo = balbuceo
        score = sim - max(0, rate - .11) * 3 + min(exc, 420) / 420 * .08
        cands.append((score, sim, exc, s, y, sr, W, heard))
    cands.sort(key=lambda c: (-(k == "score" and c[3] == 7), -c[0]))
    for c in cands: print(f"{k} seed{c[3]} sim {c[1]:.2f} p90 {c[2]:.0f} {len(c[4])/c[5]:.1f}s | {c[7]}")
    score, sim, exc, s, y, sr, W, heard = cands[0]
    sf.write(f"best_{k}.wav", y, sr)
    # tiempos: cada palabra del guion toma el tiempo de la palabra oida que le corresponde
    words = text.split(); dur = len(y) / sr
    a = [squash(w) for w in words]; b = [squash(w[0]) for w in W]
    start = [None] * len(words)
    sm = difflib.SequenceMatcher(None, a, b)
    for i, j, n in sm.get_matching_blocks():
        for d in range(n): start[i + d] = W[j + d][1]
    known = [(0, 0.0)] + [(i, t) for i, t in enumerate(start) if t is not None and i > 0] + [(len(words), dur)]
    cum = np.cumsum([0] + [len(w) + 2 for w in words])
    ts = [float(np.interp(cum[i], [cum[j] for j, _ in known], [t for _, t in known])) if start[i] is None else start[i] for i in range(len(words))]
    out[k] = dict(dur=round(dur, 3), text=text, words=[[w, round(t, 2), round(min(dur, t + .5), 2)] for w, t in zip(words, ts)])
json.dump(out, open("lines.json", "w"), ensure_ascii=False, indent=1)
