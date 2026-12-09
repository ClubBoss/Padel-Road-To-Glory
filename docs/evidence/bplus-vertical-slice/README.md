# T06.03 - Integrated visual and UX vertical slice

Control: PR65 6876c89d2414a2a4f06637a967dfb2d12bf1508e. Separate detached control build used for matched EN Home/Match/Result. Candidate route /delta/?sportfirst=bplus-sport-vertical-slice; separate save key. Warm Dark, H spectacle, Home/Play/Athlete/Career, Shop access, state-bound stats and rewards; existing home/world, athlete and court art retained. No engine, economy, schema, reward, talent-rule, or Atlas changes. No production merge.

## Evidence
- pr65-versus-challenger.jpg: matched opening seed and settlement, actual runtime screens (not pixel/phase-identical for the live match).
- first-session-progression.jpg: actual earned equip, Power purchase and next match.
- loss-and-accessibility.jpg: real contested loss and RU 320px/150% layout.
- browser/slice-equip-en.mp4: actual browser capture; includes live play then See result, not a full unskipped 48-point recording. CDP video without audio; harness interaction pauses, not human session timing.
- browser/result.json: 7 scenarios, 50 screenshots, 47 scripted click actions, no page errors or horizontal overflow; per-run actions and state projections. EN 393px normal motion and RU 320px enlarged text + reduced motion.
- scale/scale-probe.json and scale screenshots: same far-side smash frame (point 3, stroke 5, phase .4015 after contact), four actors scaled 1.18 at their feet for a browser-only comparison, ball unchanged. No new animation contact registration. The geometric offset is not a measured contact error; no proof that +18% is safe, so existing registered scale remains.

## Deterministic settlement
Seed 1796800400000 balanced trace SHA256 476fef4efb3cb8f2f03f518e321f8b758294109edfa2f77db292530470f44919: 5-3, 48 points, +$20, +24 XP, +3 PP, first-win earned case 1:shorts:common, 1 qualifying win. Native oracle and browser projections equal; XP20->44. Equip shorts, Power4->5 costs30 XP, remaining14, next draft seq2 with new loadout. Keep-current leaves XP44 and starter loadout, no lost ownership. Direct continuation without selecting equip/keep or upgrading: 3 clicks (start, See result, next set). Replay same settled set produces identical state, already-earned marker. Reload after growth and namespace isolation verified. Loss seed 1796800400005, 4-5 tiebreak6-8, 64 points, +$6/+12 XP, no first-win award, continue without mandatory preparation. Existing free targeted practice is exposed, not separately activated in this run. Archive/gear/talent/partner/shop/career routes visited; no new talent unlock or duplicate item event asserted.

## Validation and remaining boundaries
Local typecheck/lint/build passed; 342/342 tests (83 files), balance:sim PASS. Hosted workflow extended for candidate; exact status must be checked on PR head. Browser harness default executes 7 cases; optional scale case SLICE_CASES=slice-scale-en. SLICE_CONTROL_DIST points to independent PR65 build for exact baseline. 
Functional slice only. Existing crude home/athlete/gear art and result visual do not reach premium mockup quality. No new master asset or artist acceptance. Talent preview not expanded; original prerequisite and canonical actions retained. Match control access retained; not an exhaustive real-device/touch, screen-reader or all phase/contact stress test. No human engagement/retention/LTV claim. Next: owner/Manager review of actual runtime, then one original artist-quality master asset + targeted visual/UX polish and repeat bounded acceptance; no scope expansion without GO.
