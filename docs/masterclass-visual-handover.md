# Masterclass V5 — Worker A handover

## Scope and evidence
- Exact shared baseline: e141ffccd8d7fe5bf3c68fde0a89845206e72889.
- Candidate source checkpoint: 59a717263f9d848d2d6ab31f81117e252eb395ef. This documentation follows that checkpoint.
- Independent branch: experiment/masterclass-visual. Draft PR: https://github.com/ClubBoss/Padel-Road-To-Glory/pull/28 targeting experiment/w19-delta. No merge or production changes.
- Baseline actual browser artifact: https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47570627756 (artifact 15953547583). Eight actual screens inspected: home, court, live match, result, workshop, training, veteran home and veteran match.
- Baseline observations: attractive existing environmental plates but compact scenes, UI-dominant layout, small athletes/rackets, limited location differentiation and generic result cards. Advanced home and coastal venue already provide useful progression cues.
- Audit was completed after initial implementation because the local execution environment was unavailable. No new matched runtime screenshots obtained. The brief's separate reference contact sheet was not available; the exact baseline browser artifact was used instead.

## A1 — art bible: Warm Circuit
Conceptual options (not rendered alternatives): warm tactile sports club (chosen for compatibility with existing assets and career identity); neon arcade (strong contrast but generic and incompatible with existing warm interiors); realistic painterly (high production and style-matching cost).
- Original code-authored pixel-inspired SVG; retain existing compatible plates and furniture.
- Ink #18252e, warm sand #e4bb7a, court teal #34747a/#327a8a, milestone gold #e1b66e, terracotta accents; existing lime ball #E5FF2E remains visually distinct.
- Court coordinate system 300x330, environment nominal 320x180, athlete 48x52. Keep four athletes legible; feet and racket poses relate to existing anchors.
- Venue identity: modest municipal indoor hall, open-air regional coastal club, larger illuminated arena. Depth via rails, glass, lines, shadows, crowd and surroundings.
- Hero identity persists across three kit stages; 11 character profiles; no copied reference characters. Elena's story portrait uses the same character design.
- Typography: existing app font; restrained borders, scene-led composition, existing interaction sizes. Meaningful colors: neutral/routine, gold milestone, subdued setback.
- Motion follows existing recorded trace; no new simulation or outcome rules. Step-based environment animation with reduced-motion CSS and explicit reduced-motion feedback support.
- Visual quality, pixel density and mobile readability must still be tested with actual captures and users.

## Wave disposition
| Wave | Source status | Remaining acceptance |
|---|---|---|
| A1 | Baseline audit and art bible; three conceptual options | No rendered competing directions; initial edits preceded full audit |
| A2 | New athlete renderer connected to Delta court, location and Elena story | Verify poses/identities live; other roster portraits remain legacy |
| A3 | Original tier-specific venue art, taller location scene, contextual props, housing/workshop details | Actual mobile screenshots and coherence check |
| A4 | Delta-only court and athlete presentation, differentiated traces and reduced motion | Real match/trajectory/ball and pause/replay validation |
| A5 | Live scene and story styling; resource strip and goal ribbon supplied | Manager integration into DeltaView; preview not production-routed |
| A6 | Live Elena staging, chapter indicator and dialogue presentation | Verify all available chapters in EN/RU |
| A7 | Live match receipt and win/loss tone; reusable feedback component | Other earned events require Manager integration; existing sound unchanged |
| A8 | SSR contract tests added; technical checks passed at earlier checkpoint | Final-head checks, matched browser screenshots and human review open |

## File-level ownership and contracts
- src/experimental/w19/visual/MasterclassCourt.tsx: three venue backgrounds, inline original art.
- src/experimental/w19/visual/MasterclassAthlete.tsx: eleven identities, three hero kit stages, pose art; no external images.
- src/ui/components/RallyCourt.tsx: Delta-only gate via existing deltaPresentation. Existing venue PNG retained underneath for compatibility. Canonical branch, spot/rallyFlight/sampleRallyBall/strokeDurationMs, trace and result rules unchanged.
- src/experimental/w19/DeltaLocation.tsx: athlete and environmental props, scene presentation. Existing furniture and location assets retained.
- src/experimental/w19/DeltaStory.tsx: original Elena portrait and chapter/dialogue presentation; existing text, gating, skip and journal unchanged.
- src/index.css: scoped Masterclass classes and reduced-motion rules.
- src/experimental/w19/visual/MasterclassRewardFeedback.tsx and src/ui/components/PracticeMatchView.tsx: pure feedback component and Delta receipt integration. Existing receipt values and sound/mute logic unchanged.
- src/experimental/w19/visual/MasterclassHud.tsx: resource strip and goal ribbon, not yet connected to DeltaView.
- src/experimental/w19/visual/MasterclassVisualPreview.tsx: isolated exported sample-fixture preview, not a route or actual career.
- src/experimental/w19/visual/masterclassVisual.test.tsx: seven SSR contract tests; no browser evidence.
- public/assets/MANIFEST.json: four appended records documenting original code-authored visual assets; existing exclusions retained. No new third-party image or sound license. Commercial clearance not claimed.

Worker B files (DeltaView, engine, storage, rivals, benchmark and w19Delta.test), shared routing/build/workflows/smoke scripts and live Atlas are untouched. Changes are separate GitHub commits; no merge.

### Manager integration patch (review against latest Worker B source)
1. Import { MasterclassResourceStrip, MasterclassGoalRibbon } from './visual/MasterclassHud' in DeltaView.tsx.
2. For playerEntry only, replace the existing two-column cash/XP header with:
   <MasterclassResourceStrip cashLabel={t('Cash','Деньги')} cash={money(cash)} xpLabel={t('XP','Опыт')} xp={state.xp}/>
   Retain original lab/default presentation, data-testid delta-cash, and all state logic.
3. Replace the existing delta-next-goal paragraph (displayedGoal) with:
   <MasterclassGoalRibbon label={t('Current goal','Текущая цель')}>{displayedGoal}</MasterclassGoalRibbon>
   Keep existing primary CTA; do not duplicate goal or action.
4. MasterclassRewardFeedback contract: tone='routine'|'milestone'|'setback', children: ReactNode, testId?: string, reducedMotion?: boolean. Wrap only actual persisted success/receipt content for earned training, purchases, home upgrades and return rewards; preserve amounts, status announcements, sound/mute and existing actions. No simulated reward creation.
5. The isolated MasterclassVisualPreview export uses sample fixtures only. Mount in a development harness if necessary; do not expose a debug route to users.

### Validation handoff
Run bun install --frozen-lockfile and bun run dev; launch /delta (or /delta?lang=ru). Standard CI at 813c288eae3462521c7f59e6ca731c828aae6311: https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47574229182 — typecheck, lint, unit tests, balance/progression, build and distribution asset/notice steps succeeded. This is an earlier checkpoint, not final-head certification.
Delta evidence workflow https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47574229154 skipped both jobs because .github/workflows/w19-delta.yml restricts github.head_ref to experiment/w19-delta. Manager can enable candidate evidence by replacing the two job conditions with:
  if: github.head_ref == 'experiment/w19-delta' || (github.head_ref == 'experiment/masterclass-visual' && github.base_ref == 'experiment/w19-delta')
Or execute the existing smoke on a Manager-owned integration branch. Do not weaken checks. Existing image path assertions remain valid; additionally assert [data-testid="masterclass-court-backdrop"][data-masterclass-tier=...] and exactly four data-actor elements, one data-player=true. Multiple athlete frame nodes may occur during active animation. Capture the same baseline game states and viewport widths 320/375/393/430 plus desktop, larger text, reduced motion, both locales; check ball/actor contrast, timing, pause/replay and sound toggle. Compare actual screenshots, not mockups. Keep human art/commercial acceptance separate. No local browser launch or final visual claim.

## Exact Atlas patch for Manager (proposal, not applied)
Reference for all entries: PR #28 https://github.com/ClubBoss/Padel-Road-To-Glory/pull/28. Append evidence; do not replace historical values or formulas. All four Tasks.D remain FALSE, OPEN. All full-goal and automatic status fields remain unchanged.

### Tasks.E — append per ID
- T03.01: Worker A original scene, character and story presentation connected; HUD integration pending, final mobile captures and comprehension unverified. PR #28.
- T07.02: Worker A original three-tier court, shared athlete identity, housing/workshop props and scoped visuals implemented; matched runtime screenshots and player readability remain unverified. PR #28.
- T07.03: Delta match receipts connected to routine/milestone/setback feedback contract; other earned events and HUD require Manager integration; sound unchanged; pleasure/navigation unverified. PR #28.
- T05.03: Original asset provenance appended; earlier standard CI checkpoint passed technical steps; final-head Delta browser, privacy/rights and real-device evidence pending. No closed-release approval. PR #28.

### Hypotheses.I — append per ID
- H06: ITERATE — original world/hero presentation and staged locations; emotional attachment unverified. PR #28.
- H14: ITERATE — scene-led layout and HUD contract; live HUD integration and reduced management perception unverified. PR #28.
- H19: ITERATE — modest starter props and visual housing/kit progression; preference and motivation unverified. PR #28.
- H22: KEEP recorded causal trace; ITERATE presentation cues only. No change to sporting simulation; enjoyment and causal comprehension unverified. PR #28.
- H48: ITERATE/DEFER comparison — resource/goal UI contract only; underlying axes and decision depth unchanged. No comparative evidence. PR #28.
- H55: ITERATE/DEFER comparison — reusable earned-feedback contract; no new equipment micro-investments or economy rule. Retention unverified. PR #28.
- H61: ITERATE — housing visual props, existing tiers and progression unchanged; no new economic unlocks. PR #28.
- H71: ITERATE — original Elena staging and chapter indicator, existing achievement gates and narrative preserved; motivation unverified. PR #28.

### Requirements.G — append per ID (preserve Requirements.E)
- ART-01: Three-tier original Delta court art, four-actor presentation preserved; live readability pending. PR #28.
- ART-02: Shared original character renderer, contextual props and world-led scenes; matched captures/human art review pending. PR #28.
- WORLD-01: Existing locations and functionality retained, original visual props added; runtime verification pending. PR #28.
- NPC-02: Original Elena portrait and eleven athlete identity profiles; roster consistency and player attachment unverified. PR #28.
- CAREER-02: Existing hero kit stages and housing tiers visually differentiated; no career mechanic changes. PR #28.
- CAREER-03: Existing achievement-linked narrative presentation enriched without gating or text changes; motivation unverified. PR #28.
- UX-01: Scene presentation improved in source; resource/goal contract awaits integration; novice next action unverified. PR #28.
- UX-02: Scoped mobile-oriented presentation and reduced-motion support; actual viewport and device checks pending. PR #28.
- MATCH-01: Delta-only court/actor presentation; recorded trace/outcomes unchanged in source; live enjoyment pending. PR #28.
- MATCH-04: Delta receipt feedback renders actual existing cash/XP details; no new award; usefulness unverified. PR #28.
- GEAR-01: Existing visible gear/kit presentation and reusable feedback contract; purchase flow not changed; verification pending. PR #28.
- BASE-04: Four provenance entries appended; original authored inline SVG, existing exclusions retained; inherited asset rights and commercial clearance remain open. PR #28.
- QA-01: SSR contracts and prior checkpoint CI steps passed; final SHA and Delta actual screenshots still need verification. PR #28.
Other linked requirements: no new evidence or status mutation.

## Known limitations and decisions
Local repository clone unavailable (sandbox DNS); connected desktop offline; Work handoff declined. Implemented via isolated GitHub branch rather than local worktree. Chose deterministic SVG over generated raster art for reproducibility, compatibility and provenance; artistic superiority not yet demonstrated. Original court image underneath new art preserves existing smoke and legacy fallback but adds a layer. No visual polish/retention delta is measured. No user acceptance, rights clearance, privacy review, production release, merge or Atlas write claimed. Final candidate validation is required before integration.
