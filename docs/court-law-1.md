# Court law 1 (Career World TEST only)

A set frozen with `courtLawV1: 1` differs from every earlier set. The mark is in the draft, the frozen setup and its digest, so
unmarked sets and their records replay exactly as before. The rally kernel is unchanged apart from a wider clamp for builds;
the law decides builds and score only. Owner: `src/experimental/livePractice/courtLaw.ts`. Any change of a number needs a new mark.

## What changed

| Part | Before | Law 1 |
| --- | --- | --- |
| Length | always a set (8-12 min) | first to 3 points for matches 1-3, one game, first to 2 / 3 games by club, full set from club 4 or after match 30 |
| Cash | same for any set | 12 / 16 / 42 / 67 / 100 % by length. Experience, SP and PP stay per match |
| Growth | nearly flat start | `-4 + 23 * (1 - exp(-level / 12))`: early levels weigh most |
| Partner | own level | half of the lead Alex has over them |
| Plans | net play best against everyone | each plan answers one rival style |
| Straight or flat aim | lost most sets / flat wide lob won ~90 % | the drawn aim is read generously (`forgivingAim`); the recorded input is the corrected one |

Growth against a fixed rival, sets won at Alex level 4 / 6 / 8 / 12 / 16 / 24: before 24 / 34 / 32 / 35 / 52 / 53 %, law 1 16 / 29 / 58 / 83 / 94 / 99 %.

## Plans: Aggression, Standard, Defence

- The plan belongs to the **pair**. While the player runs Alex, Mateo keeps the plan and covers around where Alex really is; the moment
  the thumb lifts, Alex returns to it. Aiming changes only the aimed shot. The answer bonus stays with the pair in both modes.
- Tried and rejected: a Defence that never comes to the net (Aggression won 80 % of points and every set against it), later
  net runs and higher lobs. Court positions alone cannot make a cycle, so the cycle is a small preparation bonus (`PLAN_EDGE`).
- Twelve club pairs: four of each style, at least two styles in every club. No plan is right for a whole club.
- Equal strength, full sets on Auto, about 140 sets a cell (standard error 4 points), before the last softening of the first row:

| Rival style | Aggression | Standard | Defence |
| --- | --- | --- | --- |
| Attacking | 38 % | 46 % | **68 %** |
| Balanced | 45 % | **60 %** | 40 % |
| Defensive | **62 %** | 52 % | 41 % |

  Then Defence against attackers went 6 -> 5.2 and Standard -2 -> -0.6 (attackers), -0.3 -> 0 (defenders). That final table was not
  re-measured cell by cell; whole careers were. Short matches flatten the differences further.
- Not a test: whole Auto careers reach the Crown with any choice. Median matches: always the right plan 24 (7 careers), always
  Standard 24 (11), always the wrong plan 27 (5). Small samples.
- The game never names the right plan before a match. Matchday shows counted habits (share of time at the net, lobs, smashes; `HABITS`)
  and each plan says what it is made for. The court hint says that the partner keeps the plan. The changeover hint "Option to try" is off in Career World. After repeated defeats the
  coach points to a plan with a better own record or to an untried one, the plan that answers the pair's style first (26 Dec 2026).

## Aim (82 sets each, up to 5 points standard error)

| Drag | Raw | Forgiving |
| --- | --- | --- |
| Straight up | 38 % | 71 % |
| Up, diagonal | 79 % | 89 % |
| Up, nearly flat | 5 % | 76 % |
| Lob, straight / diagonal / wide | 59 / 55 / 35 % | 56 / 59 / 52 % |

No aim 55 %, running only 51 %, running and aiming 85 %.

## Known limits

- Match 1 against Nora & Sam is meant to be hard: 5 of 23 Auto matches won, 9 of 18 by match 3. Mia & Leo: 17 of 23 in match 2.
- All numbers come from the match kernel without people. Fun, difficulty by feel and readability need real players.
- Technique rehearsals use the law; veteran club exhibitions keep their own rules.
