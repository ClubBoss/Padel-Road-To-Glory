# W13 Make It Feel Like a Real Game

Base: W12 PR #23 at 90102034560dccbfc2ff16d0edd0705bee496a1a, based on W11. The existing local W09 checkout is separate from this branch.

| Checkpoint | Implementation and evidence |
| --- | --- |
| Baseline | Use the W12 browser artifacts and existing screenshot sets for Home, Town, training, formation, live match, Athlete and shop. Compare at 393 CSS px in the same state. Borrowed room and loft already tell the career arc through the backdrop. Furniture reads similarly between tiers. Court labels and paths compete with a busy background. |
| Court (started) | Author one original municipal club for formation, playback and training. Turquoise turf and warm masonry separate play from the surroundings. Pixel grid aligns with the existing W08 athletes. Training uses a closer crop. Preserve rally and scoring contracts. Verify asset delivery, court bounds and text at 320/375/393/430. |
| Athlete and match | Map the windup, contact and recovery to recorded strokes and activity phase. Tell apart lobs, volleys, overheads and recorded glass returns. Use position cues for the second player. Compare deterministic replay outcomes and reduced-motion rendering. |
| Housing and mobile UX | Make equipped gear and earned trophies legible at phone scale. Keep the borrowed room and the W07 loft as distinct milestones. Audit which decisions belong directly on the scene, and keep optional details within reach. Exercise keyboard, enlarged text and compact touch layouts. |
| First session | Start with a fresh save. Run work, drills, recovery, a gear decision, a competitive match and a next goal. Count visible UI interactions separately from starts, and measure wall time separately from accelerated browser time. |
| Handoff | Record tested heads, comparable screenshots, browser and technical CI, save round-trips and unresolved human acceptance. Update ART-01/ART-02 and PLAY-01/PLAY-02/PLAY-03 with evidence. |

## First checkpoint evidence

The production build was opened in the browser. Four UI actions took a fresh Neighborhood Runner through Begin Career, Technique, Explore court and Play league fixture. A fifth action, See result, opened the league receipt. Inspected the training background and live court directly. This route covered one training start and one competitive set and represents a short smoke check.

The existing local headless Chromium was blocked by the host at launch. The browser CI workflow covers the responsive screenshots and existing save/playback checks. Local validation used the lockfile and Bun 1.4.5 for setup. Typecheck, lint, production build and balance sim passed. Vitest reported 108/108 with a 15-second timeout. Two of the W12 career audit tests run combined simulations, and the grouping check exceeded the default 5 seconds on this host before the rerun.

The first art pass is an in-engine checkpoint. Human playtesting, full matched screenshots, the longer session and independent visual acceptance are pending.


## W13 completion checklist

- [x] W12 baseline images and first unmodified save captured by PR #23 browser program.
- [x] Municipal court second art pass with amber masonry lighting, equipment, pane reflections, and shared activity framing.
- [x] Windup, contact and recovery poses, staggered doubles positioning, and incoming glass trajectory gated by the next recorded stroke. Shots without recorded hand information retain a generic swing where appropriate.
- [x] Athlete idle and recovery breathing, room movement, training cycle, kit cues, and co-player animation in named partner activities.
- [x] Open racket and delivery from accessible room markers; move the primary action in front of auxiliary Home content.
- [x] Replace the W11 venue placeholders with coordinated Coastal Academy and Champions Arena artwork and original mentor portraits. Use the recorded competition tier during league or cup playback.
- [x] Bring blocked-match preparation into the fixture card and put focus on score or results as the match view changes.
- [x] Refresh the physical furniture and gear accents across existing housing stages and highlight earned displays.
- [x] Inspected equivalent 393 px Home, court, housing and tour venue states. The original W12 court has denser scenery. W13 is clearer in motion and both later venues have their own backgrounds. Mobile smoke runs cover 320/375/393/430 CSS px.
- [x] Independent review caught a pro-shop shift displaying court swings. Added a grip bench vignette, work poses and a map presence marker for the actual shop.
- [x] Ran the fresh-save real-time session at 0e91477. It took 16:09 with 72 interface interactions, four starts, 74 seconds of scheduled engine activities and zero accelerated time. The athlete finished three league fixtures and five practice sets, equipped Brisa and selected the doubles project. No browser errors.
- [x] The session exposed the 2x to 4x to 1x speed detour and a setup toggle targeting a panel below the fold. Speed now uses one selection and setup opens as a focused sheet. The same fresh session is repeated on the updated head.
- [x] Verified the checksummed W12 save, reduced motion and settlement via the browser suite. The W12 and W13 UI comparison also caught inherited scroll offset on entering playback. The new view starts at the score, jumps to results on demand, and restores the score and focus when a replay is restarted.
- [ ] Review main experience art cohesion, update Atlas mapping, and consolidate final evidence.

The pre-match plan is an existing causal tactic choice. Present that choice before settlement. Preserve post-set review as read-only and preserve automatic playback.


## Acceptance evidence and Atlas

| Goal | W13 evidence |
| --- | --- |
| ART-01 | Three venues use the same court projection, warm-lit materials and the W08 athlete grid. Cargo, kit, wall panels, figures and result cues use existing game state. Town, cafe, gym and the loft retain their raster art. |
| ART-02 | Local original PNG sources in the two art builders. Mentor portraits and 26 athlete poses share the atlas. The three theatres have full-court and activity crops. |
| PLAY-01 | Fresh production browser session exercises a shift, wall training, compare/order/equip, recovery, three league fixtures, a personal project and partner drills. |
| PLAY-02 | Existing 320/375/393/430 smoke checks plus explicit 44 px room pins, keyboard, 125% text, reduced motion and axe scans. |
| PLAY-03 | Unmodified checksummed W12 save loaded in W13 from a separate browser context. Match history, replay output, equipped kit and balance form the migration assertions. |

The [initial full-session artifacts](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47453163754/artifacts/15904342574) include the actual click timestamps and snapshots. The long session and compatibility workflows upload JSON records and gameplay frames alongside the normal browser evidence. A human or physical-device review is separate. Legacy logs without per-stroke data use their original point summaries. Stored records carry court zone and shot family. Handedness and exact tracking coordinates are unavailable. Tactical choices apply through the existing pre-match plan; scoring is settled by the same simulation. Visual interpolation does not create an additional odds or reward path.
