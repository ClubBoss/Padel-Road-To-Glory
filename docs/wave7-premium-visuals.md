# Wave VII: Premium Match Identity & Visual RPG Connection

Authority: Atlas §47.202, §47.153, T06.03, H46.
Stacked on PR95 Phase A closure `155de685b88773c64d9938b40724ae121c05272a` (`experiment/wave-vib-visual-feedback`, itself stacked on PR94 `b2f3f215d291000d6b96cc819c9ce81953ef73ca`).

Playable challenger route (default-off):
`/?liveCareer=1&physical=1|2&execution=power-v1&visual=premium-v1`

Default (no `visual` param) retains PR94 presentation; `visual=feedback-v1` retains Phase A Wave VI.B presentation. Physics, AI, scoring, rewards, settlement, replay, and 1x/2x/3x pacing are unchanged.

## What changes

### Phase B — Premium Match Identity (`visual=premium-v1`)
- **Court atmosphere & materials** (`PadelMatchRenderer.ts`): adds warm overhead club tungsten lighting cone, subtle central turf specular sheen, soft architectural perimeter vignette, taut net posts and brighter top tape, and near-glass top edge highlight.
- **Athlete silhouettes & team distinction** (`PadelMatchRenderer.ts`): layered ambient occlusion + crisp directional ground contact shadows, gold-accented Alex hero ring (mint-teal double halo under manual takeover), subtle cool-teal partner ground arc, subtle coral opponent ground arc, and team-coded nameplate borders (gold Alex, teal Mateo, coral opponents).
- **Ball, racket & impact readability** (`PadelMatchRenderer.ts`): subtle luminous optic-yellow outer halo on the ball for net/brick contrast, plus crisp 4-tick directional burst accents on strong/smash impacts (disabled under `prefers-reduced-motion`).
- **HUD framing** (`livePractice.css`): subtle frosted-glass header depth, gold-accented active speed pill and `You` badge, and compact mobile manual-authority indicator (`<= 520px`) so manual takeover never pushes header tools off-screen at 320–393px in EN or RU.

### Phase C — Visual RPG Connection (`DisposableCareer.tsx`, `AthleteEquipmentPreview.tsx`, `disposableCareer.css`)
- Connects real equipped-item state (`archive.equipped` / `draft.archiveLoadout`) via `mapNativeArchiveToEquipmentLoadout` and `buildEquipmentCoverageReport` across athlete presentation, equipment selection, match preparation, and the live match.
- Renders Alex's live sprite + equipped racket on canvas using the exact same `loadPadelSpritePack` / `resolveIdentityActionBank` / `resolveRacketSet` pipeline as the live match, alongside real Power / Agility / Control bars and 6-slot gear chips with honest `"Stats only"` / `"Только статы"` disclosure for unsupported visual slots (shoes, shorts).
- Adds a prepared-set matchup strip (`Alex & Mateo vs <rivals>`) using the locked draft loadout right above `"Play this set live"`.

## Asset Provenance & Limitations
- Reuses 100% existing publishable repository assets (`src/assets/integrated-match/` prebaked Alex kits, authored rackets, sprite sheets, and indoor court backdrop). No new generated assets, no private references uploaded, no mock gear or economy changes.
- Visual equipment modularity remains honestly bounded to the 4 renderer-supported channels (racket, jersey, overgrip, wristband); shoes and shorts are explicitly marked `"Stats only"`.
- Final Alex art selection, mass sprite production, and real-device human playtest remain open owner gates.

## Verification
- `bun run typecheck && bun run lint && bun run test && bun run build`: passed (0 issues, all 119 test files passing).
- Integrated Playwright verification vs PR94 baseline (`b2f3f215d291000d6b96cc819c9ce81953ef73ca`):
  - Default-off parity: no-flag route has `data-visual=null` and 0 premium preview elements.
  - 320/393 px EN & RU layouts (reduced-motion): `overlap: false`, single-line score pill, 0 axe violations, 44px touch targets, 0 errors.
  - 1x/3x Auto clips & seamless 3x -> 1x takeover with `"You have control · 1×"`.
  - Training + prepared set -> full 3x live set (`4–0`, `24 XP`) -> settlement & reload verified with 0 errors.
  - Interleaved 1x & 3x performance (3 trials each): `frameP50 = 16ms`, `frameP95 = 16ms`, `frameMax = 16ms`, 0 long tasks across all 6 `premium-v1` trials (matching PR94 baseline).

## Rollback
- Revert `experiment/wave-vii-premium-visuals` to Phase A closure `155de685b88773c64d9938b40724ae121c05272a` (PR95), or return to PR94 `b2f3f215d291000d6b96cc819c9ce81953ef73ca`.
