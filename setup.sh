#!/bin/sh
# Жаңа бұлттық сессияда бәрін қайта орнатады: sh setup.sh
# (Lemo-Opuscar кітапханасы + ffmpeg 7+, өйткені Ubuntu-дағы 6.1 нұсқасы ескі)
set -e
LIB=${LIB:-$HOME/lemo-opuscar}; FF=${FF:-$HOME/ff}; BIN=${BIN:-/usr/local/bin}
v=$(ffmpeg -version 2>/dev/null | sed -n '1s/^ffmpeg version n\{0,1\}\([0-9]*\).*/\1/p')
if [ "${v:-0}" -lt 7 ]; then
  C=https://conda.anaconda.org/conda-forge/linux-64
  mkdir -p "$FF/mm"
  N=$(curl -sf $C/current_repodata.json | grep -oE 'micromamba-2\.[0-9.]+-[0-9]+\.tar\.bz2' | sort -V | tail -1)
  curl -sfL "$C/$N" | tar xj -C "$FF/mm"
  "$FF/mm/bin/micromamba" create -y -q -r "$FF/root" -p "$FF/env" -c conda-forge --override-channels 'ffmpeg>=7,<9'
  ln -sfn "$FF/env/bin/ffmpeg" "$BIN/ffmpeg"; ln -sfn "$FF/env/bin/ffprobe" "$BIN/ffprobe"
fi
[ -d "$LIB/core" ] || git clone -q --depth 1 https://github.com/lemomo-ai/lemo-opuscar.git "$LIB"
cd "$LIB" && LEMO_OPUSCAR_HOME=$LIB sh plugin/skills/lemo-opuscar/scripts/setup.sh deps
