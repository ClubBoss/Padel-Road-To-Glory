# T06.03 - Sporting Spectacle / Formative VFX comparison

Disposition: FORMATIVE COMPARISON COMPLETE, H leading hypothesis / TEST. Premium Motion Acceptance still NOT MET; final Art Direction and spectacle lock OPEN. No measured human preference, fatigue, retention, LTV or commercial uplift.

Immutable direct parent: PR63 6a569a8cc0203ca61145772da4f7f682a0f27dd5 (3 applicable hosted PASS / 5 SKIP). PR62 e47b7320ed54f182d7bbdb084e54309001afed7d and PR64 d684e0482c9d8c4de00d3374e7c9ce1fd54bcf2d preserved, both prior hosted green per Atlas. No changes to models, rigs, animations, camera, simulation, equipment stats, economy, talents, reward logic or save schema; separate presentation route and save namespace. No paid resources, Atlas writes, merge or new tasks.

## How to review
- comparison/ABCD-normal.mp4: A/B/C/D, three consecutive ordinary points, 23 recorded strokes, 1x.
- comparison/ABCD-recovery-winner.mp4: actual returned smash, scramble glass recovery, winning smash, 1x.
- comparison/ABCD-talent.mp4: real pair-level talent applied to a failed volley, 1x.
- comparison/CH-normal-long.mp4: strongest individual C vs selective hybrid H, six consecutive points, 40 recorded strokes, 1x.
- comparison/CH-recovery-winner.mp4 and comparison/CH-talent.mp4: same highlight/talent traces.
- comparison/overview-ABCDH.jpg: actual court crops at representative phases. Full-viewport side-by-side images (ABCD-*.jpg, CH-*.jpg) preserve scoreboard and UI. Raw browser screenshots and per-mode MP4s in runtime/.
- summary.json and source/event-register.json: matched trace, observation counts, performance, exact winners and recorded transitions.
- All clips recorded from actual PR63-derived runtime, independently at the same playback speed and normalized trajectory. Side-by-side MP4s aligned to capture starts, not frame-exact. Still selection by nearest sampled phase and CDP timestamp; maximum wall-time association offset 16.42ms across non-reduced sessions. Not an exact pixel-difference experiment.

## Effect contract
Route /delta/?sportfirst=bplus-sport-formative-vfx&vfx=A (B,C,D,H supported); isolated save key padel_road_to_glory_experiment_bplus_formative_vfx_v1, same namespace across modes, independent contexts during comparison. EN/RU language link retains mode.
PR63 baseline: essential path guide, lime ball/core/outline, ground shadow, glass-location indicator, actor/receiver markers, labels and score kept. PR63 optional legacy trail, impact/bounce/glass pulses remain disabled. All variants use same PR63 presentation clock and silent motion-pilot audio setting. No new camera/audio effects.
- A: no optional VFX.
- B: short trail, modest contact ring, 3-5 sparks, no aura.
- C: modest ordinary feedback; glowing hot smash trail, cool deep-lob/recovery trail, selective floor aura and stronger contact ring on actual special events, 8 sparks.
- D: intentionally exaggerated long thick trail, larger contact rings, 10-14 sparks, floor aura on nearly every ordinary/special shot. No full-screen flashes or shake.
- H: A serve/return; B routine volley/lob/glass etc; C actual smash, scramble recovery, excellent successful deep lob and recorded talent. Same peak C profile. This was selected after initial ABCD observation, not assumed in advance.
Effects only sample existing trajectory behind the true ball; ball core rendered over VFX. Auras are decorative floor effects, not resources, stat boosts, criticals or success claims. Pair-level talent requires a matching recorded action, actor pair and positive bonus; C/D/H show neutral PAIR TECHNIQUE banner and contact feedback, no personal aura. Recorded perk_net_poach failed volley is still failed; no guaranteed winner. B/A no optional talent banner.
Reduced motion disables all new VFX for all modes; D/H tested live 320px. H also tested 4x. Essential tracking remains.

## Exact existing traces
Reused two of six prior native fixtures, no regeneration. Fresh balanced full events SHA256 476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919. Points 1-3, point 34, long points 1-6 (zero-based). Fresh local raster court. Earned patient_defense SHA256 fb3543583c19b37db60093f973b409a0249772dc33c7a226841c310c76aecf22, point 14 stroke 4 pair-level perk_net_poach (bonus .02522601499999999, failed), regional procedural court. All modes use identical court/gear/cast within each fixture. Different venues between fresh and earned fixtures intentionally preserved. Native same-plan lock used only for post-changeover examples; exact choices retained; draft and PR63 save key verified unchanged after playback.
Primary 5 points / 38 strokes per mode. 23 normal actions (ordinary, three successful deep lob, two glass, returned smash); point 34 has two smashes (one returned by scramble glass, one winning), point 14 contains failed pair-level technique. No fake talent, no fake winner, no fake progression or attributes. Decisive set point not included in this bounded five-point corpus.

## Observed quantitative evidence
20 sequential local browser sessions, 15,509 sampled states; same event coverage hash by case across A/B/C/D/H; matched 40-action long comparison C/H. No page errors or horizontal overflow. True ball position checked against original trajectory; max error 0.03049 logical px, <0.15 bound. Four athletes present and ball rendered on top of optional effects, not proof of perceptual readability.
Primary sample-weighted effect/burst/aura presence, maximum visible VFX elements, maximum session P95:
A 0/0/0%, 0, 18ms
B 74.85/15.69/0%, 7, 17ms
C 77.55/19.97/8.48%, 15, 18ms
D 86.45/37.38/48.00%, 21, 17ms
H 57.22/13.02/3.61%, 15, 17ms.
Long C/H: 40 strokes, 37.44/37.50 seconds sampled playback incl holds; optional effects 76.51/53.36%, bursts 19.05/11.36%, auras 4.31/.75%, both max 15 and P95 17ms. Difference 23.14 percentage points of sampled states, not measured fatigue or LTV. D/H 320px reduced motion 0 visible optional VFX; H 4x same trace coverage. Physical mobile hardware not tested.
Initial harness had incorrect still-selection time origin for A and a local-only backdrop assertion on earned regional fixture. Corrected wall-clock mapping, repeated A captures and completed B talent with correct court selector. B primary result-BCD.json contains only B normal/recovery rows (requested run stopped at regional assertion); result-B.json completes B talent. Final CDA and H/long/reduced result files consolidate all 20 completed sessions. No change to sporting runtime for harness fixes.

## Formative qualitative judgment
A: cleanest, strongest fallback/accessible baseline, lacks expressive distinction of mastery. B: high sporting credibility and restrained contact, but ordinary activity frequently produces effects and smash difference can be visually subtle. C: strongest standalone candidate, warm/cool techniques visually distinct and ball mostly easy to follow; larger rings and trail sometimes compete with racket/body and frequent deep-lob aura may dilute significance. D: visually most dramatic but broad repeated auras/rings and thick luminous trails visibly overlap athletes/labels, flatten impact hierarchy, plausibly fatigue; not suitable default, upper-bound retained. H: quiet openings create contrast, ordinary exchanges readable, same C peak on meaningful actions, less visual competition and lower effect recurrence. Expert judgment only; no human preference or long-session fatigue measure. Potential athlete attachment/progression desirability from recognizable real sporting events remains a hypothesis; no measured effect on retention/LTV.
Implementation: single optional SVG layer, bounded primitives, no external assets/dependencies. Compatible with future animation if contact points, phases and depth/occlusion preserved. Present effect style has geometric/vector appearance; future art may require original pixel VFX textures, physically meaningful racket/foot contacts, cast coherence, cap/gear and depth ordering. All variants use unfinished PR63 animation; high VFX may conceal flaws. Actual human preference, physical device perf, long repeated sets, audio/camera comparison and premium-motion matched replay remain OPEN.
Decision KEEP A accessibility fallback, TEST H primary candidate, KEEP C strongest alternative, KEEP B low-intensity alternative, REJECT D as default (retain as upper-bound). No final Art Direction or production adoption.
