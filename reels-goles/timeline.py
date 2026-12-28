"""Arma la linea de tiempo del juego a partir de las duraciones reales de la voz. Uso: python3 timeline.py <dir>"""
import json, sys
from pathlib import Path
W = Path(sys.argv[1]); L = json.loads((W / "vo/lines.json").read_text())
d = {k: v["dur"] for k, v in L.items()}
T, V = {}, {}
V["hook"] = .15
T["q1"] = max(2.4, V["hook"] + d["hook"] + .15)
V["q1"] = T["q1"] + .15
T["count1"] = max(V["q1"] + d["q1"] + .05, T["q1"] + 3.2)
T["rev1"] = T["count1"] + 3.0
V["rev1"] = T["rev1"] + .05
T["replay"] = T["rev1"] + max(d["rev1"] + .35, 2.0)
V["run"] = T["replay"] + .15
T["cross"] = T["replay"] + max(d["run"] * .72, 2.3)
T["control"] = T["cross"] + 1.5
V["q2"] = T["control"] + .15
T["q2"] = T["control"] + 1.0
T["count2"] = max(V["q2"] + d["q2"] + .05, T["q2"] + 1.3)
T["rev2"] = T["count2"] + 3.0
V["rev2"] = T["rev2"] + .05
T["goalseg"] = T["rev2"] + max(d["rev2"] + .2, 1.5)
# el grito de gol de la voz coincide con la pelota en la red
gol = next((w[1] for w in L["goal"]["words"] if w[0].lower().strip("¡!.,").startswith("go")), 1.4)
T["goal"] = T["goalseg"] + max(gol, 1.45)
V["goal"] = T["goal"] - gol
T["shot"] = T["goal"] - .7
T["rep"] = max(V["goal"] + d["goal"] + .1, T["goal"] + 2.2)
T["celebrate"] = T["rep"] + 2.8
V["score"] = T["celebrate"] + .5
T["end"] = max(V["score"] + d["score"] + .3, T["celebrate"] + 3.0)
V["end"] = T["end"] + .2
total = V["end"] + d["end"] + 1.6
# reloj de la jugada: (segundo del video, segundo de la jugada)
play = [(0, 6.05), (T["q1"] * .75, 6.85), (T["q1"] - .001, 7.0),
        (T["q1"], .2), (T["count1"], 6.3), (T["rev1"] + .001, 6.3), (T["replay"] - .001, 6.34),
        (T["replay"], .6), (T["cross"], 3.15), (T["control"], 4.45), (T["q2"], 5.5),
        (T["goalseg"], 5.55), (T["shot"], 6.35), (T["goal"], 6.85), (T["rep"] - .001, 8.4),
        (T["rep"], 5.75), (T["celebrate"] - .001, 7.15), (T["celebrate"], 8.0), (total, 8.0)]
(W / "timeline.json").write_text(json.dumps(dict(total=round(total, 2), T=T, V=V, play=play, lines=L), ensure_ascii=False))
print("total", round(total, 2), {k: round(v, 2) for k, v in T.items()})
