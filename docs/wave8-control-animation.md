# Wave VIII: Integrated Control, Animation & Equipment Experience

Authority: Atlas §47.203, T06.03, H46.
Stacked on PR96 `f76502ab20ad201b51f48f821b3f52485789191f` (`experiment/wave-vii-premium-visuals`), preserving PR95 (`155de685b88773c64d9938b40724ae121c05272a`) and PR94 (`b2f3f215d291000d6b96cc819c9ce81953ef73ca`) untouched.

Playable opt-in route (default-off):
`/?liveCareer=1&physical=1|2&execution=power-v1&visual=premium-v1`

## What changes

### Phase A — Animation & Movement Polish
- **Facing stability & idle-to-run alignment** (`locomotion.ts`): aligns sprite lateral facing immediately when entering a sprint from planted stance (eliminating backwards moonwalking during the 30-tick reversal dwell), while preserving reversal hysteresis during active running.
- **Planted/moving hysteresis & natural lean** (`locomotion.ts`, `PadelMatchRenderer.ts`): adds planted/moving speed hysteresis (`0.55` enter / `0.25` exit) to prevent low-speed preparation flicker, clamps travel lean to `±0.045 rad`, clamps `strokeReach` body lean to `0.10 rad` (down from `0.22 rad`) under `premium-v1`, and smooths lean transitions (`0.025 rad/tick`) so athletes stay grounded instead of tipping unnaturally.
- **Racket grip continuity** (`PadelMatchRenderer.ts`): smooths racket orientation slew across preparation → swing → follow-through → ready transitions (`racketAngleMemory`) outside active strike registration while keeping contact registration locked.

### Phase B — Intuitive Aiming Experience
- **Deterministic aiming preview** (`contract.ts`, `practiceFrame.ts`, `PadelMatchRenderer.ts`): during manual right-stick aiming under `premium-v1`, renders:
  1. **Intended landing target zone**: crisp inner crosshair ellipse + softer dashed outer dispersion halo (honestly conveying intended area without guaranteeing execution accuracy).
  2. **Predicted parabolic shot trajectory**: spaced 3D dotted arc from Alex's strike position to the intended target with gesture-shaped apex (`finesse` lob high arc vs `pressure` drive low arc vs `placed` medium arc), visually distinct from the solid tapered actual ball flight trail and expanding warm-ivory floor bounce ripple.
  3. Disappears immediately upon contact and remains static & readable under `prefers-reduced-motion: reduce`.

### Phase C & D — Real Equipment Continuity & Integrated Disposable Career Entry
- **End-to-end equipment identity** (`DisposableCareer.tsx`, `LivePractice.tsx`, `disposableCareer.css`): exposes active equipped visual kit identity cleanly from Athlete Preview → Equipment Selection (`Equipped` / `Надето` state) → Prepared Loadout → Live Match (`data-equipment`) → Settlement & Reload, without modifying economy or creating a second settlement authority.
- **Cohesive career flow** (`disposableCareer.css`): styles the disposable career stat ribbon, post-set result banner, and Club Locker & Training panel under `visual=premium-v1` while keeping default no-flag and `visual=feedback-v1` routes unchanged.

## Rollback
- Revert to PR96 (`f76502ab20ad201b51f48f821b3f52485789191f`), PR95 (`155de685b88773c64d9938b40724ae121c05272a`), or PR94 (`b2f3f215d291000d6b96cc819c9ce81953ef73ca`).
