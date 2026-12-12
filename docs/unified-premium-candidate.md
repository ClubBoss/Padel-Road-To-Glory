# Unified Premium Playable Candidate

Run `bun install --frozen-lockfile` with Bun 1.4.5. Run `bun run dev --host 127.0.0.1` and open the printed URL at `/`. Build and serve the production bundle with `bun run build` and `bun run preview --host 127.0.0.1`.

- `/` opens Premium Career. The primary Home CTA starts the rewarded B+ match directly. Preparation is available on Home, Athlete and Play.
- The Play tab opens a live exhibition from the current career's rival, tactics, attributes and kit. It uses the recorded PR79 sporting kernel and PR82 recorder. The exhibition stays outside the rewarded career and consumes no case, match sequence or B+ save currency.
- `/?premium=0` compares the original B+ presentation on the same `padel_road_to_glory_experiment_bplus_hybrid_art_v1` save. `/delta` opens the separate older career. Use `lang=ru` for Russian.
- `/?runtimeSprites=1` forces runtime extraction with the same art and sporting logic. The authored smash sequence supports Alex's starter teal/navy presentation. Other kits render their matching runtime palette and compatible legacy poses. Court art uses representative equipment models and portraits where coverage is incomplete.

## Integration checkpoints

PR82 `09d484fcfaac4b4ff502d8cee2b4d90f3cfb0101` is the branch base and already contains PR79 `70d505cfdacf400d8a2e2b444fb7c3332280f990`. The first integration commit `029549b030402b897d915bcd9e0bc00f92d1c6f5` includes docs-only main `9f6fbd76b7ccfd872410c94cc3d344b896536be4`.

- `d1691ac` adds FAST root entry and narrow-match layout repairs.
- `df4acf3` adds PR81's premium presentation and language preservation. `cff8614` links the exhibition and recorder.
- `0f05282` adds isolated authority recovery, typed mutation and mirror results, and generation reset fencing. A missing authoritative row remains recoverable. An unknown kernel version remains pending under the existing version policy. Recovery cannot reconstruct mutations when authority and the usable mirror have both been lost. The rewarded B+ save still uses its existing writer.
- `48db053` adopts verified Stage 1/2 Career art and the normalized Sport Stage 1 smash sequence. The duplicate rear backhand is excluded. Approximate rear backhands deliberately reuse the rear glass-watch frame for the hold; complete authored backhands and Sport Stage 2/2.1 racket perspectives are deferred.
- `240118d` adopts pre-baked match textures, kit-specific runtime fallback, and reproducible checks.

Duet source is the alternate `7a2c0e75ac5ed2ce31f43634068e49caa677e67ec3bba4a1d43dbde94a3b5ae2` package. Its CRC and 90 overnight manifest entries passed. The seven QF patches were checked. QF-09 uses the existing Russian tactical-style names in place of the temporary hide. QF-04 is superseded by the root smoke. Asset-level records are in `docs/unified-career-art-provenance.json` and `src/assets/integrated-match/authored-smash/manifest.json`.

## Browser and asset checks

Install scratch tooling into a directory outside the checkout and set `PADEL_BROWSER_ROOT` to that directory. Use Playwright 1.51.1 and `@axe-core/playwright` 4.10.2. Install Chromium, Firefox and WebKit with Playwright's CLI. Run `scripts/qa/deep.sh` from a clean checkout. The script creates a fresh evidence directory and verifies browser, SHA, scenario set and execution status for every required FAST, DEEP and model report. The browser matrix uses synthetic careers and desktop browser emulation.

To regenerate the sprites, start Vite on localhost port 4190. Run the following from the repo root with Pillow and NumPy installed. Rebuild after copying the produced atlases. Keep produced textures and metadata from the same extraction run.

```sh
scratch=$(mktemp -d)
DEV_URL=http://127.0.0.1:4190 OUT="$scratch/dump" node scripts/sprites/dump-sprites.mjs
python3 scripts/sprites/pack_atlas.py "$scratch/dump" "$scratch/pack" --scale 0.5 --max 1024 --split-kits --court src/assets/integrated-match/indoor_padel_court_1796925986122.jpg
cp "$scratch/pack/manifest.json" src/assets/integrated-match/prebaked/
for file in "$scratch"/pack/*.q90.webp; do
  name=${file##*/}
  cp "$file" "src/assets/integrated-match/prebaked/${name%.q90.webp}.webp"
done
DEV_URL=http://127.0.0.1:4190 node scripts/sprites/parity.mjs
DEV_URL=http://127.0.0.1:4190 node scripts/sprites/loading-proof.mjs
```

For repeated local and phone-emulated measurements, build once and run `OUT=/absolute/path/to/evidence CANDIDATE_SHA=$(git rev-parse HEAD) node scripts/qa/match-performance.mjs`. The matched control uses the same production build with runtime extraction forced. Image statistics refer to the instrumented decoded sprites and backing canvases. WebP texture encoding is lossy. Metadata parity is exact.

`REWARDS_ENABLED` is false for live settlement. Real DeltaState migration, physical-device review, commercial clearance and private-playtest readiness T06.03 remain gated separately.
