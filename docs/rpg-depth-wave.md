# RPG completion and depth wave (A1, A2, A4, A5, C2)

Branch `local/rpg-depth-b0d835a`, built on the unified candidate `b0d835a`. Not pushed, not merged, Atlas untouched.
Rollback: `git checkout b0d835a`. Earlier kernels, records, checkpoints and saves keep their identities.

## How to play it

```
npm run dev:career -- --profile=full
```
Add `&rpgLive1=1` to the printed `/playtest` URL on loopback. It is the same single RPG entry point and
separate local save (`…_d23_rpg_v1`) as `b0d835a`. Every new admitted ordinary Live set is now prepared on v3.

## What is new for the player

| ID | Before (b0d835a) | Now |
|---|---|---|
| A5 long-term mastery | A technique was learned once and stayed the same for the rest of the career. | **Technique mastery tiers.** Soft Angle grows with Water rank, Net Rush with Air rank (development points in the axis plus its training ranks). Tier 1 at rank 1, tier 2 at rank 3, tier 3 at rank 5, all inside the current level cap. No currency, item or usage count raises a tier (D19/D30). |
| A2 specializations | Both techniques fired rarely (Soft Angle on about 1% of points). | Each tier widens where the same ordinary-first choice may be tried. **Soft Angle 2:** also from a volley aimed deep, angled to land within 4 m. **Soft Angle 3:** also faster balls, wider stretches, a step further from the net. **Net Rush 2:** also a drop off the back glass while both opponents stay back. **Net Rush 3:** also stretched volleys. The court probe still decides every time, Manual is never rewritten. |
| A1 Endurance | Earth reserve steadied late stretched returns only. | Same provisional reserve, now also connected to techniques: late in a long point it keeps an equipped technique available a little further into a stretch (Earth with Water or Air). No speed, reach, stamina or energy change. Still TEST under G-ENDURANCE. |
| A4 builds | Two techniques, one fixed effect each. | Spending the same 8 points now produces visibly different kits: a specialist reaches tier 3 in one technique, a Water+Air hybrid holds two tier-2 techniques, an Earth hybrid trades tier for the late-point window. |
| Preparation | The Live build card listed techniques and the racket. | It names each technique's tier and what it reaches, the Earth window, and where the equipped techniques have contacts to act on against the named pair (for example, a pair that stays back gives fewer net volleys, but Net Rush 2 can try the glass drop). No result is promised. |
| Athlete | Learn and equip only. | Each technique shows "Mastery N/3 (Air rank R)", what the next tier adds and the rank it needs, plus the Earth line when Endurance is invested. EN and RU. |

## Measured differences (DISPOSABLE controlled comparisons)

Fixed seeds, existing intermediate stage setup, rival pairs from the existing roster with their kernel styles.
Engineering measurements, not earned progression, balance evidence or player acceptance.

**Tiers widen where a technique plays** (one technique equipped, otherwise identical build, N = 600 points):

| | vs net attackers | vs lobbers | vs control players |
|---|---|---|---|
| Soft Angle 1 / 2 / 3, points where it fired | 6 / 45 / 114 | 2 / 25 / 40 | 5 / 16 / 47 |
| Soft Angle 3, points won where it fired vs same seeds without it | 68 vs 53 | 21 vs 20 | 18 vs 24 |
| Net Rush 1 / 3, points where it fired | 173 / 203 | 75 / 92 | 91 / 117 |

Soft Angle at tier 3 helped against net attackers and cost points against control players on the same seeds;
the sign depends on the opponent. On the advanced stage the same differences were within noise.

**Equal 8-point builds** (N = 2000 points per cell, SE about 1.1 points):

| Build | vs net attackers | vs lobbers | vs control players | technique on % of points |
|---|---|---|---|---|
| All-round, no technique | 50.3% | 48.9% | 44.1% | 0 |
| Water specialist (Soft Angle 3) | 52.5% | 47.9% | 43.4% | 6–13 |
| Air specialist (Net Rush 3) | 52.8% | 48.9% | 45.1% | 14–29 |
| Water + Air hybrid (both tier 2) | 52.1% | 47.9% | 44.6% | 13–26 |
| Earth + Water (Endurance 4, Soft Angle 2) | 51.3% | 48.3% | 43.8% | 2–7 |

Racket models on the same Water build (Standard / Control / Power): 52.5 / 52.4 / 52.9% vs attackers, 47.9 / 47.1 /
49.0% vs lobbers, 43.4 / 44.1 / 42.8% vs control players. They change the same points (asserted), but no model is
consistently better.

Plainly: builds now play differently (how often and where a technique acts ranges from 2% to 29% of points), no
build is a win button, and win-rate differences between equal-budget builds stay within about 2.5 points. Whether
the difference is felt is a human question this wave does not answer.

## Contracts and authority

- New identity `racket-d23-rpg-v3` / `live-kernel-d23-rpg-v3`, preparation mark `heroMasteryV1: 4`. v3 is v2 (six
  rival profiles, changeover) plus tiers. Shared rules that tested mark 3 now use `isCombinedRpgMark` (3 or 4).
- Tiers live in `setup.progression.mastery` (`angle` / `rush`, only values 2 or 3, only for an equipped technique),
  frozen at preparation by `applyRpg(…, mastery)` and part of the setup digest. A tier on any other mark is refused
  by setup validation; a tier on another kernel throws.
- Tier 1 without Endurance on v3 produces byte-identical events to v2 (asserted on 80 seeds).
- Mark 2 and 3 saves, checkpoints and records keep v1/v2 and still verify (asserted). No save schema or RpgState change.
- Within the GO: minimal isolated sporting selector changes for A2/A5; no prices, rewards, PP, rarity, level cap,
  respec, Quick, title or protected-final change.

Tests:
- `livePractice/integratedRpgV3.test.ts`: equal budgets and frozen tiers, tier 1 equals v2, tiers widen Auto-only
  reach, Manual never rewritten, equal-budget comparison without a win button, racket model changes the same points.
- `liveSettlement/integratedRpgAuthority.test.ts`: a fresh in-memory career earns Net Rush tier 2 and then tier 3 at
  level 6, prepares, records on v3, checkpoints, settles once, reloads; v2 records still verify; tiers refused on v2.
- `waveX2/IntegratedRpgUi.test.tsx`: mastery lines (EN/RU), rank 0, training ranks, Earth line, rival read.

## Browser check

Loopback, full profile + `rpgLive1=1`, fresh separate career: the first set was prepared with `heroMasteryV1: 4`,
finished through "Finish automatically" and stored as a Live result on `live-kernel-d23-rpg-v3`. A point invested in
Agility, Net Rush learned through the UI; the Athlete screen showed "Mastery 1/3 (Air rank 1)" with the next tier,
Soft Angle "Mastery 0/3", and Equip disabled with no free point. Tiers 2 and 3 were verified in the authority test,
not in the browser (they need several earned levels).

## Product Map readback proposal (for SigmaDot, not written to Atlas)

- A5: long mastery chain now exists and is earned to tier 3 inside the level cap in the authority test. Functional
  in the unified candidate entry; human validation pending.
- A2: both techniques act in ordinary Live on 2–29% of points depending on tier and opponent; Live/Quick parity still
  not claimed.
- A4: equal-budget builds compared on the shared Live kernel; different play, no dominance.
- A1: Endurance connected to techniques; its independent value is still TEST (G-ENDURANCE unchanged).
- C2: racket models change play but no consistent practical trade-off in wins; still within noise.

## Limitations and open decisions

- The candidate still runs in its own save namespace behind `rpgLive1`; moving it into the normal career is an
  integration decision.
- Fire (Power) still has no technique: the earlier Fire attempts stay rejected, so Power identity is the racket and
  the existing short-smash power attack.
- No on-court cue names a tier-extended contact yet (records carry `masteryWindow: 'tier' | 'earth'` for it).
- Respec and level-cap expansion stay deferred by the GO; with tiers at ranks 3 and 5, an 8-point cap makes
  specialist vs hybrid a real trade-off.
- Quick and title sets do not use techniques, tiers or racket models.

## Checks

`npx tsc --noEmit` clean · `npm run -s lint` 0 issues · full `npx vitest run` 332 files, 1634 passed, 8 skipped,
1 todo, 0 failed · `npm run build` succeeds · `git diff --check b0d835a..HEAD` clean.
