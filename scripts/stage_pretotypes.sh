#!/usr/bin/env bash
# Stage the "From Dirt to AI" pretotypes (kvnloo/idle-clicker, feat/ux-feel-t_76de3550) for same-origin embedding.
#   stage_pretotypes.sh <idle-clicker checkout> <out dir>      -> <out>/index.html (+ src/, ripple-demo.js)
# The game is copied as is; only index.html gains the ripple.demo/v1 shim (a no-op if the game speaks the protocol itself).
set -euo pipefail
src=${1:?idle-clicker checkout}; out=${2:?out dir}
here=$(cd "$(dirname "$0")" && pwd)
[ -f "$src/index.html" ] && [ -d "$src/src" ] || { echo "not a pretotypes checkout: $src" >&2; exit 1; }
rm -rf "$out"; mkdir -p "$out"
cp -R "$src/index.html" "$src/src" "$out/"
cp "$here/pretotypes/ripple-demo.js" "$out/ripple-demo.js"
# the shim must run before the game's modules read localStorage: first thing in <head>
perl -0pi -e 's/<head>/<head><script src="ripple-demo.js"><\/script>/' "$out/index.html"
grep -q ripple-demo.js "$out/index.html" || { echo "no <head> to inject into" >&2; exit 1; }
echo "staged $out"
