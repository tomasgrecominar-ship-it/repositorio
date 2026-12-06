#!/usr/bin/env python3
"""Generador de los vídeos de Rosa (diciembre 2026).

Uso:
    python3 generar.py luna_nueva          # rosa_luna_nueva_8dic.mp4
    python3 generar.py navidad             # rosa_lunas_navidad.mp4
    python3 generar.py testimonios         # rosa_testimonios.mp4 (necesita testimonios/)
    python3 generar.py luna_nueva --preview 1,5,12   # solo fotogramas PNG de control

Formato: 1080x1920, 30 fps, H.264 + AAC, 38 s. Todo (fondos, luna, velas, música)
se genera por código, así que no hay material con derechos de terceros.
"""
import json
import math
import multiprocessing as mp
import os
import re
import subprocess
import sys

import numpy as np
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy.ndimage import gaussian_filter, zoom as ndzoom

import musica

BASE = os.path.dirname(os.path.abspath(__file__))
FONTS = os.path.join(BASE, "fuentes")
OUT = os.path.join(BASE, "salida")
W, H, FPS = 1080, 1920, 30
DUR = 38.0
SAFE_TOP, SAFE_BOTTOM = 250, H - 250  # el texto nunca sale de esta franja

GOLD = np.array([1.0, 0.80, 0.42], np.float32)
GOLD_LIGHT = np.array([1.0, 0.90, 0.62], np.float32)
CREAM = np.array([1.0, 0.97, 0.93], np.float32)


# ----------------------------------------------------------------------------- utilidades
def sm(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def sma(x):
    x = np.clip(x, 0, 1)
    return x * x * (3 - 2 * x)


def env(t, a, b, fin=0.8, fout=0.8):
    """Envolvente de opacidad: entra en [a, a+fin] y sale en [b-fout, b]."""
    if t <= a or t >= b:
        return 0.0
    i = sm((t - a) / fin) if fin > 0 else 1.0
    o = sm((b - t) / fout) if fout > 0 else 1.0
    return min(i, o)


def _clip(canvas, h, w, x0, y0):
    Hc, Wc = canvas.shape[:2]
    xa, ya, xb, yb = max(0, x0), max(0, y0), min(Wc, x0 + w), min(Hc, y0 + h)
    if xa >= xb or ya >= yb:
        return None
    return ya, yb, xa, xb, ya - y0, yb - y0, xa - x0, xb - x0


def add(canvas, spr, cx, cy, k=1.0):
    """Suma aditiva (luz) de un sprite centrado en (cx, cy)."""
    if k <= 0.002:
        return
    h, w = spr.shape[:2]
    c = _clip(canvas, h, w, int(round(cx - w / 2)), int(round(cy - h / 2)))
    if c:
        ya, yb, xa, xb, sy0, sy1, sx0, sx1 = c
        canvas[ya:yb, xa:xb] += spr[sy0:sy1, sx0:sx1] * k


def over(canvas, rgba, cx, cy, k=1.0):
    """Composición normal (alfa) de una imagen RGBA centrada en (cx, cy)."""
    if k <= 0.002:
        return
    h, w = rgba.shape[:2]
    c = _clip(canvas, h, w, int(round(cx - w / 2)), int(round(cy - h / 2)))
    if c:
        ya, yb, xa, xb, sy0, sy1, sx0, sx1 = c
        s = rgba[sy0:sy1, sx0:sx1]
        a = s[..., 3:4] * k
        reg = canvas[ya:yb, xa:xb]
        reg *= 1 - a
        reg += s[..., :3] * a


def darken(canvas, mask, cx, cy, k):
    if k <= 0.002:
        return
    h, w = mask.shape[:2]
    c = _clip(canvas, h, w, int(round(cx - w / 2)), int(round(cy - h / 2)))
    if c:
        ya, yb, xa, xb, sy0, sy1, sx0, sx1 = c
        canvas[ya:yb, xa:xb] *= 1 - mask[sy0:sy1, sx0:sx1, None] * k


def resize_arr(arr, f):
    """Reescala un array float (h, w[, c]) con PIL (bicúbico)."""
    if abs(f - 1) < 1e-3:
        return arr
    h, w = arr.shape[:2]
    nw, nh = max(1, int(round(w * f))), max(1, int(round(h * f)))
    if arr.ndim == 2:
        return np.asarray(Image.fromarray(arr.astype(np.float32), "F").resize((nw, nh), Image.BICUBIC))
    chans = [np.asarray(Image.fromarray(np.ascontiguousarray(arr[..., i], np.float32), "F")
                        .resize((nw, nh), Image.BICUBIC)) for i in range(arr.shape[2])]
    return np.clip(np.dstack(chans), 0, None)


def radial(size, sigma, color, power=2.0):
    s = int(size)
    yy, xx = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
    r = np.sqrt(xx * xx + yy * yy) / sigma
    g = np.exp(-(r ** power) / 2)
    return g[..., None] * np.asarray(color, np.float32)


def flare_sprite(size, color):
    """Estrella con destello en cruz (brillo)."""
    s = int(size)
    yy, xx = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
    r2 = xx * xx + yy * yy
    core = np.exp(-r2 / (2 * (s * 0.05) ** 2))
    halo = np.exp(-r2 / (2 * (s * 0.22) ** 2)) * 0.22
    ray = (np.exp(-np.abs(xx) / (s * 0.30)) * np.exp(-yy ** 2 / 2.2)
           + np.exp(-np.abs(yy) / (s * 0.30)) * np.exp(-xx ** 2 / 2.2))
    d1, d2 = (xx + yy) / 1.414, (xx - yy) / 1.414
    ray2 = (np.exp(-np.abs(d1) / (s * 0.12)) * np.exp(-d2 ** 2 / 1.5)
            + np.exp(-np.abs(d2) / (s * 0.12)) * np.exp(-d1 ** 2 / 1.5)) * 0.35
    g = core + halo + ray * 0.8 + ray2
    return g[..., None] * np.asarray(color, np.float32)


# ----------------------------------------------------------------------------- fondo
class Cielo:
    """Cielo nocturno: degradado azul-violeta, nebulosa suave y estrellas que titilan."""

    def __init__(self, seed=1, warm=0.0):
        rng = np.random.default_rng(seed)
        y = np.linspace(0, 1, H, dtype=np.float32)[:, None]
        top = np.array([0.010, 0.016, 0.060], np.float32)
        mid = np.array([0.028, 0.045, 0.150], np.float32)
        bot = np.array([0.105, 0.045, 0.175], np.float32)
        base = np.where(y[..., None] < 0.55,
                        top + (mid - top) * (y[..., None] / 0.55),
                        mid + (bot - mid) * ((y[..., None] - 0.55) / 0.45))
        base = np.broadcast_to(base, (H, W, 3)).copy()
        # viñeta suave
        yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
        v = ((xx - W / 2) / (W * 0.75)) ** 2 + ((yy - H * 0.45) / (H * 0.75)) ** 2
        base *= (1 - 0.45 * np.clip(v, 0, 1))[..., None]
        if warm:
            base += (np.exp(-(((yy - H) / 700) ** 2)) * warm)[..., None] * np.array([0.25, 0.10, 0.03])
        self.base = base.astype(np.float32)

        # nebulosa
        nh, nw = 320, 190
        n1 = gaussian_filter(rng.standard_normal((nh, nw)), 22)
        n2 = gaussian_filter(rng.standard_normal((nh, nw)), 9)
        n3 = gaussian_filter(rng.standard_normal((nh, nw)), 14)
        n1, n2, n3 = [(a - a.mean()) / a.std() for a in (n1, n2, n3)]
        viol = np.clip(n1 * 0.6 + n2 * 0.25, 0, None) ** 1.5
        blue = np.clip(-n1 * 0.5 + n3 * 0.4, 0, None) ** 1.5
        gold = np.clip(n3 * 0.5 + n2 * 0.3 - 0.6, 0, None) ** 2
        neb = (viol[..., None] * np.array([0.11, 0.035, 0.17]) + blue[..., None] * np.array([0.02, 0.05, 0.14])
               + gold[..., None] * np.array([0.10, 0.06, 0.02]))
        self.NH, self.NW = H + 240, W + 160
        self.neb = ndzoom(neb, (self.NH / nh, self.NW / nw, 1), order=1).astype(np.float32)

        # estrellas (3 capas con titileo independiente)
        self.layers = []
        for li in range(3):
            L = np.zeros((H, W, 3), np.float32)
            for _ in range(420):
                x, y0 = rng.uniform(0, W), rng.uniform(0, H)
                b = rng.uniform(0, 1) ** 3.2
                r = 0.55 + 1.5 * b
                tint = rng.choice(3, p=[0.55, 0.3, 0.15])
                col = [np.array([1, 1, 1]), np.array([0.75, 0.85, 1.0]), np.array([1.0, 0.85, 0.6])][tint]
                s = int(math.ceil(r * 3))
                yy2, xx2 = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
                fx, fy = x - int(x), y0 - int(y0)
                g = np.exp(-((xx2 - fx) ** 2 + (yy2 - fy) ** 2) / (2 * r * r)) * (0.25 + 1.6 * b)
                add(L, g[..., None] * col, int(x) + 0.5, int(y0) + 0.5)
            self.layers.append(L)
        self.phase = rng.uniform(0, 6.28, 3)
        self.freq = np.array([0.55, 0.8, 1.15])
        # estrellas grandes con destello
        self.glints = [(rng.uniform(60, W - 60), rng.uniform(80, H - 80), rng.uniform(16, 34),
                        rng.uniform(0, 6.28), rng.uniform(0.25, 0.6)) for _ in range(9)]
        self.flare = {}

    def flare_spr(self, size):
        k = int(size)
        if k not in self.flare:
            self.flare[k] = flare_sprite(k, [0.95, 0.9, 1.0])
        return self.flare[k]

    def draw(self, t, star_k=1.0, neb_k=1.0):
        c = self.base.copy()
        ox = int(80 + 60 * math.sin(t * 0.05))
        oy = int(220 - t * 4.5)
        c += self.neb[oy:oy + H, ox:ox + W] * neb_k
        for L, ph, f in zip(self.layers, self.phase, self.freq):
            tw = 0.65 + 0.35 * math.sin(t * f * 2 * math.pi * 0.35 + ph)
            c += L * (tw * star_k)
        for (x, y, s, ph, f) in self.glints:
            k = 0.5 + 0.5 * math.sin(t * f * 2 * math.pi + ph)
            add(c, self.flare_spr(s), x, y, 0.55 * k ** 3 * star_k)
        return c


class Polvo:
    """Partículas doradas que suben flotando."""

    def __init__(self, n=70, seed=2, color=(1.0, 0.78, 0.4), speed=(18, 55), size=(1.5, 4.5)):
        rng = np.random.default_rng(seed)
        self.x0 = rng.uniform(0, W, n)
        self.y0 = rng.uniform(0, H + 100, n)
        self.sp = rng.uniform(*speed, n)
        self.amp = rng.uniform(8, 40, n)
        self.fr = rng.uniform(0.1, 0.35, n)
        self.ph = rng.uniform(0, 6.28, n)
        self.sz = rng.uniform(*size, n)
        self.sprites = {}
        self.color = color

    def spr(self, s):
        k = round(s * 2) / 2
        if k not in self.sprites:
            core = radial(int(k * 4), k * 0.7, self.color)
            halo = radial(int(k * 4), k * 2.2, self.color) * 0.35
            self.sprites[k] = core + halo
        return self.sprites[k]

    def draw(self, c, t, k=1.0):
        if k <= 0.01:
            return
        for i in range(len(self.x0)):
            y = (self.y0[i] - self.sp[i] * t) % (H + 100) - 50
            x = self.x0[i] + self.amp[i] * math.sin(t * self.fr[i] * 6.28 + self.ph[i])
            tw = 0.55 + 0.45 * math.sin(t * 2.3 + self.ph[i] * 3)
            add(c, self.spr(self.sz[i]), x, y, k * tw)


class Nieve:
    def __init__(self, n=130, seed=4):
        rng = np.random.default_rng(seed)
        self.x0 = rng.uniform(0, W, n)
        self.y0 = rng.uniform(0, H, n)
        self.sp = rng.uniform(35, 85, n)
        self.amp = rng.uniform(10, 35, n)
        self.ph = rng.uniform(0, 6.28, n)
        self.sz = rng.choice([1.5, 2.0, 2.5, 3.0, 4.0], n)
        self.sprites = {s: radial(int(s * 3.5), s, [0.85, 0.9, 1.0]) for s in set(self.sz)}

    def draw(self, c, t, k=1.0):
        if k <= 0.01:
            return
        for i in range(len(self.x0)):
            y = (self.y0[i] + self.sp[i] * t) % (H + 40) - 20
            x = self.x0[i] + self.amp[i] * math.sin(t * 0.6 + self.ph[i])
            add(c, self.sprites[self.sz[i]], x, y, 0.45 * k)


class Bokeh:
    """Luces cálidas desenfocadas."""

    def __init__(self, n=34, seed=6, rmin=22, rmax=95, palette=None):
        rng = np.random.default_rng(seed)
        palette = palette or [(1.0, 0.72, 0.32), (1.0, 0.82, 0.5), (1.0, 0.55, 0.3), (0.95, 0.45, 0.4),
                              (1.0, 0.9, 0.7)]
        self.items = []
        for _ in range(n):
            r = rng.uniform(rmin, rmax)
            col = np.array(palette[rng.integers(len(palette))], np.float32)
            self.items.append(dict(x=rng.uniform(-40, W + 40), y=rng.uniform(0, H), r=r,
                                   spr=self._sprite(r, col), sp=rng.uniform(6, 22),
                                   ph=rng.uniform(0, 6.28), k=rng.uniform(0.35, 0.8)))

    @staticmethod
    def _sprite(r, col):
        s = int(r * 1.4)
        yy, xx = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
        d = np.sqrt(xx * xx + yy * yy) / r
        disk = 1 / (1 + np.exp((d - 1) * r / 2.2))
        rim = np.exp(-((d - 0.92) * r / 3.5) ** 2) * 0.45
        g = disk * 0.42 + rim * disk
        g = gaussian_filter(g, 1.2)
        return g[..., None] * col

    def draw(self, c, t, k=1.0, region=None):
        if k <= 0.01:
            return
        for it in self.items:
            y = (it["y"] - it["sp"] * t) % (H + 200) - 100
            x = it["x"] + 15 * math.sin(t * 0.3 + it["ph"])
            if region and not (region[0] <= y <= region[1]):
                continue
            tw = 0.75 + 0.25 * math.sin(t * 1.1 + it["ph"])
            add(c, it["spr"], x, y, k * it["k"] * tw)


# ----------------------------------------------------------------------------- luna
def make_moon(D, theta_deg, seed=7):
    """Luna con textura. theta=0 llena, 180 nueva; en medio, creciente iluminada por la derecha."""
    rng = np.random.default_rng(seed)
    pad = 4
    n = D + 2 * pad
    c = (n - 1) / 2
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    x, y = (xx - c) / (D / 2), (yy - c) / (D / 2)
    r = np.sqrt(x * x + y * y)
    alpha = np.clip((1 - r) * D / 2 + 0.5, 0, 1)
    z = np.sqrt(np.clip(1 - r * r, 0, 1))

    def nz(sig):
        a = gaussian_filter(rng.standard_normal((n, n)), sig)
        return (a - a.mean()) / a.std()

    big, mid, fine = nz(D / 13), nz(D / 40), nz(1.0)
    maria = sma((big - 0.3) / 0.9)
    alb = 0.92 - 0.22 * maria + 0.03 * mid + 0.015 * fine
    for _ in range(28):
        ang, rad = rng.uniform(0, 6.28), math.sqrt(rng.uniform(0, 0.9))
        cx, cy = c + math.cos(ang) * rad * D / 2, c + math.sin(ang) * rad * D / 2
        rr = D * rng.uniform(0.008, 0.045)
        d = np.sqrt((xx - cx) ** 2 + (yy - cy) ** 2) / rr
        alb -= 0.04 * np.exp(-d ** 4)
        alb += 0.03 * np.exp(-((d - 1) / 0.25) ** 2)
    th = math.radians(theta_deg)
    Lx, Ly, Lz = math.sin(th), -0.12, math.cos(th)
    nrm = math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz)
    d = (x * Lx + y * Ly + z * Lz) / nrm
    lit = sma((d + 0.03) / 0.09)
    shade = lit * (0.62 + 0.38 * np.clip(d, 0, 1) ** 0.6)
    col = np.array([1.0, 0.965, 0.90], np.float32)
    earth = np.array([0.085, 0.095, 0.16], np.float32)
    rgb = alb[..., None] * (shade[..., None] * col + (1 - lit)[..., None] * earth)
    return np.dstack([rgb, alpha]).astype(np.float32)


def moon_glow(D, color, inner=0.55, outer=0.25):
    s = int(D * 1.8)
    yy, xx = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
    r = np.sqrt(xx * xx + yy * yy) / (D / 2)
    g = np.exp(-np.clip(r - 0.95, 0, None) * 5.0) * inner + np.exp(-(r / 1.6) ** 2) * outer
    return g[..., None] * np.asarray(color, np.float32)


def moon_rim(D, color):
    """Anillo luminoso para la luna nueva (borde iluminado y corona)."""
    s = int(D * 0.9)
    yy, xx = np.mgrid[-s:s + 1, -s:s + 1].astype(np.float32)
    r = np.sqrt(xx * xx + yy * yy) / (D / 2)
    ang = np.arctan2(yy, xx)
    side = 0.35 + 0.65 * (0.5 + 0.5 * np.cos(ang - 0.25))
    ring = np.exp(-((r - 1.0) * D / 2 / 3.5) ** 2) * side
    corona = np.exp(-np.clip(r - 1, 0, None) * 7) * (r > 0.98) * 0.35 * side
    return (ring + corona)[..., None] * np.asarray(color, np.float32)


# ----------------------------------------------------------------------------- iconos
def _ss_canvas(s, k=4):
    return Image.new("RGBA", (s * k, s * k), (0, 0, 0, 0)), k


def _gold_fill(img, top=(255, 233, 170), bottom=(232, 170, 80)):
    w, h = img.size
    grad = Image.new("RGBA", (w, h))
    gd = ImageDraw.Draw(grad)
    for yy in range(h):
        f = yy / max(1, h - 1)
        gd.line([(0, yy), (w, yy)], fill=tuple(int(top[i] + (bottom[i] - top[i]) * f) for i in range(3)) + (255,))
    grad.putalpha(img.getchannel("A"))
    return grad


def icon(name, s):
    img, k = _ss_canvas(s)
    S = s * k
    d = ImageDraw.Draw(img)
    if name == "sparkle":
        def star(cx, cy, R):
            pts = []
            for i in range(64):
                t = i / 64 * 2 * math.pi
                cs, sn = math.cos(t), math.sin(t)
                pts.append((cx + R * math.copysign(abs(cs) ** 2.6, cs), cy + R * math.copysign(abs(sn) ** 2.6, sn)))
            d.polygon(pts, fill=(255, 255, 255, 255))
        star(S * 0.42, S * 0.55, S * 0.40)
        star(S * 0.80, S * 0.20, S * 0.17)
        star(S * 0.82, S * 0.78, S * 0.10)
        img = _gold_fill(img)
    elif name == "crescent":
        d.ellipse([S * 0.08, S * 0.08, S * 0.92, S * 0.92], fill=(255, 255, 255, 255))
        d.ellipse([S * 0.30, S * -0.06, S * 1.08, S * 0.76], fill=(0, 0, 0, 0))
        img = _gold_fill(img)
    elif name == "newmoon":
        d.ellipse([S * 0.08, S * 0.08, S * 0.92, S * 0.92], fill=(28, 30, 62, 255),
                  outline=(225, 200, 150, 255), width=max(2, int(S * 0.05)))
        d.ellipse([S * 0.30, S * 0.28, S * 0.46, S * 0.44], fill=(40, 42, 80, 255))
        d.ellipse([S * 0.55, S * 0.55, S * 0.66, S * 0.66], fill=(40, 42, 80, 255))
    elif name == "tree":
        lw = max(2, int(S * 0.055))
        cx = S * 0.5
        pts = [(cx, S * 0.20)]
        rows = 5
        for i in range(1, rows + 1):
            yv = S * 0.20 + (S * 0.62) * i / rows
            half = S * 0.07 + S * 0.32 * i / rows
            pts.append((cx + half if i % 2 else cx - half, yv))
        d.line(pts, fill=(255, 255, 255, 255), width=lw, joint="curve")
        d.line([(cx - S * 0.36, S * 0.82), (cx + S * 0.36, S * 0.82)], fill=(255, 255, 255, 255), width=lw)
        d.line([(cx, S * 0.82), (cx, S * 0.95)], fill=(255, 255, 255, 255), width=lw)
        R = S * 0.11
        pts = []
        for i in range(10):
            a = -math.pi / 2 + i * math.pi / 5
            rr = R if i % 2 == 0 else R * 0.45
            pts.append((cx + rr * math.cos(a), S * 0.14 + rr * math.sin(a)))
        d.polygon(pts, fill=(255, 255, 255, 255))
        img = _gold_fill(img)
    return img.resize((s, s), Image.LANCZOS)


# ----------------------------------------------------------------------------- texto
_font_cache = {}
FONT_FILES = {"serif": "PlayfairDisplay.ttf", "italic": "PlayfairDisplay-Italic.ttf",
              "caps": "Cinzel.ttf", "garamond": "CormorantGaramond.ttf"}


def font(name, size, weight=500):
    key = (name, size, weight)
    if key not in _font_cache:
        f = ImageFont.truetype(os.path.join(FONTS, FONT_FILES[name]), size)
        f.set_variation_by_axes([weight])
        _font_cache[key] = f
    return _font_cache[key]


TOKEN = re.compile(r"(\*[^*]+\*|\[\[\w+\]\])")


def _segments(line):
    segs = []
    for part in TOKEN.split(line):
        if not part:
            continue
        if part.startswith("[["):
            segs.append(("icon", part[2:-2]))
        elif part.startswith("*"):
            segs.append(("gold", part[1:-1]))
        else:
            segs.append(("text", part))
    return segs


class Texto:
    """Bloque de texto renderizado una vez: RGBA + resplandor dorado + sombra."""

    def __init__(self, lines, size=78, face="serif", weight=500, color=CREAM, gold=GOLD_LIGHT,
                 gold_face=None, line_gap=1.30, glow=0.45, max_w=900, tracking=0, pill=False):
        self.size = size
        while True:
            fnt = font(face, size, weight)
            gfnt = font(gold_face or face, size, weight if (gold_face or face) != "italic" else max(weight, 500))
            widths = [self._line_w(l, fnt, gfnt, size, tracking) for l in lines]
            if max(widths) <= max_w or size < 30:
                break
            size -= 2
        P = 70
        lh = int(size * line_gap)
        tw = int(max(widths))
        cw, ch = tw + 2 * P, lh * len(lines) + 2 * P + int(size * 0.3)
        img = Image.new("RGBA", (cw, ch), (0, 0, 0, 0))
        dr = ImageDraw.Draw(img)
        to255 = lambda c: tuple(int(v * 255) for v in c) + (255,)
        for i, line in enumerate(lines):
            x = P + (tw - widths[i]) / 2
            base = P + i * lh + size * 0.98
            for kind, val in _segments(line):
                if kind == "icon":
                    s = int(size * 0.95)
                    ic = icon(val, s)
                    img.alpha_composite(ic, (int(x + size * 0.08), int(base - size * 0.80)))
                    x += s + size * 0.16
                else:
                    f = gfnt if kind == "gold" else fnt
                    col = gold if kind == "gold" else color
                    if tracking:
                        for chh in val:
                            dr.text((x, base), chh, font=f, fill=to255(col), anchor="ls")
                            x += f.getlength(chh) + tracking
                    else:
                        dr.text((x, base), val, font=f, fill=to255(col), anchor="ls")
                        x += f.getlength(val)
        if pill:
            pad_x, pad_y = size * 0.7, size * 0.38
            box = [P - pad_x, P - pad_y + size * 0.05, P + tw + pad_x, P + lh * len(lines) + pad_y - size * 0.05]
            big = Image.new("RGBA", (cw + int(2 * pad_x) + 20, ch + int(2 * pad_y) + 20), (0, 0, 0, 0))
            off = (int(pad_x) + 10, int(pad_y) + 10)
            bd = ImageDraw.Draw(big)
            bx = [box[0] + off[0], box[1] + off[1], box[2] + off[0], box[3] + off[1]]
            bd.rounded_rectangle(bx, radius=(bx[3] - bx[1]) / 2, fill=(40, 22, 70, 120),
                                 outline=to255(GOLD), width=3)
            big.alpha_composite(img, off)
            img = big
        a = np.asarray(img, np.float32) / 255.0
        self.rgba = a
        alpha = a[..., 3]
        self.shadow = np.clip(gaussian_filter(alpha, 7) * 1.4, 0, 1)
        glow_mask = gaussian_filter(alpha, 14) * 0.8 + gaussian_filter(alpha, 4) * 0.35
        self.glow = glow_mask[..., None] * GOLD * glow
        self.h, self.w = alpha.shape

    @staticmethod
    def _line_w(line, fnt, gfnt, size, tracking):
        w = 0
        for kind, val in _segments(line):
            if kind == "icon":
                w += size * 0.95 + size * 0.16
            else:
                f = gfnt if kind == "gold" else fnt
                w += f.getlength(val) + tracking * len(val) if tracking else f.getlength(val)
        return w

    def draw(self, c, cx, cy, alpha, scale=1.0, glow_k=1.0, shimmer=None):
        if alpha <= 0.002:
            return
        rgba, sh, gl = self.rgba, self.shadow, self.glow
        if abs(scale - 1) > 1e-3:
            rgba, sh, gl = resize_arr(rgba, scale), resize_arr(sh, scale), resize_arr(gl, scale)
            rgba = np.clip(rgba, 0, 1)
        h = rgba.shape[0]
        # control de zona segura
        assert cy - h / 2 + 60 * scale >= SAFE_TOP - 2 and cy + h / 2 - 60 * scale <= SAFE_BOTTOM + 2, \
            f"texto fuera de zona segura (cy={cy}, h={h})"
        darken(c, sh, cx, cy, 0.6 * alpha)
        add(c, gl, cx, cy, alpha * glow_k)
        if shimmer is not None and 0 <= shimmer <= 1:
            # barrido de brillo diagonal sobre las letras
            hh, ww = rgba.shape[:2]
            yy, xx = np.mgrid[0:hh, 0:ww].astype(np.float32)
            pos = -0.3 * ww + shimmer * 1.6 * ww
            band = np.exp(-(((xx + yy * 0.35) - pos) / 55) ** 2) * 0.9
            rgba = rgba.copy()
            rgba[..., :3] = rgba[..., :3] + band[..., None] * np.array([1.0, 0.92, 0.7])
        over(c, rgba, cx, cy, alpha)


def anim_text(c, txt, t, a, b, cx, cy, fin=0.9, fout=0.6, rise=36, shimmer=True, scale=1.0, glow_k=1.0):
    al = env(t, a, b, fin, fout)
    if al <= 0:
        return
    dy = (1 - sm((t - a) / (fin + 0.3))) * rise
    sh = (t - a - 0.35) / 1.3 if shimmer else None
    txt.draw(c, cx, cy + dy, al, scale=scale, glow_k=glow_k, shimmer=sh)


def divider(width=420):
    s = int(width / 2)
    xx = np.arange(-s, s + 1, dtype=np.float32)
    line = np.exp(-(np.abs(xx) / (s * 0.55)) ** 2)
    spr = np.zeros((21, 2 * s + 1, 3), np.float32)
    yy = np.arange(-10, 11, dtype=np.float32)[:, None]
    spr += (np.exp(-yy ** 2 / 1.2) * line)[..., None] * GOLD * 0.9
    spr += (np.exp(-yy ** 2 / 20) * line)[..., None] * GOLD * 0.15
    return spr


def flash(c, t, times, k=0.35):
    for tc in times:
        f = math.exp(-((t - tc) / 0.28) ** 2) * k
        if f > 0.004:
            add(c, FLASH, W / 2, H / 2, f)


FLASH = None


def init_common():
    global FLASH
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r2 = ((xx - W / 2) / 650) ** 2 + ((yy - H / 2) / 900) ** 2
    FLASH = (np.exp(-r2 * 1.2)[..., None] * np.array([1.0, 0.86, 0.62], np.float32)).astype(np.float32)


# ----------------------------------------------------------------------------- elementos
def make_arrow(length=620):
    """Flecha dorada de Sagitario (apuntando arriba a la derecha)."""
    k = 3
    L = length * k
    wimg, himg = L + 120 * k, 160 * k
    m = Image.new("L", (wimg, himg), 0)
    d = ImageDraw.Draw(m)
    cy = himg / 2
    x0, x1 = 60 * k, 60 * k + L
    d.line([(x0 + 40 * k, cy), (x1 - 40 * k, cy)], fill=255, width=7 * k)
    d.polygon([(x1, cy), (x1 - 80 * k, cy - 30 * k), (x1 - 62 * k, cy), (x1 - 80 * k, cy + 30 * k)], fill=255)
    for i in range(3):
        fx = x0 + 15 * k + i * 26 * k
        d.line([(fx, cy), (fx - 34 * k, cy - 34 * k)], fill=255, width=5 * k)
        d.line([(fx, cy), (fx - 34 * k, cy + 34 * k)], fill=255, width=5 * k)
    m = m.resize((wimg // k, himg // k), Image.LANCZOS).rotate(38, resample=Image.BICUBIC, expand=True)
    a = np.asarray(m, np.float32) / 255
    hh = a.shape[0]
    grad = np.linspace(1, 0, hh, dtype=np.float32)[:, None]
    rgb = (GOLD_LIGHT * grad[..., None] + GOLD * (1 - grad[..., None]))
    rgb = np.broadcast_to(rgb, a.shape + (3,))
    rgba = np.dstack([rgb, a]).astype(np.float32)
    glow = (gaussian_filter(a, 10) * 0.9 + gaussian_filter(a, 30) * 0.6)[..., None] * GOLD
    return rgba, glow.astype(np.float32)


# Constelación de Sagitario ("la tetera"), coordenadas aproximadas
SGR = {"gam": (-0.62, 0.05), "eps": (-0.42, 0.32), "del": (-0.36, -0.02), "lam": (-0.18, -0.38),
       "phi": (0.05, -0.05), "sig": (0.42, -0.22), "tau": (0.55, 0.10), "zet": (0.22, 0.28)}
SGR_LINES = [("gam", "del"), ("gam", "eps"), ("eps", "del"), ("del", "lam"), ("lam", "phi"), ("del", "phi"),
             ("phi", "sig"), ("sig", "tau"), ("tau", "zet"), ("zet", "phi"), ("zet", "eps")]


def draw_constellation(c, cx, cy, scale, prog, alpha):
    if alpha <= 0.01:
        return
    pts = {k: (cx + v[0] * scale, cy + v[1] * scale) for k, v in SGR.items()}
    img = Image.new("L", (W, H), 0)
    d = ImageDraw.Draw(img)
    n = len(SGR_LINES)
    for i, (a, b) in enumerate(SGR_LINES):
        f = min(max(prog * n - i, 0), 1)
        if f <= 0:
            continue
        (xa, ya), (xb, yb) = pts[a], pts[b]
        d.line([(xa, ya), (xa + (xb - xa) * f, ya + (yb - ya) * f)], fill=255, width=2)
    y0, y1 = int(cy - scale * 0.6), int(cy + scale * 0.6)
    m = np.asarray(img, np.float32)[y0:y1] / 255
    m = gaussian_filter(m, 0.8) * 0.5 + gaussian_filter(m, 4) * 0.5
    c[y0:y1] += m[..., None] * np.array([0.75, 0.7, 0.95]) * 0.55 * alpha
    for k, (x, y) in pts.items():
        add(c, STAR_PT, x, y, alpha * min(1, prog * 2))


STAR_PT = None


def flame(t, ph, w=40, h=110):
    sx = 1 + 0.04 * math.sin(t * 11 + ph)
    sy = 1 + 0.08 * math.sin(t * 13.7 + ph * 2) + 0.05 * math.sin(t * 29 + ph)
    ww, hh = int(w * 1.5), int(h * 1.5)
    yy, xx = np.mgrid[-hh:hh // 2, -ww:ww + 1].astype(np.float32)
    lean = 3 * math.sin(t * 3.1 + ph)
    v = yy / (h * sy)  # -1 arriba .. 0 base
    sxp = w * 0.33 * sx * (0.18 + 0.82 * sma((v + 1.05) / 1.05) ** 0.8)
    xr = xx - lean * (-v)
    inten = np.exp(-xr ** 2 / (2 * sxp ** 2)) * np.exp(-((v + 0.38) / 0.42) ** 2)
    core = inten ** 3
    col = (inten[..., None] * np.array([1.0, 0.48, 0.12]) + core[..., None] * np.array([0.4, 0.55, 0.55]))
    blue = np.exp(-xr ** 2 / (2 * (w * 0.22) ** 2)) * np.exp(-((v + 0.05) / 0.08) ** 2) * 0.25
    col += blue[..., None] * np.array([0.2, 0.3, 0.9])
    return (col * 1.6).astype(np.float32)


class Velas:
    SPEC = [(170, 86, 260), (330, 104, 400), (520, 118, 320), (720, 98, 440), (900, 88, 280)]

    def __init__(self):
        top_y = 1300
        hh = H - top_y
        img = np.zeros((hh, W, 4), np.float32)
        yy, xx = np.mgrid[0:hh, 0:W].astype(np.float32)
        self.flames = []
        for i, (x, w, h) in enumerate(self.SPEC):
            top = hh - h
            u = (xx - x) / (w / 2)
            inside = (np.abs(u) <= 1) & (yy >= top)
            ell = ((xx - x) / (w / 2)) ** 2 + ((yy - top) / (w * 0.12)) ** 2 <= 1
            m = (inside | ell).astype(np.float32)
            m = gaussian_filter(m, 0.7)
            shade = 0.45 + 0.55 * np.sqrt(np.clip(1 - u ** 2, 0, 1))
            warm = np.exp(-(yy - top) / 55)
            rgb = (np.array([0.93, 0.84, 0.72]) * shade[..., None] * (0.55 + 0.45 * np.exp(-(yy - top) / 260))[..., None]
                   + warm[..., None] * np.array([0.55, 0.28, 0.08]))
            img[..., :3] = img[..., :3] * (1 - m[..., None]) + rgb * m[..., None]
            img[..., 3] = np.maximum(img[..., 3], m)
            self.flames.append((x, top_y + top - 4, i * 1.7))
        self.img = img
        self.top_y = top_y
        self.wick = radial(5, 1.6, [0.1, 0.06, 0.04])
        self.glow = radial(320, 150, [1.0, 0.55, 0.2])

    def draw(self, c, t, k=1.0):
        if k <= 0.01:
            return
        for (x, fy, ph) in self.flames:
            fl = 0.8 + 0.12 * math.sin(t * 9 + ph) + 0.08 * math.sin(t * 23 + ph * 3)
            add(c, self.glow, x, fy - 40, 0.30 * k * fl)
        over(c, self.img, W / 2, self.top_y + self.img.shape[0] / 2, k)
        for (x, fy, ph) in self.flames:
            f = flame(t, ph)
            add(c, f, x, fy - f.shape[0] / 2 + f.shape[0] / 6, k)


def make_pine(length=560, seed=3, flip=False):
    rng = np.random.default_rng(seed)
    k = 2
    Wd, Hd = int(length * 1.15) * k, int(length * 0.75) * k
    img = Image.new("RGBA", (Wd, Hd), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    def branch(x0, y0, ang, L, depth):
        steps = int(L / 6)
        pts = []
        x, y = x0, y0
        for i in range(steps):
            s = i / steps
            a = ang + 0.25 * s * (1 if depth % 2 else -1)
            x += math.cos(a) * L / steps
            y += math.sin(a) * L / steps
            pts.append((x, y, a, s))
        d.line([(x0, y0)] + [(p[0], p[1]) for p in pts], fill=(70, 50, 35, 255), width=int(5 * k * (1 - 0.3 * depth)))
        for (x, y, a, s) in pts[1:]:
            for side in (-1, 1):
                na = a + side * math.radians(rng.uniform(45, 65))
                nl = (46 - 18 * s - 8 * depth) * k * rng.uniform(0.85, 1.1)
                g = rng.uniform(0.6, 1.0)
                col = (int(28 * g), int(85 * g), int(60 * g), 255)
                d.line([(x, y), (x + math.cos(na) * nl, y + math.sin(na) * nl)], fill=col, width=int(3 * k))
        if depth == 0:
            for (x, y, a, s) in pts[8::14]:
                if s < 0.8:
                    for side in (-1, 1):
                        branch(x, y, a + side * 0.7, L * 0.35 * (1 - s), 1)

    branch(30 * k, Hd * 0.45, -0.08, length * k * 0.9, 0)
    for _ in range(4):  # pequeños brillos dorados en las puntas
        x, y = rng.uniform(0.2, 0.9) * Wd, rng.uniform(0.3, 0.65) * Hd
        r = rng.uniform(4, 7) * k
        d.ellipse([x - r, y - r, x + r, y + r], fill=(235, 190, 110, 255))
    img = img.resize((Wd // k, Hd // k), Image.LANCZOS).filter(ImageFilter.GaussianBlur(1.3))
    if flip:
        img = img.transpose(Image.ROTATE_180)
    a = np.asarray(img, np.float32) / 255
    return a


# ----------------------------------------------------------------------------- vídeo 2
def setup_luna_nueva():
    global STAR_PT
    S = {}
    S["sky"] = Cielo(seed=11)
    S["dust"] = Polvo(n=60, seed=12)
    S["dust2"] = Polvo(n=90, seed=13, speed=(30, 80))
    S["moon_new"] = make_moon(540, 180, seed=21)
    S["rim"] = moon_rim(540, [0.75, 0.78, 1.0])
    S["new_glow"] = moon_glow(540, [0.25, 0.22, 0.55], inner=0.25, outer=0.12)
    S["moon_cres"] = make_moon(640, 128, seed=22)
    S["cres_glow"] = moon_glow(640, [1.0, 0.85, 0.6], inner=0.45, outer=0.22)
    S["arrow"], S["arrow_glow"] = make_arrow(600)
    STAR_PT = flare_sprite(14, [1.0, 0.95, 0.85]) * 0.9
    S["velas"] = Velas()
    S["trail"] = radial(18, 6, [1.0, 0.8, 0.45])
    S["div"] = divider(380)
    rng = np.random.default_rng(31)
    S["sparks"] = [(rng.uniform(3.2, 9.6), rng.uniform(120, W - 120), rng.uniform(300, 1100), rng.uniform(28, 55))
                   for _ in range(14)]
    S["t1a"] = Texto(["8 de diciembre"], size=52, face="caps", weight=600, color=GOLD_LIGHT, tracking=3)
    S["t1b"] = Texto(["Luna Nueva en Sagitario [[newmoon]]"], size=74, weight=600)
    S["t2"] = Texto(["La última *Luna Nueva*", "del año"], size=84, weight=600, gold_face="italic")
    S["t3"] = Texto(["Momento para", "*sembrar intenciones*", "y abrir nuevos caminos"], size=76, weight=500,
                    gold_face="italic")
    S["t4"] = Texto(["Una sesión *mágica*", "para cerrar el año", "y empezar de nuevo [[sparkle]]"], size=76,
                    weight=500, gold_face="italic")
    S["t5"] = Texto(["Pocas plazas", "*disponibles*"], size=104, weight=600, gold_face="italic", glow=0.7)
    S["c1"] = Texto(["Reserva tu sesión", "con Rosa [[crescent]]"], size=86, weight=600)
    S["c2"] = Texto(["Escríbeme por mensaje"], size=54, face="italic", weight=500, color=GOLD_LIGHT, pill=True)
    S["ring"] = None
    return S


def frame_luna_nueva(S, t):
    sky = S["sky"]
    c = sky.draw(t)
    # ---- 0–3.3 s: luna oscura aparece
    a = env(t, 0.0, 3.6, 2.0, 0.9)
    if a > 0:
        sc = 0.93 + 0.07 * sm(t / 3.0)
        mo = resize_arr(S["moon_new"], sc)
        add(c, S["new_glow"], W / 2, 760, a)
        over(c, mo, W / 2, 760, a)
        add(c, resize_arr(S["rim"], sc), W / 2, 760, a * (0.5 + 0.5 * sm(t / 2.5)))
    anim_text(c, S["t1a"], t, 0.25, 3.3, W / 2, 1150, fin=0.7, fout=0.5)
    anim_text(c, S["t1b"], t, 0.45, 3.3, W / 2, 1245, fin=0.7, fout=0.5)
    # ---- 3–10 s: destellos, constelación y flecha dorada
    ca = env(t, 3.0, 10.2, 1.0, 0.8)
    if ca > 0:
        draw_constellation(c, W / 2 + 20, 700, 420, (t - 3.0) / 2.5, ca * 0.9)
        p = sm((t - 3.4) / 1.4)
        ax, ay = -250 + (W / 2 + 10 + 250) * p, 1250 - (1250 - 690) * p
        hover = 6 * math.sin((t - 4.8) * 1.6) if t > 4.8 else 0
        if 3.4 < t < 5.4:
            for j in range(14):
                q = p - j * 0.025
                if q < 0:
                    break
                tx, ty = -250 + (W / 2 + 10 + 250) * q, 1250 - (1250 - 690) * q
                add(c, S["trail"], tx - 180, ty + 140, ca * (1 - j / 14) * 0.6 * (1 - sm((t - 4.6) / 0.8)))
        add(c, S["arrow_glow"], ax, ay + hover, ca * (0.55 + 0.2 * math.sin(t * 2.2)))
        over(c, S["arrow"], ax, ay + hover, ca)
        for (ts, x, y, s) in S["sparks"]:
            f = math.exp(-((t - ts) / 0.35) ** 2)
            if f > 0.01:
                add(c, sky.flare_spr(s), x, y, f * ca * 1.4)
    anim_text(c, S["t2"], t, 4.2, 9.9, W / 2, 1290)
    # ---- 10–18 s: velas, cielo y partículas
    va = env(t, 9.6, 18.4, 1.0, 1.0)
    S["velas"].draw(c, t, va)
    S["dust2"].draw(c, t, va * 0.9)
    anim_text(c, S["t3"], t, 10.4, 17.9, W / 2, 850)
    # ---- 18–25 s: luna con brillo (creciente: el año que vuelve a empezar)
    ma = env(t, 17.8, 25.8, 1.2, 1.2)
    if ma > 0:
        sc = 1.0 + 0.04 * sm((t - 17.8) / 8)
        add(c, resize_arr(S["cres_glow"], sc) if sc > 1.005 else S["cres_glow"], W / 2, 720,
            ma * (0.9 + 0.1 * math.sin(t * 1.5)))
        over(c, resize_arr(S["moon_cres"], sc), W / 2, 720, ma)
    anim_text(c, S["t4"], t, 18.6, 24.9, W / 2, 1330)
    # ---- 25–32 s: urgencia con pulso suave
    pa = env(t, 25.0, 32.0, 0.8, 0.7)
    if pa > 0:
        pulse = 0.5 + 0.5 * math.sin((t - 25.0) * 2 * math.pi / 1.6 - math.pi / 2)
        add(c, FLASH, W / 2, H / 2, pa * (0.05 + 0.05 * pulse))
        S["t5"].draw(c, W / 2, 960, pa, scale=1.0 + 0.035 * pulse, glow_k=0.7 + 0.6 * pulse,
                     shimmer=(t - 25.4) / 1.3)
    # ---- 32–38 s: cierre
    ea = env(t, 31.9, 40, 0.9, 0.1)
    if ea > 0:
        add(c, S["cres_glow"], W / 2, 620, ea * 0.35)
        over(c, resize_arr(S["moon_cres"], 0.42), W / 2, 620, ea * 0.95)
    anim_text(c, S["c1"], t, 32.2, 40, W / 2, 940, fout=0.1)
    if ea > 0:
        add(c, S["div"], W / 2, 1105, env(t, 32.7, 40, 0.8, 0.1))
    anim_text(c, S["c2"], t, 33.0, 40, W / 2, 1240, fout=0.1)
    S["dust"].draw(c, t, 0.8)
    flash(c, t, [3.3, 10.1, 18.1, 25.1, 32.1], k=0.30)
    return c


# ----------------------------------------------------------------------------- vídeo 3
def setup_navidad():
    S = {}
    S["sky"] = Cielo(seed=41, warm=0.15)
    S["snow"] = Nieve()
    S["bokeh_bg"] = Bokeh(n=26, seed=42, rmin=14, rmax=45)
    S["bokeh_big"] = Bokeh(n=30, seed=43, rmin=45, rmax=120)
    S["dust"] = Polvo(n=50, seed=44)
    S["moon_small"] = make_moon(400, 0, seed=51)
    S["small_glow"] = moon_glow(400, [1.0, 0.88, 0.65], inner=0.5, outer=0.2)
    S["moon_new"] = make_moon(520, 180, seed=52)
    S["rim"] = moon_rim(520, [0.75, 0.78, 1.0])
    S["new_glow"] = moon_glow(520, [0.25, 0.22, 0.55], inner=0.25, outer=0.12)
    S["moon_full"] = make_moon(780, 0, seed=53)
    S["full_glow"] = moon_glow(780, [1.0, 0.90, 0.70], inner=0.75, outer=0.35)
    S["moon_cres"] = make_moon(640, 128, seed=54)
    S["cres_glow"] = moon_glow(640, [1.0, 0.85, 0.6], inner=0.45, outer=0.22)
    S["div"] = divider(380)
    S["t1"] = Texto(["Diciembre llega con", "dos *lunas mágicas* [[tree]][[crescent]]"], size=76, weight=600,
                    gold_face="italic")
    S["t2a"] = Texto(["8 dic"], size=56, face="caps", weight=600, color=GOLD_LIGHT, tracking=3)
    S["t2b"] = Texto(["Luna Nueva en Sagitario:", "*siembra tus deseos*"], size=72, weight=500, gold_face="italic")
    S["t3a"] = Texto(["23 dic"], size=56, face="caps", weight=600, color=GOLD_LIGHT, tracking=3)
    S["t3b"] = Texto(["Superluna Llena en Cáncer:", "*hogar, familia y corazón*"], size=70, weight=500,
                     gold_face="italic")
    S["t4"] = Texto(["Regálate (o regala)", "una sesión *mágica*", "esta Navidad [[sparkle]]"], size=80, weight=500,
                    gold_face="italic")
    S["t5"] = Texto(["Plazas muy limitadas", "*en diciembre*"], size=90, weight=600, gold_face="italic", glow=0.7)
    S["c1"] = Texto(["Reserva con Rosa [[crescent]]"], size=86, weight=600)
    S["c2"] = Texto(["Escríbeme por mensaje"], size=54, face="italic", weight=500, color=GOLD_LIGHT, pill=True)
    return S


def frame_navidad(S, t):
    sky = S["sky"]
    c = sky.draw(t, star_k=0.9)
    S["bokeh_bg"].draw(c, t, 0.35)
    # ---- 0–3 s: luces navideñas y luna
    a = env(t, -1, 3.5, 0.1, 0.9)
    if a > 0:
        add(c, S["small_glow"], W / 2, 660, a)
        over(c, S["moon_small"], W / 2, 660, a)
        S["bokeh_big"].draw(c, t, a * 0.45)
    anim_text(c, S["t1"], t, 0.15, 3.3, W / 2, 1180, fin=0.7, fout=0.5)
    # ---- 3–10 s: luna oscura
    a = env(t, 3.0, 10.4, 1.2, 1.0)
    if a > 0:
        sc = 0.95 + 0.05 * sm((t - 3) / 6)
        add(c, S["new_glow"], W / 2, 720, a)
        over(c, resize_arr(S["moon_new"], sc), W / 2, 720, a)
        add(c, resize_arr(S["rim"], sc), W / 2, 720, a)
    anim_text(c, S["t2a"], t, 3.5, 9.9, W / 2, 1110)
    anim_text(c, S["t2b"], t, 3.8, 9.9, W / 2, 1255)
    # ---- 10–18 s: superluna llena grande y brillante
    a = env(t, 9.8, 18.4, 1.2, 1.0)
    if a > 0:
        sc = 0.96 + 0.07 * sm((t - 9.8) / 8.5)
        add(c, resize_arr(S["full_glow"], sc), W / 2, 700, a * (0.9 + 0.1 * math.sin(t * 1.3)))
        over(c, resize_arr(S["moon_full"], sc), W / 2, 700, a)
    anim_text(c, S["t3a"], t, 10.5, 17.9, W / 2, 1200)
    anim_text(c, S["t3b"], t, 10.8, 17.9, W / 2, 1345)
    # ---- 18–25 s: bokeh dorado
    a = env(t, 17.8, 25.6, 1.2, 1.0)
    S["bokeh_big"].draw(c, t, a * 0.6)
    anim_text(c, S["t4"], t, 18.5, 24.9, W / 2, 960)
    # ---- 25–32 s: urgencia con pulso suave
    pa = env(t, 25.0, 32.0, 0.8, 0.7)
    if pa > 0:
        pulse = 0.5 + 0.5 * math.sin((t - 25.0) * 2 * math.pi / 1.6 - math.pi / 2)
        add(c, FLASH, W / 2, H / 2, pa * (0.05 + 0.05 * pulse))
        S["t5"].draw(c, W / 2, 960, pa, scale=1.0 + 0.035 * pulse, glow_k=0.7 + 0.6 * pulse,
                     shimmer=(t - 25.4) / 1.3)
    # ---- 32–38 s: cierre
    ea = env(t, 31.9, 40, 0.9, 0.1)
    if ea > 0:
        add(c, S["cres_glow"], W / 2, 650, ea * 0.35)
        over(c, resize_arr(S["moon_cres"], 0.42), W / 2, 650, ea * 0.95)
        S["bokeh_big"].draw(c, t, ea * 0.22)
    anim_text(c, S["c1"], t, 32.2, 40, W / 2, 960, fout=0.1)
    if ea > 0:
        add(c, S["div"], W / 2, 1075, env(t, 32.7, 40, 0.8, 0.1))
    anim_text(c, S["c2"], t, 33.0, 40, W / 2, 1210, fout=0.1)
    # decoración navideña sutil, siempre presente
    S["snow"].draw(c, t, 1.0)
    S["dust"].draw(c, t, 0.6)
    flash(c, t, [3.2, 10.0, 18.0, 25.1, 32.1], k=0.30)
    return c


# ----------------------------------------------------------------------------- vídeo 1
TESTI_DIR = os.path.join(BASE, "testimonios")


def anonimizar(item):
    """Recorta la conversación (fuera barra de estado, cabecera con nombre/foto y barra de escribir),
    borra horas pintándolas del color de la burbuja y tapa nombres con desenfoque + forma suave."""
    im = Image.open(os.path.join(TESTI_DIR, item["archivo"])).convert("RGB")
    f = im.width / item.get("ancho_ref", im.width)
    sc = lambda b: [int(round(v * f)) for v in b]
    arr = np.asarray(im).copy()
    for b in item.get("borrar", []):
        x0, y0, x1, y1 = sc(b)
        ring = np.concatenate([arr[max(0, y0 - 6):y0, x0:x1].reshape(-1, 3), arr[y1:y1 + 6, x0:x1].reshape(-1, 3),
                               arr[y0:y1, max(0, x0 - 6):x0].reshape(-1, 3), arr[y0:y1, x1:x1 + 6].reshape(-1, 3)])
        arr[y0:y1, x0:x1] = np.median(ring, 0).astype(np.uint8)
    im = Image.fromarray(arr)
    for b in item.get("ocultar", []):
        x0, y0, x1, y1 = sc(b)
        reg = im.crop((x0, y0, x1, y1)).filter(ImageFilter.GaussianBlur(25))
        im.paste(reg, (x0, y0))
        ov = Image.new("RGBA", im.size, (0, 0, 0, 0))
        ImageDraw.Draw(ov).rounded_rectangle([x0, y0, x1, y1], radius=(y1 - y0) // 2, fill=(196, 178, 222, 255))
        im = Image.alpha_composite(im.convert("RGBA"), ov).convert("RGB")
    return im.crop(tuple(sc(item["recorte"])))


def setup_testimonios():
    """Lee testimonios/testimonios.json (ver LEEME.md): por cada captura, 'recorte' (solo la
    conversación), 'borrar' (horas) y 'ocultar' (nombres/caras), en píxeles de 'ancho_ref'."""
    cfg_path = os.path.join(TESTI_DIR, "testimonios.json")
    if not os.path.exists(cfg_path):
        sys.exit("Falta testimonios/testimonios.json (y las capturas). Ver LEEME.md.")
    cfg = json.load(open(cfg_path, encoding="utf-8"))
    S = {"sky": Cielo(seed=61), "dust": Polvo(n=60, seed=62)}
    S["moon"] = make_moon(640, 0, seed=63)
    S["glow"] = moon_glow(640, [1.0, 0.88, 0.65], inner=0.6, outer=0.28)
    S["moon_cres"] = make_moon(640, 128, seed=64)
    S["cres_glow"] = moon_glow(640, [1.0, 0.85, 0.6], inner=0.45, outer=0.22)
    S["div"] = divider(380)
    cards = []
    for item in cfg[:5]:
        im = anonimizar(item)
        im.thumbnail((1010, 1000), Image.LANCZOS)
        w, h = im.size
        card = Image.new("RGBA", (w + 16, h + 16), (0, 0, 0, 0))
        mask = Image.new("L", (w, h), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, w, h], radius=28, fill=255)
        card.paste(im, (8, 8), mask)
        ImageDraw.Draw(card).rounded_rectangle([4, 4, w + 11, h + 11], radius=32, outline=(232, 190, 110, 255),
                                               width=3)
        fr = f"“{item['frase']}”"
        if len(fr) > 30:  # partir en dos líneas equilibradas
            mid = len(fr) // 2
            cut = min((i for i, ch in enumerate(fr) if ch == " "), key=lambda i: abs(i - mid))
            lines = [f"*{fr[:cut]}*", f"*{fr[cut + 1:]}*"]
        else:
            lines = [f"*{fr}*"]
        frase = Texto(lines, size=62, weight=500, gold_face="italic", max_w=960, line_gap=1.25)
        firma = Texto([f"— {item.get('inicial') or 'Clienta de Rosa'}"], size=40, face="italic", weight=400)
        cards.append((np.asarray(card, np.float32) / 255, frase, firma))
    S["cards"] = cards
    S["t0"] = Texto(["Lo que dicen después de", "una sesión con *Rosa* [[sparkle]]"], size=74, weight=600,
                    gold_face="italic")
    S["t6"] = Texto(["Tú también", "puedes vivirlo [[crescent]]"], size=90, weight=600)
    S["c1"] = Texto(["Reserva tu sesión", "con Rosa [[crescent]]"], size=86, weight=600)
    S["c2"] = Texto(["Plazas limitadas"], size=54, face="italic", weight=500, color=GOLD_LIGHT, pill=True)
    return S


def frame_testimonios(S, t):
    c = S["sky"].draw(t)
    anim_text(c, S["t0"], t, 0.15, 3.3, W / 2, 960, fin=0.7, fout=0.5)
    cards = S["cards"]
    seg = 25.0 / len(cards)
    for i, (card, frase, firma) in enumerate(cards):
        a0 = 3.0 + i * seg
        a = env(t, a0, a0 + seg, 0.6, 0.6)
        if a > 0:
            z = 1.0 + 0.03 * (t - a0) / seg
            img = resize_arr(card, z)
            bottom = 265 + card.shape[0]
            over(c, img, W / 2, 265 + card.shape[0] / 2, a)
            nl = frase.h - 140
            frase.draw(c, W / 2, bottom + 70 + nl / 2, a, shimmer=(t - a0 - 0.5) / 1.3)
            firma.draw(c, W / 2, bottom + 70 + nl + 70, a)
    a = env(t, 27.8, 34.4, 1.2, 0.8)
    if a > 0:
        add(c, S["glow"], W / 2, 720, a)
        over(c, S["moon"], W / 2, 720, a)
    anim_text(c, S["t6"], t, 28.4, 34.0, W / 2, 1290)
    ea = env(t, 33.9, 40, 0.9, 0.1)
    if ea > 0:
        add(c, S["cres_glow"], W / 2, 620, ea * 0.35)
        over(c, resize_arr(S["moon_cres"], 0.42), W / 2, 620, ea * 0.95)
        add(c, S["div"], W / 2, 1105, env(t, 34.5, 40, 0.8, 0.1))
    anim_text(c, S["c1"], t, 34.1, 40, W / 2, 940, fout=0.1)
    anim_text(c, S["c2"], t, 34.7, 40, W / 2, 1240, fout=0.1)
    S["dust"].draw(c, t, 0.7)
    flash(c, t, [3.1, 28.0, 34.0], k=0.3)
    return c


# ----------------------------------------------------------------------------- render
VIDEOS = {
    "luna_nueva": ("rosa_luna_nueva_8dic.mp4", setup_luna_nueva, frame_luna_nueva, "luna_nueva"),
    "navidad": ("rosa_lunas_navidad.mp4", setup_navidad, frame_navidad, "navidad"),
    "testimonios": ("rosa_testimonios.mp4", setup_testimonios, frame_testimonios, "testimonios"),
}
_STATE = {}
_DITHER = None


def finish(c, t):
    fade = sm((DUR - t) / 0.5)  # leve fundido al final
    c *= fade
    c += _DITHER[int(t * FPS) % len(_DITHER)]
    return (np.clip(c, 0, 1) * 255 + 0.5).astype(np.uint8)


def _worker(i):
    t = i / FPS
    c = _STATE["frame"](_STATE["S"], t)
    return finish(c, t).tobytes()


def main():
    global _DITHER
    name = sys.argv[1] if len(sys.argv) > 1 else "luna_nueva"
    fname, setup, frame, music = VIDEOS[name]
    os.makedirs(OUT, exist_ok=True)
    init_common()
    rng = np.random.default_rng(0)
    _DITHER = [(rng.uniform(-0.5, 0.5, (H, W, 1)) / 255).astype(np.float32) for _ in range(3)]
    _STATE["S"] = setup()
    _STATE["frame"] = frame
    if "--preview" in sys.argv:
        times = [float(x) for x in sys.argv[sys.argv.index("--preview") + 1].split(",")]
        pdir = os.path.join(OUT, "control")
        os.makedirs(pdir, exist_ok=True)
        for tt in times:
            arr = finish(frame(_STATE["S"], tt), tt)
            Image.fromarray(arr).save(os.path.join(pdir, f"{name}_{tt:05.1f}s.png"))
        print("ok previews")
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
        for i, buf in enumerate(pool.imap(_worker, range(n), chunksize=4)):
            p.stdin.write(buf)
            if i % 150 == 0:
                print(f"{name}: {i}/{n}", flush=True)
    p.stdin.close()
    p.wait()
    os.remove(wav)
    print("hecho:", out)


if __name__ == "__main__":
    main()
