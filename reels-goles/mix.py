"""Mezcla el audio del juego: voz, hinchada, bombos, musica y efectos. Uso: python3 mix.py <dir> <salida.wav>

<dir> necesita timeline.json, vo/best_*.wav y snd/*.mp3 (efectos y musica de Mixkit)."""
import json, subprocess, sys
import numpy as np
from pathlib import Path

W, OUT = Path(sys.argv[1]), sys.argv[2]
TL = json.loads((W / "timeline.json").read_text())
T, V = TL["T"], TL["V"]
SR = 48000
N = int(TL["total"] * SR)


def load(path, af=None):
    cmd = ["ffmpeg", "-v", "error", "-i", str(path)] + (["-af", af] if af else []) + ["-f", "f32le", "-ac", "2", "-ar", str(SR), "-"]
    return np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).copy()


def sfx(i, af=None):
    x = load(W / f"snd/{i}.mp3", af)
    return x / (np.abs(x).max() + 1e-9)


def bus():
    return np.zeros((N, 2), np.float32)


def put(b, x, at, gain=1.0, dur=None, fin=.005, fout=.08, pan=0.0):
    x = x[: int(dur * SR)] if dur else x
    x = x.copy()
    a, c = min(int(fin * SR), len(x)), min(int(fout * SR), len(x))
    x[:a] *= np.linspace(0, 1, a)[:, None]
    x[len(x) - c:] *= np.linspace(1, 0, c)[:, None]
    x *= np.array([1 - max(0, pan), 1 + min(0, pan)], np.float32) * gain
    s = int(at * SR)
    s0 = max(0, -s); s = max(0, s)
    e = min(N, s + len(x) - s0)
    if e > s:
        b[s:e] += x[s0:s0 + e - s]


def loop(x, seconds, xf=1.0):
    n, k = int(seconds * SR), int(xf * SR)
    out = x.copy()
    while len(out) < n:
        r = np.linspace(0, 1, k)[:, None]
        out = np.concatenate([out[:-k], out[-k:] * np.cos(r * np.pi / 2) + x[:k] * np.sin(r * np.pi / 2), x[k:]])
    return out[:n]


def curve(points):
    t, v = zip(*points)
    return np.interp(np.arange(N) / SR, t, v).astype(np.float32)[:, None]


total = TL["total"]
L_SCORE = TL["lines"]["score"]["dur"]
goal, q1, c1, r1, q2, c2, r2 = T["goal"], T["q1"], T["count1"], T["rev1"], T["q2"], T["count2"], T["rev2"]

# ---------- voz: relato con presencia, compresion y eco corto de estadio ----------
VOICE = ("highpass=f=90,equalizer=f=220:t=q:w=1:g=1.5,equalizer=f=3200:t=q:w=1.2:g=3,"
         "acompressor=threshold=-20dB:ratio=3.5:attack=4:release=120:makeup=2,loudnorm=I=-15:TP=-2:LRA=9")
voice = bus()
for key, at in V.items():
    x = load(W / f"vo/best_{key}.wav", VOICE)
    put(voice, x, at, .95, fin=.01, fout=.06)
    if key in ("goal", "rev1", "rev2", "score"):
        put(voice, x, at + .11, .13, fout=.1, pan=.5)
        put(voice, x, at + .19, .09, fout=.1, pan=-.5)

# ---------- hinchada: canto con bombos + murmullo, sube con la jugada ----------
crowd = bus()
chant = loop(sfx(363), total + 1)
murmur = loop(sfx(2097), total + 1, 2.0)
crowd += chant[:N] * curve([(0, .34), (q1 - .2, .3), (q1 + .3, .09), (c1, .06), (r1 - .05, .06), (r1 + .1, .42), (r1 + 1.8, .24),
                            (T["control"], .34), (q2 - .1, .3), (q2 + .3, .07), (r2 - .05, .07), (r2 + .1, .36), (T["goalseg"] + .2, .3),
                            (goal - .1, .34), (goal + .2, .5), (T["celebrate"], .46), (V["score"] - .2, .15), (V["score"] + L_SCORE, .15), (T["end"], .32), (total - 1.2, .3), (total, 0)])
crowd += murmur[:N] * curve([(0, .2), (q1, .14), (c1, .08), (r1, .2), (q2, .14), (q2 + .4, .06), (r2, .2), (goal, .3), (total - 1, .2), (total, 0)])
# expectativa antes del remate y explosion del gol
put(crowd, sfx(2110), goal - 2.3, .3, dur=2.4, fin=1.6, fout=.3)
put(crowd, sfx(3022), goal - .12, 1.0, dur=9, fin=.05, fout=3.0)
put(crowd, sfx(462), goal - .05, .7, dur=8, fin=.03, fout=2.5)
put(crowd, sfx(610), goal + 1.2, .34, dur=max(2.0, V["score"] - goal - 1.2), fin=.6, fout=2.5)
put(crowd, sfx(438), T["celebrate"] - .3, .3, dur=V["score"] - T["celebrate"] + .6, fin=.8, fout=2.0)
put(crowd, sfx(462), r1, .42, dur=2.6, fin=.04, fout=1.2)
put(crowd, sfx(2111), r2, .36, dur=2.2, fin=.04, fout=1.0)
put(crowd, sfx(436), r2 + .3, .14, dur=2.5, fin=.4, fout=.8)

# ---------- musica ----------
music = bus()
susp = load(W / "snd/m134.mp3")
epic = load(W / "snd/m671.mp3")
for a, b in ((q1, r1), (q2, r2)):
    put(music, susp, a, .5, dur=b - a, fin=.3, fout=.12)
put(music, epic, r1, .3, dur=q2 - r1, fin=.05, fout=.5)
put(music, epic[int(8 * SR):], goal, .36, dur=total - goal, fin=.02, fout=1.5)

# ---------- efectos ----------
fx = bus()
rain = loop(sfx(2393), total + 1)
fx += rain[:N] * .07
put(fx, sfx(2299), 0, .7)
put(fx, sfx(614), .02, .4)
for c in (q1, r1, T["replay"], T["cross"], q2, r2, T["goalseg"], T["rep"], T["celebrate"], T["end"]):
    put(fx, sfx(1490), c - .22, .35, fout=.2)
for base, start in ((q1, q1 + 1.0), (q2, q2 + .55)):
    for i in range(3):
        put(fx, sfx(3005), start + i * .22, .35)
for start, rev in ((c1, r1), (c2, r2)):
    for i in range(3):
        put(fx, sfx(563, "atrim=0:0.5"), start + i, .5, fout=.2)
        put(fx, sfx(3005), start + i, .5)
        put(fx, sfx(3005), start + i + .5, .18)
    put(fx, sfx(788), rev - 2.4, .22, dur=2.4, fin=1.4, fout=.1)
    put(fx, sfx(2299), rev, .8)
    put(fx, sfx(1144), rev, .25, dur=2.2, fout=1.0)
put(fx, sfx(2108), T["cross"], .8)
put(fx, sfx(2112), T["control"], .5)
put(fx, sfx(2099), T["shot"] - .02, 1.0)
put(fx, sfx(2299), goal, .9)
put(fx, sfx(1143), goal - .02, .4, dur=2.5, fout=1.0)
put(fx, sfx(2099), T["rep"] + 1.15, .5)
put(fx, sfx(1492), T["celebrate"] + .4, .4)
for i in range(3):
    put(fx, sfx(3005), T["end"] + .4 + i * .14, .4)

# la musica y la hinchada bajan cuando habla la voz
env = np.abs(voice).max(axis=1)
k = int(.12 * SR)
env = np.convolve(env, np.ones(k, np.float32) / k, mode="same")
duck = (1 - np.clip(env / .09, 0, 1) * .5).astype(np.float32)[:, None]
mix = voice + (crowd * .85 + music) * duck + fx * (.4 + .6 * duck)
mix = np.tanh(mix * 1.05) * .92
raw = OUT + ".raw"
mix.astype(np.float32).tofile(raw)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", raw,
                "-af", "loudnorm=I=-13.5:TP=-1.5:LRA=11", "-ar", str(SR), OUT], check=True)
Path(raw).unlink()
