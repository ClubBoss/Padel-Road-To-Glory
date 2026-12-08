# ART-01 / ART-02 — bounded raster art production brief

Decision: TEST. PR61 art engineering architecture stays KEEP. The quality pilot is materially different artwork, not another palette change. Final art lock, production budget, human and physical gates remain OPEN; production/commercial HOLD.

## Target
Cinematic Cozy Pixel with authored raster depth and restrained visual contrast. Existing W07 original municipal court gives warmer brick/steel/glass materials, rich lighting and a coherent cool-blue sporting plane. New Alex source follows the recognizable brown-haired athlete in V6 World Atlas, with human athletic proportions, ready stance, actual padel racket and distinct sporting silhouettes. Preserve clean PR61 UI and mobile interaction architecture. No copied commercial assets.

## Source and runtime contract
- One source sheet (12 named poses, 4x3, 1448x1086 RGBA). Generated for this project, generation ef1e2fbf-48a6-47e5-85e5-1a2c475b0281; original source SHA256 6a40bda4d1009461c949ed72fe626fb217bc9e808a2fe2619758fd8d43b8bd71. The generation is not a ready-to-ship atlas: remove fringe, extra ball and non-actor components, manually annotate gear regions, fix distal-arm/racket contact.
- Runtime atlas: 1536x1280 transparent PNG, 12 columns and 10 rows of 128x128 raster pixels, 64x64 logical display frame. Feet at logical (32,59). Rows: base, jersey, shorts, shoes, racket, overgrip, wristband, hair, skin, cap. Existing pose-to-shot mapping and feet/ball coordinates unchanged.
- Real archiveLoadout and artKit resolve layers by actual equipped model ID. Only a possessed/equipped wristband appears. Match/replay uses frozen loadout from PR61. Supporting Mateo/rival_a/rival_b reuse the pose sheet with existing palettes and cap silhouette variation. Other identities and unsupported off-court activity poses use original PR61 art; do not claim completed roster or full-animation replacement.
- Municipal court: original W07 600x660 WebP registered onto PR61 300x330 logical viewBox. Floor corners (82,86), (218,86), (28,288), (272,288); far/near service y126/239; net y174-185; glass lines remain aligned. Existing static net/glass overlay is suppressed only where baked registered art already depicts it. Score, four actor anchors, net initiative, ball flight, depth sorting, playback and settlement remain native.
- No runtime AI, network art requests, new engine, assets outside the two families, or changes to existing 84 equipment models. New runtime raster files total 378705 bytes before transfer compression.
- Provenance: W07 source e921d71023d2dd241769e13d4ff488335314c872c71533e5fbcf568584435e84; runtime court fe477a97e7eee5b9780db575a76ddcf3190e9a219d3aa0ecda6e84a544702bcf; runtime athlete ad8c0bb3de5a13eb32cd1371df357da6a4c7f4548d62ce6558be65845a7a9986. See manifest. Source generated with native ChatGPT tools; no new paid external generation or hire. Commercial rights clearance not independently established, inherited assets remain subject to owner review.

## Production hardening estimate (not approval)
Assumes existing renderer and one accepted visual language, no new mechanics. Planning estimate, not a contractor quote:
- 1-2 artist-days: clean and validate pose sheet, masks, layer seams, grip/hand contact and sprite scale.
- 2-4 artist-days: author genuinely distinct supporting identities for the representative court and proper alternate-facing poses; preserve palette and body anchors.
- 1-2 artist-days: court plate material, authentic markings, glass/net occlusion audit at actual phone size.
- 1-2 artist-days: identity continuity for the necessary off-court activity frames and portrait (only subsequent GO).
- 1-2 engineering/QA days: atlas export, existing runner, low-end physical device performance and accessibility.
Total 6-12 person-days for hardening these two asset families, excluding full roster, all court venues, all 84 individualized models, procurement/revisions, and external expenditure. Reuse existing PR61 production estimate for other families. Specialist capabilities: pixel/raster character animator with layer separation and sport gesture knowledge; environment pixel artist with perspective and game-readability skill; developer capable of SVG atlas integration and existing trace-based motion validation. Native AI-assisted sources may accelerate concept work; not a substitute for authored cleanup, original source records, or contractual rights review.
