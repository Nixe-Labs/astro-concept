#!/usr/bin/env bash
# Download Astro Photobot's public media into .media-src/ (gitignored) for scripts/encode-media.sh.
# One file at a time: parallel requests to their host came back empty. Existing files are kept.
set -euo pipefail
cd "$(dirname "$0")/.."
BASE=https://astrophotobot.com.au/media

get() { # get <remote path under /media, URL-encoded> <local path under .media-src>
  local out=".media-src/$2"
  [[ -s $out ]] && return 0
  mkdir -p "$(dirname "$out")"
  curl -fsSL --retry 3 -o "$out" "$BASE/$1"
  [[ -s $out ]] || { echo "empty download: $1" >&2; rm -f "$out"; exit 1; }
}

for id in DXgmysiiEqW DT-k6HJk4fd DVc9cujgE-t DURtEG_k_k- DVCokIBk5tB DaZMskIoeP6 DYymkzxIMfi DT4kEYkAM4r DaEjstaIEmd DTWrMlnkzii; do
  get "v/$id.mp4" "v/$id.mp4"
  get "img/$id.jpg" "img/$id.jpg" # Instagram cover, used as the reel poster
done
get "img/DVxMsqViN5y.jpg" "img/DVxMsqViN5y.jpg"
for n in 1 2 3 4 5 6 7 8 9 10 11; do get "img/scanpan/$n.jpg" "scanpan/$n.jpg"; done
get "img/hero%20video/final%203%20hero%20for%20web.mp4" "occ/hero-montage.mp4"
get "img/weddings/wedding%20sam%202.mp4" "occ/wedding-sam2.mp4"
get "img/Corporate/Scanpan%2070th.mp4" "occ/corporate-scanpan70.mp4"
get "img/private&gala/bridal%20expo.mp4" "occ/gala-bridal-expo.mp4"
get "img/wedding%20pic.jpg" "occ/wedding-pic.jpg"
echo "media sources ready in .media-src/"
