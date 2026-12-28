import sys, json, time, torch, torchaudio as ta
from chatterbox.mtl_tts import ChatterboxMultilingualTTS
torch.set_num_threads(4)
_l = torch.load
torch.load = lambda *a, **k: _l(*a, **{**k, "map_location": "cpu"})
m = ChatterboxMultilingualTTS.from_pretrained(device=torch.device("cpu"))
jobs = json.load(open(sys.argv[1]))
for j in jobs:
    t = time.time(); torch.manual_seed(j.get("seed", 1))
    w = m.generate(j["text"], language_id="es", audio_prompt_path=j["ref"], exaggeration=j.get("ex", .7), cfg_weight=j.get("cfg", .4), temperature=j.get("temp", .8))
    ta.save(j["out"], w, m.sr); print(j["out"], round(w.shape[-1] / m.sr, 2), "s; tardo", round(time.time() - t), flush=True)
