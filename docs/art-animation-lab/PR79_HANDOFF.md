# PR80 → PR79 practical handoff (presentation only) — corrected

**Correction (supersedes the earlier version of this note).** My first handoff claimed 6 of 13 grip sockets were "off the fist" and recommended adopting a corrected table. That overstated the runtime effect, and the first table was generated from a stale detector run that also counted 4 spurious detections (10 "mismatch" rows instead of 6). Reconciled below against the **actual runtime anchors** of PR79 (`spriteAtlas.extractChromaKeyedSprite` snaps each registered `handX/handY` to the nearest skin pixel within `max(12, 0.34 × cropW)` px; values read from the loaded sprite pack of `origin/claude/project-thread-6awhnt` at `14f591f`, read-only copy, branch untouched).

## Reconciled result (13 cells)
| Category | Count | Cells |
|---|---|---|
| **A. Registered point lies off the fist, but the runtime snap lands on the fist** (runtime within 0.1–2.3 % of height of the detected fist) | 6 | fhExtend, lowServe, fhVolleyImpact, backswingCoil, lowDriveRight, glassScoopUp |
| **B. Within tolerance** | 3 | readyRear, overheadReach, impactRight |
| **C. Unverified** — racket hand hidden, detector output rejected as spurious; runtime points look plausible but are not measured | 4 | fhFollowWrap, bhImpactLeft, compactRecover, glassWatchCoil |
| **Confirmed off the fist at runtime** | **0** | — |

Earlier text said "3 unverified"; the correct number is **4**. Visual evidence: `docs/art-animation-lab/audit/grip_sockets_registered_detected_runtime.jpg` (red = registered, green = detected fist, blue = actual PR79 runtime point).

**Recommendation: do not adopt a socket table.** PR79's skin snap already resolves the grip onto the fist for every measurable cell; changing registered values would change runtime anchors by ≈0. Optional hardening only: the snap depends on a skin-colour classifier and a search radius, so a future sheet whose registered point is > 0.34 × cropW from the fist, or whose fist is not skin-coloured, will not self-correct. Use `tools/art-pipeline/register_hand.py` + `dump_runtime_sockets.cjs` to re-check any new sheet.

| Cell | Cat. | registered x, y | registered vs fist (% height) | detected fist x, y | **runtime actual** x, y | runtime vs detected (% height) |
|---|---|---|---|---|---|---|
| `ALEX_FS_CELLS.fhExtend` | A | 0.95, 0.29 | 7.5 | 0.959, 0.216 | 0.961, 0.219 | 0.4 |
| `ALEX_FS_CELLS.lowServe` | A | 0.91, 0.61 | 6.4 | 0.988, 0.562 | 0.967, 0.572 | 2.3 |
| `ALEX_FS_CELLS.fhVolleyImpact` | A | 0.95, 0.3 | 12.5 | 0.94, 0.175 | 0.941, 0.176 | 0.1 |
| `ALEX_FS_CELLS.backswingCoil` | A | 0.95, 0.36 | 12.9 | 0.942, 0.231 | 0.941, 0.232 | 0.1 |
| `ALEX_BG_REAR_CELLS.lowDriveRight` | A | 0.94, 0.38 | 10.1 | 0.932, 0.279 | 0.93, 0.279 | 0.2 |
| `ALEX_BG_REAR_CELLS.glassScoopUp` | A | 0.92, 0.12 | 6.6 | 0.882, 0.057 | 0.883, 0.056 | 0.1 |
| `ALEX_FS_CELLS.readyRear` | B | 0.85, 0.49 | 4.0 | 0.871, 0.528 | 0.811, 0.478 | 7.8 |
| `ALEX_FS_CELLS.overheadReach` | B | 0.95, 0.08 | 3.2 | 0.91, 0.062 | 0.944, 0.077 | 3.7 |
| `ALEX_BG_REAR_CELLS.impactRight` | B | 0.95, 0.26 | 3.6 | 0.925, 0.23 | 0.948, 0.261 | 3.9 |
| `ALEX_FS_CELLS.fhFollowWrap` | C | 0.26, 0.19 | — | — | 0.262, 0.19 | — |
| `ALEX_FS_CELLS.bhImpactLeft` | C | 0.24, 0.25 | — | — | 0.286, 0.207 | — |
| `ALEX_FS_CELLS.compactRecover` | C | 0.85, 0.42 | — | — | 0.89, 0.347 | — |
| `ALEX_BG_REAR_CELLS.glassWatchCoil` | C | 0.78, 0.46 | — | — | 0.765, 0.279 | — |

Caveats: the detector is a colour heuristic (±3–4 % of height); readyRear shows 7.8 % between runtime and detector with the runtime point sitting on the wrist/fist junction (visually acceptable). Category C runtime points were judged plausible by eye only. Actual racket-ball contact at runtime still depends on sweet-spot offsets, which were not audited. The PR80 lab renders sockets **without** the runtime snap, so its "registry vs audited" footage exaggerates the difference; ignore it as evidence of a runtime defect.

## 2. Authored smash key sequence (unchanged)
`compactRecover → bg.glassScoopUp (airborne) → fs.overheadReach (contact) → fhExtend → fhFollowWrap`, same as `buildAlexActionBank().smash`. Possible improvement: hold `overheadReach` through the contact window (progress ≈ 0.46–0.58) and lift the airborne frames ≈ 12 px / 7 px with the shadow on the ground.

## 3. Contract (unchanged)
- Engine owns ball, contact, outcome, scoring, settlement; art never feeds back. PR79 keeps its `PointClosure` and cue tiers; PR80 `closure.ts`/`spectacle.ts` are reference only. Reduced motion: no hit-stop, slow-down, push, flash or particles.
- Missing authored frames (overhead load/follow/land, rear backhand, serve) are specified in `reference-pack/missing_frames_spec.json`; until they exist PR79 should label approximate frames as such.
