# Live practice: Masterclass II (integrated sporting experience)

> **Superseded in part by Masterclass III (`live-practice-masterclass-iii.md`).** The kernel numbers below were measured before reaction time, risk-aware Auto aim and the other kernel mechanics, so they describe the old error-driven kernel. One interpretation was wrong: the table row "Balanced vs Attacking 23%" is the win rate of **Balanced**, so Attacking won about 77% of decided points against Balanced. The sentence saying Attacking "does badly against Balanced" and the matching open item are incorrect. The scripts `style-benchmark.ts` and the old `agency-benchmark` outputs were replaced by `kernel-benchmark.ts` and the new agency outputs.


Branch `claude/project-thread-6awhnt`. Checkpoints preserved: main `d67ece5`, proof `d180e6f`, Game Feel I `49c8f2d` (verified as remote HEAD before starting). Everything here is isolated to `src/experimental/livePractice` plus scripts and docs. No career balance, save, dependency or asset changes (`balance:sim` output identical to baseline).

Reproduce: `bun scripts/style-benchmark.ts`, `bun scripts/agency-benchmark.ts`, `bun scripts/game-feel-evidence.ts` (outputs saved in `docs/game-feel/`). Play: `bun run dev`, open `/practice/live`. Options: `?pace=`, `?near=` / `?far=` (balanced, attacking, defensive), `?build=` (balanced, power, agility, control), `?fx=0`, `?lang=ru`.

## Stage A: findings that change how to read the earlier numbers

1. **The kernel scores almost only through errors.** In every style pairing, 95 to 99 percent of points end in `direct_wall` (a shot hits a wall before bouncing, i.e. a fault). Near-zero end in `second_bounce` (an unreachable winner). Cause: Auto aims at corner targets 4.18 m from the centreline with scatter, in a 5 m wide court, and the AI reaches almost everything because its intercept planner uses the exact ball trajectory. Both teams get that equally; the human gets none of it.
2. **Auto's own corner aim costs Alex 15 to 19 percent of points** (wall faults by Alex's last stroke). Narrowing the margin to 3.9 m collapses the game (timeouts 70 percent). So Auto's risk-taking is what ends points; I did not change it for the Balanced default and did not weaken Auto.
3. **Why the "hold the back" policy beats Auto.** It stays deeper (z 6.3 vs Auto rest 5.0 now, 4.6 before) and shadows the ball side. Deeper starts mean fewer stretched contacts and more glass recoveries, which carry no fault risk in this kernel, while stretched bandejas fault about 11 percent of the time. That is partly real tactics and partly a weak kernel: glass recovery has zero failure risk. The advantage persists after Balanced was moved deeper (reach 69 vs 60 percent, glass 83 vs 65, coverage 68 vs 51), so it is not only Auto's old mid-court rest. No privileged information is involved.
4. **Benchmark corrected.** `scripts/style-benchmark.ts` mirrors sides, uses matched seeds, reports timeouts separately (never as losses), and shows terminal causes, depth, net time and lobs. The Game Feel I matrix counted timeouts as opponent wins and was biased; treat it as superseded.
5. **Presentation fixes unchanged from Game Feel I**: 1.58 pose changes per athlete-second (was 3.29), left/right flips 0.01 (was 0.98); pace 1.0 / 0.85 / 0.75 gives 17.9 / 21.1 / 23.9 s mean points.

## Stage B: optional aiming

Two independent pointers on a fixed split (`AIM_ZONE_START` 0.6 of court width): left steers Alex, right aims his next shot. Ownership decides the state: neither (full Auto), left only, right only (Auto movement, manual aim) or both. No mode menu. Each pointer has its own floating stick, cancellation and release; the first pointer in a zone owns it. A target ring previews the aim on the far court (amber placed, orange pressure, blue finesse).

- Aim input is recorded in the replay (`inputs[].aim`, optional, defaults to none) and replays exactly. Browser smoke now checks movement and aiming held by two touches at once.
- Intent is buffered: a released aim stays valid for 2 s (`AIM_BUFFER_TICKS`) and is used once, so the player never has to hit a narrow contact window. With no valid intent, autonomous selection is unchanged.
- Intent states a wish; the sim resolves it. Lateral target is `aim.x * 4.1 m` plus the same scatter Auto has (stretch, ball pace, risk, Control). Aiming at the line is a real risk against the side glass.

## Stage C: pressure and finesse

Upward drag (y at most -0.45) requests Pressure: a flat fast shot deep into the chosen side. It resolves only if the ball is playable (not off glass, not a lob, contact stretch below 85 percent, Alex forward of 7.4 m). Otherwise it silently becomes a placed shot (`requested` and `resolved` are logged per stroke). Downward drag requests Finesse: a high soft deep shot, always available. Opponents now lob over a pair that crowds the net (both within 3.9 m).

Alex-only intent vs Auto Alex, identical start states, 450 points each, Balanced vs Balanced:

| Alex plays | Win | Timeouts | Alex wall faults |
| --- | --- | --- | --- |
| Auto | 65% | 6% | 15.1% |
| Aim open side, 0.6 margin | 75% | 19% | 0.0% |
| Aim open side, at the line | 80% | 4% | 6.2% |
| Aim open side + pressure | 81% | 4% | 0.0% |
| Aim open side + finesse | 67% | 5% | 0.0% |
| Pressure only, centre (poor) | 43% | 9% | 0.0% |
| Aim at the nearer opponent (poor) | 61% | 5% | 0.0% |

Aim-only already removes most faults. Pressure adds winners (unreachable balls) on top; finesse is a safety valve, not an upgrade here. A gesture aimed badly (pressure into the defenders) loses. Verdict: keep the up gesture, keep the down gesture as optional; both are only a continuation of the same drag, so no extra buttons. Not compared on real touch devices.

## Stage D: styles

`STYLE_PROFILES` now also has lateral margin (risk), and Balanced rests at 5.0 m instead of 4.6 so it is a credible alternative, not an average of the extremes. Attacking rests at 3.2 m (net time about 10 to 14 percent where Balanced is about 0) and is lobbed when it crowds the net. 100 matched seeds x 3 scenarios x both sides, win percent of decided points, timeouts separate (full output in `docs/game-feel/style-benchmark-output.txt`):

| Pairing | First style wins | Timeouts | Notes |
| --- | --- | --- | --- |
| Balanced vs Attacking | 23% | 5% | Balanced lobs 5.3 times per point |
| Balanced vs Defensive | 45% | 3% | close, Defensive deeper |
| Attacking vs Defensive | 82% | 1% | Attacking wins on net pressure |
| Attacking mirror | 50% | 25% | lob duels make long points |

This is not rock-paper-scissors by design but a lob-versus-net structure did emerge. (Correction: the first column is the first style's win rate, so Attacking beat Balanced about 77% of the time here. This was misread in the original text.) Styles are still a representative cut that does not read `rivalProfiles.ts`.

## Stage E: builds

Practice-only `Build {power, agility, control}` on 1 to 10, 5 neutral, applied to Alex (menu or `?build=`). Mechanics: Agility changes top speed (+/-8%), acceleration (+/-12%) and reach (+/-5%); Power flattens attacking and pressure arcs; Control narrows aim scatter (up to 22%). Neutral builds are byte-identical to no build. No new currencies, no career change.

| Alex build | Auto win | Aimed win | Pressure ball speed | Alex winners (of 450) |
| --- | --- | --- | --- | --- |
| Balanced 5/5/5 | 65% | 75% | 24.0 m/s | 119 |
| Power 8/4/3 | 59% | 72% | 26.0 m/s | 217 |
| Agility 3/8/4 | 60% | 74% | 24.3 m/s | 61 |
| Control 4/3/8 | 68% | 79% | 24.2 m/s | 95 |

Power produces visibly faster, more decisive shots but more faults in Auto; Control is the steadiest; Agility's gains are small at these coefficients and are not yet clearly legible in play. That should be revisited with real play.

## Stage F: presentation

Reused the existing sound synth (`soundFx`): racket, smash for pressure or fast shots (over 21 m/s), lob, glass, point win and loss, all fired from real simulation events. Ordinary bounces stay silent. Haptics (`navigator.vibrate`, where supported) fire on Alex's own strokes only, stronger on strong shots. One menu switch controls both. The ball trail warms to orange only while a shot above 21 m/s is in flight. No extra effects, camera movement or asset production. Not compared against an arcade-enhanced variant; I judge restrained is right until the owner has played it.

## Stage G and open items

Integrated candidate: one screen with court-first UI, Auto by default, move, aim, or both, with styles and builds in the menu. Verification: typecheck, lint, 389 tests, production build, `balance:sim` identical, Chromium smoke (replay equality, pointer lifecycle, dual-pointer check, layouts at 320 and 393 in EN and RU).

Not done or unverified: real-device touch feel and latency, audio and haptic feel, adaptive camera (deferred by the brief), `rivalProfiles.ts` integration, a visible indicator that an aimed shot downgraded (data exists as `requested`/`resolved`), Agility legibility, the high Attacking-vs-Balanced loss, and giving glass recovery a fault risk.
