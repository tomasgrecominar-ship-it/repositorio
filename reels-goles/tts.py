import json, wave, sys
import numpy as np
from piper import PiperVoice, SynthesisConfig
LINES = [
 ("hook", "¿Adivinás este golazo?", .9),
 ("clue", "Año ochenta y uno. La Bombonera. Noche de lluvia.", .9),
 ("count", "Tenés tres segundos.", .9),
 ("reveal", "¡Es el Diego!", .92),
 ("run", "Córdoba cruza toda la cancha, y mete el centro.", .86),
 ("control", "La baja Maradona. ¡Fillol, de rodillas!", .84),
 ("shot", "Y define, antes de que llegue Tarantini.", .84),
 ("score", "Boca tres, River cero. Una noche para siempre.", .92),
 ("end", "¿Lo sacaste antes de la revelación? Comentá.", .9),
]
v = PiperVoice.load(sys.argv[1]); out = {}
for k, text, ls in LINES:
    a = np.concatenate([c.audio_float_array for c in v.synthesize(text, syn_config=SynthesisConfig(length_scale=ls, noise_scale=.65, noise_w_scale=.8))])
    nz = np.where(np.abs(a) > .012)[0]; a = a[max(0, nz[0]-300): nz[-1]+1200]
    with wave.open(f"vo/{k}.wav", "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(22050); f.writeframes((a*32767).astype(np.int16).tobytes())
    out[k] = dict(dur=round(len(a)/22050, 2), text=text); print(k, out[k]["dur"])
json.dump(out, open("vo/lines.json", "w"), ensure_ascii=False)
