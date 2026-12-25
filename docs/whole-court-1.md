# Whole court 1: the matches that count are played on the same court

**Found, 25 Dec 2026.** The own serve and part of the techniques played by hand belonged only to ordinary sets. World League, ranked cups, National and
World pairs and club evenings were still played on the older court: no own serve, no aim on the left side for a left thumb, techniques only from Auto's
shorter list. The player learned the controls in the everyday sets and lost them in the big ones.

**Mark** `wholeCourtV1: 1` in draft and setup, only together with `manualServiceCareerV1: 6`, `placeLawV1` and an event (`rankedEventV1`, `rankedCupEventV1`,
`worldCourtV1` or `clubRevisitV1`). Career World only. Code: `livePractice/wholeCourt.ts`, stamped in `candidateCareer.ts`. The record is signed with the kernel of
the ordinary set. An event set prepared before the mark keeps its court and replays as before; no save is converted.

**Difficulty.** Two simulated careers after 60, 150 and 250 sets, 12 Auto sets each: World League 27 of 72 won, 28 before. Club evening 37 of 72, 46 before
(52% of the points, 54% before), which is within the noise of this sample.

**Checked.** `wholeCourt.test.ts`: saving, reloading, settling and the league leg; the old court for an unmarked set; National and World pairs. In the browser at
375: own first and second serve in a World League set, and the switch for the aim side.

## Title finals and Arena cups (second step, same mark)

A title final or an Arena cup prepared from now on gets the same court: own serve, equipped techniques, stamina, the rivals' own manner of play and the
place law. A match prepared before keeps its older court. A set with a trial partner or a Crown series is not included. The three Arena pairs have a fixed
manner: Yara & Noa return everything, Jules & Ren finish at the net, Aya & Emil control and lob. The court screen shows the same cues and settings as an
ordinary set, for every match on the whole court.

Auto results, new court against old:

| | new | old |
|---|---|---|
| First title | 122 of 240 | 104 of 240 |
| Second title | 390 of 1056 | 431 of 1056 |
| Third title | 232 of 336 (69%) | 319 of 336 (95%) |
| Arena cups, sets 100 and 150 | 51 of 96 | 57 of 96 |
| Arena cups, set 200 | 34 of 72 (47%) | 68 of 72 (94%) |
| Sets to the Crown, 8 careers | 22.4 | 24.25 |
| Longest run of losses | 7 | 6 |

So the third title and the late cups stopped being a walk-over, and the road to the Crown did not get longer.

**Checked.** Saving, reloading and settling of a title, a tour cup and the three Arena cups. In the browser at 320, 375 and 393: own serve, stamina, the aim
side, in a title final and an Arena cup.

## Open
- The fourth title was not measured by itself, only inside the eight careers.
- A person playing by hand may find the third title harder or easier than Auto does: needs the closed test.
