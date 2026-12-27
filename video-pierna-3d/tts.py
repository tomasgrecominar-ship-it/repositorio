import json, wave, difflib, re, unicodedata, sys
import numpy as np
from piper import PiperVoice, SynthesisConfig
from faster_whisper import WhisperModel
LINES = [
 ("hook",  "Cruzás las piernas, y de golpe, no sentís el pie."),
 ("myth",  "Y no, no es que se corte la sangre de toda la pierna."),
 ("nerve", "Es un nervio: el peroneo."),
 ("knee",  "Pasa al costado de la rodilla, casi sin protección."),
 ("crush", "Al aplastarlo, también aplastás los vasitos que le dan oxígeno."),
 ("block", "Sin energía, sus fibras dejan de transmitir. Tu cerebro se queda sin señal."),
 ("free",  "Descruzás, vuelve la sangre, y las fibras disparan solas."),
 ("storm", "Ese caos eléctrico es el hormigueo."),
 ("end",   "Suele irse en un par de minutos. Si no se va, consultá."),
]
v = PiperVoice.load(sys.argv[1]); cfg = SynthesisConfig(length_scale=.9, noise_scale=.6, noise_w_scale=.75)
w = WhisperModel("small", device="cpu", compute_type="int8")
norm = lambda s: re.sub(r"[^a-z0-9]", "", unicodedata.normalize("NFD", s.lower()))
out = []
for key, text in LINES:
    a = np.concatenate([c.audio_float_array for c in v.synthesize(text, syn_config=cfg)])
    nz = np.where(np.abs(a) > .012)[0]; a = a[max(0, nz[0]-400): nz[-1]+1500]
    p = f"vo/{key}.wav"
    with wave.open(p, "wb") as f:
        f.setnchannels(1); f.setsampwidth(2); f.setframerate(22050); f.writeframes((a*32767).astype(np.int16).tobytes())
    heard = [x for s in w.transcribe(np.interp(np.arange(0,len(a),22050/16000), np.arange(len(a)), a).astype(np.float32), language="es", word_timestamps=True, initial_prompt=text)[0] for x in s.words]
    words = text.split()
    m = difflib.SequenceMatcher(a=[norm(x) for x in words], b=[norm(x.word) for x in heard], autojunk=False)
    t = [None]*len(words)
    for i, j, n in m.get_matching_blocks():
        for k in range(n): t[i+k] = heard[j+k].start
    idx = [i for i in range(len(words)) if t[i] is not None]
    t = [float(x) for x in np.interp(range(len(words)), idx, [t[i] for i in idx])]
    dur = len(a)/22050
    out.append(dict(key=key, dur=dur, words=[[words[i], t[i]] for i in range(len(words))]))
    print(key, round(dur,2), " ".join(x.word.strip() for x in heard), f"({len(idx)}/{len(words)})")
json.dump(out, open("vo/lines.json","w"), ensure_ascii=False)
