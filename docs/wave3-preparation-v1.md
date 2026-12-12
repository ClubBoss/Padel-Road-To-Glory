# Wave III: racket preparation A/B/C

Manager authority: Atlas 47.193 / T06.03. Practice-only. PR83
bec11bee13066624a6bfba42137df82e3b547b18 and initial PR88
c43268d00ab24cfc6d4945270c4608262f63b415 remain immutable controls.

## Run

npm run build && npm run preview -- --host 127.0.0.1 --port 4194

/practice/live?wave3=physical-v1&setup=early&mode=scenario&pace=1
A: no prep parameter; B: &prep=b; C: &prep=c. Add &drill=attack
(weak lob feed) or &drill=volley (fast feed); glass via scenario menu.
Other real fixture stages: intermediate, advanced; &upgrade=power/agility/control.
&proof=1 exposes deterministic browser trace. &lang=ru for Russian.

Tap is an explicit compact swing; held directional or sustained neutral
intent commits once at legal predicted contact; a normal drag release before
commit cancels in B/C. A retains its exact old release behavior. Touch
cancellation never schedules a swing. X is lateral, up is direct, down is
lob; depth grows away from the horizontal boundary. Hysteresis is 46/256.
Both halves use the same lateral scale; low/deep/strained direct intent
can be downgraded by the contact resolver. All targets are approximate.

Preparation takes 24 kernel ticks (0.4s) for full potential. B has no
additional pre-swing mobility constraint; C leaves the first 55% free,
ramps to 72% movement and acceleration at full preparation. Existing swing
movement and stretch recovery remain. Auto prepares using the same actor
state when close to its predicted interception stance. No charge banks
across release or committed strokes. Preparation affects shot flight time
and recovery on attacks, modestly affects compact strokes and lob scatter.
Presentation uses pre-contact animation frames when stationary, not a
fabricated contact or mandatory meter. Existing audio/feedback retained.

## Reproduce

./node_modules/.bin/tsx scripts/wave3-preparation-probe.ts

The first numerical prototype ramped movement down from 25% prep to 62%
mobility and caused 12/12 whiffs in the early high-ball timely policy.
One bounded correction moved the ramp to 55%, full mobility 72%, and
used a later onset for difficult high/glass diagnostic policies. The
early high-ball timely condition then had zero whiffs; note both the
input policy and penalty changed, so this is not a causal ablation of
the penalty alone. No further broad calibration.

Final diagnostics: 3888 natural full-point runs plus 1296 glass stress
runs, all 5184 replay records identical. 5184 additional synthetic
matched contact executions (32 seeds per cell); these are not full
points or human trials. Glass stress uses replayable wrong-way manual
steps, not teleportation. First-return metrics deliberately distinguish
Alex, partner and no return. A/B/C shared same input per matched condition,
except A retains old mapping; B/C differ only by mobility.

Early weak-lob actual first return, C: compact tap 15.8441 m/s,
timely full hold 24.4155 m/s, 12/12 Alex contacts each (different aim
policies). Matched synthetic early smash at identical aim/contact:
20.4653 / 23.8241 / 28.4830 m/s at 0 / .5 / 1 preparation; landing
error .6317 / .7228 / .8495m, recovery 16 / 18 / 19 ticks; 32/32 legal
first floors each. Compact volley pace 19.9564 / 20.7181 / 21.4895 m/s.
Early lob pace essentially constant 10.204 m/s; error .5304 to .5125m.
Full charge is potential, not a guaranteed accurate shot.

Wrong-way 12-tick glass stress: C free/timely 8/8 Alex first returns
per stage; premature 0/8 each, early partner 8/8, intermediate and
advanced no return 8/8. B early premature 8/8 Alex returns.
The stress grid has non-saturated contact outcomes across delays,
although within-cell first-contact seeds frequently share geometry.

Aggregate 216 points per policy per version: B timely 73 wins / always
33; C timely 77 / always 19; A timely 73 / always 30. C auto 78 vs B 86
vs A 88; these are fixed policy simulations, not human win rates or
promotion proof. C tap 76 wins vs C timely 77, no universal dominance
established, no exhaustive adversarial search. Always-held gestures
intentionally consume once; this is not proof against repeated regrips.

Matched synthetic full-prep smash speed: early 28.483, intermediate
32.427, advanced 30.181 m/s (nonmonotonic cap/trajectory interaction).
Early +1 Power adds .553 m/s; advanced near zero. Physical progression
A+ remains unproven. Do not claim broad numeric balancing or tune late
cap in this bounded experiment.

## Evidence and status

Mac folder: ~/Documents/ChatGPT/Padel - Road to Champion/Wave III Preparation Evidence/
(the actual folder uses an em dash instead of the ASCII hyphen).
Contains probe JSONs, browser recordings/traces, replay and QA logs.
Prior nine browser records replay exactly including athlete and ball state.
511 tests PASS, 1 TODO; typecheck/lint/build/diff check PASS.
Build retains existing large-chunk warning.

Recommendation: C is a meaningful experimental trade-off; B fallback.
KEEP compact tap, shared preparation state and two-hemisphere TEST.
HOLD product promotion, final progression calibration and all perks.
No human/device acceptance, no reward activation, economy, save migration,
Atlas edits, main merge or deployment.
