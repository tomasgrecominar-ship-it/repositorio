#!/usr/bin/env python3
"""Arma index.html a partir de parts/_plantilla.html reemplazando cada
<!-- @parte:NOMBRE --> por el contenido de parts/NOMBRE.html (si existe).
Uso:  python3 tools/armar.py                 -> escribe index.html
      python3 tools/armar.py --out _prev.html -> escribe otra salida (para previsualizar)
"""
import re, sys, os
raiz = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out = 'index.html'
if '--out' in sys.argv:
    out = sys.argv[sys.argv.index('--out') + 1]
plantilla = open(os.path.join(raiz, 'parts', '_plantilla.html'), encoding='utf-8').read()
faltan = []
def reemplazo(m):
    nombre = m.group(1)
    ruta = os.path.join(raiz, 'parts', nombre + '.html')
    if os.path.exists(ruta):
        return open(ruta, encoding='utf-8').read().rstrip('\n')
    faltan.append(nombre)
    return m.group(0)
html = re.sub(r'<!-- @parte:([a-z0-9-]+) -->', reemplazo, plantilla)
tmp = os.path.join(raiz, out) + '.tmp'
open(tmp, 'w', encoding='utf-8').write(html)
os.replace(tmp, os.path.join(raiz, out))  # escritura atómica
print(f'{out} armado. Partes sin archivo: {", ".join(faltan) or "ninguna"}')
