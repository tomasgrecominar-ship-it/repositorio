# Vídeos de Rosa · diciembre 2026

Vídeos verticales de 1080x1920 a 30 fps y 38 s, en MP4 (H.264 + AAC), para Reels y TikTok.

| Archivo | Estado |
|---|---|
| `salida/rosa_luna_nueva_8dic.mp4` | Hecho |
| `salida/rosa_lunas_navidad.mp4` | Hecho |
| `salida/rosa_testimonios.mp4` | Hecho, con 5 testimonios anonimizados |

Versión 2, con **fotos reales** y una estética distinta en cada vídeo (`fotovideo.py`):

- **Testimonios:** luminoso y romántico, con rosas reales y la mesa de tarot, en crema y rosa, y "Rosa" en letra caligráfica.
- **Luna Nueva:** cinematográfico y nocturno, con la Luna real (NASA), la Vía Láctea, velas y una luna creciente al atardecer. Lleva mayúsculas blancas y fundidos a negro.
- **Navidad:** festivo, en rojo y oro, con luces de Navidad, la Luna llena real, un regalo y bolas doradas. Lleva nieve, destellos y etiquetas rojas.

Las fotos están en `fotos/`. Sus licencias y autores están en `fotos/creditos.json` y en `CREDITOS.md`, que hay que pegar en el texto de la publicación.
La música es una síntesis original, sin copyright (`musica.py`).

```bash
pip install numpy scipy pillow     # y ffmpeg instalado
python3 fotovideo.py testimonios
python3 fotovideo.py luna_nueva
python3 fotovideo.py navidad
python3 fotovideo.py navidad --preview 2,14,30   # solo fotogramas PNG de control
```

`generar.py` contiene la versión anterior, toda dibujada por código. Se conserva porque `fotovideo.py` usa sus utilidades.

## Vídeo 1: testimonios

Las capturas originales están en `testimonios/*.jpg`. **No se suben a git** (`.gitignore`), porque contienen datos personales.
`testimonios/testimonios.json` define cómo se anonimiza cada captura. Las coordenadas están en píxeles, a la escala de `ancho_ref`:

- `recorte`: deja solo la conversación. Se quedan fuera la barra de estado (hora y batería), la cabecera con el nombre y la foto de perfil, y la barra para escribir.
- `borrar`: las horas de los mensajes. Se pintan del mismo color que la burbuja, así que desaparecen sin estorbar la lectura.
- `ocultar`: nombres propios (el de la clienta en las citas y el de terceros, como el de su pareja). Se difuminan y se tapan con una forma suave lila.
- `frase`: la frase clave que aparece en dorado. Es una cita literal del mensaje.

Todas las firmas dicen "Clienta de Rosa".
La captura de la conversación en la que se ve un chat de un tercero dentro de la imagen no se ha usado.
