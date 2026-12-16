# Municipal Club — Original P07 Matchday Venue Study

- **Artifact**: `public/assets/duet-visual-excellence/matchday/municipal-club-original-study.svg`
- **Target Frontier Gap**: Frontier index `0` (**Municipal Club**, first playable chapter), which currently resolves to `null` (generic Wave X hall fallback) in `src/experimental/duetVisualExcellence/matchdayArt.ts`.
- **Status**: Reversible P07 visual trial prototype only. It is mapped only to existing opt-in Clubhouse Matchday for Municipal Club. Wave X remains the load-failure fallback. This study is not approval of final art or B12.
- **Attribution**: Antigravity produced this vector study in a dedicated local worktree. The integration copies the original SVG unchanged (SHA-256 `387b4af727003a90076ec6b93bf4518296b34946852cad0e6912ed0b076b3bbe`, 25,931 bytes); the artist’s construction notes are retained below.

---

## 1. Original Construction & Provenance

- **Method**: Static SVG authored as source geometry constructed directly from integer-snapped geometric primitives (`<rect>`, `<polygon>`) and local static `<defs>` gradients/patterns (`beamL`, `beamR`, `nearBeamL`, `nearBeamR`, `courtPool`, `fgVignette`, `cageMesh`, `netMesh`, `chainLink`).
- **Self-contained safety guarantees**:
  - Zero `<script>`, `<foreignObject>`, `<image>`, `<text>`, CSS `@import`, `<style>`, animations (`<animate*>`), external URLs, linked assets, or embedded base64/raster data.
  - Zero embedded text, brands, logos, human figures/silhouettes, copied images, or invented lore.
- **Layer stack (back to front)**:
  1. `#sky` — Stepped indigo-to-slate dusk sky with 1px pixel-dithered band transitions, sparse zenith stars, and stepped evening clouds.
  2. `#park-backdrop` — Distant neighborhood roofline silhouette with subtle warm apartment windows, 3-tone floodlight-rimmed park treeline, and adjacent chain-link perimeter fence.
  3. `#municipal-clubhouse` — Left-back single-story weathered brick municipal pavilion with ribbed corrugated-metal roof overhang, four warm glowing clerestory/lounge windows, and concrete plinth.
  4. `#court-apron` — Paved concrete perimeter walkways with expansion joints, right-side low concrete spectator terrace, and slatted wooden courtside bench.
  5. `#far-floodlights` — Twin galvanized steel masts behind the back corners with halogen/LED twin housings, stepped pixel halos, and downward volumetric light cones.
  6. `#court-floor` — 1-point perspective (`VP = 90, 52`) evening municipal emerald-slate turf with brushed horizontal tonal bands, overhead floodlight pool, subtle side-wall cast shadows, chalk-white service lines, and gentle lower foreground vignette.
  7. `#back-wall` — Authentic 4m padel back enclosure: 5 tempered glass panes (3m proportion) with diagonal floodlight specular reflections, stainless glass-clamp bolts, steel mullions, and 1m upper steel wire mesh.
  8. `#side-walls` — Stepped 4m-to-3m padel side glass wings and perspective wire-mesh bays framing both left and right sidelines.
  9. `#near-floodlights` — Mid-court steel lamp standards framing the left and right edges, casting cross-court evening glow across the upper half.
  10. `#padel-net` — Taut square-mesh padel net spanning the mid-court boundary (`y = 147..164`) with 1px center catenary sag on the white top tape, center tension strap, dark steel posts, right-post tension crank, and cast turf shadow.

---

## 2. Distinctiveness vs. Existing Frontier Plates

| Frontier | Existing / Study Venue | Palette & Lighting | Architectural Character |
| --- | --- | --- | --- |
| **0 — Municipal Club (this study)** | Evening neighborhood municipal sports complex | Cobalt-indigo dusk (`#10192b`–`#334d6e`), warm halogen floodlights (`#fff4cc`–`#d99646`), evening emerald-slate turf (`#225750`–`#102c2b`) | Brick community pavilion with glowing windows, corrugated awning, twin steel floodlight masts, park trees, low concrete terrace & wooden bench, stepped padel side glass |
| 1 — Regional Clay Circuit | Mediterranean villa | Twilight blue sky, dark teal turf | Stucco villa, clock tower, terracotta tiles, cypress trees |
| 2 — Coastal Masters | Ocean pier | Warm orange sunset, dark teal turf | Red/white lighthouse, wooden boardwalk, festoon bulbs, palm |
| 3 — Champions Arena | Indoor stadium | Dark roof spotlights, dark teal turf | Symmetric two-tier spectator stands, jumbotron trophy, trusses |

---

## 3. Authored Grid & Limited Palette

- **Logical Grid**: `180 × 320` integer units (`viewBox="0 0 180 320"`, exact `9:16` portrait ratio, `shape-rendering="crispEdges"`).
- **Curated Palette (24 core colors across 6 ramps)**:
  - **Evening Sky (4)**: `#10192b`, `#18263f`, `#233754`, `#334d6e` (plus cloud accents `#1d2f4b`, `#2b4263`).
  - **Floodlight & Window Glow (4)**: `#fff4cc`, `#f4cd7c`, `#d99646`, `#8f5c2d`.
  - **Municipal Brick & Concrete (4)**: `#6e3e34`, `#512c27`, `#68737d`, `#465059` (plus apron midtones `#3c4852`, `#323d46`).
  - **Park Foliage (3)**: `#1b312d`, `#27463e`, `#355d4f`.
  - **Cage Steel, Glazing & Chalk Lines (5)**: `#131a21`, `#24303a`, `#8fb8c9`, `#dbe8e4`, `#e4eeea` (with muted center-zone chalk `#8aa8a2` / `#9ab5ae`).
  - **Evening Municipal Turf (5)**: `#225750`, `#1c4a45`, `#17403c`, `#123331`, `#0d2524`.

---

## 4. Intended Crop & Matchday Scrim Legibility

Designed specifically for mobile `9:16` Matchday framing and the existing Matchday scrim:

- **Upper Visual Half (`y = 0..165`, top 51.5%)**: Houses the complete recognizable venue silhouette — evening dusk sky, four floodlight lamps, brick municipal clubhouse, park treeline, full tempered-glass back wall + upper wire mesh, stepped side walls, far service boxes, and the taut padel net (`y = 147..164`). Even if cropped to a wide card (`16:9` or `17:8` anchored to the upper half), the padel court, net, glazing, lamps, and neighborhood clubhouse remain immediately legible.
- **Reserved Center UI Safe Zone (`y = 166..265`, middle 31%)**: Intentionally composed as calm, low-frequency, dark emerald-slate turf (`#17403c` → `#123331`) with the center service line deliberately muted (`#8aa8a2` at `0.58` opacity) and zero high-contrast props. Player portraits, matchup headings, score text, and primary controls sit cleanly here with strong foreground/background contrast under the Matchday scrim.
- **Lower Anchor Band (`y = 266..320`, bottom 17%)**: Grounded by the muted near service line (`y = 266`) and progressive `#09191a` foreground vignette so bottom controls and navigation bars remain legible without hard edges.

---

## 5. Compression & Rasterization Notes

- **Direct SVG**: Compact (~12 KB uncompressed, ~3.5 KB gzipped) and fully deterministic.
- **Integer Rasterization Targets** (if Lead converts to `.webp` to match the sibling plates in `matchdayArt.ts`):
  - **4× (`720 × 1280`)** — Recommended primary mobile WebP plate (matches standard mobile 9:16 crispness; preserves exact 4×4 pixel blocks when rendered with `crispEdges` or nearest-neighbor upscale from `180 × 320`).
  - **2× (`360 × 640`)** — Lightweight fallback / preview target.
  - **6× (`1080 × 1920`)** — High-DPI archival raster if needed.
- **Encoding Guidance**:
  - Prefer **lossless WebP** (`-lossless -z 9`) or high-quality near-lossless (`-near_lossless 80`) when rasterizing from SVG so the 1px pixel-art net mesh, wire cage, and dithered sky bands do not suffer chroma-subsampling ringing.
  - Because the `cageMesh` and `netMesh` patterns use exact `3 × 3` logical units on integer coordinates, rasterizing directly at `720 × 1280` (4×) maps every mesh line cleanly to `4px` intervals with zero moiré.
