# Ground 1: every club has its own court after the Crown (Career World TEST)

**Why.** Three simulated careers of 400 sets on court: after set 100 between 68 and 83 of every 100 sets brought nothing new (no title, story, lesson, star, item or level), always against the same five pairs and always in the same Arena.

**Rule.** After the Crown a set is played at one of the four clubs, and the ball bounces as that court makes it. Nothing about the players, plans, rewards or prices changes.

| Club | `groundV1` | Bounce height | Speed kept on the turf | Speed off the glass |
|---|---|---|---|---|
| Municipal Club, hall | 0 | 0.80 | 0.92 | 1 |
| Clay Circuit | 1 | 1.13 | 0.91 | 0.98 |
| Coastal Masters | 2 | 1.05 | 1.05 | 1.20 |
| Champions Arena | 3 | 1 | 1 | 1 |

**Mark** `groundV1` in draft and setup, only on top of step law 1. The Arena (3) plays exactly as a set without the mark. A set without it replays as before; no save is converted. A change of a number needs a new mark (`livePractice/ground.ts`).

**Where** (`careerWorld/grounds.ts`): the two Arena pairs travel, each meets the player at all four clubs in eight sets and they are never at the same club at once. A tour visits three clubs and the next tour starts one club further.
Ranked cups have a home: League and World in the Arena, Open in the hall, Regional on clay, National by the sea. An evening at an earlier club is played on its own court. The Arena final and the first three medals stay in the Arena.

**On screen.** Match: a strip with the club, the bounce drawn from the same numbers, and four small courts, gold where this pair has been beaten. Result: one line at the first win over a pair at a club. The picture of the court matches the club.
The strip never names a plan.

## Measured
Points on Auto, 3 careers, 2 Arena pairs, 3 plans, 40 sets a cell, rivals made equal.

| Court | Points won | Shots in a rally | |
|---|---|---|---|
| Arena, as before | 46.6% | 8.2 | |
| Hall | 47.7% | 7.9 | winners 0.7 a set instead of 4.3, errors 5.3 instead of 1.8 |
| Clay, two trials around the final numbers | 45.0 to 46.2% | 9.4 to 11.5 | the final numbers lie between them and were not measured alone |
| Coast | 47.2 to 47.5% | 7.1 to 7.3 | |

Three whole careers, sets 101 to 300 won: 45.3% before, 45.0% after (about 1.4 points of standard error each). The runs after the change were stopped at 309 to 332 sets.
The number of sets that bring nothing new in that count stays the same: it does not see the court. What changes is how the sets play, not how often something is handed out.

## Not known
Whether a hand feels the bounce, whether the small courts are understood, and whether people come back to beat a pair at the clubs that are left. That is for a real phone and the closed test.
