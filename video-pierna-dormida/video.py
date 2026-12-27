"""Genera el video vertical "Por que se te duerme la pierna" (pixel art 8 bits).

Uso: python3 video.py <voz.onnx> <salida.mp4>
Requiere: pillow, numpy, piper-tts, ffmpeg.
"""
import math, random, subprocess, sys, tempfile, wave
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw, ImageFont
from piper_tts import PiperVoice, SynthesisConfig

W, H, SCALE, FPS, SR = 270, 480, 4, 30, 22050
HERE = Path(__file__).parent

BG, INK, WHITE = (24, 20, 46), (12, 8, 24), (248, 244, 232)
SKIN, SKIN_D, HAIR = (242, 178, 132), (196, 122, 94), (88, 46, 40)
SHIRT, PANTS, PANTS_D = (64, 196, 170), (72, 92, 190), (48, 62, 138)
YELLOW, RED, RED_D = (255, 212, 64), (232, 70, 82), (150, 36, 60)
BLUE, PINK, GRAY = (96, 200, 255), (244, 128, 168), (120, 116, 150)

def font(size, weight=700):
    return ImageFont.truetype(str(HERE / f"fonts/pixelify-sans-latin-{weight}-normal.woff2"), size)

F_TITLE, F_SUB, F_SMALL = font(26), font(19), font(17)

def text(d, xy, s, f, fill=WHITE, anchor="mm", stroke=2):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=INK, features=["-liga"])

def wrap(s, f, width):
    lines = [""]
    for word in s.split():
        t = (lines[-1] + " " + word).strip()
        if f.getlength(t) > width and lines[-1]:
            lines.append(word)
        else:
            lines[-1] = t
    return lines

def limb(d, pts, color, w):
    """Miembro con contorno: primero el borde oscuro, despues el relleno."""
    for c, ww in ((INK, w + 4), (color, w)):
        d.line(pts, fill=c, width=ww)
        for x, y in pts:
            d.ellipse([x - ww / 2, y - ww / 2, x + ww / 2, y + ww / 2], fill=c)

def box(d, xy, fill, r=3):
    d.rounded_rectangle(xy, r, fill=fill, outline=INK, width=2)

def eye(d, x, y, mode):
    if mode == "closed":
        d.line([x - 3, y, x + 3, y], fill=INK, width=2)
    elif mode == "wide":
        d.ellipse([x - 4, y - 4, x + 4, y + 4], fill=WHITE, outline=INK)
        d.rectangle([x - 1, y - 1, x + 1, y + 1], fill=INK)
    else:
        d.rectangle([x - 2, y - 3, x + 1, y + 2], fill=INK)

def head(d, x, y, mood):
    box(d, [x - 24, y - 24, x + 24, y + 24], SKIN, 10)
    d.rounded_rectangle([x - 26, y - 30, x + 26, y - 12], 8, fill=HAIR, outline=INK, width=2)
    d.rectangle([x - 24, y - 16, x - 16, y - 2], fill=HAIR)
    blink = mood == "ok" and random.random() < .02
    m = {"ok": "open", "shock": "wide", "happy": "closed", "ouch": "closed"}[mood]
    for ex in (-9, 9):
        eye(d, x + ex, y, "closed" if blink else m)
    if mood == "shock":
        d.ellipse([x - 4, y + 9, x + 4, y + 18], fill=INK)
    elif mood == "ouch":
        d.line([(x - 8, y + 14), (x - 4, y + 11), (x, y + 14), (x + 4, y + 11), (x + 8, y + 14)], fill=INK, width=2)
    else:
        d.arc([x - 8, y + 4, x + 8, y + 15], 20, 160, fill=INK, width=2)

def room(d, t):
    d.rectangle([0, 96, W, 346], fill=(58, 46, 96))
    for x in range(0, W, 30):
        d.rectangle([x, 96, x + 1, 300], fill=(66, 54, 108))
    box(d, [22, 122, 92, 178], (28, 34, 76))
    d.ellipse([64, 130, 80, 146], fill=(255, 240, 180))
    for i, (sx, sy) in enumerate([(34, 134), (48, 160), (40, 148), (78, 164)]):
        if int(t * 3 + i) % 4:
            d.rectangle([sx, sy, sx + 1, sy + 1], fill=WHITE)
    d.rectangle([0, 300, W, 346], fill=(120, 74, 70))
    for y in (312, 328):
        d.line([0, y, W, y], fill=(96, 56, 58))

def sitting(d, t, mood="ok", glow=False):
    b = round(math.sin(t * 2.5) * 1.5)
    d.ellipse([52, 298, 222, 322], fill=(88, 52, 60))
    # pierna de abajo (la que se duerme) y pierna cruzada encima
    color = (150, 130, 190) if glow else PANTS_D
    limb(d, [(125, 282), (196, 296), (112, 306)], color, 24)
    box(d, [86, 294, 116, 316], (200, 190, 220) if glow else WHITE, 7)
    limb(d, [(142, 278), (72, 292), (152, 298)], PANTS, 24)
    box(d, [146, 286, 176, 308], WHITE, 7)
    limb(d, [(135, 270), (135, 232 + b)], SHIRT, 46)
    limb(d, [(116, 232 + b), (102, 258), (124, 262)], SHIRT, 12)
    limb(d, [(154, 232 + b), (168, 258), (146, 262)], SHIRT, 12)
    head(d, 135, 186 + b, mood)
    box(d, [122, 250, 148, 270], (40, 40, 60))
    d.rectangle([126, 254, 144, 266], fill=BLUE if int(t * 4) % 5 else PINK)

def standing(d, t, mood, wobble=0.0, sparks=False):
    s = math.sin(t * 13) * 9 * wobble
    cx = 135 + s * .7
    limb(d, [(cx - 14, 240), (cx - 18, 272), (114, 306)], PANTS, 20)
    knee = (cx + 18 + s * 1.6, 272)
    limb(d, [(cx + 14, 240), knee, (158, 306)], PANTS_D, 20)
    box(d, [94, 298, 126, 314], WHITE, 6)
    box(d, [146, 298, 178, 314], WHITE, 6)
    limb(d, [(cx, 238), (cx + s * .3, 190)], SHIRT, 44)
    up = -34 * wobble
    limb(d, [(cx - 18, 190), (cx - 44 - abs(s), 222 + up)], SHIRT, 12)
    limb(d, [(cx + 18, 190), (cx + 44 + abs(s), 222 + up)], SHIRT, 12)
    head(d, cx + s * .4, 146, mood)
    if sparks:
        ants(d, t, [(cx + 14, 244), knee, (158, 306)], 26, 14)

def star(d, x, y, r, c):
    d.line([x - r, y, x + r, y], fill=c, width=2)
    d.line([x, y - r, x, y + r], fill=c, width=2)

def ants(d, t, path, n, spread):
    rng = random.Random(int(t * 12))
    for _ in range(n):
        i = rng.randrange(len(path) - 1)
        k = rng.random()
        (x0, y0), (x1, y1) = path[i], path[i + 1]
        star(d, x0 + (x1 - x0) * k + rng.uniform(-spread, spread),
             y0 + (y1 - y0) * k + rng.uniform(-spread, spread),
             rng.choice([2, 3, 4]), rng.choice([YELLOW, WHITE, BLUE]))

def inside(d, t, squeeze, asleep=0.0, flow=1.0):
    """Corte del interior de la pierna: vaso sanguineo y nervio."""
    d.rectangle([0, 96, W, 346], fill=SKIN_D)
    d.rectangle([0, 112, W, 330], fill=(150, 52, 70))
    for y in range(120, 330, 14):
        for x in range(-20, W, 46):
            ox = x + (y % 28)
            d.line([ox, y, ox + 30, y], fill=(176, 68, 82), width=4)
    def pinch(x, depth):
        return depth * squeeze * math.exp(-((x - 135) / 34) ** 2)
    def tube(yc, half, fill, edge):
        top = [(x, yc - half + pinch(x, half * .85)) for x in range(-4, W + 8, 4)]
        bot = [(x, yc + half - pinch(x, half * .25)) for x in range(-4, W + 8, 4)]
        d.polygon(top + bot[::-1], fill=fill)
        d.line(top, fill=edge, width=3)
        d.line(bot, fill=edge, width=3)
    # vaso
    tube(188, 24, RED_D, INK)
    for i in range(9):
        x = (i * 34 + t * 60 * flow) % 306 - 18
        if squeeze > .6 and flow < .2:
            x = (i * 13 if i < 5 else 160 + (i - 5) * 30) + math.sin(t * 6 + i) * 1.5
        y = 188 + math.sin(i * 2.1) * 9 * (1 - squeeze * math.exp(-((x - 135) / 34) ** 2))
        d.ellipse([x - 9, y - 6, x + 9, y + 6], fill=RED, outline=INK)
        d.ellipse([x - 4, y - 2, x + 4, y + 2], fill=RED_D)
    # nervio
    tube(268, 34, YELLOW, INK)
    for off in (-14, 14):
        d.line([(x, 268 + off * (1 - pinch(x, .8)) + pinch(x, 8)) for x in range(0, W + 4, 4)],
               fill=(214, 160, 40), width=2)
    for i, x in enumerate((42, 92, 178, 228)):
        y = 268
        sleeping = asleep > i / 4
        d.ellipse([x - 14, y - 14, x + 14, y + 14], fill=(176, 160, 200) if sleeping else (255, 236, 140),
                  outline=INK, width=2)
        for ex in (-5, 5):
            eye(d, x + ex, y - 3, "closed" if sleeping else "open")
        if sleeping:
            d.ellipse([x - 2, y + 4, x + 2, y + 8], fill=INK)
            k = (t * .8 + i * .3) % 1
            text(d, (x + 10 + k * 8, y - 18 - k * 22), "z", F_SUB if k > .5 else F_SMALL)
        else:
            d.arc([x - 5, y, x + 5, y + 8], 20, 160, fill=INK, width=2)

def weight(d, y):
    box(d, [86, y - 56, 184, y], GRAY, 6)
    text(d, (135, y - 28), "TU PESO", F_SUB)
    for x in (104, 135, 166):
        d.polygon([(x - 7, y + 3), (x + 7, y + 3), (x, y + 13)], fill=WHITE, outline=INK)

def brain(d, x, y, mood, t):
    for dx, dy, r in ((-26, 4, 22), (-8, -14, 26), (18, -10, 25), (30, 8, 19), (2, 10, 28), (-20, 14, 18)):
        d.ellipse([x + dx - r - 2, y + dy - r - 2, x + dx + r + 2, y + dy + r + 2], fill=INK)
    for dx, dy, r in ((-26, 4, 22), (-8, -14, 26), (18, -10, 25), (30, 8, 19), (2, 10, 28), (-20, 14, 18)):
        d.ellipse([x + dx - r, y + dy - r, x + dx + r, y + dy + r], fill=PINK)
    for dx, dy in ((-30, -8), (-4, -28), (22, -18)):
        d.arc([x + dx - 8, y + dy - 6, x + dx + 12, y + dy + 10], 180, 340, fill=(196, 80, 128), width=2)
    for ex in (-12, 12):
        eye(d, x + ex, y + 2, "wide" if mood != "ok" else "open")
    if mood == "panic":
        d.ellipse([x - 6, y + 12, x + 6, y + 24], fill=INK)
        for side in (-1, 1):
            sx = x + side * 52
            sy = y - 16 + (t * 40) % 20
            d.ellipse([sx - 4, sy, sx + 4, sy + 9], fill=BLUE, outline=INK)
    else:
        d.line([x - 7, y + 17, x + 7, y + 17], fill=INK, width=2)

def wires(d, t, mode):
    d.rectangle([0, 96, W, 346], fill=(34, 28, 66))
    path = [(135, 306), (135, 190)]
    d.line(path, fill=INK, width=18)
    d.line(path, fill=YELLOW, width=12)
    box(d, [104, 306, 166, 340], SKIN, 10)
    text(d, (135, 323), "PIE", F_SUB)
    brain(d, 135, 150, "doubt" if mode == "cut" else "panic", t)
    if mode == "cut":
        box(d, [96, 228, 174, 252], GRAY)
        text(d, (135, 240), "APRETADO", F_SMALL)
        for i in range(3):
            y = 302 - ((t * 55 + i * 20) % 48)
            d.rectangle([130, y - 5, 140, y + 5], fill=BLUE, outline=INK)
        if int(t * 2) % 2:
            star(d, 116, 258, 6, RED)
            star(d, 154, 260, 6, RED)
        text(d, (50, 170), "¿Hola?", F_SUB, YELLOW)
        text(d, (222, 192), "¿Pierna?", F_SUB, YELLOW)
    else:
        rng = random.Random(3)
        for i in range(46):
            sp = rng.uniform(70, 190)
            y = 306 - ((t * sp + rng.uniform(0, 116)) % 116)
            x = 135 + math.sin(t * 9 + i) * rng.uniform(2, 22)
            star(d, x, y, rng.choice([2, 3, 4]), rng.choice([YELLOW, WHITE, BLUE, PINK]))
        for i, (x, y, s) in enumerate(((48, 224, "¡PIC!"), (220, 250, "¡ZAP!"), (58, 288, "¡BZZ!"))):
            if (int(t * 5) + i) % 3:
                text(d, (x, y), s, F_SUB, (YELLOW, BLUE, PINK)[i])

def scene(d, name, t, p):
    """Dibuja la escena `name`; t en segundos, p de 0 a 1."""
    if name == "hook":
        room(d, t); sitting(d, t, "ok" if p < .6 else "shock", glow=p > .6)
        if p > .6:
            ants(d, t, [(112, 306), (196, 296)], 12, 8)
            text(d, (222, 210), "?!", F_TITLE, YELLOW)
    elif name == "time":
        room(d, t); sitting(d, t, "happy", glow=p > .55)
        box(d, [170, 118, 250, 148], INK)
        text(d, (210, 133), f"{int(min(p * 1.15, 1) * 20):02d} min", F_SUB, YELLOW, stroke=0)
    elif name == "press":
        sq = min(1, max(0, (p - .15) / .3))
        inside(d, t, sq, flow=1 - sq)
        drop = min(1, p / .3)
        weight(d, 100 + 62 * drop)
        if p > .5:
            box(d, [6, 203, 58, 221], INK); text(d, (32, 212), "VASO", F_SMALL, RED, stroke=0)
            box(d, [6, 310, 66, 328], INK); text(d, (36, 319), "NERVIO", F_SMALL, YELLOW, stroke=0)
    elif name == "sleep":
        inside(d, t, 1, asleep=p * 1.3, flow=0)
        weight(d, 162)
        box(d, [78, 306, 192, 328], INK)
        text(d, (135, 317), f"OXÍGENO {max(8, int(100 - p * 115))}%", F_SMALL, BLUE, stroke=0)
    elif name == "cut":
        wires(d, t, "cut")
    elif name == "stand":
        room(d, t); standing(d, t, "shock", wobble=min(1, max(0, p - .2) * 2.5))
        if p > .55:
            text(d, (60, 200), "¡Uy!", F_TITLE, YELLOW)
    elif name == "flood":
        sq = max(0, 1 - p * 2.6)
        inside(d, t, sq, asleep=max(0, 1 - p * 1.6), flow=min(1.8, p * 4))
        if p < .4:
            weight(d, 162 - p * 260)
        if p > .5:
            ants(d, t, [(20, 268), (250, 268)], 34, 26)
    elif name == "storm":
        wires(d, t, "storm")
    elif name == "tingle":
        room(d, t); standing(d, t, "ouch", wobble=.25, sparks=True)
    elif name == "calm":
        room(d, t); standing(d, t, "happy")
        for i in range(5):
            k = (t * .5 + i / 5) % 1
            star(d, 66 + i * 34, 250 - k * 120, 3, YELLOW)
    elif name == "tip":
        room(d, t); sitting(d, t, "happy")
        box(d, [8, 104, 262, 154], INK)
        text(d, (135, 120), "¿Pasa seguido sin apretarla", F_SMALL, stroke=0)
        text(d, (135, 138), "o no se va? Consultá.", F_SMALL, YELLOW, stroke=0)

# (escena, titulo, [frases narradas])
SCRIPT = [
    ("hook", "¿POR QUÉ SE DUERME?", ["¿Por qué se te duerme la pierna?"]),
    ("time", "20 MINUTOS ASÍ", ["Estás de lo más cómodo, sentado sobre tu pierna."]),
    ("press", "APLASTADO", ["Pero tu peso está aplastando un nervio,", "y los vasitos que lo alimentan."]),
    ("sleep", "SIN OXÍGENO", ["Sin sangre suficiente, al nervio le falta oxígeno,", "y deja de funcionar bien."]),
    ("cut", "SIN SEÑAL", ["Los mensajes entre el pie y el cerebro se cortan.", "Por eso casi no la sentís."]),
    ("stand", "TE PARÁS...", ["Te levantás, y la pierna parece de gelatina."]),
    ("flood", "VUELVE LA SANGRE", ["Al soltar la presión, vuelve la sangre,", "y el nervio se despierta."]),
    ("storm", "¡CAOS!", ["Pero se despierta a los gritos:", "manda señales todas desordenadas."]),
    ("tingle", "HORMIGUEO", ["Y tu cerebro las siente como mil hormiguitas."]),
    ("calm", "TODO EN ORDEN", ["En un par de minutos se ordena, y listo."]),
    ("tip", "UN CONSEJO", ["Movela de a poco, y no camines hasta sentirla bien."]),
]
SFX = {"press": "thud", "sleep": "down", "cut": "error", "stand": "slide", "flood": "up", "storm": "zap", "calm": "ding"}

def tone(freq, dur, kind="square", vol=.2):
    n = int(SR * dur)
    f = np.broadcast_to(freq, n) if np.isscalar(freq) else np.interp(np.linspace(0, 1, n), [0, 1], freq)
    ph = np.cumsum(f) / SR % 1
    if kind == "square":
        w = np.where(ph < .5, 1.0, -1.0)
    elif kind == "tri":
        w = 4 * np.abs(ph - .5) - 1
    else:
        w = np.random.default_rng(1).uniform(-1, 1, n)
    env = np.minimum(1, np.arange(n) / 80) * np.linspace(1, 0, n) ** .7
    return w * env * vol

def effect(name):
    if name == "thud":
        return tone([180, 40], .45, "tri", .7)
    if name == "down":
        return tone([600, 90], .8, vol=.12)
    if name == "up":
        return tone([120, 900], .7, vol=.12)
    if name == "slide":
        return np.concatenate([tone([700, 300], .18, vol=.12), tone([500, 180], .3, vol=.12)])
    if name == "error":
        return np.concatenate([tone(150, .14), tone(120, .25)]) * .7
    if name == "zap":
        rng = random.Random(5)
        return np.concatenate([tone(rng.randrange(300, 2200), .05, vol=.1) for _ in range(24)])
    return np.concatenate([tone(f, .09, vol=.14) for f in (523, 659, 784)] + [tone(1047, .4, vol=.14)])

def music(n):
    """Base chiptune original: La menor, Fa, Do, Sol a 112 bpm."""
    out, step = np.zeros(n + SR), 60 / 112 / 2
    chords = [(57, 60, 64), (53, 57, 60), (48, 52, 55), (55, 59, 62)]
    hz = lambda m: 440 * 2 ** ((m - 69) / 12)
    for i in range(int(n / SR / step)):
        c = chords[i // 8 % 4]
        a = int(i * step * SR)
        def add(w):
            out[a:a + len(w)] += w
        add(tone(hz(c[[0, 1, 2, 1][i % 4]] + 12), step * .8, vol=.10))
        if i % 2 == 0:
            add(tone(hz(c[0] - 12), step * 1.6, "tri", .28))
        else:
            add(tone(1, .03, "noise", .05))
    return out[:n]

def main(model, out):
    voice = PiperVoice.load(model)
    cfg = SynthesisConfig(length_scale=.94)
    def speak(s):
        a = np.concatenate([c.audio_float_array for c in voice.synthesize(s, syn_config=cfg)])
        assert voice.config.sample_rate == SR
        return a
    plan, speech, t = [], [], 0.0
    for name, title, lines in SCRIPT:
        start, cursor, caps = t, t + .25, []
        for line in lines:
            a = speak(line)
            speech.append((cursor, a))
            caps.append((cursor, line))
            cursor += len(a) / SR + .1
        t = cursor + (.9 if name in ("tip", "calm") else .3)
        plan.append((name, title, start, t, caps))
    total = t
    n = int(total * SR)
    voice_track, fx = np.zeros(n), np.zeros(n)
    for at, a in speech:
        i = int(at * SR)
        voice_track[i:i + len(a)] += a[:n - i]
    for name, _, start, _, _ in plan:
        if name in SFX:
            a, i = effect(SFX[name]), int(start * SR)
            fx[i:i + len(a)] += a[:n - i]
    talking = np.convolve((np.abs(voice_track) > .02).astype(float), np.ones(4410) / 4410, "same")
    mix = voice_track * .95 + music(n) * (.55 - .33 * np.minimum(1, talking * 4)) + fx * .55
    mix = np.clip(mix / max(1, np.abs(mix).max() / .97), -1, 1)

    tmp = Path(tempfile.mkdtemp())
    with wave.open(str(tmp / "a.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W*SCALE}x{H*SCALE}",
         "-r", str(FPS), "-i", "-", "-i", str(tmp / "a.wav"), "-c:v", "libx264", "-preset", "medium",
         "-crf", "19", "-pix_fmt", "yuv420p", "-af", "loudnorm=I=-15:TP=-1.5", "-ar", "48000",
         "-c:a", "aac", "-b:a", "160k", "-shortest", "-movflags", "+faststart", out],
        stdin=subprocess.PIPE)
    random.seed(7)
    for i in range(int(total * FPS)):
        now = i / FPS
        k = next((j for j, s in enumerate(plan) if now < s[3]), len(plan) - 1)
        name, title, start, end, caps = plan[k]
        t, p = now - start, (now - start) / (end - start)
        im = Image.new("RGB", (W, H), BG)
        d = ImageDraw.Draw(im)
        d.fontmode = "1"
        scene(d, name, t, p)
        d.rectangle([0, 0, W, 95], fill=BG)
        d.rectangle([0, 347, W, H], fill=BG)
        d.line([0, 95, W, 95], fill=YELLOW, width=2)
        d.line([0, 347, W, 347], fill=YELLOW, width=2)
        text(d, (135, 38), "TU CUERPO EN 8 BITS", F_SMALL, BLUE)
        pop = max(0, 1 - t / .18)
        text(d, (135, 68 - pop * 8), title, F_TITLE if F_TITLE.getlength(title) < 256 else F_SUB, YELLOW)
        cap = ([c for at, c in caps if now >= at] or [caps[0][1]])[-1]
        for j, line in enumerate(wrap(cap, F_SUB, 236)):
            text(d, (135, 368 + j * 22), line, F_SUB)
        d.rectangle([0, 0, int(W * now / total), 3], fill=PINK)
        if k and t < .2:  # transicion de bloques
            rng = random.Random(k)
            for x in range(0, W, 18):
                for y in range(96, 347, 18):
                    if rng.random() > t / .2:
                        d.rectangle([x, y, x + 17, min(y + 17, 346)], fill=INK)
        enc.stdin.write(im.resize((W * SCALE, H * SCALE), Image.NEAREST).tobytes())
    enc.stdin.close()
    if enc.wait():
        sys.exit("ffmpeg fallo")
    print(f"{out}: {total:.1f}s")

if __name__ == "__main__":
    main(*sys.argv[1:3])
