# Wave X.3: Premium Art Validation & Consolidation (Bounded Pilot)

Route: `/career/live?ux=wave-x3` (English-first validation at `393px` and `320px`; existing `lang=ru` translations and regressions preserved).

Immutable comparators preserved on the same build without modifying shared component behavior:
- `/career/live` — PR98 unified career baseline (`DeltaView`)
- `/career/live?ux=wave-x` — PR99 Wave X.1 comparator (`WaveXCareerView` + `WaveXAthleteHero`)
- `/career/live?ux=wave-x2` — PR100 Wave X.2 lead baseline (`WaveX2CareerView`, exact `adcc7af1bdb35f75353fc0eee9253dd544580fce` behavior)

## Scope and architectural isolation

Wave X.3 validates a scalable premium pixel-art character and equipment standard inside Claude's Wave X.2 UX architecture, one-tap play, career navigation, and single-authority (`CandidateCareer` / `IdbAuthority`) settlement loop. No gameplay, economy, physics, save format, live-court sprite sheets, or Atlas cells are altered.

- **Isolated presentation modules (`src/experimental/waveX3/`):**
  - `WaveX3AthleteHero.tsx`: modular pixel-locked WebP canvas compositor (`pose="showcase"` at `240x600` for Equipment; `pose="home"` at `112x290` preserving calibrated room scale across all four housing tiers). Replaces pixel-threshold recoloring and rotated racket pasting with aligned kit layers and a `hand-front` occlusion layer so Alex's closed fingers and thumb physically wrap over every racket and overgrip variant.
  - `waveX3Assets.ts` & `X3PairArt.tsx`: binds Mia & Leo to two distinct canonical athlete busts (`512x512` + `192x192` thumbnails) matched to their canonical court identities (`mia-front-ready.png`, `leo-front-ready.png`), renders symmetric two-square faceoffs in Matchday and overlapped two-bust duo chips on the Home ticket and Career road, and preserves neutral typographic crests for all pairs without verified truthful portraits.
  - **Selective X.1 backdrop restoration:** restores `/assets/wave-x/equipment-backdrop.webp` behind the Equipment stage under a twilight club vignette and smoked-glass slot tiles.

## Bounded pilot asset inventory & provenance

All pilot assets live under `public/assets/wave-x3/` with per-folder SHA-256 and anchor manifests:
- `public/assets/wave-x3/busts/manifest.json` — `bust-alex.webp` (`14.05 KB`), `bust-mia-leo-a.webp` (`16.54 KB`), `bust-mia-leo-b.webp` (`15.73 KB`), plus `192x192` thumbnails (`3.18–3.44 KB` each).
- `public/assets/wave-x3/alex/manifest.json` — 14 Showcase layers (`240x600`: base, `hand-front`, 3 jerseys, 3 wristbands, 3 rackets, 3 overgrips) + 7 Home layers (`112x290`: base with chest mark removed, 3 jerseys, 3 wristbands); `106.57 KB` combined across all 21 lossless WebP files.
- `public/assets/wave-x3/equipment/manifest.json` — 3 representative `256x256` pixel-art item icons matching supported visual IDs: `equip-northglass-racket.webp` (`4.02 KB`), `equip-backyard-racket.webp` (`4.27 KB`), `equip-backyard-jersey.webp` (`4.46 KB`).

### Generation tool, prompts, seeds, and licensing

- **Tooling:** Built-in Antigravity `image-generator` (`generate_image`, Nano Banana, `1:1` and `9:16` chroma-key masters, zero paid external API usage) followed by a deterministic Python (`Pillow` + `NumPy`) pixel-grid quantization, chroma despill, brand-free geometric sneaker-stripe cleanup, and modular layer-splitting pipeline.
- **Seed availability:** Nano Banana does not expose numeric RNG seeds; exact raw master filenames, timestamps, output SHA-256 digests, and full generation prompts are recorded below and in each `manifest.json`.
- **Licensing & originality:** Original in-house project artwork created exclusively for *Padel: Road to Glory*. No private concept reference images are traced, bundled, or published; no real players, manufacturer marks, text, or numbers appear in any delivered image.

#### Recorded generation prompts

1. **Alex Bust (`bust-alex.webp`):**
   > Square 1:1 painterly pixel-art character bust portrait of Alex, an athletic 24-year-old male padel player, in high-craft modern pixel-art style, crisp cel-shaded 3 to 4 tone ramps per material, dark colored pixel outlines. Head and shoulders down to mid-chest reaching the bottom edge; top of hair ~12% from top, eyes ~40%, chin ~52%, head width ~30%, slight three-quarter turn right, confident friendly athletic smile, tousled warm chestnut-brown hair, warm tanned skin, plain teal athletic polo shirt with crisp cream fold-down two-button collar and deep navy shoulder yokes, warm upper-left tungsten key light and cool navy fill on flat `#FF00FF` chroma background; no racket, text, or logos.
2. **Alex Equipment Showcase (`alex-showcase-*.webp`):**
   > Full-body vertical character sprite in high-craft modern painterly pixel-art style, athletic adult proportions (~7 heads tall). Alex, athletic 24-year-old male padel player in front three-quarter stance, tousled chestnut-brown hair, tanned build, plain teal padel club polo with cream fold-down collar and deep navy shoulder panels, deep navy athletic shorts with cream side stripe, dark navy sweatband on right wrist only, white socks and white-and-teal court sneakers. Right arm bent naturally across lower torso with right hand closed firmly around the cream grip handle of a solid perforated teardrop-round padel racket (teal and cream carbon frame, dark matte perforated charcoal face, zero logos) angled ~30 degrees across left ribcage below collar; butt-cap and wrist cord visible below closed fist; left arm relaxed at left side; flat `#FF00FF` chroma background, no floor shadow.
3. **Mia & Leo Busts (`bust-mia-leo-a.webp`, `bust-mia-leo-b.webp`):**
   > Square 1:1 painterly pixel-art character bust portraits on the shared 512 bust grid (head to mid-chest reaching bottom edge, top of hair ~12%, eyes ~40%, head width ~30%, slight three-quarter turn right, warm upper-left tungsten key light, flat `#00FF00` chroma background, zero rackets/logos/text). Mia: athletic 23-year-old woman, warm chestnut-brown high ponytail with soft front bangs, warm light-tan Mediterranean skin, confident sporty smile, burnt-orange terracotta padel club polo with cream fold-down collar and cream shoulder stripe. Leo: matching teammate bust, athletic 24-year-old clean-shaven man, short swept jet-black hair, defined dark eyebrows, warm olive-tan skin, confident friendly grin, matching burnt-orange terracotta padel club polo with cream collar and cream shoulder stripe.
4. **Representative Equipment Icons (`equip-northglass-racket.webp`, `equip-backyard-racket.webp`, `equip-backyard-jersey.webp`):**
   > Crisp 1:1 pixel-art RPG inventory icons filling ~80% of frame, 3–4 cel-shaded tones per material, dark colored 1px outlines, warm upper-left tungsten key light, zero logos/text/shadows. (1) Northglass Padel Racket: diagonal 3/4 solid perforated carbon padel racket, teal (`#1F7A8C`) and ice-blue (`#3CC6B4`) frame with cream trim (`#F0E6CE`), dual-window throat bridge, cream perforated overgrip and wrist cord on `#FF00FF`. (2) Backyard Padel Racket: matching diagonal 3/4 solid perforated padel racket, warm terracotta-copper frame (`#C86438` / `#E28250`) with cream trim, split V-throat bridge, warm cream-tan grip and wrist cord on `#00FF00`. (3) Backyard Club Polo Jersey: tailored pixel-art terracotta polo with cream collar, two-button placket, cream shoulder/cuff/hem trim derived deterministically on the 128x128 pixel grid from the Backyard polo master.

## Honest remaining limitations

1. **Deferred rival roster portraits:** Only Mia & Leo have individual busts in this bounded pilot; the other 14 rival pairs (Nora & Sam, Inez & Dani, Yara & Noa, plus the 11 Stage 2–4 and Arena Cup pairs) intentionally display neutral typographic crests rather than mismatched generic art.
2. **Deferred equipment slot icons & visual-ID collapse:** 3 representative pixel-art icons are shipped (`northglass` racket, `backyard` racket, `backyard` jersey); the remaining 21 series × slot icons still fall back to existing slot-type cards with explicit UI disclosure (`"Card art shows the slot type"`), tier 3–4 rackets collapse to the `graphite_pro` visual ID per `contract.ts`, and `shorts` and `shoes` remain honestly labeled `STATS` (stats-only, not drawn on court).
3. **Home vs Showcase scale resolution:** Spatial Home reuses the proven `112x290` pixel figure scale (cleaned and modularized into layers) so all four room plates keep natural furniture/human proportions, while Equipment Showcase uses the higher-detail `240x600` layered figure.
4. **Live-court sprite reuse:** Live court sprite sheets remain untouched (`0 KB` added to live court); rival pairs beyond Mia & Leo and Nora & Sam continue to reuse existing court sprites in live play.
5. **Physical phone visual check:** All `393px` and `320px` captures and `4x` CPU benchmarks are automated Chromium measurements on macOS; owner/Manager real-phone visual acceptance remains an open gate.

## Verification

- Unit & provenance contracts: `npx vitest run tests/unit/waveX2Presentation.test.ts tests/unit/waveX3Pilot.test.ts`
- Browser evidence & matched PR100 benchmarks: `scripts/qa/wave-x3-browser.mjs` (`STEPS=shots,earned,journey,perf`)
