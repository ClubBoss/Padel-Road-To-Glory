# Wave IV.A2: Doubles Coordination experiment

Atlas 47.193-195 / T06.03; baseline PR89
3657e14d0c6b5d3e17adfd7e65ab6936abbe1029.
PR88 4b1b950de2c28b0df5d016e64922481b79036bd6 and PR83
bec11bee13066624a6bfba42137df82e3b547b18 remain unchanged.
Practice only, no career bridge.

## Causal evidence

Fixed seed 16, 14 wrong-way movement ticks, intensity 1, one-axis
Agility variation with identical other three builds. PR89 near-side
chaser remains Alex until tick 92/92/96 (early/mid/advanced).
Mateo's cover target follows the optimistic predicted intercept depth.
At tick 84 early plan ball z8.27, mid/advanced z8.69; Mateo's z intent
.48 vs .95. At tick 96 Mateo z6.10/6.41/6.40 and vx
-2.15/-2.10/-1.33; he must turn and traverse laterally. Early returns
at tick152, other two lose at second bounce tick158; at tick152
Mateo gaps .94/1.10/1.22m, same reach. By tick156 the ball is below
the legal contact height. The old distance/closing-speed heuristic
does not integrate acceleration, current manual direction or windup.
This explains the observed late coverage path; no claim that shared
perception is independently causal (initial feed misread is zero).

## Versioned candidate E

Only when the legacy plan predicts off-glass contact, independently
project each actor to candidate stance using existing movement physics,
preparation mobility and recovery availability, including a windup.
Select earliest predicted reachable contact; retain incumbent if both
are feasible at that same sample. Otherwise choose smallest projected
deficit. Single chaser and unchanged coverage policy. Projection is
an estimate (constant candidate stance, current prep, not all future
reaction/turn/aim transitions); actual legal contact checks unchanged.
First prototype assumed current manual direction throughout flight,
recovering the documented case at tick132 but taking too many first
contacts from Alex. One bounded correction forecasts manual input only
through the next 4 ticks (replanning interval), then Auto. This yields
handoff at84 and legal Mateo contact at140 for all three stages.
No reach, speed, agility, power, preparation or recovery coefficient
changes; no new reward activation. New replay version
racket-doubles-v1, previous A/B/C/D unchanged.

## Matched results

Run ./node_modules/.bin/tsx scripts/wave4a2-coordination-probe.ts

D=PR89, E=final candidate. Original 17 delays x 4 intensities x 8 seeds
per one-axis configuration, 544 trials each. At +0:
early D384/144/16 -> E368/168/8; intermediate D424/0/120 ->
E360/120/64; advanced D424/0/120 -> E392/120/32 (hero/partner/no return).
Across +0/+1/+5 and all stages: no-return D768/4896 vs E328/4896.
Net 440 fewer misses, but 744 saved and 304 lost matched trials.
+1/+5 early miss counts 16/32, mid40/24, advanced56/56.
Exact remaining regression: early delay8, intensity.5, seed16;
D returns, E second bounce. Test explicitly records this known failure.
Stage-level availability still nonmonotonic. Do NOT call closure.

Diagnostic mirrored movement uses test-only source copy with control
actor Leo instead of Alex on far feed, rotated builds and negated
input; identical grid outcomes, 9792 mirrored replay matches.
Production far-side Auto also uses identical shared coordination
logic. Test-only mirrored hold is not a production UI feature.
Production near/far Auto grid 432 full points/version:
D first returns432, E432; D hits3748, E4093; D failed scheduled
impacts46, E57; responsibility switches316 ->671 (same-side successive
coverage events), mean point duration 8.71s ->9.31s including ready.
Near wins76->77, far-feed near wins96->88; not a win-rate target.
Total prep/recovery measures in final-probe.json. Switching regression
is material, no promotion. Diagnostic performance per point median
mean tick cost .00266 -> .00351ms; p95 .00323 -> .00481ms on Mac
(headless kernel, not phone FPS).

## P1 cap safety

Counted wrapper around unchanged driveToCapped on instrumented mirror
and full-point diagnostic including replays, Auto/takeover/held,
both sides, eight scenarios, three stage builds and varied styles:
60282 finite-cap calls, zero false returns and zero over-cap calls.
Calls include nominal probes, post-scatter and replay duplicates.
No confirmed legitimate failure; helper still has possible infeasible
inputs and callers do not resolve false. Keep PR89 cap unchanged
rather than silently change target or invent a fallback. Not proof
of unreachable failure for all states.

## Decision

Material targeted improvement, but residual pair availability and
switching regressions mean E is an experimental checkpoint only.
KEEP PR89 as accepted control, E TEST/HOLD, Career Bridge HOLD pending
Manager decision. No further tuning in this dispatch. Next precise
blocker: stable responsibility selection across predicted contact
windows, especially when a short manual move is released. Human/device
acceptance remains OPEN.

Local: npm run build && npm run preview -- --host 127.0.0.1 --port 4198
/practice/live?wave3=physical-v1&setup=early&mode=scenario&pace=1&capability=1
Add &coordination=1 for E, select glass in menu. setup intermediate or
advanced and upgrade=agility supported. Browser fixtures use full
stage rosters, not the isolated one-axis proof; actual input ticks
vary slightly, so the deterministic probe is the causal comparison.
Mac evidence: ~/Documents/ChatGPT/Padel - Road to Champion/Wave IV.A2 Coordination Evidence/
(actual directory uses em dash). No Atlas edits.
