# W07 visual redesign

## Visual audit

The baseline recorded a diagram-style court in both Phaser formation and SVG playback. The two surfaces disagreed on perspective, and circular tokens offered little identity. Court presentation came first because players see it at entry and in every match and replay. The old room had usable object interactions but little lighting or architectural context. Town repeated a generic building shape inside a road grid. Town navigation, league setup, progression and settlement were already functional and served as regression baselines.

The original browser fixture evidence is in Actions run 47401169735. The baseline run is from c5990daa7ceae5881b7958658986070223cd1ff0. The integrated main baseline is 2b12f7ffd53a4d43c88f2b855f58e35fbfe72315 with the same Git tree.

## Direction and production rules

The setting is a coastal sandstone neighborhood at golden hour. Use amber for light and focus, cream for text, dark blue ink for interactive chrome and cool teal for the playing surface. Keep raster texture in locations and establish graphic silhouettes for objects and athletes. The apartment is a cutaway, the neighborhood is a raised frontal view, and the game camera looks down the center of the court. The views share material and lighting rules while using framing appropriate to their interactions.

- Paint backgrounds with legible silhouettes and reserve interaction areas before detailing. Foreground code controls own text, focus, labels and hit areas.
- Home uses a 576x448 Phaser stage with nearest-neighbor for foreground sprites. Use named equipment slots and feet or floor anchors. Change anchors and hotspot coordinates together.
- Court formation and playback share a 300x330 viewBox and the same perspective art. Scale far athletes smaller, and paint actors by court depth. Distinguish the four players by kit, tone and labels. Keep the net and court visual read separate from shot logs.
- Use the existing display serif and sans-serif fallbacks, tabular numerals for status. High contrast plates carry labels over detailed art. Use 44 CSS px targets for primary DOM controls and retain the town places list and existing room actions for alternate navigation.
- One animated racket swing and flight per recorded stroke. Reduced motion shows the ball on arrival with the same trace. No animation callbacks influence score, persistence or time accounting.

## Asset inventory and provenance

`public/assets/MANIFEST.json` records runtime ownership and export sizes. The Home, Town and Court raster plates were created in this W07 session from original text prompts, with no existing game art used as an image input. The uncompressed generation sources are available in the session and the downsampled WebP exports ship locally with the project. Town and Court are exported at 624x600 and 600x660, Home at 576x448. Art generation is offline from the game's point of view. Court silhouettes and animation were authored in TSX.

Furniture upgrade tiers, at-home hero poses, portraits, procedural rackets and off-site vignettes are inherited. Their previous manifest describes them as project assets. W07 did not independently verify source rights. No reference files or third-party game assets were added. Pending source-rights verification remains relevant to release.

## Integration and regression boundaries

- Town destination buttons still route to the same sheets, discovery checks, transactions and prepared activities.
- Home retains equipment, upgrades, delivery, career display, away-state suppression and activity-specific poses.
- Formation and live match now use one court renderer. Match playback is driven by the existing point and rally contracts, while equipment, probabilities, rewards and save V3 stay in the same domain modules.
- Title, primary navigation, HUD, activity controls, athlete skills, NPC cards, shop comparisons, sheets, projects, contracts, brackets and playback use the revised palette. Key changes include score and playback controls above the court, readable labels in the shop, a narrower bracket layout at 320px and progress meters in projects. A full portrait, furnishing and activity vignette pass remains open.

## Atlas evidence updates

| ID | Evidence to attach | Status |
| --- | --- | --- |
| ART-01 | W07 game views, scene rules and runtime asset manifest | PARTIAL pending owner visual approval and remaining screen rollout |
| ART-02 | Runtime Home, Town and Court exports, four code-authored kits and browser screenshots | PARTIAL pending complete sprite, portrait and vignette pass and inherited provenance verification |
| PLAY-01 | Fresh training-first browser journey through first league receipt | Existing status retained. Observe a human first session. |
| PLAY-02 | Responsive screenshots, disclosure and repeatable playback journeys | Existing status retained. Observe comprehension and voluntary second match. |
| PLAY-03 | Save and replay checks | Existing status retained. Measure actual return separately. |

## W08 animation and game feel

1. Add ready, split step, volley, lob and overhead poses along with mirrored variants. Align hands, rackets and contacts with each recorded shot. Preserve static reduced-motion variants.
2. Layer net occlusion, bounce and glass return cues on the same recorded trajectories. Validate ball visibility at the four supported widths with seeded rally traces.
3. Add short, optional point and set transitions and sound polish. Compare time to understand the score, ability to skip and replay clarity in observed sessions.
4. Rebuild inherited character portraits, off-site work and training vignettes, and furniture with verified provenance. Check runtime cost on physical phones before expanding animation density.
