# Wave IV.A: Sporting Capability Closure

Atlas 47.193-195 / T06.03. Accepted rollback:
4b1b950de2c28b0df5d016e64922481b79036bd6 (PR88).
PR83 bec11bee13066624a6bfba42137df82e3b547b18 and initial PR88
c43268d00ab24cfc6d4945270c4608262f63b415 remain immutable.
Practice-only, no career bridge/rewards/production activation.

## Minimal implementation

New serialized racket-capability-v1, selected only on the existing
disposable physical fixture route with &capability=1. A/B/C unchanged.
Same preparation/physical mobility/aim/whiff/recovery, no new attributes.
Old caps were applied to nominal target by stepping duration +.04s,
then scatter could bypass them. At the fixed advanced contact, requested
duration .3235568s implies 34.12514m/s; first discrete increment to
.3635568s drops it to 30.31723m/s. Intermediate .3385936s implies
32.58836m/s with no correction. This creates a non-monotonic nominal
capability envelope. For a ballistic floor destination, solve

v^2 = (dx^2 + dz^2 + dy^2)/t^2 + g*dy + g^2*t^2/4.

Use exact lower positive root when necessary, retain a feasible existing
flight, repeat after scatter at actual destination. Net-clearance and
scatter/fault rules remain. If incompatible requested flight has no
solution, helper returns false rather than invent another target; no
such over-limit outcome observed in tested reachable geometry. Do not
claim a proof over every possible ball state. No coefficient increases.

## Reproduction and evidence

./node_modules/.bin/tsx scripts/wave4a-capability-probe.ts

Existing Wave III probe rerun on unchanged base reproduced 28.48305 /
32.42740 / 30.18088 m/s. New mean 28.48305 / 32.14228 / 33.10160,
32/32 legal first floors each. Nominal exact capped reference 28.62393 /
32.58836 / 34; reference in the probe is always full-prep, not the
actual nominal pace of partial prep or historical C. The new 201-value
one-axis nominal full-prep sweep is nondecreasing. Full-prep actual
post-scatter +1/+5 increments: early 29.03589/30.95544, intermediate
32.37020/33.03005, advanced 33.10370/33.11055. Near cap late upgrade
effect remains small. Do not claim every shot must be faster or every
upgrade is perceptible. Landing errors at full prep old/new early
.84946/.84946, mid .82760/.82760, advanced .71460/.79132m.
Power has legitimate accuracy trade-offs. In the corrected family grid
(32 seeds per cell) C had 196 post-scatter cap exceedances, D zero
among 1728 finite-cap executions each. In full points C 95 over-cap
strokes, D zero. Same actual legal destination/rules, not a guarantee
against random errors. Other strokes retain their trajectory-specific
limits; no forced pace increase.

## Auto diagnosis

Reproduced A/B/C 88/86/78 wins in 216 fixed-policy points each.
C relative to B: 21 near wins lost, 13 gained (paired same seed/setup).
C had 1036/943 near/far hits, 15/15 failed scheduled impacts;
B 969/873 hits, 16/13 failed impacts. C 1209/1279 near/far
deep-prep running ticks. Mean near/far stretch and recovery distributions
are comparable. Both pairs experience shared movement/shot consequences.
Cap-only D 76/216 wins, 974/882 hits, 13/9 failed impacts, 44/44
near/far terminal errors, versus C 42/49; no causal proof that the
outcome delta is a readiness defect or that Manual is required.
The exploratory readiness rule canceled deep prep while closing a gap.
Reduced deep-prep running ticks to 498/415 vs cap-only 1140/1186,
but did not reduce failed impacts (13/10 vs 13/9) and yielded 71 wins.
REJECT rule; final D is cap-only, Auto unchanged, not matched to a win
rate. A reachable-striker filter was also checked during bounded
correction: zero discordant choices in 216 near +216 far receiver
points per version, no evidence of benefit; not shipped. Far-feed
diagnostic C93, cap-only96 wins/216 (different receiver scenario);
not a proof of balance. Exploratory JSONs use initial P=cap-only,
D=readiness or reach-filter per artifact; final D=cap-only.

## Agility / Control

All one-axis tests use the early hero other axes and other three builds
unchanged. Cumulative Agility increases movement in a .5s held movement
probe 1.75323 / 1.83506 / 1.87568m; +1 each stage adds .01471 /
.00817 / .00492m. Glass grid: 17 delays x4 intensities x8 seeds per
stage/upgrade; 544 trials/cell. Alex first contacts 384/424/424;
+1/+5 unchanged counts at each stage. On 48 matched successful
difficulty cells, early contact tick126.56 vs mid124.17/advanced123.31;
reach margin .13780 vs .17398/.18140m. Matched recovery at 13 fixed
distances .20-.92m, mean ticks 19.15/18.54/18.31. Early +1 19.08,
+5 18.62. Useful stage gradient; ordinary upgrade expressiveness weak.

Critical limit: partner first contacts 144/0/0, no first return
16/120/120 in the glass grid. At wrong-way 14 ticks, intensity1,
seed16, early changes chaser to Mateo at tick92 and returns at152;
mid also switches at92 but fails, advanced switches at96 and fails.
Same partner build. Evidence indicates an interception/coverage
coordination interaction, not that stronger athletes are intrinsically
slower. Source uses shared perception/quickest and chaser-dependent
coverage targets, but root cause of this particular failure has not
been isolated. Do not close pair availability or tune stats around it.

Matched pressure Control (64 seeds, fixed other axes), landing error
1.30600 / 1.18094 / 1.10952m. +1 gives 1.28490 / 1.16987 / 1.10418m,
+5 gives 1.21615 / 1.13381 / 1.08677m. 64/64 legal first floors per
cell. Not human perception evidence. No new perks or economic tuning.

## Scope and next gate

One bounded corrective round complete. KEEP exact cap, old comparators,
Auto contract, physical preparation, manual optionality. HOLD broad
career bridge and A+ until Manager reviews weak late marginals and
glass partner availability; the exact cap can be accepted independently.
No automatic skill tree or additional calibration. Human/device OPEN.

Run locally: npm run build && npm run preview -- --host 127.0.0.1 --port 4197
/practice/live?wave3=physical-v1&setup=early&mode=scenario&pace=1&prep=c&capability=1
Use &drill=attack or &drill=volley, setup intermediate/advanced,
upgrade=power/agility/control, proof=1. Omit capability for immutable C.
Evidence on Mac: ~/Documents/ChatGPT/Padel - Road to Champion/Wave IV.A Capability Evidence/
(actual folder has an em dash). No Atlas writes.
