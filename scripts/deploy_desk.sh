#!/usr/bin/env bash
# Stage (and optionally deploy) the Spatial Desk as a private Vercel share.
#   scripts/deploy_desk.sh stage <out>             build canvas, stage desk + /pretotypes/ + /tiles/dirt-to-ai/ into <out>
#   scripts/deploy_desk.sh deploy <out>            vercel --prod from <out> (project ripple-spatial-desk, SSO-protected)
# Inputs (env):
#   IDLE_CLICKER   checkout of kvnloo/idle-clicker (the pretotypes)             required for stage
#   DIRT_TILES     dir holding dirt-to-ai/styles/<A..E>/sheet.dzi (the pyramids) optional; without it the style sheets 404
#   VERCEL_GLOBAL_CONFIG  default ~/workspace/sandbox/tek/work/vercel-cli
#   VERCEL_PROJECT_JSON   a .vercel/project.json to link with (the project is created once, by hand)
# Same origin on purpose: the live pretotypes are iframed from /pretotypes/ on the desk's own origin, so SSO cookies
# and the protection bypass cover them too. The page is never indexed (X-Robots-Tag) and never public (ssoProtection).
set -euo pipefail
here=$(cd "$(dirname "$0")" && pwd); repo=$(dirname "$here")
cmd=${1:?stage|deploy}; out=${2:?out dir}

case "$cmd" in
stage)
  : "${IDLE_CLICKER:?set IDLE_CLICKER to a kvnloo/idle-clicker checkout}"
  (cd "$repo/canvas" && npx vite build --outDir "$out.dist" --emptyOutDir)
  rm -rf "$out"; mkdir -p "$out"
  cp -R "$out.dist/." "$out/"; rm -rf "$out.dist"
  bash "$here/stage_pretotypes.sh" "$IDLE_CLICKER" "$out/pretotypes"
  if [ -n "${DIRT_TILES:-}" ]; then mkdir -p "$out/tiles"; cp -R "$DIRT_TILES/dirt-to-ai" "$out/tiles/"; fi
  cat > "$out/vercel.json" <<'JSON'
{
  "headers": [
    { "source": "/(.*)", "headers": [{ "key": "X-Robots-Tag", "value": "noindex, nofollow" }] },
    { "source": "/tiles/(.*)\\.webp", "headers": [{ "key": "Cache-Control", "value": "public, max-age=31536000, immutable" }] },
    { "source": "/tiles/(.*)\\.dzi", "headers": [{ "key": "Content-Type", "value": "application/xml; charset=utf-8" }] },
    { "source": "/assets/(.*)\\.wasm", "headers": [{ "key": "Content-Type", "value": "application/wasm" }] }
  ]
}
JSON
  echo "staged $out ($(du -sh "$out" | cut -f1))"
  ;;
deploy)
  cfg=${VERCEL_GLOBAL_CONFIG:-$HOME/workspace/sandbox/tek/work/vercel-cli}
  if [ -n "${VERCEL_PROJECT_JSON:-}" ]; then mkdir -p "$out/.vercel"; cp "$VERCEL_PROJECT_JSON" "$out/.vercel/project.json"; fi
  [ -f "$out/.vercel/project.json" ] || { echo "no .vercel/project.json: link the project first" >&2; exit 1; }
  (cd "$out" && npx --yes vercel@latest --global-config "$cfg" deploy --prod --yes)
  rm -f "$out/.env.local"
  ;;
*) echo "usage: deploy_desk.sh stage|deploy <out>" >&2; exit 2 ;;
esac
