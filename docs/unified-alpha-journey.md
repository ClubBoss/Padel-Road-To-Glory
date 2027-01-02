# Unified Alpha TEST: the way from the first set to the World League

Status: isolated developer TEST on top of [unified-alpha-challenge.md](unified-alpha-challenge.md). Not merged, not published.
Same address on a local player build: `/?unifiedAlphaTest=1`. No new save fields; hybrid + ladder, the economy, drops, ordinary
careers and the art are unchanged.

## What the player gets

- **One next set on Home, Match and Career.** While a tournament round waits, Match and Career open on that round: the pair, the
  game plan and "Play the semi-final". Before, Home named the round, Match offered a club set and Career picked another pair, and
  a round could only be played with the Standard plan.
- **The ordinary set is still there.** "Play a club match instead" opens the usual Match screen, with "Back to the …"
  under it. A pair chosen by name or Practice opens the usual screen at once. The Championship final uses the existing title set.
- **Between events** Match shows the Championship: what it gives and the rating it needs. Below that rating it can only be
  looked at, and Home and Match offer one step, "Raise your rating", with two equal choices: a club match or a Knockout
  Tournament. With enough rating the step is "Enter the Championship". A tournament already entered opens on its round.
  Screens say "Knockout"; the code still calls it `open`.
- **A stuck player gets help.** After 6 losses in the last 10 sets, Home and Match show up to three things the athlete can do
  now, each with a button that goes there. A thing that is not possible now is not shown. Nothing is spent or changed by itself,
  and training and gear stay free choices.
- **After the Crown** Home shows the next career goal above the next set.
- A prepared road set says "Open set" or "Championship set", not "Club set".

## What helps a stuck athlete

Auto, 200 sets a cell (standard error about 3.5 points), on saved careers of `scripts/qa/alpha-journey.ts`. "none" never trains,
never changes gear and never takes a skill.

| Athlete | As saved | +4 power | +4 agility | +4 control | +4 all | Open skill ranks bought | Best owned gear worn |
|---|---|---|---|---|---|---|---|
| none, set 60 | 38% | 58% | 49% | 49% | 69% | | |
| none, set 110 (club 3) | 18% | 25% | 25% | 23% | 33% | 58% | 41% |
| developed, set 60 | 90% | 96% | 87% | 90% | 98% | 90% | 90% |

So the hints are ordered: skill points, stronger gear, training of the lowest attribute, then a sport case. No single attribute
is clearly best, so the hint names the lowest. The rule (6 of 10) showed on 110 of the 170 sets of the "none" career, first at
set 19, and never in the developed career before or after the Crown.

## After the Crown

One developed career (Auto) reached the Crown at set 113 and was played on for 275 sets. The World League ended (Division I)
around set 315, about 200 sets after the Crown.

| Sets after the Crown | Auto wins | Rival rise (mean) | Athlete attributes (mean) | Rating |
|---|---|---|---|---|
| 1-25 | 88% | 6.4 | 20.5 | 482 |
| 26-50 | 84% | 7.1 | 20.8 | 512 |
| 51-75 | 72% | 8.4 | 21.3 | 520 |
| 76-100 | 76% | 9.0 | 21.8 | 534 |
| 101-125 | 72% | 9.5 | 22.0 | 542 |
| 126-150 | 96% | 9.8 | 22.5 | 586 |
| 151-175 | 88% | 10.2 | 22.8 | 618 |
| 176-200 | 80% | 10.5 | 23.0 | 638 |
| 201-225 | 92% | 11.2 | 23.0 | 676 |
| 226-250 | 88% | 10.6 | 23.3 | 708 |
| 251-260 | 100% | 11.1 | 23.3 | 728 |

- Rivals grow gradually, with no wall and no cliff. The longest losing run was 2 sets.
- There is always a next goal: titles, World League III, II and I, then World Cup titles and the list of 81 pairs.
- Variety of 260 sets: 126 calls (pairs who came for the Crown and old friends), 52 sets from the list, 45 league and cup sets,
  35 Arena sets.

**No balance law after the Crown was changed**, so no variants are shown. Two things to watch in human play: calls are about half
of all sets, and after the League ends the game is easy (92% wins).

## Checks

- `src/experimental/careerWorld/alphaGuide.test.tsx` and the existing tests of the touched screens.
- Release build in Chromium at 390x844 and 320x568, saved careers from set 1 to the end of the League:
  `scripts/qa/alpha-journey-screens.mjs`. No page errors, no sideways scroll. By hand with a script: the three help buttons open
  Skill Web, the training sheet and Gear; a chosen game plan is in the prepared set and survives a reload.

## Limits

- Auto only. No Manual play, no person, no iPhone or Safari.
- One career identity past the Crown. The road to the Crown was played once more for it and once for "none", because the saves at
  these points were needed; the 36 careers of the challenge were not run again.
- The help looks at results, not at why a set was lost.


## After-League mastery continuation (Alpha presentation-only refinement)

Once all four cups and the three divisions are won, Home and Career keep the actual World rivals mastery in sight: current round,
pairs beaten, and completed challenges across the three rounds. The next legal list encounter becomes the recommended Career
goal; its real remaining-plan objective is shown. An actual due Crown call or returning pair keeps its existing priority, and
the list resumes when its existing eligibility allows. Prepared or explicitly selected other sets and open events are not
replaced. Personal development ambitions still take precedence, and completing all list rounds does not invent another goal or reward.

The list, admission, draw, ranking, gear, rewards, saves and match balance are unchanged. The previously measured ~102-set normal
path to the Crown and ~200-set developed post-Crown League route are historical Auto evidence, not new measurements. The earlier
single-career late win rate near 92% is worth checking in a real playtest; do not retune it from this sample alone.
