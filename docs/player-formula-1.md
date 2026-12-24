# One formula for players and shots (Career World TEST)

Owner's request: do not tune each character and each technique by hand. One table for shots, one number for a player,
and a check that shows a skew at once. Frozen mark of a set: `shotSkillV1: 1` (with `courtLawV1`). Sets without it replay as before.

## The whole system
| Question | Where | How |
|---|---|---|
| How strong is a player? | `playerFormula.ts` | hidden rating on the Elo scale, never shown |
| What stats does that mean? | `makePlayer({ name, rating, type })` | the same formula both ways: `strengthOf(axes)` gives the rating back |
| How do two equal players differ? | `TYPES` | five types: All-round, Hammer, Wall, Maestro, Quick hands; attributes lean, one perk, a price for it |
| How often does a shot succeed? | `shotSkill.ts` `SHOTS`, `missChance` | difficulty of the shot against the attributes it needs and how well the ball was reached |
| How often is it tried, and in place? | `smashNerve` | a beginner accepts a 42% worse chance, a master 10% |
| What does the risk pay? | `bite` in `SHOTS` | a landed hard shot leaves the other pair late |
| Whom to give as the next rival? | `rivalFor(rating, chance)` | rating for a wanted chance to win; `FEEL` holds the usual ones |

Borrowed from football games: an overall rating is a weighted sum of what matters for the role, not a plain mean, and
"how often" is kept apart from "how well" (weak foot usage and accuracy in eFootball). Their exact formulas are not public.

## Elo
100 points = 64 of 100 sets, 200 = 76 (three of four), 400 = 91. Measured against it, 252 sets a row, average plan:

| Rating gap | -300 | -200 | -100 | 0 | +100 | +200 |
|---|---|---|---|---|---|---|
| Elo | 15 | 24 | 36 | 50 | 64 | 76 |
| Played | 13 | 18 | 32 | 42 | 61 | 78 |

Pairs today: Mia & Leo 1057, Nora & Sam 1108, Inez & Dani 1238 | Lina & Hugo 1230, Rafa & Bea 1245, Camila & Diego 1392 |
Marcos & Elena 1374, Nadia & Victor 1399, Valeria & Tomas 1500 | Bruno & Alba 1509, Santi & Clara 1525, Helena & Marco 1607 |
Arena 1589–1598. Their cards did not change. `RIVAL_EASE` still makes the first club easier than its cards.

## What was wrong before (measured)
- From level 25 on, 100% of smashes landed and 0–1% of them won the point; a point took 44–68 shots.
- Control was worth about 60% of a player, Agility 12%: the Precision racket beat the Drive racket against everyone.

## Now
- Smash in play: 57% at level 1, 79% at 12, 88–90% at 45–72; a landed one often ends the point. Nothing reaches 100%.
- 5–11 shots per point at equal levels.
- Attributes are worth Power 36 / Agility 27 / Control 37.
- Types at equal rating, 240 sets each: 48.5–50.3% of points. Set wins vary more (44–55%), within the noise of the sample.
- Best plan: Hammer <- Defend 54%, All-round <- Standard 51%, Wall <- Net 53%; the wrong plan 48%. It helps, it does not decide.
- Arena cups need no slower court under this mark: 8–17 s a point, 0 stuck of 180. Glass is easy (28 of 30 in Elite), Overhead with Standard hard (2 of 10).

- Two equal-cost rackets (1.5 points moved between Power and Control), 60 sets each: Power is ahead against Lina & Hugo
  (53.6 against 50.7% of points), Control slightly ahead against the other three pairs (by 1.3–2.3%). The gaps are close to the noise.

These are automatic matches. How hard it feels by hand needs real players.

## To add something
- A technique or shot: one row in `SHOTS`; `npm run -s shots:table`.
- A player: `npm run -s players:table -- --make="Ana Ruiz:wall:1300"`; a hundred: `--random=100 --rating=900-1800`.
- A type: one row in `TYPES`; `--check --types`, set `worth` until its points equal the others (one X is about 0.46% of points, 13.4 rating).
- After any change: `--check`, `--check --gaps`, `--check --plans`. A type more than 2% of points away, a gap out of order,
  or one plan best against all three styles is a skew. New pairs are not added to the career by this change.
