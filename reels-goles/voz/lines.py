import json
L = {
 "hook":  ("¡A ver, fenómeno! ¿Te acordás de este golazo?", .8),
 "q1":    ("Noche de lluvia en la Bombonera. Año ochenta y uno. ¿Quién la mete?", .65),
 "rev1":  ("¡El Diego! ¡Maradona!", .95),
 "run":   ("Arranca Córdoba, cruza toda la cancha, ¡y mete el centro!", .8),
 "q2":    ("¡La bajó el Diego! Pará, pará. ¿Qué arquero queda de rodillas?", .7),
 "rev2":  ("¡Fillol! ¡El Pato Fillol!", .9),
 "goal":  ("¡Define Diego! ¡Gol! ¡Goool! ¡Golazo de Maradona!", 1.0),
 "score": ("¡Boca tres, River cero! Una noche para toda la vida.", .8),
 "end":   ("¿Cuántas acertaste? ¡Dejalo en los comentarios!", .75),
}
json.dump([dict(text=t, ref="ref1.wav", out=f"{k}_{s}.wav", ex=e, cfg=.35, seed=s) for k, (t, e) in L.items() for s in (2, 7, 11)], open("j1.json", "w"), ensure_ascii=False)
json.dump({k: v[0] for k, v in L.items()}, open("text.json", "w"), ensure_ascii=False)
