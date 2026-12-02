"""Genera los SVG del logo FRÍO NEXT.

Uso:  python3 generar.py        (requiere: pip install fonttools)

Concepto del isotipo: un dial de termostato. El anillo tiene un arco azul
(frío) y un arco naranja (calor) que termina en una flecha hacia adelante
("Next"), dibujados como una sola forma; en el centro, un copo de nieve tipo
cristal de hielo. Hay además una versión simplificada para favicon e ícono
de app (16–48 px), con trazos más gruesos.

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
TRAZO = 21        # grosor del copo (≈ 1/2 del anillo)

# ángulos en grados (0° = derecha, 90° = arriba)
AZUL_DESDE, AZUL_HASTA = 234, 101       # recorre la izquierda, de abajo hacia arriba
NARANJA_DESDE, NARANJA_HASTA = 79, -41  # recorre la derecha; en -41 nace la punta
ALA = 17          # cuánto sobresale cada ala de la punta fuera del anillo
LARGO = 54        # largo de la punta, medido sobre la tangente
BARB = 4          # alas levemente hacia atrás (más dinámica)
GIRO = 0.12       # la punta se cierra un poco hacia el centro, siguiendo la curva
SUAVIZADO = 8     # redondeo de las esquinas de la flecha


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


def geometria_flecha(cx, cy, ra=RA, anillo=ANILLO, a0=NARANJA_DESDE, a1=NARANJA_HASTA,
                     ala=ALA, largo=LARGO):
    """Puntos de la punta: (ala exterior, punta, ala interior)."""
    ar = math.radians(a1)
    u = (math.cos(ar), -math.sin(ar))     # radial hacia afuera
    t = (math.sin(ar), math.cos(ar))      # tangente en sentido horario
    B = pt(cx, cy, ra, a1)
    m = anillo / 2 + ala
    wo = (B[0] + u[0] * m - t[0] * BARB, B[1] + u[1] * m - t[1] * BARB)
    wi = (B[0] - u[0] * m - t[0] * BARB, B[1] - u[1] * m - t[1] * BARB)
    tip = (B[0] + t[0] * largo - u[0] * largo * GIRO,
           B[1] + t[1] * largo - u[1] * largo * GIRO)
    return wo, tip, wi


def punta_flecha(cx, cy, ra=RA, anillo=ANILLO, a0=NARANJA_DESDE, a1=NARANJA_HASTA,
                 ala=ALA, largo=LARGO):
    """Arco naranja y punta en UNA sola forma rellena (sin uniones visibles).
    La punta es un triángulo isósceles alineado con la tangente del arco."""
    Ro, Ri = ra + anillo / 2, ra - anillo / 2
    wo, tip, wi = geometria_flecha(cx, cy, ra, anillo, a0, a1, ala, largo)
    po0, pi0 = pt(cx, cy, Ro, a0), pt(cx, cy, Ri, a0)
    po1, pi1 = pt(cx, cy, Ro, a1), pt(cx, cy, Ri, a1)
    grande = 1 if (a0 - a1) % 360 > 180 else 0
    return (f"M{f(po0[0])} {f(po0[1])}"
            f"A{f(Ro)} {f(Ro)} 0 {grande} 1 {f(po1[0])} {f(po1[1])}"
            f"L{f(wo[0])} {f(wo[1])}L{f(tip[0])} {f(tip[1])}L{f(wi[0])} {f(wi[1])}"
            f"L{f(pi1[0])} {f(pi1[1])}"
            f"A{f(Ri)} {f(Ri)} 0 {grande} 0 {f(pi0[0])} {f(pi0[1])}"
            f"A{f(anillo/2)} {f(anillo/2)} 0 0 1 {f(po0[0])} {f(po0[1])}Z")


def copo(cx, cy):
    """Copo tipo cristal de hielo: hexágono hueco al centro, 6 brazos
    y un par de ramas por brazo (geometría a 60°, como el hielo real)."""
    L = 96                       # largo del brazo
    r = 24                       # radio del hexágono central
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
    return (f'<g id="isotipo">\n'
            f'  <path id="arco-frio" stroke="{c_azul}" fill="none" stroke-width="{ANILLO}" '
            f'stroke-linecap="round" d="{arco(cx, cy, RA, AZUL_DESDE, AZUL_HASTA)}"/>\n'
            f'  <path id="arco-calor" fill="{c_nar}" stroke="{c_nar}" stroke-width="{SUAVIZADO}" '
            f'stroke-linejoin="round" d="{punta_flecha(cx, cy)}"/>\n'
            f'  <path id="copo" stroke="{c_copo}" stroke-width="{TRAZO}" stroke-linecap="round" '
            f'stroke-linejoin="round" fill="none" d="{copo(cx, cy)}"/>\n'
            f'</g>')


# ------------------------------------------------- isotipo simple (16–48 px)
RA_S = 160          # eje del anillo (más adentro para dejar lugar al trazo grueso)
ANILLO_S = 60       # anillo más grueso en proporción (44 → 60)
TRAZO_S = 26        # copo más grueso, ramas cortas y lejos del centro
AZUL_S = (236, 104)        # arco frío
NARANJA_S = (76, -34)      # arco calor (termina antes: la punta es más grande)


def copo_simple(cx, cy):
    """Copo de 6 brazos con una V corta cerca de la punta, sin hexágono hueco."""
    L = 90
    pos, ln, ang = 0.66 * L, 0.27 * L, 42
    segs = []
    for k in range(6):
        a = math.radians(90 + 60 * k)
        ux, uy = math.cos(a), -math.sin(a)
        segs.append(f"M{f(cx)} {f(cy)}L{f(cx+ux*L)} {f(cy+uy*L)}")
        bx, by = cx + ux * pos, cy + uy * pos
        for s in (-1, 1):
            b = a + s * math.radians(ang)
            segs.append(f"M{f(bx)} {f(by)}l{f(math.cos(b)*ln)} {f(-math.sin(b)*ln)}")
    return "".join(segs)


def isotipo_simple(cx, cy, mono=None, frio=None, copo_color=None):
    """Isotipo reducido para favicon e íconos (16–48 px)."""
    c_frio = mono or frio or AZUL
    c_nar = mono or NARANJA
    c_copo = mono or copo_color or CELESTE
    flecha = punta_flecha(cx, cy, RA_S, ANILLO_S, NARANJA_S[0], NARANJA_S[1], ala=20, largo=66)
    return (f'<g id="isotipo-simple">\n'
            f'  <path id="arco-frio" stroke="{c_frio}" fill="none" stroke-width="{ANILLO_S}" '
            f'stroke-linecap="round" d="{arco(cx, cy, RA_S, *AZUL_S)}"/>\n'
            f'  <path id="arco-calor" fill="{c_nar}" stroke="{c_nar}" stroke-width="{SUAVIZADO}" '
            f'stroke-linejoin="round" d="{flecha}"/>\n'
            f'  <path id="copo" stroke="{c_copo}" stroke-width="{TRAZO_S}" stroke-linecap="round" '
            f'stroke-linejoin="round" fill="none" d="{copo_simple(cx, cy)}"/>\n'
            f'</g>')


# ---------------------------------------------------------------- texto
CAP = 700        # altura de mayúsculas de Montserrat (unidades de fuente)


def leer_kerning(font):
    """Pares de kerning de la tabla GPOS 'kern' (PairPos formatos 1 y 2)."""
    gpos = font["GPOS"].table
    pares = {}
    for fr in gpos.FeatureList.FeatureRecord:
        if fr.FeatureTag != "kern":
            continue
        for li in fr.Feature.LookupListIndex:
            lk = gpos.LookupList.Lookup[li]
            for st in lk.SubTable:
                if lk.LookupType == 9:
                    st = st.ExtSubTable
                if getattr(st, "LookupType", lk.LookupType) != 2:
                    continue
                cov = st.Coverage.glyphs
                if st.Format == 1:
                    for g1, ps in zip(cov, st.PairSet):
                        for pv in ps.PairValueRecord:
                            v = getattr(pv.Value1, "XAdvance", 0) if pv.Value1 else 0
                            if v:
                                pares.setdefault((g1, pv.SecondGlyph), v)
                else:
                    c2 = {}
                    for g, c in st.ClassDef2.classDefs.items():
                        c2.setdefault(c, []).append(g)
                    for g1 in cov:
                        rec = st.Class1Record[st.ClassDef1.classDefs.get(g1, 0)]
                        for c, gl in c2.items():
                            v = rec.Class2Record[c].Value1
                            v = getattr(v, "XAdvance", 0) if v else 0
                            if v:
                                for g2 in gl:
                                    pares.setdefault((g1, g2), v)
    return pares


class Texto:
    def __init__(self, archivo):
        self.font = TTFont(os.path.join(AQUI, archivo))
        self.gs = self.font.getGlyphSet()
        self.cmap = self.font.getBestCmap()
        self.upm = self.font["head"].unitsPerEm
        self.kern = leer_kerning(self.font)

    def path(self, texto, tracking=0.0, cortes=(), espacio=None, ajustes=None):
        """Devuelve ([d por tramo], caja) en unidades de fuente; baseline y=0.

        - Aplica el kerning de la fuente + `tracking` (em) + `ajustes` ópticos
          por par ({"FR": -10}, en unidades de fuente).
        - `espacio`: ancho del espacio en em (None = el de la fuente).
        - La caja es (x0, -CAP, x1, 0): horizontal según la tinta, vertical
          según la altura de mayúsculas (la tilde y el overshoot de la O no
          cuentan para el espaciado; se ven, pero no empujan la composición).
        `cortes` son índices de carácter donde empieza un tramo nuevo."""
        ajustes = ajustes or {}
        bp = BoundsPen(self.gs)
        tramos, pen = [], SVGPathPen(self.gs)
        x, prev = 0, None
        for i, ch in enumerate(texto):
            if i in cortes:
                tramos.append(pen.getCommands())
                pen = SVGPathPen(self.gs)
            nombre = self.cmap[ord(ch)]
            if prev is not None:
                x += (self.kern.get((self.cmap[ord(prev)], nombre), 0)
                      + ajustes.get(prev + ch, 0) + tracking * self.upm)
            g = self.gs[nombre]
            if ch == " ":
                x += (espacio * self.upm) if espacio is not None else g.width
            else:
                t = (1, 0, 0, -1, x, 0)      # y invertida: SVG crece hacia abajo
                g.draw(TransformPen(pen, t))
                g.draw(TransformPen(bp, t))
                x += g.width
            prev = ch
        tramos.append(pen.getCommands())
        x0, _, x1, _ = bp.bounds
        return tramos, (x0, -CAP, x1, 0)


def colocar(texto, x, y, ancho, colores, ids):
    """Escala el texto para que su tinta mida `ancho` y ubica la línea de
    mayúsculas en y. Devuelve (svg, altura de mayúsculas resultante)."""
    tramos, (x0, y0, x1, y1) = texto
    s = ancho / (x1 - x0)
    alto = (y1 - y0) * s
    tx, ty = x - x0 * s, y - y0 * s
    tr = f'transform="translate({f(tx)} {f(ty)}) scale({s:.6f})"'
    els = [f'<path id="{i}" fill="{c}" {tr} d="{d}"/>'
           for d, c, i in zip(tramos, colores, ids) if d]
    return "\n".join(els), alto


BOLD = Texto("montserrat-latin-800-normal.woff")
SUBF = Texto("montserrat-latin-600-normal.woff")
# nombre: tracking levemente negativo (display), espacio entre palabras más
# corto que el de texto corrido, y kerning óptico en pares que la fuente no cubre
NOMBRE = BOLD.path("FRÍO NEXT", tracking=-0.012, cortes=(5,), espacio=0.24,
                   ajustes={"FR": -10, "RÍ": -4, "ÍO": 2, "NE": -10, "EX": 14, "XT": 44})
SUB = SUBF.path("REFRIGERACIÓN & CLIMATIZACIÓN", tracking=0.16, espacio=0.20)

# sistema de medidas: todo en función de N (altura de mayúsculas del nombre)
SEP_SUB = 0.42      # nombre → subtítulo
SEP_ISO_V = 1.10    # isotipo → nombre (lockup vertical)


def tinta_isotipo():
    """Caja real (tinta) del isotipo centrado en 0,0: (x0, y0, x1, y1).
    El anillo es abierto abajo, así que la tinta no es un círculo completo."""
    xs, ys = [], []

    def add(p, r=0):
        xs.extend([p[0] - r, p[0] + r])
        ys.extend([p[1] - r, p[1] + r])
    for a0, a1 in ((AZUL_DESDE, AZUL_HASTA), (NARANJA_DESDE, NARANJA_HASTA)):
        for i in range(361):
            a = a0 + (a1 - a0) * i / 360
            add(pt(0, 0, RA + ANILLO / 2, a))
        add(pt(0, 0, RA, a0), ANILLO / 2)
        add(pt(0, 0, RA, a1), ANILLO / 2)
    for p in geometria_flecha(0, 0):
        add(p, SUAVIZADO / 2)
    return min(xs), min(ys), max(xs), max(ys)


_, ISO_ARRIBA, _, ISO_ABAJO = tinta_isotipo()


def textos(x, y, ancho, mono):
    """Bloque nombre + subtítulo con el mismo ancho. y = línea de mayúsculas
    del nombre. Devuelve (svg, altura del bloque, N)."""
    n, N = colocar(NOMBRE, x, y, ancho,
                   [mono or TINTA, mono or NARANJA], ["nombre-frio", "nombre-next"])
    sep = SEP_SUB * N
    s, alto_s = colocar(SUB, x, y + N + sep, ancho, [mono or AZUL], ["subtitulo"])
    return n + "\n" + s, N + sep + alto_s, N


def svg(vb, cuerpo):
    x, y, w, h = vb
    return (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{f(x)} {f(y)} {f(w)} {f(h)}" '
            f'width="{f(w)}" height="{f(h)}" role="img" aria-label="{TITULO}">\n'
            f'<title>{TITULO}</title>\n{cuerpo}\n</svg>\n')


def vertical(mono=None):
    ancho = 2.05 * 2 * R                # ancho del nombre ≈ 2 diámetros
    _, _, N = textos(0, 0, ancho, mono)
    y = ISO_ABAJO + SEP_ISO_V * N       # línea de mayúsculas del nombre
    t, alto, _ = textos(-ancho / 2, y, ancho, mono)
    m = 0.4 * N                          # margen del archivo
    top = ISO_ARRIBA - m
    vb = (-ancho / 2 - m, top, ancho + 2 * m, y + alto + m - top)
    return svg(vb, isotipo(0, 0, mono) + "\n" + t)


def horizontal(mono=None):
    ancho = 2.15 * 2 * R
    _, alto, N = textos(0, 0, ancho, mono)
    x0 = R + 0.62 * N                    # separación isotipo → texto
    # el bloque de texto (mayúsculas a línea base) se centra en el centro del anillo
    t, _, _ = textos(x0, -alto / 2, ancho, mono)
    m = 0.4 * N
    top = min(ISO_ARRIBA, -alto / 2 - 0.35 * N) - m   # 0.35 N: tilde de la Í
    bottom = max(ISO_ABAJO, alto / 2) + m
    left = -R - m
    vb = (left, top, x0 + ancho + m - left, bottom - top)
    return svg(vb, isotipo(0, 0, mono) + "\n" + t)


def solo_isotipo():
    m = 16
    return svg((-R - m, -R - m, 2 * (R + m), 2 * (R + m)), isotipo(0, 0))


def solo_isotipo_simple():
    m = 12
    return svg((-R - m, -R - m, 2 * (R + m), 2 * (R + m)), isotipo_simple(0, 0))


def app_icon(fondo=TINTA):
    """Ícono de app: cuadrado redondeado (radio 22,5 %) con el isotipo simple."""
    lado = 512
    rad = lado * 0.225
    esc = 0.70 * lado / (2 * R)          # el isotipo ocupa ~70 % del lado
    if fondo == TINTA:
        iso = isotipo_simple(0, 0, frio="#EEF2F7", copo_color="#5DB7EC")
    else:
        iso = isotipo_simple(0, 0)
    cuerpo = (f'<rect x="0" y="0" width="{lado}" height="{lado}" rx="{f(rad)}" fill="{fondo}"/>\n'
              f'<g transform="translate({lado/2} {lado/2}) scale({esc:.5f})">\n{iso}\n</g>')
    return svg((0, 0, lado, lado), cuerpo)


if __name__ == "__main__":
    archivos = {
        "frio-next-logo.svg": vertical(),
        "frio-next-horizontal.svg": horizontal(),
        "frio-next-isotipo.svg": solo_isotipo(),
        "frio-next-blanco.svg": vertical(mono=BLANCO),
        "frio-next-favicon.svg": solo_isotipo_simple(),
        "frio-next-app-icon.svg": app_icon(),
    }
    for nombre, contenido in archivos.items():
        with open(os.path.join(SALIDA, nombre), "w", encoding="utf-8") as fh:
            fh.write(contenido)
        print("escrito", nombre)
