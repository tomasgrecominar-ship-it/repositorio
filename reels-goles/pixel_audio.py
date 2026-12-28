"""Musica y efectos del reel pixelado, sintetizados aca (originales, sin samples de terceros salvo la hinchada de Mixkit).
Uso: python3 pixel_audio.py <dir_con_snd> <salida.wav>"""
import subprocess, sys
import numpy as np
from pathlib import Path

W, OUT = Path(sys.argv[1]), sys.argv[2]
SR, DUR, BPM = 48000, 12.6, 133.3
N = int(SR * DUR)
rng = np.random.default_rng(7)
mus, fx, crowd = (np.zeros(N, np.float32) for _ in range(3))
T = lambda d: np.arange(int(d * SR)) / SR
hz = lambda m: 440 * 2 ** ((m - 69) / 12)


def put(bus, x, at, g=1.0):
    s = int(at * SR)
    e = min(N, s + len(x))
    if e > s >= 0:
        bus[s:e] += x[: e - s] * g


def square(f, d, duty=.5, decay=6.0):
    t = T(d)
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR
    x = np.where(ph % 1 < duty, 1.0, -1.0) * np.exp(-t * decay)
    x[:96] *= np.linspace(0, 1, 96)
    x[-96:] *= np.linspace(1, 0, 96)
    return x.astype(np.float32)


def tri(f, d, decay=4.0):
    t = T(d)
    ph = np.cumsum(np.broadcast_to(f, t.shape)) / SR
    return ((2 * np.abs(2 * (ph % 1) - 1) - 1) * np.exp(-t * decay)).astype(np.float32)


def noise(d, decay, hp=False):
    t = T(d)
    n = rng.uniform(-1, 1, len(t))
    if hp:
        n = np.diff(n, prepend=0)
    return (n * np.exp(-t * decay)).astype(np.float32)


def kick():
    t = T(.22)
    return (np.sin(2 * np.pi * np.cumsum(45 + 110 * np.exp(-t * 30)) / SR) * np.exp(-t * 14)).astype(np.float32)


# musica: ritmo de samba-electronica en La menor, chiptune
beat = 60 / BPM
prog = [57, 53, 55, 52]
lead = [81, 84, 88, 84, 86, 84, 81, 79]
for b in range(int(DUR / beat) + 1):
    at = b * beat
    root = prog[(b // 4) % 4]
    replay = 5.95 <= at < 9.2
    put(mus, kick(), at, .9)
    if b % 2:
        put(mus, noise(.14, 28), at, .28)
    for k in range(4):
        a = at + k * beat / 4
        put(mus, noise(.04, 90, True), a, .22 if k % 2 == 0 else .12)
        if k in (0, 2, 3):
            put(mus, tri(hz(root - 12 if k != 3 else root), beat / 4, 5), a, .42)
        if not replay:
            put(mus, square(hz(lead[(b * 2 + k // 2) % 8] + (root - 57)), beat / 4, .25, 14), a, .09)
        else:
            put(mus, square(hz(root + [0, 3, 7, 12][k] + 12), beat / 4, .5, 10), a, .06)

# efectos
touch = lambda: (noise(.07, 60) * .6 + kick()[: len(T(.07))]).astype(np.float32)
for at in (.35, .95, 1.55, 2.15):            # toques de la conduccion
    put(fx, touch(), at, .45)
put(fx, touch(), 2.52, 1.0)                   # centro
put(fx, square(np.linspace(300, 900, int(.5 * SR)), .5, .5, 3), 2.55, .12)
put(fx, touch(), 3.2, .8)                     # la baja
for i, n in enumerate([69, 73, 76, 81, 85]):  # aparece el nombre de la jugada
    put(fx, square(hz(n), .16, .25, 12), 3.0 + i * .055, .3)
for i in range(4):                            # flechas en el piso
    put(fx, square(hz(72 + i * 3), .09, .5, 25), 3.55 + i * .22, .25)
for i in range(8):                            # arquero mareado
    put(fx, tri(hz(93 - (i % 3) * 4), .09, 20), 3.95 + i * .1, .25)
put(fx, touch(), 5.05, 1.2)                   # remate
put(fx, noise(.45, 7, True), 5.07, .35)
put(fx, kick(), 5.55, 1.3)                    # red
put(fx, noise(.5, 9), 5.55, .5)
for i, n in enumerate([72, 76, 79, 84, 79, 84, 88]):
    put(fx, square(hz(n), .13, .5, 9), 5.58 + i * .075, .22)
put(fx, noise(.3, 10, True), 5.9, .5)         # corte a la repeticion
for i, at in enumerate((6.57, 6.95, 7.65, 8.05)):   # combo x1..x4 cada vez mas agudo
    put(fx, touch(), at - .03, .8)
    for k, n in enumerate((0, 7, 12)):
        put(fx, square(hz(74 + i * 3 + n), .14, .25, 11), at + k * .045, .34)
for i, n in enumerate([76, 80, 83, 88, 92]):  # perfecto
    put(fx, square(hz(n), .35, .5, 5), 9.2 + i * .06, .24)
put(fx, touch(), 9.45, 1.3)
put(fx, noise(.6, 6, True), 9.47, .4)
put(fx, kick(), 10.6, 1.4)
put(fx, noise(.6, 7), 10.6, .55)
for i, n in enumerate([69, 76, 81, 88]):
    put(fx, square(hz(n), .3, .5, 5), 10.66 + i * .09, .24)


def sample(i):
    cmd = ["ffmpeg", "-v", "error", "-i", str(W / f"snd/{i}.mp3"), "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"]
    x = np.frombuffer(subprocess.run(cmd, capture_output=True, check=True).stdout, np.float32).copy()
    return x / (np.abs(x).max() + 1e-9)


def clip(x, d, fin=.02, fout=.5):
    x = x[: int(d * SR)].copy()
    a, b = int(fin * SR), min(len(x), int(fout * SR))
    x[:a] *= np.linspace(0, 1, a)
    x[-b:] *= np.linspace(1, 0, b)
    return x


put(fx, noise(.28, 8, True), 5.82, .5)               # cortina
put(fx, square(np.linspace(1400, 250, int(.3 * SR)), .3, .5, 5), 12.27, .14)  # circulo
bed = sample(363)
put(crowd, clip(bed, DUR, .1, .25), 0, .16)
put(crowd, clip(sample(3022), 2.0, .03, .9), 5.5, .75)
put(crowd, clip(sample(462), 2.0, .03, .9), 10.55, .65)

mix = mus * .5 + fx * .75 + crowd
mix = np.tanh(mix * .9).astype(np.float32)
raw = OUT + ".raw"
np.repeat(mix[:, None], 2, 1).tofile(raw)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ac", "2", "-ar", str(SR), "-i", raw,
                "-af", "loudnorm=I=-13:TP=-1.5:LRA=11", "-ar", str(SR), OUT], check=True)
Path(raw).unlink()
