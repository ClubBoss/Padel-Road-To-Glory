# Live practice: Masterclass III (sporting kernel maturity)

Branch `claude/project-thread-6awhnt` (PR 79, draft, base `experiment/dynamic-assisted-control`). Preserved checkpoints: main `d67ece5`, proof `d180e6f`, Game Feel I `49c8f2d`, Masterclass II `5b97b3c`. Changes are confined to `src/experimental/livePractice`, scripts and docs. `balance:sim` output is unchanged, saves are untouched, and Move/Aim, Auto handoff and buffered intent are kept as they were. Consistent with Atlas v2.2: D06 (fair Auto stays the production baseline; this is an isolated practice challenger, H46 TEST-HOLD), D32 (no paid power), BAL-01 (no universally dominant build; see the Control caveat).

## What was wrong and what changed

At `5b97b3c` 94 to 99 percent of automated points ended in `direct_wall`. Cutting that risk alone produced endless rallies (96 percent timeouts at a 3.9 m margin), so the problem was the missing mechanics that decide points. Each mechanic below is switchable in `KERNEL` and ablated in `docs/game-feel/kernel-ablation.txt`.

| Mechanic | Behaviour | Ablation: unreached winners / timeouts / median shots when removed |
| --- | --- | --- |
| Reaction | Receivers commit 22 ticks (0.37 s) after a fresh shot, fewer with Agility | 27% / 19% / 37 |
| Contact cost | Stretch and running add lateral and depth scatter and lengthen recovery | 73% / 22% / 34 (but faults fall to 6%) |
| Risk-aware aim | Auto keeps its aim inside the glass by half its own expected scatter plus a style safety margin | 19% / 0% / 8 (faults 80%) |
| Overhead | High balls from a forward position are smashed flat at open space | 5% / 12% / 20 |
| Open-space attack | Flat fast shot when a corner is 2.2 to 3.6 m (by style) from both rivals | 26% / 1% / 13 |
| Perception | Fresh shots are misjudged and the error fades as the ball nears | 40% / 0% / 12 (see note) |
| Glass difficulty | Recoveries scatter 1.8x more | 38% / 1% / 14 |
| Adaptive depth | Resting depth follows the opponents' depth | 26% / 7% / 19 |

With everything on: timeouts 2%, faults 69%, unreached winners 29%, median 15 shots (p90 39), discovery seeds. Note: without perception there are more winners, not fewer. Misreading mostly causes rushed, stretched contacts that fault, so perception contributes forced errors rather than unreachable balls. Reaction time is the largest single lever (without it 19% of points time out).

No target rally length or winner rate is claimed, because I have no evidence for one. Reaction time (0.37 s) is a judgement within published human choice-reaction ranges that I did not verify against padel sources; treat 22 ticks as tunable.

## Evidence (exact invocations)

All files are in `docs/game-feel/`. Discovery: scenarios reach, glass, coverage, seeds 1 to 100 (kernel) or 1 to 150 (agency). Holdout: scenarios wide, short, high (not in the UI), seeds 1001 to 1100 or 1001 to 1150. The earlier agency output used 450 points per policy because it ran with `N=150` over 3 scenarios, not the 600 implied by the source default; the new script prints its parameters.

```
bun scripts/kernel-benchmark.ts                    > kernel-benchmark-discovery.txt
SET=holdout bun scripts/kernel-benchmark.ts        > kernel-benchmark-holdout.txt
bun scripts/kernel-ablation.ts                     > kernel-ablation.txt
bun scripts/agency-benchmark.ts                    > agency-benchmark-discovery.txt   (450 points/policy)
SET=holdout bun scripts/agency-benchmark.ts        > agency-benchmark-holdout.txt
```

Every report lists all terminal causes, wins, losses and timeouts separately, win rate over all and over decided points, length and shot-count percentiles, glass recovery (attempts, faulted, ball unreached), second-bounce winners, depth and net occupation.

## Tactical styles (mirrored sides, matched seeds, row style reported)

| Pairing | Discovery win/all (win/decided) | Holdout win/all | Timeouts disc. / hold. |
| --- | --- | --- | --- |
| Balanced vs Attacking | 44% (44%) | 37% | 4 / 2 of 600 |
| Balanced vs Defensive | 47% (49%) | 48% | 22 / 7 |
| Attacking vs Defensive | 56% (56%) | 54% | 4 / 1 |
| Mirrors | 49 to 50% | 49 to 50% | 0 to 12 |

Correction: the Masterclass II text misread the Balanced/Attacking row. Balanced is the row style, so Attacking wins 56 percent (discovery) and 63 percent (holdout) of Balanced matchups; the old 77 percent figure came from the error-driven kernel. Attacking holds the net about 28 percent of the time against Defensive and 12 percent in the mirror, and Balanced adapts its depth most (`adapt` 1.0 against 0.35 for the specialists). Differences now show in positioning, lob use (Balanced lobs 1.2 times per point against Attacking) and terminal causes (Attacking decides about half its points with unreached winners). Win rates were not tuned to equal, and the style-versus-style relations are mild and context dependent. Balanced still trails Attacking slightly; I judge that acceptable rather than a defect, but it is a decision for the owner.

## Aim, gestures and agency (scripted policies, not human skill)

Alex varied, others Auto, 450 points per policy, discovery / holdout win rate over all points:

| Alex plays | Discovery | Holdout |
| --- | --- | --- |
| Auto | 46% | 49% |
| Aim only: pressure to open side | 52% | 50% |
| Aim only: finesse to open side | 50% | 53% |
| Aim only: open side at the 0.6 / 1.0 margin | 37% / 38% | 40% / 43% |
| Move only: hold back / take net when rivals pushed back / rush net | 24% / 45% / 45% | 31% / 52% / 50% |
| Move + Aim: hold back + pressure | 31% | 38% |

Honest reading: Auto is now competent enough that simple scripted Move policies do not reliably beat it. The best, taking the net once rivals are pushed back, is 45% against Auto's 46% in discovery and 52% against 49% in holdout, which is within noise (about 2 to 3 points at these sample sizes). Move-only takeover therefore has **no demonstrated positive scenario** yet. Pressure aim gives a small gain (6 points discovery, 1 holdout), not a robust one, and does not clearly distinguish open space from the centre (both win about 13 to 16 percent winners), meaning open-space exploitation by human aim is weak and needs more scenario work. Aim at the line without a safety margin hurts because Auto already absorbs its scatter; that is a real risk-reward trade, not a bug. Aim now does not compensate for poor Auto, but it also is not yet compelling.

Pressure shots use flight time 0.44 s minus up to 0.07 s per Power axis step; below 0.40 s every pressure shot is unreachable regardless of placement, above 0.50 s none are, so the usable band is narrow. This cliff comes from reaction time (0.37 s) plus reach, and should be smoothed with anticipation in the next iteration.

## Builds

Alex-only, Auto / Aim-pressure, win over all points:

| Build | Discovery Auto | Discovery Aim | Holdout Auto | Holdout Aim |
| --- | --- | --- | --- | --- |
| Balanced | 46% | 52% | 49% | 50% |
| Power | 49% | 56% | 48% | 56% |
| Agility | 46% | 44% | 48% | 50% |
| Control | 48% | 49% | **68%** | 56% |

Power shows as faster pressure shots and more winners in aim play. Agility has no clear win-rate expression yet (its effects are small reach, speed, reaction and recovery). **Control's 68 percent in the holdout Auto run is an unexplained outlier** (discovery 48 percent); I did not investigate which holdout start causes it, and it could be the "dominates because the engine leans on errors" case the brief warns about. Do not treat the build coefficients as final.

## Assisted control and feedback

- A requested Pressure that cannot be played (stretched, off glass, lob, too deep) shows "Pressure not possible here: placed shot" at the moment of contact, from the logged `requested`/`resolved` pair.
- Ball guide (menu or `?guide=`): Off, Landing (default marker) or Path (the next 0.7 s of flight). Not compared with players; Path removes more anticipation than Landing, so Landing stays the default.
- Spectacle cues come only from real events: Smash (a bandeja above 24 m/s), result line "N shots in the rally" at 15 or more shots, glass and recovery cues from Masterclass II. The restrained set is shipped; I did not build the arcade-enhanced alternative, because the kernel was the blocker.

## Validation

Typecheck, lint, 393 tests, build, `balance:sim` identical, Chromium smoke (replay equality, pointer lifecycle, dual pointers, EN/RU layouts). Footage (real time, 393x852): `realtime-auto-then-aim-393x852.webm` (24 s Auto rally, then the Glass scenario with an aim touch held).

## Recommendations

- KEEP: kernel mechanics (reaction, contact cost, risk-aware aim, overhead, open-space attack, adaptive depth), benchmark and holdout tooling, downgrade cue.
- ITERATE: pressure cliff and open-space reward, Agility and Control coefficients (Control holdout outlier), a real positive Move scenario, Balanced versus Attacking.
- DEFER: arcade spectacle, adaptive camera, `rivalProfiles.ts` integration, any production use (D06).
- Unverified: real-device feel, sound and haptics, human skill, whether 0.37 s reaction feels right.
