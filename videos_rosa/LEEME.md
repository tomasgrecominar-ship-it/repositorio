# Vídeos de Rosa · diciembre 2026

Vídeos verticales de 1080x1920 a 30 fps y 38 s, en MP4 (H.264 + AAC), para Reels y TikTok.

| Archivo | Estado |
|---|---|
| `salida/rosa_luna_nueva_8dic.mp4` | Hecho |
| `salida/rosa_lunas_navidad.mp4` | Hecho |
| `salida/rosa_testimonios.mp4` | Hecho, con 5 testimonios anonimizados |

Todo sale de código: el cielo, la luna, las velas, el bokeh, la nieve y la música (`musica.py`, una síntesis original sin copyright).
Las tipografías son Playfair Display y Cinzel, con licencia libre OFL.

## Cómo se generan

```bash
pip install numpy scipy pillow     # y ffmpeg instalado
python3 generar.py luna_nueva
python3 generar.py navidad
python3 generar.py testimonios     # cuando estén los testimonios
python3 generar.py navidad --preview 2,14,30   # solo fotogramas PNG de control
```

El script no deja que ningún texto salga de la zona segura: si un texto pisa los 250 px de arriba o de abajo, se detiene con un error.

## Vídeo 1: testimonios

Las capturas originales están en `testimonios/*.jpg`. **No se suben a git** (`.gitignore`), porque contienen datos personales.
`testimonios/testimonios.json` define cómo se anonimiza cada captura. Las coordenadas están en píxeles, a la escala de `ancho_ref`:

- `recorte`: deja solo la conversación. Se quedan fuera la barra de estado (hora y batería), la cabecera con el nombre y la foto de perfil, y la barra para escribir.
- `borrar`: las horas de los mensajes. Se pintan del mismo color que la burbuja, así que desaparecen sin estorbar la lectura.
- `ocultar`: nombres propios (el de la clienta en las citas y el de terceros, como el de su pareja). Se difuminan y se tapan con una forma suave lila.
- `frase`: la frase clave que aparece en dorado. Es una cita literal del mensaje.

Todas las firmas dicen "Clienta de Rosa".
La captura de la conversación en la que se ve un chat de un tercero dentro de la imagen no se ha usado.
