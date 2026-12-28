# Reels "¿Adivinás el gol?"

Reel 1: Maradona (Boca) a River, 10 de abril de 1981. Juego de 2 preguntas en 3D, 1080x1920, ~44 s.
No usa imágenes ni audio de la transmisión: el video original sirvió solo para copiar la jugada.

- `scene.js`: estadio, jugada, cámaras e interfaz del juego. `players.js`: jugadores con captura de movimiento.
- `voz/`: generación del relato (Chatterbox) y elección de la mejor toma.

## Regenerar
En una carpeta de trabajo `$W` con `node_modules` (three, @fontsource/anton, @fontsource/montserrat),
`vo/` (`lines.json` y `best_*.wav`) y `snd/` (sonidos de https://mixkit.co, los números están en `mix.py`):

    # voz, con chatterbox-tts, faster-whisper y "setuptools<81"; ref1.wav = voz de referencia
    cd voz && python lines.py && python gen.py j1.json && python pick.py
    python3 timeline.py $W
    python3 mix.py $W $W/audio.wav
    sh render.sh $W reel1-maradona.mp4

## Créditos
- Capturas de movimiento: CMU Graphics Lab Motion Capture Database (mocap.cs.cmu.edu), creada con fondos
  de NSF EIA-0196217; convertidas a GLB por https://huggingface.co/datasets/codepawl/cmu-mocap-glb
- Voz: Chatterbox (Resemble AI, licencia MIT; el audio lleva marca de agua imperceptible), a partir de una
  voz del dataset OpenSLR 61 de español argentino (CC BY-SA 4.0).
- Música y efectos: Mixkit (licencia gratuita).

## Datos de la jugada
Metropolitano 1981, La Bombonera, Boca 3 - River 0; Maradona hizo el tercero tras centro de Carlos Córdoba.
- https://www.espn.com.ar/futbol/argentina/nota/_/id/6841017/a-40-anos-de-la-noche-magica-de-diego-maradona-ante-river
- https://laopinionaustral.com.ar/argentina/se-cumplen-40-anos-del-memorable-gol-de-diego-maradona-a-river-en-la-bombonera-335714.html

## Version pixel art (`reel1-pixel.mp4`, 12,6 s, sin relato)

- Escena: `pixel.js` (usa `players.js` y los clips). Sonido: `pixel_audio.py` (musica y efectos sintetizados; hinchada de Mixkit 363, 3022 y 462 en `<dir>/snd/`).
- Render: `SCENE=pixel.js node render.js <dir> <dir>/frames 0 9999 1 1` (el `<dir>` necesita `node_modules` y un `timeline.json` con `{"total":12.6,"T":{},"V":{},"play":[]}`).
