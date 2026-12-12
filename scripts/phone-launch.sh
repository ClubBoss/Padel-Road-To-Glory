#!/usr/bin/env bash
# Private LAN-only phone playtest of the exact checked-out HEAD. Nothing is deployed or uploaded.
# Usage: scripts/phone-launch.sh [port]   (default 4173). Stop with Ctrl+C.
set -eu
cd "$(cd "$(dirname "$0")/.." && pwd)"
port="${1:-4173}"
if [ -n "$(git status --porcelain)" ]; then echo "Refusing: working tree is not clean, so the SHA would not describe the build." >&2; exit 1; fi
sha="$(git rev-parse HEAD)"
bun install --frozen-lockfile
bun run typecheck && bun run lint && bun run test
bun run build
printf '%s\n' "$sha" > dist/BUILD_SHA.txt
echo "Exact build: $sha  (also at /BUILD_SHA.txt)"
ips="$(hostname -I 2>/dev/null || true)"
for ip in $ips; do
  echo "Phone (same Wi-Fi), career journey: http://$ip:$port/?sportfirst=bplus-sport-hybrid-art&premium=1"
  echo "Phone (same Wi-Fi), live practice : http://$ip:$port/practice/live?mode=set&setup=intermediate"
done
exec bun run preview --host 0.0.0.0 --port "$port" --strictPort
