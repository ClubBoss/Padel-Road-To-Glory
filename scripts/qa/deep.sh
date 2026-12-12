#!/usr/bin/env bash
set -eu
repo="$(cd "$(dirname "$0")/../.." && pwd)"
cd "$repo"
: "${PADEL_BROWSER_ROOT:?Path of scratch npm install for Playwright and axe}"
requested_sha="${CANDIDATE_SHA:-$(git rev-parse HEAD)}"
test "$(git rev-parse HEAD)" = "$requested_sha"
if [ -n "${OUT:-}" ]; then mkdir -p "$OUT"; export OUT="$(mktemp -d "$OUT/run.XXXXXX")"
else export OUT="$(mktemp -d "${TMPDIR:-/tmp}/padel-deep.XXXXXX")"; fi
export CANDIDATE_SHA="$requested_sha"
export FIXTURES="$OUT/fixtures.json"
bun run build > "$OUT/build.log" 2>&1
node --import tsx scripts/qa/journey-fixtures.ts "$FIXTURES"
node --test scripts/qa/deep-verdict-cases.mjs > "$OUT/verdict-negative-tests.log"
printf 'Evidence %s\n' "$OUT"
failed=0
for browser in chromium firefox webkit; do
  BROWSER="$browser" OUT="$OUT/fast-$browser.json" node scripts/qa/root-browser-smoke.mjs > "$OUT/fast-$browser.log" 2>&1 || failed=1
  BROWSER="$browser" node scripts/qa/unified-browser.mjs > "$OUT/deep-$browser.log" 2>&1 || failed=1
  BROWSER="$browser" ONLY=authority ROUNDS=30 node scripts/live-settlement-race.mjs > "$OUT/authority-$browser.json" 2>"$OUT/authority-$browser.log" || failed=1
done
OUT="$OUT/live-journey.json" node --import tsx scripts/qa/live-journey.mjs > "$OUT/live-journey.log" 2>&1 || failed=1
node scripts/qa/deep-verdict.mjs "$OUT" "$CANDIDATE_SHA" > "$OUT/verdict.json" || failed=1
cat "$OUT/verdict.json"
exit "$failed"
