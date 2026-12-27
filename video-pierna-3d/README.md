# ¿Se te durmió la pierna? (animación 3D, 1080x1920, ~29 s)

## Cómo regenerarlo
Hace falta ffmpeg, Node con Playwright (Chromium) y Python con `piper-tts faster-whisper numpy scikit-image`.

1. En una carpeta de trabajo `$W`: `npm i` (con este `package.json`), bajar la voz y los sonidos en `$W/snd/`
   (`<id>.mp3` por cada efecto de `mix.py` y `m134.mp3`).
2. Desde `$W`: `mkdir vo && python3 tts.py es_AR-daniela-high.onnx`
3. `python3 build_assets.py $W`
4. `node render.js $W $W/frames 0 9999 1 3`
5. `python3 mix.py $W $W/audio.wav`
6. `ffmpeg -framerate 30 -i $W/frames/f%05d.jpg -i $W/audio.wav -c:v libx264 -crf 18 -pix_fmt yuv420p -af loudnorm=I=-14:TP=-1.5 -ar 48000 -c:a aac -shortest salida.mp4`

## Créditos
- Voz: Piper `es_AR-daniela-high`, dataset https://www.openslr.org/61/ (CC BY-SA 4.0).
- Música (pista 134, "Deep Techno Ambience") y efectos: https://mixkit.co (licencia gratuita de Mixkit).
  Los archivos no se incluyen en el repositorio.
- Tipografías Anton y Montserrat (SIL Open Font License).

## Base médica
- La presión deja sin oxígeno al nervio y sus fibras dejan de conducir; al soltar, disparan solas (hormigueo):
  https://pmc.ncbi.nlm.nih.gov/articles/PMC1180213
- El nervio peroneo común rodea la cabeza del peroné, donde queda superficial (anatomía estándar).
- Es una simplificación: la presión mecánica directa sobre el nervio también influye.
