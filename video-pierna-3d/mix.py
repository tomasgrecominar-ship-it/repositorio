"""Mezcla narracion, musica y efectos. Uso: python3 mix.py <dir_trabajo> <salida.wav>"""
import json, subprocess, sys, wave
from pathlib import Path
import numpy as np

WORK, OUT, SR = Path(sys.argv[1]), sys.argv[2], 48000
TL = json.loads((WORK / "timeline.json").read_text())
L = {l["key"]: l for l in TL["lines"]}
N = int(TL["total"] * SR)

def load(path, filters="anull"):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-af", filters, "-ac", "2", "-ar", str(SR),
                          "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).reshape(-1, 2).copy()

def norm(a):
    return a / max(1e-6, np.abs(a).max())

def put(track, a, at, gain=1.0, dur=None, fade=.08):
    if dur:
        a = a[:int(dur * SR)].copy()
        k = min(len(a), int(fade * SR))
        a[-k:] *= np.linspace(1, 0, k)[:, None]
    i = int(at * SR)
    if i < 0:
        a, i = a[-i:], 0
    a = a[:max(0, N - i)]
    track[i:i + len(a)] += a * gain

def word(k, p):
    return next(w[1] for w in L[k]["words"] if w[0].lower().startswith(p))

voice = np.zeros((N, 2), np.float32)
chain = ("highpass=f=75,equalizer=f=220:t=q:w=1:g=-2,equalizer=f=3200:t=q:w=1:g=3,"
         "treble=g=2:f=7000,acompressor=threshold=-20dB:ratio=3:attack=8:release=120:makeup=3")
for l in TL["lines"]:
    put(voice, norm(load(WORK / f"vo/{l['key']}.wav", chain)), l["voice"], .85)

fx = np.zeros((N, 2), np.float32)
def sfx(i, at, gain, dur=None, fade=.15):
    put(fx, norm(load(WORK / f"snd/{i}.mp3", "silenceremove=start_periods=1:start_threshold=-45dB")), at, gain, dur, fade)

sfx(1143, 0, .45, 1.6)                                  # golpe de apertura
sfx(2595, word("hook", "no"), .30, .9)                  # el pie se apaga
sfx(1490, L["myth"]["start"] - .15, .40, .8)
sfx(1492, word("myth", "es") + .4, .45, .7)          # tachado
sfx(2602, L["nerve"]["start"], .40, 1.4)                # se enciende el nervio
sfx(3005, word("nerve", "el"), .35, .7)
sfx(1490, L["knee"]["start"] - .1, .35, .8)
sfx(3005, L["knee"]["start"] + 1.05, .40, .7)
sfx(1143, L["crush"]["start"] - .25, .45, 1.3)          # zambullida
sfx(788, word("crush", "aplast") + .55, .60, 1.8, .6)   # aplaste
for k in range(4):
    sfx(490, word("crush", "vasitos") + k * .62, .50 - k * .08, .5)
sfx(1490, L["block"]["start"] - .12, .35, .8)
sfx(2132, L["block"]["start"], .20, word("block", "tu") - L["block"]["start"], .5)
sfx(2595, word("block", "transmitir"), .35, .8)
sfx(1492, word("block", "tu") - .15, .35, .8)
sfx(1492, L["free"]["start"] - .1, .40, .7)
sfx(1143, word("free", "vuelve") - .15, .45, 1.3)
sfx(2596, word("free", "y"), .38, 1.0)
sfx(1455, word("free", "disparan"), .45, L["storm"]["end"] - word("free", "disparan") - .3, .6)
sfx(1144, word("storm", "horm") - 1.2, .30, 1.2)        # subida
sfx(2601, word("storm", "horm") - .05, .50, 1.5, .7)
sfx(1490, L["end"]["start"] - .1, .35, .9)
sfx(3005, word("end", "si"), .45, .8)

music = load(WORK / "snd/m134.mp3", "highpass=f=35")[int(8 * SR):]
music = norm(music[:N])
music = np.pad(music, ((0, N - len(music)), (0, 0)))
env = np.convolve((np.abs(voice[:, 0]) > .02).astype(np.float32), np.ones(SR // 4) / (SR // 4), "same")
gain = .34 - .22 * np.clip(env * 3, 0, 1)
gain *= np.clip(np.arange(N) / (SR * .2), 0, 1) * np.clip((N - np.arange(N)) / (SR * .9), 0, 1)

mix = voice + fx * .75 + music * gain[:, None]
mix = np.tanh(mix * 1.1) / 1.05
with wave.open(OUT, "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((np.clip(mix, -1, 1) * 32767).astype(np.int16).tobytes())
print("audio", round(N / SR, 2), "s")
