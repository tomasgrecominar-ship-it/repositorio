"""Genera los SVG del logo FRÍO NEXT.

Uso:  python3 generar.py        (requiere: pip install fonttools)

Concepto del isotipo: un dial de termostato. El anillo tiene un arco azul
(frío) y un arco naranja (calor) que termina en una flecha hacia adelante
("Next"); en el centro, un copo de nieve.

El texto se convierte a trazos (paths) a partir de Montserrat (licencia OFL),
así que los SVG no dependen de ninguna fuente instalada. Los íconos usan
trazos redondeados editables (stroke-width, stroke-linecap).
"""
import math
import os

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

AQUI = os.path.dirname(os.path.abspath(__file__))
SALIDA = os.path.dirname(AQUI)

AZUL = "#1C3F73"
NARANJA = "#E87A2E"
TINTA = "#14263D"
CELESTE = "#2B95D6"
BLANCO = "#FFFFFF"

TITULO = "FRÍO NEXT — Refrigeración &amp; Climatización"

# ---------------------------------------------------------------- isotipo
R = 200           # radio exterior total del isotipo
RA = 172          # radio del eje del anillo
ANILLO = 44       # grosor del anillo
TRAZO = 20        # grosor del copo

# ángulos en grados (0° = derecha, 90° = arriba)
AZUL_DESDE, AZUL_HASTA = 232, 101      # recorre la izquierda, de abajo hacia arriba
NARANJA_DESDE, NARANJA_HASTA = 79, -40  # recorre la derecha, de arriba hacia abajo
PUNTA = -63                             # ángulo de la punta de la flecha
ALA = 38                                # media base de la punta (radial)


def f(n):
    s = f"{n:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def pt(cx, cy, r, ang):
    a = math.radians(ang)
    return cx + r * math.cos(a), cy - r * math.sin(a)


def arco(cx, cy, r, a0, a1):
    """Arco de a0 a a1 en sentido horario (ángulos decrecientes)."""
    x0, y0 = pt(cx, cy, r, a0)
    x1, y1 = pt(cx, cy, r, a1)
    grande = 1 if (a0 - a1) % 360 > 180 else 0
    return f"M{f(x0)} {f(y0)}A{r} {r} 0 {grande} 1 {f(x1)} {f(y1)}"


def punta_flecha(cx, cy):
    """Triángulo al final del arco naranja, apuntando en sentido horario."""
    a = NARANJA_HASTA
    ext = pt(cx, cy, RA + ALA, a)
    inn = pt(cx, cy, RA - ALA, a)
    tip = pt(cx, cy, RA, PUNTA)
    return (f"M{f(ext[0])} {f(ext[1])}L{f(tip[0])} {f(tip[1])}"
            f"L{f(inn[0])} {f(inn[1])}Z")


def copo(cx, cy):
    """Copo tipo cristal de hielo: hexágono hueco al centro, 6 brazos
    y un par de ramas por brazo (geometría a 60°, como el hielo real)."""
    L = 98                       # largo del brazo
    r = 25                       # radio del hexágono central
    rama_pos, rama_len, rama_ang = 0.63 * L, 0.32 * L, 55
    pts = [pt(cx, cy, r, 90 + 60 * k) for k in range(6)]
    segs = ["M" + "L".join(f"{f(x)} {f(y)}" for x, y in pts) + "Z"]
    for k in range(6):
        a = math.radians(90 + 60 * k)
        ux, uy = math.cos(a), -math.sin(a)
        segs.append(f"M{f(cx+ux*r)} {f(cy+uy*r)}L{f(cx+ux*L)} {f(cy+uy*L)}")
        bx, by = cx + ux * rama_pos, cy + uy * rama_pos
        for s in (-1, 1):
            b = a + s * math.radians(rama_ang)
            segs.append(f"M{f(bx)} {f(by)}l{f(math.cos(b)*rama_len)} {f(-math.sin(b)*rama_len)}")
    return "".join(segs)


def isotipo(cx, cy, mono=None):
    c_azul = mono or AZUL
    c_nar = mono or NARANJA
    c_copo = mono or CELESTE
    anillo = f'fill="none" stroke-width="{ANILLO}" stroke-linecap="round"'
    return (f'<g id="isotipo">\n'
            f'  <path id="arco-frio" stroke="{c_azul}" {anillo} '
            f'd="{arco(cx, cy, RA, AZUL_DESDE, AZUL_HASTA)}"/>\n'
            f'  <path id="arco-calor" stroke="{c_nar}" {anillo} '
            f'd="{arco(cx, cy, RA, NARANJA_DESDE, NARANJA_HASTA)}"/>\n'
            f'  <path id="flecha" fill="{c_nar}" stroke="{c_nar}" stroke-width="8" '
            f'stroke-linejoin="round" d="{punta_flecha(cx, cy)}"/>\n'
            f'  <path id="copo" stroke="{c_copo}" stroke-width="{TRAZO}" stroke-linecap="round" '
            f'stroke-linejoin="round" fill="none" d="{copo(cx, cy)}"/>\n'
            f'</g>')


# ---------------------------------------------------------------- texto
class Texto:
    def __init__(self, archivo):
        self.font = TTFont(os.path.join(AQUI, archivo))
        self.gs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.upm = self.font["head"].unitsPerEm

    def path(self, texto, tracking=0.0, cortes=()):
        """Devuelve ([d por tramo], bbox) en unidades de fuente; baseline y=0.
        `cortes` son índices de carácter donde empieza un tramo nuevo."""
        bp = BoundsPen(self.gs)
        tramos, pen = [], SVGPathPen(self.gs)
        x = 0
        n = len(texto)
        for i, ch in enumerate(texto):
            if i in cortes:
                tramos.append(pen.getCommands())
                pen = SVGPathPen(self.gs)
            g = self.gs[self.cmap[ord(ch)]]
            t = (1, 0, 0, -1, x, 0)          # y invertida: SVG crece hacia abajo
            g.draw(TransformPen(pen, t))
            g.draw(TransformPen(bp, t))
            x += g.width + (tracking * self.upm if i < n - 1 else 0)
        tramos.append(pen.getCommands())
        return tramos, bp.bounds


def colocar(texto, x, y, ancho, colores, ids):
    """Escala el texto para que mida `ancho` y lo ubica con su caja en (x, y)."""
    tramos, (x0, y0, x1, y1) = texto
    s = ancho / (x1 - x0)
    alto = (y1 - y0) * s
    tx, ty = x - x0 * s, y - y0 * s
    tr = f'transform="translate({f(tx)} {f(ty)}) scale({s:.6f})"'
    els = [f'<path id="{i}" fill="{c}" {tr} d="{d}"/>'
           for d, c, i in zip(tramos, colores, ids) if d]
    return "\n".join(els), alto


BOLD = Texto("montserrat-latin-800-normal.woff")
SEMI = Texto("montserrat-latin-600-normal.woff")
NOMBRE = BOLD.path("FRÍO NEXT", tracking=0.01, cortes=(5,))
SUB = SEMI.path("REFRIGERACIÓN & CLIMATIZACIÓN", tracking=0.14)


def textos(x, y, ancho, sep, mono):
    n, alto_n = colocar(NOMBRE, x, y, ancho,
                        [mono or TINTA, mono or NARANJA], ["nombre-frio", "nombre-next"])
    s, alto_s = colocar(SUB, x, y + alto_n + sep, ancho, [mono or AZUL], ["subtitulo"])
    return n + "\n" + s, alto_n + sep + alto_s


def svg(vb, cuerpo):
    x, y, w, h = vb
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x)} {f(y)} {f(w)} {f(h)}" '
            f'width="{f(w)}" height="{f(h)}" role="img" aria-label="{TITULO}">\n'
            f'<title>{TITULO}</title>\n{cuerpo}\n</svg>\n')


def vertical(mono=None):
    ancho = 2.0 * 2 * R                 # el nombre mide 2 × el diámetro
    y = R + 0.12 * 2 * R
    t, alto = textos(-ancho / 2, y, ancho, 0.075 * 2 * R, mono)
    m = 40
    vb = (-ancho / 2 - m, -R - m, ancho + 2 * m, y + alto + R + 2 * m)
    return svg(vb, isotipo(0, 0, mono) + "\n" + t)


def horizontal(mono=None):
    x0 = R + 0.2 * 2 * R
    ancho = 2.2 * 2 * R
    _, alto = textos(0, 0, ancho, 0.07 * 2 * R, mono)
    t, _ = textos(x0, -alto / 2, ancho, 0.07 * 2 * R, mono)
    m = 40
    vb = (-R - m, -R - m, x0 + ancho + R + 2 * m, 2 * R + 2 * m)
    return svg(vb, isotipo(0, 0, mono) + "\n" + t)


def solo_isotipo():
    m = 16
    return svg((-R - m, -R - m, 2 * (R + m), 2 * (R + m)), isotipo(0, 0))


if __name__ == "__main__":
    archivos = {
        "frio-next-logo.svg": vertical(),
        "frio-next-horizontal.svg": horizontal(),
        "frio-next-isotipo.svg": solo_isotipo(),
        "frio-next-blanco.svg": vertical(mono=BLANCO),
    }
    for nombre, contenido in archivos.items():
        with open(os.path.join(SALIDA, nombre), "w", encoding="utf-8") as fh:
            fh.write(contenido)
        print("escrito", nombre)
