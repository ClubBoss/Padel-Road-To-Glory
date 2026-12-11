# PR80 → PR79 practical handoff (presentation only)

Source of truth: `docs/art-animation-lab/MASTERCLASS_II.md` (§2–§6). PR79 already owns point closure (`PointClosure`), cue tiers and reduced motion; **do not import PR80's `closure.ts`/`spectacle.ts` to duplicate them**. Adopt only what is below.

## 1. Corrected grip sockets (drop-in, highest value, lowest risk)
`src/experimental/integratedMatch/spriteAtlas.ts` registers `handX/handY` (normalised to the tight crop of each cell). Audited against the actual fist (wristband + fist detection, `tools/art-pipeline/register_hand.py`), 6 of 13 Alex rear cells are off by 6.5–12.8 % of sprite height. Machine-readable table: `docs/art-animation-lab/alex_rear_grip_sockets_audited.json` (same normalisation). Apply `audited` values where `status = mismatch`; keep registered values for `unverified` (hand hidden) and `ok`.

| Cell | registered x, y | audited x, y | status | Δ % height |
|---|---|---|---|---|
| `ALEX_FS_CELLS.readyRear` | 0.85, 0.49 | 0.871, 0.528 | ok | 4.0 |
| `ALEX_FS_CELLS.fhExtend` | 0.95, 0.29 | 0.959, 0.216 | mismatch | 7.5 |
| `ALEX_FS_CELLS.fhFollowWrap` | 0.26, 0.19 | 0.888, 0.14 | mismatch | 26.3 |
| `ALEX_FS_CELLS.lowServe` | 0.91, 0.61 | 0.988, 0.562 | mismatch | 6.4 |
| `ALEX_FS_CELLS.fhVolleyImpact` | 0.95, 0.3 | 0.94, 0.175 | mismatch | 12.5 |
| `ALEX_FS_CELLS.backswingCoil` | 0.95, 0.36 | 0.942, 0.231 | mismatch | 12.9 |
| `ALEX_FS_CELLS.bhImpactLeft` | 0.24, 0.25 | 0.888, 0.14 | mismatch | 28.9 |
| `ALEX_FS_CELLS.overheadReach` | 0.95, 0.08 | 0.91, 0.062 | ok | 3.2 |
| `ALEX_FS_CELLS.compactRecover` | 0.85, 0.42 | 0.983, 0.261 | mismatch | 17.0 |
| `ALEX_BG_REAR_CELLS.lowDriveRight` | 0.94, 0.38 | 0.932, 0.279 | mismatch | 10.1 |
| `ALEX_BG_REAR_CELLS.impactRight` | 0.95, 0.26 | 0.925, 0.23 | ok | 3.6 |
| `ALEX_BG_REAR_CELLS.glassWatchCoil` | 0.78, 0.46 | 0.735, 0.227 | mismatch | 23.4 |
| `ALEX_BG_REAR_CELLS.glassScoopUp` | 0.92, 0.12 | 0.882, 0.057 | mismatch | 6.6 |

Caveat: PR80 crops with its own alpha threshold (24); spriteAtlas crops with its own tight-bbox code, so verify `handX/handY` visually (overlay: lab `showAnchors`) after applying; expected residual error ≤ 1–2 % of height.

## 2. Authored smash key sequence
`compactRecover → bg.glassScoopUp (airborne) → fs.overheadReach (contact) → fhExtend → fhFollowWrap`, i.e. what `buildAlexActionBank().smash` already lists. Improvement over what PR79 shows: hold `overheadReach` through the contact window (progress ≈ 0.46–0.58), lift the airborne frames ≈ 12 px / 7 px (shadow stays on the ground), and place any contact marker at the **racket head** derived from the (audited) socket, for presentation markers only.

## 3. Not to adopt / contract
- Engine owns ball, contact, outcome, scoring, settlement. Art never feeds back.
- Racket head ≈ 0.78 × racket length along the socket angle is a lab constant; use the atlas sweet-spot offsets in PR79 instead.
- Reduced motion: no hit-stop, slow-down, push, flash or particles.
- Effect budget if PR79 wants one rule: non-decisive contacts ≤2/rally and ≥1.2 s apart; a decisive point may always show one effect; signature emphasis ≤3 per match, ≥20 s apart, match point exempt from the cooldown (`presentationTier` in PR80, reference only).
- Missing authored frames (overhead load/follow/land, rear backhand, serve) are specified in `reference-pack/missing_frames_spec.json` for an external art route; until then PR79 keeps its approximate frames and must label them `approximate`.
