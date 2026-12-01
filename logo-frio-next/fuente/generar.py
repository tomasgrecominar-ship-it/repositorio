"""Genera los SVG del logo FRÍO NEXT.

Uso:  python3 generar.py        (requiere: pip install fonttools)

El texto se convierte a trazos (paths) a partir de Montserrat (licencia OFL),
así que los SVG resultantes no dependen de ninguna fuente instalada.
Los íconos (copo y flecha) se dibujan con trazos redondeados editables.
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
BLANCO = "#FFFFFF"

# ---------------------------------------------------------------- isotipo
R = 200          # radio del círculo
GAP = 14         # ancho de la franja blanca central
TRAZO = 20       # grosor de los íconos


def f(n):
    s = f"{n:.2f}".rstrip("0").rstrip(".")
    return "0" if s in ("-0", "") else s


def mitades(cx, cy):
    g = GAP / 2
    h = math.sqrt(R * R - g * g)
    izq = (f"M{f(cx-g)} {f(cy-h)}A{R} {R} 0 0 0 {f(cx-g)} {f(cy+h)}Z")
    der = (f"M{f(cx+g)} {f(cy-h)}A{R} {R} 0 0 1 {f(cx+g)} {f(cy+h)}Z")
    return izq, der


def copo(cx, cy):
    """Copo de 6 brazos con ramas en V."""
    L = 84                       # largo del brazo
    rama_pos, rama_len = 0.58 * L, 0.31 * L
    segs = []
    for k in range(6):
        a = math.radians(90 + 60 * k)
        ux, uy = math.cos(a), -math.sin(a)
        segs.append(f"M{f(cx)} {f(cy)}L{f(cx+ux*L)} {f(cy+uy*L)}")
        bx, by = cx + ux * rama_pos, cy + uy * rama_pos
        for s in (-1, 1):
            b = a + s * math.radians(45)
            segs.append(f"M{f(bx)} {f(by)}l{f(math.cos(b)*rama_len)} {f(-math.sin(b)*rama_len)}")
    return "".join(segs)


def flecha(cx, cy):
    """Flecha hacia adelante con líneas de velocidad ("Next")."""
    p = []
    # flecha principal
    p.append(f"M{f(cx-26)} {f(cy)}H{f(cx+50)}")
    p.append(f"M{f(cx+8)} {f(cy-42)}L{f(cx+50)} {f(cy)}L{f(cx+8)} {f(cy+42)}")
    # líneas de velocidad (escalonadas, detrás de la flecha)
    p.append(f"M{f(cx-68)} {f(cy-40)}H{f(cx-40)}")
    p.append(f"M{f(cx-68)} {f(cy+40)}H{f(cx-40)}")
    return "".join(p)


def isotipo(cx, cy, mono=None, mask_id="iconos"):
    izq, der = mitades(cx, cy)
    cc = cx - 102   # centro del copo
    fc = cx + 100   # centro de la flecha
    linea = (f'stroke-width="{TRAZO}" stroke-linecap="round" '
             f'stroke-linejoin="round" fill="none"')
    if mono is None:
        return (f'<g id="isotipo">\n'
                f'  <path id="mitad-frio" fill="{AZUL}" d="{izq}"/>\n'
                f'  <path id="mitad-next" fill="{NARANJA}" d="{der}"/>\n'
                f'  <path id="copo" stroke="{BLANCO}" {linea} d="{copo(cc, cy)}"/>\n'
                f'  <path id="flecha" stroke="{BLANCO}" {linea} d="{flecha(fc, cy)}"/>\n'
                f'</g>')
    # versión monocroma: íconos calados (transparentes) con máscara
    return (f'<defs>\n  <mask id="{mask_id}" maskUnits="userSpaceOnUse" '
            f'x="{cx-R-2}" y="{cy-R-2}" width="{2*R+4}" height="{2*R+4}">\n'
            f'    <rect x="{cx-R-2}" y="{cy-R-2}" width="{2*R+4}" height="{2*R+4}" fill="#fff"/>\n'
            f'    <path stroke="#000" {linea} d="{copo(cc, cy)}"/>\n'
            f'    <path stroke="#000" {linea} d="{flecha(fc, cy)}"/>\n'
            f'  </mask>\n</defs>\n'
            f'<g id="isotipo" fill="{mono}" mask="url(#{mask_id})">\n'
            f'  <path id="mitad-frio" d="{izq}"/>\n'
            f'  <path id="mitad-next" d="{der}"/>\n'
            f'</g>')


# ---------------------------------------------------------------- texto
class Texto:
    def __init__(self, archivo):
        self.font = TTFont(os.path.join(AQUI, archivo))
        self.gs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.upm = self.font["head"].unitsPerEm

    def path(self, texto, tracking=0.0):
        """Devuelve (d, bbox) en unidades de fuente; baseline en y=0."""
        pen = SVGPathPen(self.gs)
        bp = BoundsPen(self.gs)
        x = 0
        n = len(texto)
        for i, ch in enumerate(texto):
            name = self.cmap[ord(ch)]
            g = self.gs[name]
            # y invertida: SVG crece hacia abajo
            t = (1, 0, 0, -1, x, 0)
            g.draw(TransformPen(pen, t))
            g.draw(TransformPen(bp, t))
            x += g.width + (tracking * self.upm if i < n - 1 else 0)
        return pen.getCommands(), bp.bounds


def colocar(d_bbox, x, y, ancho, color, id_):
    """Escala el texto para que mida `ancho` y lo ubica con su caja en (x, y)."""
    d, (x0, y0, x1, y1) = d_bbox
    s = ancho / (x1 - x0)
    alto = (y1 - y0) * s
    tx, ty = x - x0 * s, y - y0 * s
    el = (f'<path id="{id_}" fill="{color}" '
          f'transform="translate({f(tx)} {f(ty)}) scale({s:.6f})" d="{d}"/>')
    return el, alto


BOLD = Texto("montserrat-latin-800-normal.woff")
SEMI = Texto("montserrat-latin-600-normal.woff")
NOMBRE = BOLD.path("FRÍO NEXT", tracking=0.01)
SUB = SEMI.path("REFRIGERACIÓN & CLIMATIZACIÓN", tracking=0.14)


def svg(vb, cuerpo, titulo):
    x, y, w, h = vb
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x)} {f(y)} {f(w)} {f(h)}" '
            f'width="{f(w)}" height="{f(h)}" role="img" aria-label="{titulo}">\n'
            f'<title>{titulo}</title>\n{cuerpo}\n</svg>\n')


def vertical(color_nombre=TINTA, color_sub=AZUL, mono=None):
    ancho_txt = 2.0 * 2 * R             # el nombre mide 2 × el diámetro
    cx, cy = 0, 0
    partes = [isotipo(cx, cy, mono, "iconos-v")]
    y = cy + R + 0.14 * 2 * R
    n, alto_n = colocar(NOMBRE, -ancho_txt / 2, y, ancho_txt,
                        mono or color_nombre, "nombre")
    y += alto_n + 0.075 * 2 * R
    s, alto_s = colocar(SUB, -ancho_txt / 2, y, ancho_txt,
                        mono or color_sub, "subtitulo")
    partes += [n, s]
    margen = 40
    top = cy - R - margen
    bottom = y + alto_s + margen
    vb = (-ancho_txt / 2 - margen, top, ancho_txt + 2 * margen, bottom - top)
    return svg(vb, "\n".join(partes), "FRÍO NEXT — Refrigeración &amp; Climatización")


def horizontal():
    cx, cy = 0, 0
    x0 = R + 0.22 * 2 * R
    ancho_txt = 2.2 * 2 * R
    # medir alturas con un primer paso
    _, alto_n = colocar(NOMBRE, 0, 0, ancho_txt, TINTA, "n")
    _, alto_s = colocar(SUB, 0, 0, ancho_txt, AZUL, "s")
    sep = 0.07 * 2 * R
    total = alto_n + sep + alto_s
    y = cy - total / 2
    n, _ = colocar(NOMBRE, x0, y, ancho_txt, TINTA, "nombre")
    s, _ = colocar(SUB, x0, y + alto_n + sep, ancho_txt, AZUL, "subtitulo")
    margen = 40
    vb = (-R - margen, -R - margen, x0 + ancho_txt + R + 2 * margen, 2 * R + 2 * margen)
    return svg(vb, "\n".join([isotipo(cx, cy), n, s]),
               "FRÍO NEXT — Refrigeración &amp; Climatización")


def solo_isotipo():
    m = 16
    return svg((-R - m, -R - m, 2 * (R + m), 2 * (R + m)), isotipo(0, 0), "FRÍO NEXT")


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
