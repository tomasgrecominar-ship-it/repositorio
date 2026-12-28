# Reels "¿Adivinás el gol?"

Reel 1: Maradona (Boca) a River, 10 de abril de 1981. Animación 3D propia, 1080x1920, ~27 s.
No usa imágenes ni audio de la transmisión: el video original sirvió solo para copiar la jugada.

## Regenerar
En una carpeta de trabajo `$W` con `node_modules` (three, @fontsource/anton, @fontsource/montserrat),
`vo/` y `snd/` (sonidos de https://mixkit.co, los números están en `mix.py`):

    python3 tts.py es_AR-daniela-high.onnx    # desde $W
    python3 timeline.py $W
    node render.js $W $W/frames 0 9999 1 3
    python3 mix.py $W $W/audio.wav
    ffmpeg -framerate 30 -i $W/frames/f%05d.jpg -i $W/audio.wav -c:v libx264 -crf 19 -pix_fmt yuv420p \
           -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -shortest reel1-maradona.mp4

## Créditos
- Voz: Piper `es_AR-daniela-high` (dataset OpenSLR 61, CC BY-SA 4.0).
- Música y efectos: Mixkit (licencia gratuita).

## Datos de la jugada
Metropolitano 1981, La Bombonera, Boca 3 - River 0; Maradona hizo el tercero tras centro de Carlos Córdoba.
- https://www.espn.com.ar/futbol/argentina/nota/_/id/6841017/a-40-anos-de-la-noche-magica-de-diego-maradona-ante-river
- https://laopinionaustral.com.ar/argentina/se-cumplen-40-anos-del-memorable-gol-de-diego-maradona-a-river-en-la-bombonera-335714.html
