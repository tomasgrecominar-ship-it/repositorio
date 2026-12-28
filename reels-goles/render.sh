#!/bin/sh
# Uso: sh render.sh <dir_trabajo> <salida.mp4>   (dos procesos en paralelo)
W=$1; export NODE_PATH=$(npm root -g); D=$(dirname "$0")
rm -rf "$W/frames"
node "$D/render.js" "$W" "$W/frames" 0 99999 2 2 > "$W/r0.log" 2>&1 & A=$!
node "$D/render.js" "$W" "$W/frames" 1 99999 2 2 > "$W/r1.log" 2>&1 & B=$!
wait $A && wait $B || exit 1
ffmpeg -y -v error -framerate 30 -i "$W/frames/f%05d.jpg" -i "$W/audio.wav" -c:v libx264 -preset slow -crf 19 -maxrate 12M -bufsize 24M \
  -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart "$2"
echo LISTO "$2"
