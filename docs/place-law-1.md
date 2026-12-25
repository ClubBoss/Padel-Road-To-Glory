# Place law 1: where a drive goes decides something (Career World TEST)

Third court wave, 25 Dec 2026. **Mark** `placeLawV1: 1` in draft and setup, only together with `chargeLawV1`. A set without it replays as before;
no save is converted. A later change of a number in `livePractice/placeLaw.ts` needs a new mark.

## What was weak
Against a pair of equal rating (30 sets a way of aiming, at sets 60 and 150) any drag upwards won 25-30 of 30 sets, wherever it pointed. By situation, from
90 sets with random aims: a drive at a rival 51% of points, a drive beside them 51%. So aiming was one gesture and no decision.
The lob has its one right moment already and was left alone: the player deep and both rivals at the net, 50% against 38% for a drive; elsewhere it loses.

## The rule
- `passingRoom`: metres between the line of the drive and the nearest rival it passes, or the landing place if the rival stands behind it.
- The rivals react later to a drive with room and sooner to one at a body: 30 match ticks a metre around 0.8 m, from 16 sooner to 24 later.
- Only a drive aimed by hand counts. Auto, the partner, the rivals and every lob play as before (tested event by event).

On court (`docs/aim-and-elements.md`): the aim area is green with a second line inside when both rivals are passed by 1.1 m or more, pale when not,
red when it is risky. It answers an aim the player already holds and never proposes one.

## Before and after
A simulated thumb holds a drive from 0.3 s after the rivals' stroke; it judges room with an error of up to half a metre. Sets won (points):

| | one corner always | at them | past them | Auto |
|---|---|---|---|---|
| Set 12, equal pair, before | 37/60 (51%) | 35/60 (50%) | 28/60 (49%) | 31/60 (49%) |
| after | 27/60 (49%) | 20/60 (45%) | **47/60 (57%)** | same |
| Set 60, equal pair, before | 23/24 (66%) | 23/24 (65%) | 23/24 (66%) | 21/24 (58%) |
| after | 25/30 (60%) | 26/30 (60%) | **28/30 (67%)** | same |
| Another career, set 12, before | 37/50 (53%) | 24/50 (48%) | 33/50 (54%) | 26/50 (49%) |
| after | 24/50 (46%) | 15/50 (43%) | **37/50 (55%)** | same |
| Set 150, Bruno & Alba, before | 7/16 (51%) | 7/16 (52%) | 10/16 (54%) | 4/16 (46%) |
| after | 3/16 (43%) | 3/16 (45%) | **13/16 (58%)** | same |
| Set 100, Glass cup, before | 14/16 (59%) | 12/16 (54%) | 12/16 (58%) | 3/16 (38%) |
| after | 2/16 (40%) | 12/16 (52%) | **14/16 (57%)** | same |

The numbers were chosen on the two rows with an equal pair and only confirmed on the others. One standard error is about 1.6 points at sets 12
and 60 and 2 to 2.6 points in the rows of 16 sets.

In the first matches the choice changes nothing measurable (set 3: 47-53 of 60 sets for every way of playing, set 9: 20-28 of 40): there most points
end in mistakes. A beginner is not punished; the choice grows with the career.

## Limits
- A thumb that always finds the open side is not a person. How often people see the green area in time needs players and a real phone.
- At set 60 against a weaker style the difference is seen in points more than in sets.
