#!/usr/bin/env bash
# Re-renders the Masterclass II comparison footage. Needs Playwright Chromium + ffmpeg (both preinstalled in the cloud env;
# neither is a project dependency). Usage: tools/art-pipeline/render_footage.sh <outdir>
set -euo pipefail
OUT=${1:-docs/art-animation-lab/v2}; FR=$(mktemp -d); mkdir -p "$OUT"
node scripts/build-art-lab.mjs >/dev/null
node tools/art-pipeline/capture_frames.cjs '[
{"dir":"'$FR'/proc","s":"smash","n":150,"fps":30,"o":{"tier":"B"}},
{"dir":"'$FR'/authA","s":"smash_authored","n":150,"fps":30,"o":{"tier":"A"}},
{"dir":"'$FR'/authB","s":"smash_authored","n":150,"fps":30,"o":{"tier":"B"}},
{"dir":"'$FR'/authC","s":"smash_authored","n":150,"fps":30,"o":{"tier":"C"}},
{"dir":"'$FR'/authReg","s":"smash_authored","n":150,"fps":30,"o":{"tier":"B","sockets":"registry"}},
{"dir":"'$FR'/authRed","s":"smash_authored","n":150,"fps":30,"o":{"tier":"C","reduced":true}}]'
enc(){ ffmpeg -y -loglevel error "$@" -c:v libvpx-vp9 -b:v 0 -crf 37 -pix_fmt yuv420p; }
enc -framerate 30 -i $FR/proc/f%04d.png -framerate 30 -i $FR/authB/f%04d.png -filter_complex "[0][1]hstack" $OUT/compare_procedural_vs_authored.webm
enc -framerate 30 -i $FR/authA/f%04d.png -framerate 30 -i $FR/authB/f%04d.png -framerate 30 -i $FR/authC/f%04d.png -filter_complex "[0][1][2]hstack=3" $OUT/spectacle_tiers_A_B_C.webm
enc -framerate 30 -i $FR/authRed/f%04d.png $OUT/authored_reduced_motion.webm
for n in proc:procedural authB:authored; do enc -framerate 30 -i $FR/${n%%:*}/f%04d.png -vf "scale=393:-2,pad=393:852:0:(oh-ih)/2:color=0x0d1522" $OUT/${n##*:}_mobile_393x852.webm; done
echo "frames kept in $FR"
