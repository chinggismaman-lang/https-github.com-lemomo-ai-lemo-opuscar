#!/bin/sh
# Rebuild the film: sh build.sh   (LIB = the Lemo-Opuscar library folder)
set -e
HERE=$(cd "$(dirname "$0")" && pwd); LIB=${LIB:-$HOME/lemo-opuscar}
[ -f "$LIB/core/render/video.mjs" ] || { echo "Lemo-Opuscar not found in $LIB"; exit 1; }
cd "$LIB"
node core/render/video.mjs "$HERE" --fps 24 --workers 3 --out "$HERE/out/video.mp4"
.venv/bin/python "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/boyausyz-shyrsha.mp4" 24 0
node core/render/still.mjs "$HERE" 27 --out "$HERE/out" >/dev/null && cp "$HERE/out/t_27.jpg" "$HERE/poster.jpg"
