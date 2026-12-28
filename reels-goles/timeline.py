"""Arma la linea de tiempo del reel a partir de las duraciones de la narracion. Uso: python3 timeline.py <dir>"""
import json, sys
from pathlib import Path
W = Path(sys.argv[1]); L = json.loads((W / "vo/lines.json").read_text())
T, V = {}, {}
T["hook"] = 0.0; V["hook"] = .15
T["mystery"] = V["hook"] + L["hook"]["dur"] + .15                  # jugada en sombras
V["clue"] = T["mystery"] + .45
T["count"] = max(T["mystery"] + 4.6, V["clue"] + L["clue"]["dur"] + .2)
V["count"] = T["count"] + .05
T["reveal"] = T["count"] + 3.0
V["reveal"] = T["reveal"] + .12
T["replay"] = T["reveal"] + 2.0
V["run"] = T["replay"] + .25
T["cross"] = V["run"] + L["run"]["dur"]                             # sale el centro
V["control"] = T["cross"] + .55
T["control"] = V["control"] + .45
V["shot"] = V["control"] + L["control"]["dur"] + .2
T["shot"] = V["shot"] + L["shot"]["dur"] * .55
T["goal"] = T["shot"] + .75
T["celebrate"] = T["goal"] + .9
V["score"] = T["celebrate"] + 1.5
T["end"] = V["score"] + L["score"]["dur"] + .5
V["end"] = T["end"] + .25
total = V["end"] + L["end"]["dur"] + 1.2
# reloj de la jugada: (segundo del video, segundo de la jugada)
play = [(T["mystery"], 0), (T["mystery"] + 3.0, 3.0), (T["count"] - .15, 4.45), (T["replay"], 4.45),
        (T["replay"] + .01, 0), (T["cross"], 3.15), (T["control"], 4.45), (V["shot"], 5.75), (T["shot"], 6.35), (T["goal"], 6.85)]
(W / "timeline.json").write_text(json.dumps(dict(total=round(total, 2), T=T, V=V, play=play, lines=L), ensure_ascii=False))
print("total", round(total, 2), {k: round(v, 2) for k, v in T.items()})
