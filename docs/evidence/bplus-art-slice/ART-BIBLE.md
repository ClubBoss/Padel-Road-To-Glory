# Representative Art Bible v0.1 — TEST, not final approval

Control: PR60 82141fba83aa3f13eb84a79bb6602353e3225085.
Decision: Cinematic Cozy Pixel as default challenger; Clean Sport retained only as a comparison option. Both share the same state-bound visual components and engine. This is an integrated original-code representative slice, not a finished high-detail art library.

## Visual system
- Home: 320x180 logical room, warm plaster (#c8b499 / #dfc8a3), terracotta wood (#a57a56), dark brown edges (#654c40), teal fabric (#477f76), daylight (#f7dba0). Angled furniture, anchored feet and visible objects, restrained shadows. Preserve existing immediate sport CTA. Housing tier determines furniture/monitor/rug; title count determines trophies (shelf shows up to four).
- Court: retain actual 300x330 logical projection, lines, glass, net, four actors, trace-driven positions and ball. Warm room palette contrasts with cool teal playing field. No visual cue should invent a shot or control of the net. Keep player identification and legible silhouette, especially when crossing or overlapping. Compact court at changeover on wide mobile; native disclosure on narrow mobile.
- Athlete: existing 48x52 logical pose family, consistent base hero identity across home/athlete/match/result. Body, clothing, shoe, grip, racket and wrist layers; absent wristband stays absent. Current equipped model IDs drive live career appearance; frozen draft/receipt loadout drives match/replay. Preserve action pose anchors.
- Gear: six original 64x64 slot templates. Tier material colors: #b56d43, #3f8c9c, #478b73, #ad8545. Rarity accents: common #e5d3aa, rare #96d8e8, epic #caace8, legendary #f5cd75. Silhouette and actual label, not color alone, convey item type and rarity. IDs resolve all existing models, but template variants are not 84 separately designed production illustrations.
- Achievement: actual title receipt triggers larger ceremonial trophy composition. No inflation of rewards. Existing ordinary win/loss language and outcome preserved. Result viewport 160x80 logical scene, adaptive display height.
- Pixel integration: logical grids, crisp edges, no arbitrary stretching of athletes or engine coordinates. Scale whole scene; avoid excessive detail at phone size. Original SVG geometry deliberately remains lightweight. Future hand-authored sprites must match pose anchors and layer order.
- Motion/audio: existing playback timing, reduced-motion, mute and skip unchanged. Trace events are source of truth. No mandatory animation or new audio assets. Future impact/glass/celebration sounds only after state fidelity and accessibility review.
- UI: retain PR60 navigation, semantic controls, fonts and layout. Artwork supplements, never replaces actionable labels. EN393 and RU320/150% gates; scrolling is allowed where needed. No new mechanics.

## Production priorities (artist/integration days, rough planning only)
Assume existing renderer/poses remain, one coherent direction, existing 84 model IDs and no additional environments or systems beyond current roadmap. Estimate excludes owner approval, contractor procurement and major revisions.

| Priority | Family | Reusable deliverable | Days |
|---|---|---|---:|
| P0 | Athlete + sporting motion | Layered base identity, existing action pose family and four-player readability | 6–10 |
| P0 | Court | Modular court architecture, materials, glass, net and existing venue variants | 4–7 |
| P1 | Home | Housing shells and modular furniture/achievement props | 3–5 |
| P1 | Equipment | Six production silhouette families, distinctive existing 84 model variants | 5–9 |
| P1 | Rewards / titles | Actual receipt, rarity and trophy art | 2–4 |
| P2 | Audio / effects | Restrained original or properly licensed cue set | 1–2 |
| P0 | Integration / visual QA | Asset manifest, existing renderer integration and viewport/device review | 3–5 |

Total planning range: 24–42 person-days. Not authorized by this experiment. Reassess after owner direction approval and a production-quality pilot.

## Provenance
New art is original code-authored geometry in ArtSlice.tsx and existing Masterclass visual components. No downloaded reference image, third-party trademark, runtime generated image or new audio used. Existing raster assets remain covered by their existing manifest records. Atlas descriptions and repository visual documents were recovered; original owner-uploaded reference binaries were not independently recovered for this slice. No assertion of renewed rights clearance for inherited assets. Final commercial clearance and visual direction remain OPEN.
