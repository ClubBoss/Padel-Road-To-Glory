# Live practice, Masterclass V: authentic live set and career-derived setup

Experimental, isolated, unrewarded. No career mutation, economy change, persistent reward or settlement.
Starts from PR79 `69c1aed` (Masterclass IV kept). Open it with `/practice/live?mode=set` (add `&setup=early|intermediate|advanced|career`).

## A. Complete sporting rules
- **Serve.** Underhand: the server drops the ball behind the service line, it bounces, and is struck below the waist (contact height at most 0.9 m,
  checked in tests). The ball must land on its first bounce inside the diagonal service box (|z| <= 6.95, opposite x half) or it is a fault. The receiver cannot play it before the bounce.
  First and second serve; two faults lose the point. Net, wall-first and long are all judged by the first surface the ball meets.
- **Positions.** Server behind the service line, partner at the net, receiver on the diagonal back, receiving partner at the net. Server alternates halves by point; serving rotation A1, B1, A2, B2 by game.
- **Scoring.** `LiveSet` reuses the core short-set contract (game to four points, set to four games by two, 4-4 tie-break to seven by two, server flips every game, core `tiebreakServer`). Tests play whole sets and replay them through core `validShortSet`.
  The accepted first-to-seven mode is untouched as a reversible comparator.
- **Simplifications (stated).** A net-cord serve is a fault (no let replay), no foot-fault, the coin toss is fixed (near serves first unless `&first=far`), the core validator assumes player pair serves first so far-first sets are checked for completion only.
- **Serve rates.** First-serve fault about 20%, double faults about 0.5% of points, server wins about 53%, discovery and holdout alike. Manual serve: the aim pointer sets lateral placement, up is deeper and flatter, down is shorter and safer.

## B. Decisions
Existing aim gestures now also steer the serve (risk versus reward). A fatigue mechanism was added from distance actually run in a point (Agility resists):
long rallies slow athletes and widen scatter. Findings from the validation thread are recorded below as open, not fixed here.

## C/D. Builds and career-derived setup
See `live-practice-career-mapping.md` (corrected). `sportingSetupFromCareer` builds a frozen `SportingSetup` from a real B+ career without changing it (test: JSON before equals after);
`careerSetup()` reads the player's archive save read-only (no `setItem`, tested). Frozen early, intermediate, advanced setups from real engine careers are in `stageSetups.json`.
Chemistry becomes partner reaction. Talent eligibility is recorded, but the kernel has no talent effect.

## E. Art adoption
The art lab's grip-socket table (narrative says 6 of 13 mismatches, table lists 10) was first applied for 8 cells and then **reverted**:
adoption is on hold until the art thread's reconciled table is confirmed and runtime anchors are verified (two entries, `fhFollowWrap` and `bhImpactLeft`, audited to the identical point (0.888, 0.14), which looks like a detection failure).
`spriteAtlas.ts` is back to its registered values. Existing PointClosure, cue tiers and reduced motion are kept; no PR80 modules imported.

## F. Evidence (`docs/game-feel/`)
`set-benchmark-discovery.txt` (seeds 1-100, plus style and build cells) and `set-benchmark-holdout.txt` (seeds 5001-5100):
- Balanced mirror, discovery/holdout: near wins 54%/57% (n=100, noise about 5 points; a small near-side edge may remain), 37-38 points per set, tie-break 16-21%.
- Session length incl. serve prep and 2.2 s settle, minutes p10/50/90: 9.4/12.8/20.7 (discovery), 9.5/12.4/21.5 (holdout), at pace 1.0.
- Timeouts per serve attempt: 0.9% before fatigue, about 0.1% after (the 4-7% figure was for the older feed-based points).
- Rally length: median 16-17 shots, p90 about 45. Still longer than real padel; the art audit also found 88-shot rallies too long to watch.
- Builds, balanced opponent: power 50%/52%, agility 55%/48%, control 43%/57% (discovery/holdout, n=60 each): within noise, no dominant build and no visibly expressed build.
- **Styles are not balanced.** Net Pressure beats Patient Defense 93% (and 95% the other way round), and beats Balanced 75%. The earlier correction that Attacking dominated still stands in set play. This is the largest open sporting finding.
- Real-time footage: `/mnt/project-files/game-feel/realtime-live-set-advanced-393x852.webm` (150 s, serve, a fault and second serve, game-point scoring, manual movement, advanced career-derived setup).

## Open, in priority order
1. Style dominance (Net Pressure) in sets; builds do not express a career-strength gap (advanced 98% in Auto versus 53-58% live).
2. Stroke labelling: every ball above 1.65 m is a `bandeja` (validation thread: 73% of points, median 28 m/s). Needs stroke families and pace bands.
3. Net clearance is guaranteed, so pace never nets a ball and 53% of decided points end with a wall-first hit.
4. Rally length and Agility expression; Auto rarely takes the net.
5. Control `high` outlier is a fixed-geometry cliff (validation thread: with 1 m start jitter all builds sit at 45-47%); serve-started sets vary the first contact, and set results show no outlier.
6. Real-device touch, audio, haptics unverified; grip sockets pending the reconciled table.

## Convergence update (Strategic Manager priorities)
1. **Career-strength expression.** The kernel axis range now extends to -2.5..12.5 for career-derived builds (practice presets stay 1-10), and a `pair-relative` mapping is the default: both partners share the pair's
   edge over the rivals (hero weighted 0.6 like the core engine) and keep half of their own deviation. Calibration (50 sets per cell, `docs/game-feel/setup-calibration.txt`):
   early 62% (Auto 63%), intermediate 0% (Auto 15%), advanced 68% (Auto 98%). Ordering matches the Auto engine and the advanced edge is now clearly expressed (was 53-58%), without targeting 98%.
   Honest limits: the intermediate disadvantage is harsher than Auto (Auto clamps point odds to 0.18-0.82), the kernel ignores skill levels the Auto engine adds, and the earlier field-relative mapping made the partner a target and lost.
2. **Net Pressure dominance diagnosed.** Resting depth (net occupancy) decides it: Patient Defense at 4.0 m instead of 5.2 m turns 100% into 65%; accuracy (`risk`) and depth adaptation barely matter
   (`docs/game-feel/style-diagnosis.txt`). The old `risk` values were also inverted (defensive 1.3 meant a *less* accurate defender); they are now 1.0/1.0/0.9. After the pace tradeoff below, Net Pressure beats Balanced and Patient Defense in nearly every set (100%/100% in 60 sets).
   The kernel has no way for the deep side to win the net back (no lob-to-transition), which is what Patient Defense needs as its real identity. Not tuned: this is a design decision, not a parameter.
3. **High-ball families.** `smash` needs a ball at least 2.0 m struck from within 5.8 m of the net; everything else high is a controlled `bandeja` (deep corners only, arc at least 0.8, capped at 22 m/s). Smash is capped at 34 m/s (measured band). Terminal events now carry the real family.
4. **Pace and stretch versus execution.** Shots needing more than 18 m/s widen their scatter (Power softens it) and can lose their net margin (stretch, pace; Control helps), so pace can net the ball. Auto accounts for the widened scatter when aiming near the glass.
   Effect on the mirror: net errors 0% to about 21%, winners 38% to about 24%, median rally 16 to 23 shots (longer, a regression for watchability).
5. **Lob, glass, anticipation, agility.** Lobs are chosen against net-crowding rivals for balls under 1.5 m (was 1.3). No other change this round: glass recovery is rare as a winner and Agility is still weakly expressed.

## Event contract for objectives (stable, v1)
- `stroke` events: `actor`, `action` (real family: forehand, backhand, volley_fh/bh, lob, bandeja, smash, glass_recover_fh/bh), `offGlass`, `speed`, `stretch`, `incoming`.
- `point` event: `winner`, `reason`, `terminal` = `{kind: winner | unforced_error | forced_error | service_fault, actor, team, action}`. Unforced means stretch < 0.7 of reach and incoming ball < 20 m/s.
- `serve` event: `actor`, `attempt`, `deuce`, contact position and speed.
- `readLiveObjectives(points, pair)` (`liveObjectives.ts`, version `live-event-objective-v1`) counts glass, overhead (smash only; **vibora is not played so it can never qualify**) and precision points once each, both partners, plus unforced errors. It never reads causalExchange.
- Measured on 80 sets (`docs/game-feel/live-objective-reader.txt`): in won sets the glass threshold (3) is met in 40 of 40, precision (4 with at most 2 unforced) in 40 of 40, overhead (3) in 4 of 40.
  Thresholds therefore do not discriminate for glass and precision and are rarely reachable for overhead; unforced errors are rare by definition (about 0.35 per won set). Overhead is available only as smash-only. Thresholds are the Manager's to set from this evidence.

## Dynamic initiative update
Mechanics (`KERNEL.initiative`, constants `INITIATIVE_*`, `TURN_*` in `simulation.ts`):
- A deep lob (aimed at least 7 m behind the net) or a shot needing at least 17 m/s takes the initiative for the striker's pair.
- The pair holding it rests 2.0 m closer to the net (not closer than 3.4 m); the other pair rests 1.6 m deeper (not deeper than 7.0 m).
- Retreating more than 2.2 m from a ball played over the head costs a turn: the athlete moves at 40% speed for about 10 ticks after their reaction, shortened by Agility (up to 3 ticks), so Agility now has a visible effect when a lob beats a net player.
Matched effect (discovery seeds 1-60 / holdout 5001-5060, 60 sets each, `docs/game-feel/set-benchmark-*.txt`):
- Rally median 23 to 7 shots, p90 55 to 25; session median 13.8 to 8.7 minutes at pace 1.0; timeouts about 0.
- Net Pressure vs Balanced 55% / 67%, vs Patient Defense 82% / 87% (was 100%/100%); Balanced vs Patient Defense 50% / 70%. Net Pressure is still favoured against Patient Defense, so the issue is reduced, not solved. Equal rates were not a target.
- Career calibration vs Auto engine (60 sets): early 58% (63%), intermediate 18% (15%), advanced 62% (98%). The intermediate floor of 0% is gone without touching the mapping.
- Builds vs a balanced opponent, discovery/holdout: Power 50%/43%, Agility 58%/53%, Control 60%/72%. Control is again the strongest build and was not weakened. No claim that builds are balanced.
- Objective reader on 80 sets: in won sets glass met 40/41, overhead (3 smash winners) 41/41, precision (4 points with at most 2 unforced errors) 23/41; smashes are now common (7 per won set) and unforced errors are about 2.9 per won set. Overhead and glass thresholds are therefore easy; precision discriminates.
Limits: the median rally of 7 may now be short; `direct_wall` is still about two thirds of endings; initiative constants were chosen from a four-point probe, not fitted; real-device feel unverified.

## Bounded alternative compared: depth-aware aim (rejected, kept behind a flag)
Direct-wall endings were 66% of points, all rear wall, and 80% of them came from `smash` (a deep corner target plus the pace scatter pushes the ball past the back glass line). Alternative: Auto also keeps its depth aim inside the back glass by a fraction of its expected depth scatter (`KERNEL.depthAwareAim`, `DEPTH_RISK` 0.35, evaluated with `DEPTH_AWARE=1 bun scripts/set-benchmark.ts`, `docs/game-feel/set-benchmark-depth-aware-alternative.txt`).

| Depth risk fraction | Direct-wall endings | Rally median / p90 | Session median | Net Pressure vs Balanced (disc/holdout) |
| --- | --- | --- | --- | --- |
| off (shipped) | 66% | 7 / 25 | 8.7 min | 55% / 67% |
| 0.30 | 50% | 9 / 33 | 10 min | not run |
| 0.35 | 41% | 12 / 38 | 12.5 min | 93% / 90% |
| 0.40 | 30% | 14 / 45 | 12.7 min | not run |
| 0.50 | 1% | 19 / 55 | 17 min | not run |
Wall endings turn into unreached winners and rallies lengthen, and above all Net Pressure's smashes become reliable, so it beats Balanced and Patient Defense in 88-93% of sets. That undoes the initiative work and goes against "do not force longer rallies", so the flag stays **off** and the checkpoint behaviour is unchanged. Real fix candidates for rear-wall smashes are selection, not scatter: choose shorter or glass-first smash targets by pace, and add a defender counter (volley position, lob over a smasher) so a reliable smash does not decide matchups.

## Manual agency (shipped kernel, point-level, holdout, `docs/game-feel/agency-benchmark-holdout.txt`)
Auto wins 46% of points. Scripted manual policies (not human skill evidence): finesse to the open side 59% (+13), pressure to the open side 46% (equal), take the net when rivals are pushed back 45%, shadow the ball from behind 31%, walk away 25%, aiming at the line 32%, aiming into the nearer rival 42%.
So good decisions can beat Auto, poor ones clearly lose, and Auto was not handicapped nor given manual bonuses.
Open: finesse (soft placement) is the strongest manual option and may be too safe relative to pressure; Power and Agility Auto builds sit slightly below neutral in this fixture (43%, 48%).
