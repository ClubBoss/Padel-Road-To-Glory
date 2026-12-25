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

## Open
- Title finals and Arena cups are champion matches with a separate, older preparation: no own serve, no equipped techniques, no stamina. They need their own step.
