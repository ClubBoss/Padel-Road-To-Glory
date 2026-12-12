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
