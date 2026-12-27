"""Arma la linea de tiempo y las mallas del cuerpo. Uso: python3 build_assets.py <dir_trabajo>"""
import json, sys
from pathlib import Path
import numpy as np
from skimage.measure import marching_cubes

WORK = Path(sys.argv[1])
FPS = 30
lines = json.loads((WORK / "vo/lines.json").read_text())

# --- linea de tiempo: cada escena dura lo que dura su frase mas un respiro
PAD = {"hook": (.55, .25), "myth": (.1, .2), "nerve": (.1, .45), "knee": (.1, .3), "crush": (.35, .4),
       "block": (.15, .35), "free": (.2, .5), "storm": (.15, .7), "end": (.2, 1.1)}
t = 0.0
for l in lines:
    a, b = PAD[l["key"]]
    l["start"], l["voice"] = round(t, 3), round(t + a, 3)
    l["words"] = [[w, round(l["voice"] + s, 3)] for w, s in l["words"]]
    t += a + l["dur"] + b
    l["end"] = round(t, 3)
total = round(t, 3)
(WORK / "timeline.json").write_text(json.dumps(dict(fps=FPS, total=total, lines=lines), ensure_ascii=False))

# --- cuerpo: campo de distancia con uniones suaves
def lerp(a, b, k):
    return np.array(a) * (1 - k) + np.array(b) * k

def pose(k):
    """k=0 piernas apoyadas, k=1 pierna derecha cruzada sobre la izquierda."""
    j = {"hipL": [.10, .57, 0], "kneeL": [.11, .56, .43], "ankL": [.12, .12, .47], "toeL": [.13, .05, .64],
         "hipR": [-.10, .57, 0]}
    lift = np.sin(np.pi * k)
    j["kneeR"] = lerp([-.12, .56, .43], [.075, .70, .37], k) + [0, .10 * lift, 0]
    j["ankR"] = lerp([-.13, .12, .47], [.30, .40, .55], k) + [0, .14 * lift, .06 * lift]
    j["toeR"] = lerp([-.14, .05, .64], [.37, .32, .68], k) + [0, .14 * lift, .06 * lift]
    return {n: np.array(v, float).tolist() for n, v in j.items()}

def parts(j):
    p = []
    def cone(a, b, ra, rb, k=.035):
        p.append((np.array(a, float), np.array(b, float), ra, rb, k))
    for s in "LR":
        h, kn, an, toe = (np.array(j[n + s]) for n in ("hip", "knee", "ank", "toe"))
        cone(h, kn, .098, .058, .02)
        cone(kn, lerp(kn, an, .3), .056, .064, .02)
        cone(lerp(kn, an, .3), an, .064, .034, .03)
        cone(an, toe, .040, .030, .02)
    cone([0, .60, -.02], [0, .72, -.03], .165, .12, .05)
    cone([0, .74, -.035], [0, .98, -.05], .118, .162, .06)
    cone([-.115, 1.05, -.05], [.115, 1.05, -.05], .092, .092, .07)
    cone([0, 1.10, -.04], [0, 1.24, -.02], .056, .046, .03)
    cone([0, 1.33, 0], [0, 1.385, -.005], .092, .112, .025)
    for x in (-1, 1):
        cone([x * .19, 1.07, -.05], [x * .265, .83, -.02], .062, .042)
        cone([x * .265, .83, -.02], [x * .13, .70, .17], .042, .028)
        cone([x * .13, .70, .17], [x * .08, .695, .24], .034, .020, .02)
    return p

def mesh(j, step=.0085):
    lo, hi = np.array([-.48, -.02, -.26]), np.array([.52, 1.54, .76])
    axes = [np.arange(lo[i], hi[i], step, dtype=np.float32) for i in range(3)]
    P = np.stack(np.meshgrid(*axes, indexing="ij"), -1)
    d = np.full(P.shape[:3], 1.0, np.float32)
    for a, b, ra, rb, k in parts(j):
        ab = (b - a).astype(np.float32)
        h = np.clip(((P - a.astype(np.float32)) @ ab) / float(ab @ ab), 0, 1)
        dist = np.linalg.norm(P - a.astype(np.float32) - h[..., None] * ab, axis=-1) - (ra + (rb - ra) * h)
        m = np.clip(.5 + .5 * (d - dist) / k, 0, 1)
        d = d * (1 - m) + dist * m - k * m * (1 - m)
    v, f, n, _ = marching_cubes(d, 0, spacing=(step,) * 3, gradient_direction="ascent")
    return (v + lo).astype(np.float32), (-n).astype(np.float32), f.astype(np.uint32)

N = 14
poses = []
for i in range(N):
    j = pose(i / (N - 1))
    v, n, f = mesh(j)
    # normales hacia afuera
    if np.mean(np.sum(n * (v - v.mean(0)), 1)) < 0:
        n = -n
    if np.mean(np.sum(np.cross(v[f[:, 1]] - v[f[:, 0]], v[f[:, 2]] - v[f[:, 0]]) * n[f[:, 0]], 1)) < 0:
        f = f[:, ::-1]
    (WORK / f"body{i}.bin").write_bytes(np.array([len(v), len(f)], np.uint32).tobytes() + v.tobytes() + n.tobytes() + f.tobytes())
    poses.append(j)
(WORK / "poses.json").write_text(json.dumps(poses))
print("duracion", total, "poses", N, "vertices", len(v))
