#!/usr/bin/env python3
"""Vídeos de Rosa con fotografías reales (diciembre 2026).

    python3 fotovideo.py testimonios|luna_nueva|navidad [--preview 1,5,12]

Cada vídeo tiene su propia estética:
  - testimonios: luminoso y romántico (rosas reales, mesa de tarot), crema y rosa.
  - luna_nueva: cinematográfico y nocturno (Luna real, Vía Láctea, velas), blanco y plata.
  - navidad: festivo (luces, bolas doradas, regalo, Luna llena real), rojo y oro.
Las fotos están en fotos/ y sus créditos y licencias en fotos/creditos.json.
"""
import json
import math
import multiprocessing as mp
import os
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageEnhance
from scipy.ndimage import gaussian_filter

import generar as G
import musica

BASE = os.path.dirname(os.path.abspath(__file__))
FOTOS = os.path.join(BASE, "fotos")
FONTS = os.path.join(BASE, "fuentes")
OUT = os.path.join(BASE, "salida")
W, H, FPS, DUR = 1080, 1920, 30, 38.0
SAFE_TOP, SAFE_BOTTOM = 250, H - 250
sm, env = G.sm, G.env

_fc = {}


def font(file, size, weight=None):
    k = (file, size, weight)
    if k not in _fc:
        f = ImageFont.truetype(os.path.join(FONTS, file), size)
        if weight:
            try:
                f.set_variation_by_axes([weight])
            except Exception:
                pass
        _fc[k] = f
    return _fc[k]


# ----------------------------------------------------------------------------- fotos
class Foto:
    """Foto recortada a 9:16 con margen para el movimiento Ken Burns y etalonaje propio."""

    def __init__(self, name, focus=(0.5, 0.5), grade=None, blur=0, flip=False):
        im = Image.open(os.path.join(FOTOS, name + ".jpg")).convert("RGB")
        if flip:
            im = im.transpose(Image.FLIP_LEFT_RIGHT)
        Wt, Ht = int(W * 1.18), int(H * 1.18)
        s = max(Wt / im.width, Ht / im.height)
        im = im.resize((max(Wt, int(im.width * s + 0.5)), max(Ht, int(im.height * s + 0.5))), Image.LANCZOS)
        fx, fy = focus
        x0 = int(np.clip(fx * im.width - Wt / 2, 0, im.width - Wt))
        y0 = int(np.clip(fy * im.height - Ht / 2, 0, im.height - Ht))
        im = im.crop((x0, y0, x0 + Wt, y0 + Ht))
        if blur:
            im = im.filter(ImageFilter.GaussianBlur(blur))
        if grade:
            im = grade(im)
        self.im = im

    def frame(self, p, z0=1.0, z1=1.08, pan=((0, 0), (0, 0))):
        """p en [0,1]: avance del plano. Zoom y paneo suaves."""
        q = p * p * (3 - 2 * p) * 0.6 + p * 0.4
        z = z0 + (z1 - z0) * q
        dx = pan[0][0] + (pan[1][0] - pan[0][0]) * q
        dy = pan[0][1] + (pan[1][1] - pan[0][1]) * q
        iw, ih = self.im.size
        cw, ch = iw / (1.18 * z) * 1.0, ih / (1.18 * z)
        cx = iw / 2 + dx * (iw - cw) / 2
        cy = ih / 2 + dy * (ih - ch) / 2
        box = (cx - cw / 2, cy - ch / 2, cx + cw / 2, cy + ch / 2)
        fr = self.im.resize((W, H), Image.BILINEAR, box=box)
        return np.asarray(fr, np.float32) / 255.0


def grade_fn(sat=1.0, bright=1.0, contrast=1.0, tint=None, tint_k=0.0, lift=0.0):
    def g(im):
        im = ImageEnhance.Color(im).enhance(sat)
        im = ImageEnhance.Contrast(im).enhance(contrast)
        im = ImageEnhance.Brightness(im).enhance(bright)
        if tint is not None or lift:
            a = np.asarray(im, np.float32) / 255
            if tint is not None:
                a = a * (1 - tint_k) + a * np.asarray(tint, np.float32) * tint_k
            a = a * (1 - lift) + lift * np.asarray(tint if tint is not None else (1, 1, 1), np.float32)
            im = Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8))
        return im
    return g


def vignette(strength=0.5, cy=0.5):
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    v = ((xx - W / 2) / (W * 0.7)) ** 2 + ((yy - H * cy) / (H * 0.62)) ** 2
    return (1 - strength * np.clip(v, 0, 1.4) ** 1.3)[..., None].astype(np.float32)


def grad_band(y0, y1, k, color=(0, 0, 0)):
    """Degradado vertical para dar contraste al texto (máx. en el centro de la franja)."""
    y = np.arange(H, dtype=np.float32)
    c, hw = (y0 + y1) / 2, (y1 - y0) / 2
    m = np.exp(-((y - c) / hw) ** 4) * k
    return m[:, None, None].astype(np.float32), np.asarray(color, np.float32)


def apply_band(c, band, a=1.0):
    m, col = band
    c *= 1 - m * a
    c += m * a * col


# ----------------------------------------------------------------------------- texto
class Rotulo:
    """Texto multilínea con estilos por tramo: [(texto, estilo), ...] por línea.

    estilo: dict(file, size, weight, color, tracking)"""

    def __init__(self, lines, align="center", line_gap=1.18, panel=None, shadow=0.55, glow=None, max_w=930):
        self.panel = panel
        P = 60
        scale = 1.0
        while True:
            widths, heights = [], []
            for ln in lines:
                w = 0
                hmax = 0
                for txt, st in ln:
                    f = font(st["file"], int(st["size"] * scale), st.get("weight"))
                    tr = st.get("tracking", 0) * scale
                    w += f.getlength(txt) + tr * len(txt)
                    hmax = max(hmax, st["size"] * scale * st.get("lh", 1.0))
                widths.append(w)
                heights.append(hmax * line_gap)
            if max(widths) <= max_w or scale < 0.5:
                break
            scale *= 0.96
        tw, th = int(max(widths)), int(sum(heights))
        pad = (panel or {}).get("pad", (0, 0))
        cw, ch = tw + 2 * P + 2 * pad[0], th + 2 * P + 2 * pad[1]
        img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        d = ImageDraw.Draw(img)
        y = P + pad[1]
        for ln, w, hh in zip(lines, widths, heights):
            x = P + pad[0] + ((tw - w) / 2 if align == "center" else 0)
            base = y + hh * 0.80
            for txt, st in ln:
                f = font(st["file"], int(st["size"] * scale), st.get("weight"))
                col = tuple(int(v) for v in st["color"]) + (255,)
                tr = st.get("tracking", 0) * scale
                if tr:
                    for chh in txt:
                        d.text((x, base), chh, font=f, fill=col, anchor="ls")
                        x += f.getlength(chh) + tr
                else:
                    d.text((x, base), txt, font=f, fill=col, anchor="ls")
                    x += f.getlength(txt)
            y += hh
        a = np.asarray(img, np.float32) / 255
        self.text = a
        al = a[..., 3]
        self.shadow = np.clip(gaussian_filter(al, 6) * 1.3, 0, 1) * shadow
        self.glow = None
        if glow:
            self.glow = (gaussian_filter(al, 12)[..., None] * np.asarray(glow[0], np.float32) * glow[1]).astype(np.float32)
        self.panel_img = None
        if panel:
            pim = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
            ImageDraw.Draw(pim).rounded_rectangle([P - 6, P - 6, cw - P + 6, ch - P + 6], radius=panel.get("r", 36),
                                                  fill=tuple(panel["fill"]),
                                                  outline=tuple(panel.get("outline", (0, 0, 0, 0))),
                                                  width=panel.get("ow", 0))
            pa = np.asarray(pim, np.float32) / 255
            self.panel_shadow = np.clip(gaussian_filter(pa[..., 3], 18), 0, 1) * panel.get("shadow", 0.35)
            self.panel_img = pa
        self.h, self.w = al.shape

    def draw(self, c, cx, cy, alpha, scale=1.0, dy=0.0):
        if alpha <= 0.003:
            return
        cy = cy + dy
        assert cy - self.h * scale / 2 + 54 >= SAFE_TOP and cy + self.h * scale / 2 - 54 <= SAFE_BOTTOM, \
            f"rótulo fuera de zona segura: cy={cy} h={self.h}"
        rs = (lambda x: G.resize_arr(x, scale)) if abs(scale - 1) > 1e-3 else (lambda x: x)
        if self.panel_img is not None:
            G.darken(c, rs(self.panel_shadow), cx, cy + 10, alpha)
            G.over(c, rs(self.panel_img), cx, cy, alpha)
        else:
            G.darken(c, rs(self.shadow), cx, cy + 3, alpha)
        if self.glow is not None:
            G.add(c, rs(self.glow), cx, cy, alpha)
        G.over(c, np.clip(rs(self.text), 0, 1), cx, cy, alpha)


def show(c, r, t, a, b, cx, cy, fin=0.8, fout=0.6, rise=28, scale=1.0):
    al = env(t, a, b, fin, fout)
    if al > 0:
        dy = (1 - sm((t - a) / (fin + 0.4))) * rise
        r.draw(c, cx, cy, al, scale=scale, dy=dy)


def grain(seed=0, n=4, k=0.035):
    rng = np.random.default_rng(seed)
    return [(gaussian_filter(rng.standard_normal((H // 2, W // 2)), 0.6) * k).repeat(2, 0).repeat(2, 1)[..., None]
            .astype(np.float32) for _ in range(n)]


class Escena:
    """Secuencia de planos fotográficos con fundidos cruzados."""

    def __init__(self, shots, xfade=0.7, dip=None):
        self.shots = shots  # dicts: foto, t0, t1, z0, z1, pan
        self.xfade = xfade
        self.dip = dip  # color de fundido intermedio (p. ej. negro) o None

    def draw(self, t):
        acc, wsum = None, 0.0
        for s in self.shots:
            a = env(t, s["t0"] - self.xfade / 2, s["t1"] + self.xfade / 2, self.xfade, self.xfade)
            if s["t0"] <= 0.01 and t < self.xfade:
                a = 1.0
            if s["t1"] >= DUR - 0.01 and t > DUR - 1:
                a = 1.0
            if a <= 0:
                continue
            p = (t - s["t0"] + self.xfade / 2) / (s["t1"] - s["t0"] + self.xfade)
            fr = s["foto"].frame(min(max(p, 0), 1), s.get("z0", 1.0), s.get("z1", 1.08), s.get("pan", ((0, 0), (0, 0))))
            acc = fr * a if acc is None else acc + fr * a
            wsum += a
        if self.dip is not None and wsum < 1:
            return acc + np.asarray(self.dip, np.float32) * (1 - wsum)
        return acc / max(wsum, 1e-6)


# ----------------------------------------------------------------------------- vídeo 1
PLUM = (62, 18, 48)
ROSE_GOLD = (190, 112, 108)
CREAM_PANEL = (253, 246, 240, 236)


def setup_testimonios():
    S = {}
    warm = grade_fn(sat=0.85, bright=1.08, contrast=0.92, tint=(1.0, 0.92, 0.9), tint_k=0.4, lift=0.06)
    S["rosa"] = Foto("v1_rosa2", focus=(0.45, 0.45), grade=warm)
    S["rosas_blur"] = Foto("v1_rosas", focus=(0.5, 0.5), grade=grade_fn(sat=0.8, bright=1.15, contrast=0.85,
                                                                         tint=(1, 0.9, 0.9), tint_k=0.3, lift=0.12),
                           blur=14)
    S["tarot"] = Foto("v1_tarot", focus=(0.5, 0.5), grade=grade_fn(sat=0.9, bright=1.05, contrast=0.95))
    S["rosas"] = Foto("v1_rosas", focus=(0.6, 0.4), grade=warm)
    S["esc"] = Escena([
        dict(foto=S["rosa"], t0=0, t1=3.2, z0=1.12, z1=1.0),
        dict(foto=S["rosas_blur"], t0=3.2, t1=28.0, z0=1.0, z1=1.12, pan=((-0.3, -0.2), (0.3, 0.2))),
        dict(foto=S["tarot"], t0=28.0, t1=34.0, z0=1.0, z1=1.1, pan=((0, 0.3), (0, -0.1))),
        dict(foto=S["rosas"], t0=34.0, t1=DUR, z0=1.05, z1=1.0),
    ], xfade=0.8)
    S["vig"] = vignette(0.35)
    S["luz"] = G.Polvo(n=40, seed=7, color=(1.0, 0.9, 0.85), speed=(10, 30), size=(2, 6))
    serif = lambda sz, col=PLUM, w=600: dict(file="CormorantGaramond.ttf", size=sz, weight=w, color=col)
    ital = lambda sz, col=PLUM, w=650: dict(file="CormorantGaramond-Italic.ttf", size=sz, weight=w, color=col)
    script = lambda sz, col=ROSE_GOLD: dict(file="GreatVibes.ttf", size=sz, color=col, lh=1.1)
    panel = dict(fill=CREAM_PANEL, pad=(46, 30), r=40, shadow=0.3)
    S["t0"] = Rotulo([[("Lo que dicen después de", serif(74))], [("una sesión con ", serif(74)), ("Rosa", script(118))]],
                     panel=panel)
    cards = []
    cfg = json.load(open(os.path.join(G.TESTI_DIR, "testimonios.json"), encoding="utf-8"))
    for item in cfg[:5]:
        im = G.anonimizar(item)
        im.thumbnail((960, 980), Image.LANCZOS)
        w, h = im.size
        fr = 14
        card = Image.new("RGBA", (w + 2 * fr, h + 2 * fr), (0, 0, 0, 0))
        ImageDraw.Draw(card).rounded_rectangle([0, 0, w + 2 * fr - 1, h + 2 * fr - 1], radius=40,
                                               fill=(255, 251, 247, 255))
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w, h], radius=28, fill=255)
        card.paste(im, (fr, fr), mask)
        ca = np.asarray(card, np.float32) / 255
        sh = np.clip(gaussian_filter(np.pad(ca[..., 3], 40), 22), 0, 1) * 0.45
        fr_txt = item["frase"]
        words = fr_txt.split()
        if len(fr_txt) > 30:
            mid = len(fr_txt) / 2
            best = min(range(1, len(words)), key=lambda i: abs(len(" ".join(words[:i])) - mid))
            lines = [[("“" + " ".join(words[:best]), ital(64))], [(" ".join(words[best:]) + "”", ital(64))]]
        else:
            lines = [[("“" + fr_txt + "”", ital(66))]]
        lines.append([("— Clienta de Rosa", dict(file="CormorantGaramond.ttf", size=40, weight=700,
                                                  color=(160, 80, 86), tracking=2))])
        cards.append((ca, sh, Rotulo(lines, panel=dict(fill=CREAM_PANEL, pad=(40, 22), r=34, shadow=0.25))))
    S["cards"] = cards
    S["t6"] = Rotulo([[("Tú también", serif(96, w=600))], [("puedes ", serif(96, w=600)), ("vivirlo", script(140))]],
                     panel=panel)
    S["c1"] = Rotulo([[("Reserva tu sesión con", serif(70))], [("Rosa", script(170))]], panel=panel)
    S["c2"] = Rotulo([[("PLAZAS LIMITADAS", dict(file="Cinzel.ttf", size=40, weight=600, color=(255, 255, 255),
                                                 tracking=5))]],
                     panel=dict(fill=(176, 92, 104, 245), pad=(44, 18), r=50, shadow=0.3), shadow=0)
    S["grain"] = grain(1, k=0.02)
    return S


def frame_testimonios(S, t):
    c = S["esc"].draw(t)
    c *= S["vig"]
    S["luz"].draw(c, t, 0.35)
    show(c, S["t0"], t, 0.2, 3.3, W / 2, 1180, fin=0.7, fout=0.5)
    seg = 25.0 / len(S["cards"])
    for i, (ca, sh, r) in enumerate(S["cards"]):
        a0 = 3.0 + i * seg
        a = env(t, a0 + 0.1, a0 + seg - 0.05, 0.6, 0.5)
        if a <= 0:
            continue
        p = (t - a0) / seg
        z = 0.97 + 0.04 * p
        img = G.resize_arr(ca, z)
        shz = G.resize_arr(sh, z)
        top = 262
        yc = top + ca.shape[0] / 2
        dx = (1 - sm((t - a0) / 0.8)) * 60 * (1 if i % 2 else -1)
        G.darken(c, shz, W / 2 + dx, yc + 18, a)
        G.over(c, img, W / 2 + dx, yc, a)
        r.draw(c, W / 2, top + ca.shape[0] + 40 + r.h / 2 - 60, env(t, a0 + 0.5, a0 + seg - 0.05, 0.7, 0.5))
    show(c, S["t6"], t, 28.5, 34.0, W / 2, 1350)
    show(c, S["c1"], t, 34.2, 40, W / 2, 1060, fout=0.1)
    show(c, S["c2"], t, 34.9, 40, W / 2, 1330, fout=0.1)
    return c, S["grain"]


# ----------------------------------------------------------------------------- vídeo 2
WHITE = (255, 255, 255)
SILVER = (214, 222, 240)


def setup_luna_nueva():
    S = {}
    cold = grade_fn(sat=0.8, contrast=1.08, tint=(0.85, 0.92, 1.1), tint_k=0.25)
    warmc = grade_fn(sat=0.95, contrast=1.1, bright=0.95)
    S["luna"] = Foto("v2_lunaOscura", focus=(0.36, 0.55), grade=cold)
    S["via"] = Foto("v2_estrellas", focus=(0.72, 0.5), grade=cold)
    S["velas"] = Foto("v2_velas", focus=(0.55, 0.5), grade=warmc)
    S["cre"] = Foto("v2_creciente", focus=(0.5, 0.42), grade=grade_fn(sat=1.05, contrast=1.05))
    S["vela1"] = Foto("v2_tresVelas", focus=(0.14, 0.5), grade=warmc)
    S["esc"] = Escena([
        dict(foto=S["luna"], t0=0, t1=3.2, z0=1.25, z1=1.05, pan=((0.3, 0), (0, 0))),
        dict(foto=S["via"], t0=3.2, t1=10.0, z0=1.0, z1=1.12, pan=((0, 0.4), (0, -0.3))),
        dict(foto=S["velas"], t0=10.0, t1=18.0, z0=1.12, z1=1.0),
        dict(foto=S["cre"], t0=18.0, t1=25.0, z0=1.0, z1=1.15, pan=((0, 0), (0.15, -0.5))),
        dict(foto=S["vela1"], t0=25.0, t1=32.0, z0=1.05, z1=1.18),
        dict(foto=S["luna"], t0=32.0, t1=DUR, z0=1.0, z1=1.06, pan=((0, 0), (0.2, 0))),
    ], xfade=1.0, dip=(0, 0, 0))
    S["vig"] = vignette(0.6)
    S["band_low"] = grad_band(1000, 1560, 0.55)
    S["band_mid"] = grad_band(700, 1220, 0.5)
    caps = lambda sz, col=SILVER, tr=8: dict(file="Cinzel.ttf", size=sz, weight=500, color=col, tracking=tr)
    capsb = lambda sz, col=WHITE, tr=4: dict(file="Cinzel.ttf", size=sz, weight=700, color=col, tracking=tr)
    it = lambda sz, col=WHITE: dict(file="CormorantGaramond-Italic.ttf", size=sz, weight=500, color=col)
    S["t1a"] = Rotulo([[("8 · DICIEMBRE", caps(44, tr=12))]])
    S["t1b"] = Rotulo([[("Luna Nueva", capsb(96))], [("en Sagitario", it(86))]], glow=((0.6, 0.7, 1.0), 0.35))
    S["t2"] = Rotulo([[("La última", it(92))], [("LUNA NUEVA", capsb(92))], [("del año", it(92))]],
                     glow=((0.6, 0.7, 1.0), 0.3))
    S["t3"] = Rotulo([[("Momento para", it(82))], [("SEMBRAR INTENCIONES", capsb(62, (255, 222, 170), 3))],
                      [("y abrir nuevos caminos", it(82))]], glow=((1, 0.7, 0.3), 0.3))
    S["t4"] = Rotulo([[("Una sesión mágica", it(88))], [("para cerrar el año", it(88))],
                      [("y empezar de nuevo", it(88))]], glow=((1, 0.8, 0.5), 0.25))
    S["t5"] = Rotulo([[("POCAS PLAZAS", capsb(84, tr=6))], [("disponibles", it(96, (255, 222, 170)))]],
                     glow=((1, 0.7, 0.3), 0.45))
    S["c1"] = Rotulo([[("Reserva tu sesión", it(84))], [("CON ROSA", capsb(88, tr=10))]],
                     glow=((0.6, 0.7, 1.0), 0.35))
    S["c2"] = Rotulo([[("ESCRÍBEME POR MENSAJE", caps(36, WHITE, 6))]],
                     panel=dict(fill=(255, 255, 255, 0), outline=(255, 255, 255, 220), ow=2, pad=(40, 16), r=50,
                                shadow=0.0), shadow=0.4)
    line = np.zeros((5, 360, 3), np.float32)
    xx = np.linspace(-1, 1, 360)
    line[2] = (np.exp(-(xx / 0.6) ** 4))[:, None] * np.array([0.9, 0.93, 1.0])
    line[1] = line[3] = line[2] * 0.3
    S["line"] = line
    S["stars"] = G.Polvo(n=35, seed=21, color=(0.85, 0.9, 1.0), speed=(3, 9), size=(1.2, 3))
    S["grain"] = grain(2, k=0.04)
    return S


def frame_luna_nueva(S, t):
    c = S["esc"].draw(t)
    c *= S["vig"]
    # franjas oscuras suaves para que el texto se lea sobre la foto
    apply_band(c, S["band_low"], max(env(t, -1, 3.4, 0.1, 0.5), env(t, 3.0, 10.2), env(t, 18.0, 25.2)))
    apply_band(c, S["band_mid"], max(env(t, 10, 18.2), env(t, 25, 32.2), env(t, 31.8, 40, 0.8, 0.1)))
    S["stars"].draw(c, t, 0.35)
    show(c, S["t1a"], t, 0.15, 3.3, W / 2, 1130, fin=0.6, fout=0.5, rise=0)
    if env(t, 0.4, 3.3, 0.8, 0.5) > 0:
        G.add(c, S["line"], W / 2, 1185, env(t, 0.4, 3.3, 0.8, 0.5))
    show(c, S["t1b"], t, 0.4, 3.3, W / 2, 1300, fin=0.7, fout=0.5)
    show(c, S["t2"], t, 3.8, 9.9, W / 2, 1300)
    show(c, S["t3"], t, 10.6, 17.9, W / 2, 960)
    show(c, S["t4"], t, 18.6, 24.9, W / 2, 1290)
    pa = env(t, 25.4, 31.9, 0.8, 0.6)
    if pa > 0:
        pulse = 0.5 + 0.5 * math.sin((t - 25.4) * 2 * math.pi / 1.7 - math.pi / 2)
        S["t5"].draw(c, W / 2, 960, pa, scale=1.0 + 0.03 * pulse)
    show(c, S["c1"], t, 32.4, 40, W / 2, 900, fout=0.1)
    ea = env(t, 33.0, 40, 0.8, 0.1)
    if ea > 0:
        G.add(c, S["line"], W / 2, 1050, ea)
    show(c, S["c2"], t, 33.3, 40, W / 2, 1160, fout=0.1, rise=0)
    return c, S["grain"]


# ----------------------------------------------------------------------------- vídeo 3
RED = (178, 28, 44)
GOLD = (240, 196, 110)


def setup_navidad():
    S = {}
    fest = grade_fn(sat=1.12, contrast=1.06, bright=1.0)
    S["avenida"] = Foto("v3_avenida", focus=(0.5, 0.45), grade=grade_fn(sat=1.0, contrast=1.08, tint=(1.1, 0.95, 0.8),
                                                                          tint_k=0.35))
    S["luna_osc"] = Foto("v2_lunaOscura", focus=(0.4, 0.55), grade=grade_fn(sat=0.7, contrast=1.1,
                                                                            tint=(1.08, 0.95, 0.85), tint_k=0.3))
    S["luna"] = Foto("v3_luna", focus=(0.5, 0.42), grade=grade_fn(sat=0.9, contrast=1.08, tint=(1.08, 1.0, 0.9),
                                                                  tint_k=0.3))
    S["regalo"] = Foto("v3_regalo", focus=(0.5, 0.6), grade=fest)
    S["oro"] = Foto("v3_bolasOro", focus=(0.5, 0.5), grade=fest)
    S["bola"] = Foto("v3_bola", focus=(0.7, 0.5), grade=fest)
    S["esc"] = Escena([
        dict(foto=S["avenida"], t0=0, t1=3.2, z0=1.15, z1=1.0, pan=((0, 0.3), (0, 0))),
        dict(foto=S["luna_osc"], t0=3.2, t1=10.0, z0=1.0, z1=1.12, pan=((0.2, 0), (-0.1, 0))),
        dict(foto=S["luna"], t0=10.0, t1=18.0, z0=1.0, z1=1.22, pan=((0, 0), (0, -0.2))),
        dict(foto=S["regalo"], t0=18.0, t1=25.0, z0=1.12, z1=1.0, pan=((0, 0.3), (0, -0.1))),
        dict(foto=S["oro"], t0=25.0, t1=32.0, z0=1.0, z1=1.12),
        dict(foto=S["bola"], t0=32.0, t1=DUR, z0=1.1, z1=1.0),
    ], xfade=0.7)
    S["vig"] = vignette(0.5)
    S["band_low"] = grad_band(1020, 1600, 0.55, (0.08, 0.0, 0.02))
    S["band_mid"] = grad_band(680, 1260, 0.5, (0.08, 0.0, 0.02))
    S["snow"] = G.Nieve(n=110, seed=31)
    S["sparks"] = G.Polvo(n=45, seed=32, color=(1.0, 0.82, 0.45), speed=(15, 40), size=(1.5, 4))
    # destello cálido (light leak) para las transiciones
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    S["leak"] = (np.exp(-(((xx - W * 0.85) / 600) ** 2 + ((yy - H * 0.3) / 900) ** 2))[..., None]
                 * np.array([1.0, 0.55, 0.2], np.float32))
    pf = lambda sz, col=WHITE, w=700: dict(file="PlayfairDisplay.ttf", size=sz, weight=w, color=col)
    pfi = lambda sz, col=WHITE, w=500: dict(file="PlayfairDisplay-Italic.ttf", size=sz, weight=w, color=col)
    script = lambda sz, col=GOLD: dict(file="GreatVibes.ttf", size=sz, color=col, lh=1.05)
    tag = lambda txt: Rotulo([[(txt, dict(file="Cinzel.ttf", size=46, weight=700, color=WHITE, tracking=6))]],
                             panel=dict(fill=RED + (240,), pad=(36, 12), r=14, shadow=0.35), shadow=0)
    S["t1"] = Rotulo([[("Diciembre llega con", pf(76, w=600))], [("dos lunas mágicas", script(140))]],
                     glow=((1, 0.7, 0.3), 0.35))
    S["tag8"] = tag("8 DIC")
    S["t2"] = Rotulo([[("Luna Nueva en Sagitario:", pf(70, w=600))], [("siembra tus deseos", script(124))]],
                     glow=((1, 0.7, 0.3), 0.3))
    S["tag23"] = tag("23 DIC")
    S["t3"] = Rotulo([[("Superluna Llena en Cáncer:", pf(68, w=600))], [("hogar, familia y corazón", script(110))]],
                     glow=((1, 0.7, 0.3), 0.3))
    S["t4"] = Rotulo([[("Regálate (o regala)", pf(78, w=700))], [("una sesión mágica", pfi(74))],
                      [("esta Navidad", script(150))]], glow=((1, 0.7, 0.3), 0.3))
    S["t5"] = Rotulo([[("Plazas muy limitadas", pf(80, w=700))], [("en diciembre", script(130))]],
                     glow=((1, 0.7, 0.3), 0.45))
    S["c1"] = Rotulo([[("Reserva con", pf(80, w=600))], [("Rosa", script(200))]], glow=((1, 0.7, 0.3), 0.4))
    S["c2"] = Rotulo([[("ESCRÍBEME POR MENSAJE", dict(file="Cinzel.ttf", size=38, weight=700, color=WHITE,
                                                      tracking=4))]],
                     panel=dict(fill=RED + (245,), outline=GOLD + (255,), ow=3, pad=(40, 18), r=50, shadow=0.35),
                     shadow=0)
    S["grain"] = grain(3, k=0.025)
    return S


def frame_navidad(S, t):
    c = S["esc"].draw(t)
    c *= S["vig"]
    apply_band(c, S["band_low"], max(env(t, -1, 3.4, 0.1, 0.5), env(t, 3.0, 10.2), env(t, 9.8, 18.2)))
    apply_band(c, S["band_mid"], max(env(t, 17.8, 25.2), env(t, 24.8, 32.2), env(t, 31.8, 40, 0.8, 0.1)))
    for tc in (3.2, 10.0, 18.0, 25.0, 32.0):
        k = math.exp(-((t - tc) / 0.45) ** 2) * 0.55
        if k > 0.01:
            c += S["leak"] * k
    S["snow"].draw(c, t, 0.9)
    S["sparks"].draw(c, t, 0.5)
    show(c, S["t1"], t, 0.15, 3.3, W / 2, 1300, fin=0.6, fout=0.5)
    show(c, S["tag8"], t, 3.6, 9.9, W / 2, 1150, rise=0)
    show(c, S["t2"], t, 3.9, 9.9, W / 2, 1320)
    show(c, S["tag23"], t, 10.5, 17.9, W / 2, 1180, rise=0)
    show(c, S["t3"], t, 10.8, 17.9, W / 2, 1350)
    show(c, S["t4"], t, 18.5, 24.9, W / 2, 960)
    pa = env(t, 25.4, 31.9, 0.8, 0.6)
    if pa > 0:
        pulse = 0.5 + 0.5 * math.sin((t - 25.4) * 2 * math.pi / 1.7 - math.pi / 2)
        S["t5"].draw(c, W / 2, 960, pa, scale=1.0 + 0.03 * pulse)
    show(c, S["c1"], t, 32.3, 40, W / 2, 900, fout=0.1)
    show(c, S["c2"], t, 33.1, 40, W / 2, 1200, fout=0.1, rise=0)
    return c, S["grain"]


# ----------------------------------------------------------------------------- render
VIDEOS = {
    "testimonios": ("rosa_testimonios.mp4", setup_testimonios, frame_testimonios, "testimonios"),
    "luna_nueva": ("rosa_luna_nueva_8dic.mp4", setup_luna_nueva, frame_luna_nueva, "luna_nueva"),
    "navidad": ("rosa_lunas_navidad.mp4", setup_navidad, frame_navidad, "navidad"),
}
_ST = {}


def render_frame(i):
    t = i / FPS
    c, gr = _ST["frame"](_ST["S"], t)
    c += gr[i % len(gr)]
    c *= sm((DUR - t) / 0.5)
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)


def main():
    name = sys.argv[1]
    fname, setup, frame, music = VIDEOS[name]
    os.makedirs(OUT, exist_ok=True)
    G.init_common()
    _ST["S"] = setup()
    _ST["frame"] = frame
    if "--preview" in sys.argv:
        pdir = os.path.join(OUT, "control")
        os.makedirs(pdir, exist_ok=True)
        for tt in [float(x) for x in sys.argv[sys.argv.index("--preview") + 1].split(",")]:
            Image.fromarray(render_frame(int(tt * FPS))).save(os.path.join(pdir, f"f_{name}_{tt:05.1f}.png"))
        print("ok")
        return
    wav = os.path.join(OUT, f"_{name}.wav")
    musica.generar(wav, DUR, **musica.PISTAS[music])
    out = os.path.join(OUT, fname)
    cmd = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}",
           "-r", str(FPS), "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "slow", "-crf", "18",
           "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1", "-c:a", "aac", "-b:a", "192k",
           "-movflags", "+faststart", "-shortest", out]
    p = subprocess.Popen(cmd, stdin=subprocess.PIPE)
    n = int(DUR * FPS)
    with mp.get_context("fork").Pool(os.cpu_count()) as pool:
        for buf in pool.imap(lambda_frame, range(n), chunksize=4):
            p.stdin.write(buf)
    p.stdin.close()
    p.wait()
    os.remove(wav)
    print("hecho:", out)


def lambda_frame(i):
    return render_frame(i).tobytes()


if __name__ == "__main__":
    main()
