"""Música ambiental generada por síntesis (100 % original, sin copyright).

Cada pista es un colchón de acordes suaves con campanitas lejanas y reverb.
"""
import numpy as np
from scipy.signal import fftconvolve
import wave

SR = 44100


def midi_hz(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def _lowpass(x, cutoff):
    # Filtro paso bajo de un polo, aplicado dos veces para suavizar más.
    a = np.exp(-2 * np.pi * cutoff / SR)
    from scipy.signal import lfilter
    y = lfilter([1 - a], [1, -a], x)
    return lfilter([1 - a], [1, -a], y)


def _pad_note(freq, n, rng):
    t = np.arange(n) / SR
    out = np.zeros(n)
    for det in (-0.12, 0.0, 0.11):  # voces ligeramente desafinadas = coro cálido
        f = freq * 2 ** (det / 12)
        ph = rng.uniform(0, 2 * np.pi)
        out += np.sin(2 * np.pi * f * t + ph)
        out += 0.30 * np.sin(2 * np.pi * 2 * f * t + ph * 1.3)
        out += 0.12 * np.sin(2 * np.pi * 3 * f * t + ph * 0.7)
    # leve trémolo lento
    out *= 1 + 0.12 * np.sin(2 * np.pi * rng.uniform(0.08, 0.2) * t + rng.uniform(0, 6))
    return out / 3


def _bell(freq, n, decay=2.2):
    t = np.arange(n) / SR
    e = np.exp(-t / decay) * (1 - np.exp(-t * 400))
    s = (np.sin(2 * np.pi * freq * t) + 0.35 * np.sin(2 * np.pi * freq * 2.76 * t) * np.exp(-t * 1.5)
         + 0.18 * np.sin(2 * np.pi * freq * 5.4 * t) * np.exp(-t * 3))
    return s * e


def _reverb(x, seconds, seed):
    rng = np.random.default_rng(seed)
    n = int(seconds * SR)
    t = np.arange(n) / SR
    ir = rng.standard_normal(n) * np.exp(-t * 6.9 / seconds)
    ir = _lowpass(ir, 5000)
    ir /= np.sqrt(np.sum(ir ** 2))
    return fftconvolve(x, ir)[: len(x)]


def generar(path, dur, chords, bells_scale, seed=1, bell_rate=0.55, sparkle=False):
    """chords: lista de acordes (listas de notas MIDI) repartidos a lo largo de `dur`."""
    rng = np.random.default_rng(seed)
    n = int(dur * SR)
    pad = np.zeros(n)
    seg = dur / len(chords)
    for i, ch in enumerate(chords):
        a = max(0.0, i * seg - 1.2)
        b = min(dur, (i + 1) * seg + 1.8)
        ia, ib = int(a * SR), int(b * SR)
        m = ib - ia
        tt = np.arange(m) / SR
        envl = np.minimum(1, tt / 1.8) * np.minimum(1, (m / SR - tt) / 2.2)
        envl = np.clip(envl, 0, 1) ** 1.5
        for note in ch:
            pad[ia:ib] += _pad_note(midi_hz(note), m, rng) * envl * (0.9 if note > 52 else 1.2)
    # bajo muy suave (raíz del acorde una octava abajo)
    for i, ch in enumerate(chords):
        a, b = i * seg, min(dur, (i + 1) * seg + 1.0)
        ia, ib = int(a * SR), int(b * SR)
        tt = np.arange(ib - ia) / SR
        envl = np.clip(np.minimum(tt / 1.0, ((ib - ia) / SR - tt) / 1.5), 0, 1)
        pad[ia:ib] += 0.8 * np.sin(2 * np.pi * midi_hz(ch[0] - 12) * tt) * envl
    pad = _lowpass(pad, 1800)

    left = pad.copy()
    right = pad.copy()
    # campanitas lejanas
    t_b = 1.5
    while t_b < dur - 3:
        note = rng.choice(bells_scale)
        f = midi_hz(note)
        m = int(4.0 * SR)
        s = _bell(f, m) * rng.uniform(0.18, 0.32)
        ia = int(t_b * SR)
        ib = min(n, ia + m)
        pan = rng.uniform(0.2, 0.8)
        left[ia:ib] += s[: ib - ia] * (1 - pan) * 2
        right[ia:ib] += s[: ib - ia] * pan * 2
        t_b += rng.exponential(1 / bell_rate) + 0.6
    if sparkle:  # brillo navideño muy sutil: tintineos agudos
        t_b = 2.0
        while t_b < dur - 3:
            f = midi_hz(rng.choice(bells_scale) + 24)
            m = int(1.5 * SR)
            s = _bell(f, m, decay=0.5) * 0.06
            ia = int(t_b * SR)
            ib = min(n, ia + m)
            pan = rng.uniform(0.1, 0.9)
            left[ia:ib] += s[: ib - ia] * (1 - pan) * 2
            right[ia:ib] += s[: ib - ia] * pan * 2
            t_b += rng.uniform(0.25, 1.2)

    wetL = _reverb(left, 4.5, seed + 10)
    wetR = _reverb(right, 4.5, seed + 11)
    L = 0.55 * left + 0.9 * wetL
    R = 0.55 * right + 0.9 * wetR
    st = np.stack([L, R], 1)
    tt = np.arange(n) / SR
    fade = np.clip(tt / 2.0, 0, 1) * np.clip((dur - tt) / 3.0, 0, 1)
    st *= fade[:, None]
    st *= 10 ** (-3 / 20) / np.max(np.abs(st))  # pico a -3 dBFS
    data = (st * 32767).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


# Tonalidades y acordes para cada vídeo
PISTAS = {
    # Re mayor, luminoso y tranquilo
    "testimonios": dict(chords=[[50, 57, 62, 66, 69], [47, 54, 62, 66, 69], [43, 55, 59, 62, 66],
                                [45, 52, 57, 62, 64], [50, 57, 62, 66, 69], [47, 54, 59, 62, 66],
                                [43, 55, 59, 62, 69], [45, 57, 61, 64, 69]],
                        bells_scale=[74, 76, 78, 81, 83, 86], seed=3),
    # La menor / Fa: misterioso, de luna nueva, que se abre al final
    "luna_nueva": dict(chords=[[45, 52, 57, 60, 64], [41, 53, 57, 60, 67], [43, 55, 59, 62, 67],
                               [45, 52, 57, 60, 64], [41, 53, 57, 64, 69], [36, 55, 60, 64, 67],
                               [43, 55, 62, 67, 71], [45, 52, 57, 61, 64]],
                       bells_scale=[69, 72, 74, 76, 79, 81], seed=5),
    # Mi bemol mayor: cálido y navideño
    "navidad": dict(chords=[[51, 58, 63, 67, 70], [48, 55, 63, 67, 70], [44, 56, 60, 63, 67],
                            [46, 53, 58, 62, 65], [51, 58, 63, 67, 70], [43, 55, 62, 67, 70],
                            [44, 56, 60, 63, 68], [46, 58, 62, 65, 70]],
                    bells_scale=[75, 77, 79, 82, 84, 87], seed=8, sparkle=True),
}
