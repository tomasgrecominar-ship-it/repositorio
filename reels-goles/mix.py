"""Mezcla narracion, musica y efectos. Uso: python3 mix.py <dir> <salida.wav>"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

WORK, OUT, SR = Path(sys.argv[1]), sys.argv[2], 48000
TL = json.loads((WORK / "timeline.json").read_text()); T, V = TL["T"], TL["V"]
N = int(TL["total"] * SR)

def load(path, filters="anull"):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", filters, "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.float32).reshape(-1, 2).copy()
    return a / max(1e-6, np.abs(a).max())

def put(track, a, at, gain=1.0, dur=None, fin=.02, fout=.15):
    a = a[:int(dur * SR)].copy() if dur else a.copy()
    for k, ramp in ((int(fin * SR), 1), (int(fout * SR), -1)):
        k = min(k, len(a))
        if k:
            if ramp == 1: a[:k] *= np.linspace(0, 1, k)[:, None]
            else: a[-k:] *= np.linspace(1, 0, k)[:, None]
    i = max(0, int(at * SR)); a = a[:max(0, N - i)]
    track[i:i + len(a)] += a * gain

voice, fx, bed = (np.zeros((N, 2), np.float32) for _ in range(3))
chain = ("highpass=f=80,equalizer=f=220:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=3,treble=g=2:f=7000,"
         "acompressor=threshold=-22dB:ratio=4:attack=6:release=100:makeup=4")
for k, at in V.items():
    put(voice, load(WORK / f"vo/{k}.wav", chain), at, .85)

def sfx(i, at, gain, dur=None, fin=.02, fout=.2):
    put(fx, load(WORK / f"snd/{i}.mp3", "silenceremove=start_periods=1:start_threshold=-45dB"), at, gain, dur, fin, fout)

# ambiente: lluvia y cancha todo el tiempo
rain, stadium = load(WORK / "snd/2393.mp3"), load(WORK / "snd/363.mp3")
for at in np.arange(0, TL["total"], len(rain) / SR - .5): put(bed, rain, at, .10, fin=.5, fout=.5)
for at in np.arange(0, TL["total"], len(stadium) / SR - .8): put(bed, stadium, at, .16, fin=.8, fout=.8)

sfx(788, 0, .55, 1.4)
sfx(614, T["mystery"] - .2, .25, .9)
for at in (T["mystery"] + 1.0, T["mystery"] + 2.3, T["mystery"] + 3.0): sfx(2099, at, .40, .5)
for k in range(3): sfx(490, T["count"] + k, .75, .6); sfx(3005, T["count"] + k, .5, .4)
sfx(1144, T["count"] + .2, .40, 2.8, fout=.05)
sfx(788, T["reveal"], .70, 1.8)
sfx(3022, T["reveal"], .30, 2.2, fout=.8)
sfx(1490, T["replay"] - .1, .35)
sfx(2108, V["run"] + .2, .45, .5)
sfx(2099, T["cross"], .75, .7)
sfx(1143, T["cross"], .30, 1.4)
sfx(2108, T["control"], .60, .5)
sfx(2111, T["control"], .35, T["goal"] - T["control"], fin=1.5, fout=.05)     # la tribuna se levanta
sfx(1492, T["shot"] - .55, .30)
sfx(2099, T["shot"], .95, .7)
sfx(788, T["goal"], .80, 1.8)
sfx(462, T["goal"], .95, T["end"] - T["goal"] + .5, fin=.03, fout=1.5)        # explota la cancha
sfx(3022, T["goal"] + .05, .75, 6.0, fout=1.5)
sfx(438, T["celebrate"] + 1.0, .35, TL["total"] - T["celebrate"] - 1.0, fin=.8, fout=1.0)
sfx(1492, T["end"] - .1, .35)
sfx(3005, T["end"] + .7, .45); sfx(3005, T["end"] + 1.3, .45)

music = np.zeros((N, 2), np.float32)
put(music, load(WORK / "snd/m134.mp3")[8 * SR:], 0, .24, T["reveal"], fin=.2, fout=.1)          # suspenso
put(music, load(WORK / "snd/m671.mp3")[2 * SR:], T["reveal"], .30, TL["total"] - T["reveal"], fout=1.0)  # epica
env = np.convolve((np.abs(voice[:, 0]) > .02).astype(np.float32), np.ones(SR // 5) / (SR // 5), "same")
duck = 1 - .5 * np.clip(env * 3, 0, 1)

mix = voice + fx * .7 * (1 - .35 * np.clip(env * 3, 0, 1))[:, None] + (music + bed) * duck[:, None]
mix = np.tanh(mix * 1.1) / 1.05
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print("audio", round(N / SR, 2), "s")
