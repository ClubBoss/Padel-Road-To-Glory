# Road to the Crown: tournaments before the Crown (TEST)

Status: isolated developer TEST, draft for review. Not a player-facing rule, not merged, not published.
Open it on a local player build only: `/?preCrownTest=1`. It is a new career with its own storage, notes and backup files.
No existing career is migrated or changed. It carries the rating TEST laws ([unified-rating-test.md](unified-rating-test.md):
one rating +6/−2 with floor 0, confirmed forfeit, safe resume) and the W61 win-only tournament law. The two addresses
`?ratingTest=1` and `?preCrownTest=1` cannot be combined.

## The road

- Four clubs, in the existing order, with the existing champions. Entrants per club: 4, 8, 8, 16 (the player and the
  champion included).
- Each club has two events. An **Open** can be entered at any time, any number of times. Its champion plays the bracket like
  any other pair and can be knocked out early. A **Championship** opens at a player rating and is the only way to clear the
  club. Its champion's way to the final is set by the story: the road screen names whom they beat in each round.
- The player moves through a bracket only by winning the set on court. A lost or forfeited set ends the event. After a
  lost set the next entry is a new draw. After a forfeit it is not: the next entry to that event of that club has the same
  bracket, until a set of it is decided on court. Nothing else (tasks, challenges, gear, XP) moves a round.
- The other games of a bracket are decided from the two pairs' strength and a seed fixed by career, club and event number.
  No score, reward or record is made for them.
- The Championship final is the club's ordinary title set. Earlier rounds are ordinary club sets with ordinary rewards. An
  Open gives no extra reward.
- Ordinary club sets, cups and tours stay open and count for rating. They never advance a bracket. An open event waits.
- After the fourth club the road ends and the career goes on as before (Crown, World League).

## Opponents

- One pair of each bracket at least is a regular of that club. The champion is the existing one.
- The rest are the club's other regulars and pairs of the existing generated world, one slice per club (weakest first:
  ranks 0–20, 20–40, 40–58, 58–76 of 76 or more by starting strength). The strongest pairs are left for after the Crown.
- A world pair's total strength runs from the club's weakest regular to two points under its champion, split by the pair's
  own style. It plays on court in that style. Names are existing ones.
- Admission is the rating only. No gear or attribute wall.

## Rating thresholds and the club 4 champion (TEST values, not owner-approved rules)

Championship opens at rating **50 / 150 / 290 / 420** in clubs 1–4 (`ROAD_TITLE_AT`, `longTerm/preCrownRoad.ts`). In the
club 4 Championship the champion has **+4 power, agility and control** on top of their card (`ROAD_TITLE_EDGE`); Opens and
clubs 1–3 use the plain card. Both were chosen by the owner on 1 January 2027 as the next TEST, from 480 and the plain card.

**All figures under "Calibration" and "Careers with development" were measured with 480, the plain champion and a new draw
after a forfeit.** What the new values did is in "After the change".

## Where it lives

- `longTerm/preCrownRoad.ts`: draw, outcomes of the other games, round transitions, checks.
- The career stores only the open event and the set numbers that won its rounds (`roadV1`). The bracket is derived.
- A save is read only by this profile, and only if every stored win has its set in the rating ledger, won against the pair
  the draw gave, and every cleared club has its won title set there.
- A prepared bracket set carries its round (`roadGameV1`) and must name exactly the pair and strength of the draw. It is
  settled by the verified court record, once. There is no Quick result for it.
- Screens: `careerWorld/roadView.tsx` (Home ticket with one next match, matchday tag, result line and next button).

## Checks

- `longTerm/preCrownRoad.test.ts`: sizes, pools, determinism, champion reach, round transitions, invented wins refused.
- `liveSettlement/preCrownRoadAuthority.test.ts`: real court settlement. Entry, draw, resume after reload, refusal of a
  weaker pair, a later round, an invented win or title and a rival changed in the ledger; no second reward; forfeit ends the
  event; the title set exists only in a Championship final.
- In an Open the champion reaches the final in 79% to 86% of draws (2000 draws per club).
- Browser (Chromium, 320 and 390 wide, release build): entry, draw, reload, a set played on court, result, next round. No
  horizontal overflow and no page errors. No real phone.

## Calibration (first batch)

One batch of three whole careers, every set played on court with Auto. The athlete never trains and never upgrades gear,
so this is a **lower bound** of a real player, not an expected one. Run again with
`PADEL_ROAD_LONG=3 bunx vitest run src/experimental/liveSettlement/preCrownRoadAuthority.test.ts -t "goes from"`.

All three careers reached the Crown, in 351, 269 and 272 sets.

| Career | Club 1 (4 pairs) | Club 2 (8) | Club 3 (8) | Club 4 (16) | Final rating |
|---|---|---|---|---|---|
| 1 | 25 sets, 64% won | 41, 59% | 55, 55% | 230, 52% | 810 |
| 2 | 22 sets, 68% won | 29, 66% | 50, 62% | 168, 49% | 646 |
| 3 | 13 sets, 85% won | 56, 55% | 46, 63% | 157, 41% | 536 |

- Championship finals played to clear a club: club 1 took 5, 2 and 1; club 2 took 2, 1 and 3; club 3 took 1, 2 and 3; club 4
  took 11, 6 and 1.
- Championship entries in club 4: 65, 36 and 16. This is the long wall for an athlete who does not grow (attributes stayed
  at 16–17 each the whole road).
- Opponent variety: 7–10 different pairs in club 1, 15–23 in club 2, 20–21 in club 3, 22 in club 4.
- In an Open the champion was knocked out before a final the player reached 0 to 3 times per club.
- In club 4 both the rating and the bracket cost time: roughly the first third to two thirds of its sets were played while
  the rating climbed to 480, the rest to win a 16-pair Championship.

## Careers with development (second batch)

Nine whole careers, every set played on court with Auto and settled by the career's own writes, on the three career
identities of the first batch, so the brackets are the same. Nothing is granted: training, trainers, cases, upgrades and
skill points are only what the career earns and allows.

- **none**: nothing is spent, trained, worn or chosen.
- **normal**: 60% of Cash goes into the home, the weakest attribute is in training, the strongest kit is worn, skill points
  go into power, agility and control in turn.
- **optimized**: 90% of Cash into the home, skill points into control, and the tactic is picked for each pair's style. A
  heuristic, not a proven best play.

`none` and `normal` play the three tactics in turn. The first batch above always played the balanced tactic, which is why
it took 351 / 269 / 272 sets and this `none` takes 230 / 242 / 266. Compare strategies inside this batch only.

Sets from a new career to the Crown: **none 230 / 242 / 266**, **normal 100 / 92 / 96**, **optimized 93 / 95 / 100**.

Every cell lists careers 1 / 2 / 3.

| Club | Strategy | Sets | Won, % | Open sets (waiting) | Championship sets | Championship entries | Lost entries Open / Champ. | Different pairs | Rating at end |
|---|---|---|---|---|---|---|---|---|---|
| 1 | none | 17 / 16 / 17 | 71 / 81 / 82 | 15 / 13 / 10 | 2 / 3 / 7 | 1 / 2 / 4 | 5+0 / 2+1 / 0+3 | 6 / 8 / 10 | 62 / 72 / 78 |
| 1 | normal | 12 / 15 / 13 | 100 / 87 / 92 | 10 / 11 / 11 | 2 / 4 / 2 | 1 / 2 / 1 | 0+0 / 1+1 / 1+0 | 5 / 8 / 8 | 72 / 74 / 70 |
| 1 | optimized | 14 / 19 / 12 | 86 / 74 / 100 | 12 / 13 / 10 | 2 / 6 / 2 | 1 / 3 / 1 | 2+0 / 3+2 / 0+0 | 5 / 8 / 8 | 68 / 80 / 72 |
| 2 | none | 35 / 35 / 51 | 66 / 60 / 53 | 32 / 32 / 42 | 3 / 3 / 9 | 1 / 1 / 4 | 12+0 / 14+0 / 21+3 | 18 / 17 / 22 | 176 / 170 / 192 |
| 2 | normal | 24 / 18 / 22 | 83 / 94 / 86 | 21 / 15 / 19 | 3 / 3 / 3 | 1 / 1 / 1 | 4+0 / 1+0 / 3+0 | 12 / 11 / 16 | 184 / 174 / 178 |
| 2 | optimized | 22 / 18 / 19 | 91 / 89 / 95 | 19 / 15 / 16 | 3 / 3 / 3 | 1 / 1 / 1 | 2+0 / 2+0 / 1+0 | 12 / 11 / 13 | 184 / 172 / 178 |
| 3 | none | 48 / 60 / 34 | 60 / 55 / 71 | 45 / 56 / 28 | 3 / 4 / 6 | 1 / 2 / 3 | 19+0 / 26+1 / 8+2 | 18 / 20 / 19 | 312 / 314 / 316 |
| 3 | normal | 28 / 27 / 24 | 86 / 93 / 100 | 25 / 21 / 21 | 3 / 6 / 3 | 1 / 2 / 1 | 4+0 / 1+1 / 0+0 | 16 / 15 / 12 | 320 / 320 / 322 |
| 3 | optimized | 21 / 26 / 24 | 100 / 96 / 96 | 18 / 23 / 21 | 3 / 3 / 3 | 1 / 1 / 1 | 0+0 / 1+0 / 1+0 | 12 / 12 / 14 | 310 / 320 / 314 |
| 4 | none | 130 / 131 / 164 | 46 / 44 / 41 | 111 / 127 / 145 | 19 / 4 / 19 | 9 / 1 / 10 | 62+8 / 73+0 / 88+9 | 22 / 22 / 22 | 532 / 516 / 524 |
| 4 | normal | 36 / 32 / 37 | 89 / 97 / 92 | 32 / 28 / 33 | 4 / 4 / 4 | 1 / 1 / 1 | 4+0 / 1+0 / 3+0 | 15 / 14 / 16 | 504 / 504 / 520 |
| 4 | optimized | 36 / 32 / 45 | 100 / 97 / 84 | 32 / 28 / 35 | 4 / 4 / 10 | 1 / 1 / 3 | 0+0 / 1+0 / 5+2 | 17 / 17 / 17 | 526 / 504 / 528 |

What the athlete had at the end of each club (range over the three careers):

| Club | Strategy | Attributes P/A/C/E at end | Talent points | Techniques | Kit points | Items owned | Home |
|---|---|---|---|---|---|---|---|
| 1 | none | 6 / 7–8 / 7 / 7 | 0 | 0 | 0 | 8–9 | 1 |
| 1 | normal | 10 / 10 / 9–11 / 8–12 | 5–6 | 2–3 | 3.1–8.4 | 6–7 | 1 |
| 1 | optimized | 10–14 / 9–13 / 11–13 / 8–12 | 6–8 | 1 | 3.3–11.4 | 6–11 | 1 |
| 2 | none | 9–11 / 11–12 / 10–11 / 10–11 | 0 | 0 | 0 | 16–22 | 1 |
| 2 | normal | 15–16 / 15–16 / 14–17 / 14–16 | 7–8 | 2–3 | 5.2–11.4 | 14–17 | 1 |
| 2 | optimized | 16–17 / 15–17 / 15–17 / 15–16 | 9–10 | 1 | 5.2–11.4 | 13–19 | 1–2 |
| 3 | none | 13 / 13–14 / 13–14 / 13–14 | 1 | 0 | 0 | 24–31 | 1 |
| 3 | normal | 17–18 / 18 / 17–18 / 18–19 | 9 | 3 | 10.4–16.3 | 22–27 | 2 |
| 3 | optimized | 18 / 17–19 / 17–18 / 18–19 | 11 | 1 | 9–16.3 | 20–27 | 3 |
| 4 | none | 16 / 16 / 16 / 16 | 1 | 0 | 0 | 38–48 | 1 |
| 4 | normal | 19 / 20 / 19–20 / 18–19 | 10 | 3 | 13.2–17.3 | 27–32 | 3–4 |
| 4 | optimized | 20 / 20 / 19–20 / 19–20 | 12 | 1 | 13.6–17.3 | 27–35 | 4–5 |

Run again: `node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/qa/pre-crown-careers.ts <none|normal|optimized> <0|1|2>`.

### Where club 4 takes its time

- **Developed athlete: the rating.** 28–35 of the 32–45 sets are Open sets played while the rating climbs to 480. Five of six
  careers cleared club 4 with their first Championship entry, the sixth with its third.
- **Athlete without development, tactics in turn: the rating again**, but far slower: it wins 41–46% of sets, so the first
  Championship opens only after 112–146 of the 130–164 sets. The cause under it is opponent strength.
- **Athlete without development, balanced tactic only (first batch): repeated bracket attempts**, 65 / 36 / 16 entries.
- So the opponents, not the bracket size, decide how hard club 4 is, and a developed athlete wins 84–100% of its sets there.

## What moves the result on court (diagnostic)

What-if athletes against each club's champion, 200 sets per cell, Auto, no saves and no rewards. Figures are the share of
sets won, Open shape / Championship final. Run: `scripts/qa/pre-crown-strength.ts`.

| Club | Attributes each | No kit | Rare kit, level I | Legendary kit, level V |
|---|---|---|---|---|
| 1 | 6 / 10 / 14 | 59/47, 76/69, 79/77 | 65/73, 81/83, 84/91 | 85/85, 88/94, 92/93 |
| 2 | 10 / 16 / 22 | 44/55, 66/80, 80/89 | 66/77, 84/90, 86/95 | 92/94, 87/95, 88/97 |
| 3 | 13 / 19 / 25 | 43/45, 67/78, 70/85 | 66/64, 80/89, 88/94 | 91/94, 94/99, 96/99 |
| 4 | 16 / 22 / 28 | 19/20, 37/48, 47/50 | 35/43, 58/57, 71/74 | 80/88, 97/98, 94/98 |

- **Equipment** is the strongest lever. **Attributes** help, with diminishing effect. **Tactic** is noticeable: at club 3 net
  pressure won 82/92 against 67/78 for balanced.
- **Shape barely matters**: moving 6 attribute points into one axis did not beat an even build (agility did worse).
- **Talent points have no measurable effect** here: none, spread or all in one axis all won 63–66 / 72–78. Techniques were
  not measured alone.
- The tree of skills (PR 349) is a separate TEST and is **not** part of any figure here. "Skills" means today's talent ranks
  and techniques only.

A champion with more on the card, Championship final (developed 22 attributes and epic kit / part developed 19 and rare
kit / never developed 16 and no kit):

| Champion, per attribute above the card | Club 3 | Club 4 |
|---|---|---|
| plain card | 95 / 88 / 67 | 69 / 56 / 20 |
| +2 | 91 / 78 / 50 | 60 / 46 / 17 |
| +4 | 87 / 68 / 37 | 58 / 40 / 15 |
| +6 | 84 / 60 / 30 | 53 / 31 / 8 |

The developed careers above are stronger than this "developed" what-if (they also have trainers, talent and techniques),
so a stronger champion would probably slow them less than the table shows. That was not measured.

## Calibration result: the recommended configuration (built)

**4 / 8 / 8 / 16 brackets; Championship at 50 / 150 / 290 / 420; club 4 Championship champion +4 per attribute; a forfeit
keeps the bracket.** Natural champion in Opens; in a Championship the champion goes through every round of the other half,
and the road screen names whom they beat (no scores).

### Same identities, three strategies

Median (range) over three careers. Clubs 1–3 have the same rules before and after, so only club 4 differs.

| Sets to the Crown | 480, plain champion | 420, champion +4 |
|---|---|---|
| none, balanced tactic only (first batch) | 272 (269–351) | not played |
| none, tactics in turn | 242 (230–266) | not played |
| normal | 96 (92–100) | 89 (84–89) |
| optimized | 95 (93–100) | 87 (81–91) |

| Club 4 | normal 480 | normal 420 | optimized 480 | optimized 420 |
|---|---|---|---|---|
| Sets | 36 (32–37) | 25 (24–30) | 36 (32–45) | 28 (24–32) |
| Open sets while the rating climbs | 32 (28–33) | 20 (20–21) | 32 (28–35) | 20 (20–24) |
| Sets lost, % | 8 (3–11) | 8 (0–13) | 3 (0–16) | 7 (0–12) |
| Championship entries | 1 (1–1) | 1 (1–4) | 1 (1–3) | 2 (1–2) |
| Championship finals won / played | 3 / 3 | 3 / 3 | 3 / 4 | 3 / 5 |
| Rating at the end | 504 (504–520) | 464 (454–470) | 526 (504–528) | 472 (454–474) |

### Club by club (normal, 420 and +4)

| Club | Sets | Sets lost, % | Entries Open / Champ. | Lost entries | Rating at end | Average attribute at end | Strength of pairs met, average / highest |
|---|---|---|---|---|---|---|---|
| 1 | 13 (12–15) | 8 | 6 / 1 | 1 | 72 | 10 | 19 / 23 |
| 2 | 22 (18–24) | 14 | 7 / 1 | 3 | 178 | 16 | 28 / 32 |
| 3 | 27 (24–28) | 7 | 7 / 1 | 2 | 320 | 18 | 36 / 40 |
| 4 | 25 (24–30) | 8 | 5 / 1 | 2 | 464 | 19 | 47 / 62 |

Strength is power + agility + control. The athlete without development ends the clubs at attributes 7 / 10 / 13 / 16.

### Opponent ladder and difficulty jumps

| Club | Club regulars | Visiting pairs | Champion |
|---|---|---|---|
| 1 | 15–18 | 15–21 | 23 |
| 2 | 23–24 | 23–30 | 32 |
| 3 | 31–33 | 31–38 | 40 |
| 4 | 41–42 | 41–48 | 50 (62 in the Championship) |

- Each club starts where the previous champion stood, so the ladder has no hole. A visiting pair's court strength rises with
  its rating in the generated world (checked on the three identities). That world rating is a different scale from the
  player's rating; the player's rating only opens Championships.
- A developed athlete wins 86–96% of sets in every club (median): no spike. An athlete without development wins about
  81 / 60 / 60 / 44%: club 4 is their step.
- **The one sharp step is the club 4 final**, 62 against at most 48 in the earlier rounds. In these careers developed
  athletes still won 6 of 8 such finals. A +2 champion would be little different (what-if: developed 60% against 58% at +4, never
  developed 17% against 15%); the plain card gives 69% and 20%.

### Where the wait is rating and where it is the bracket

- Developed: **rating.** 71–88% of a club's sets are Opens played while the rating climbs. Championships are mostly won at
  the first entry.
- Without development: **the opponents.** They lose 40–56% of sets from club 2 on, so the rating climbs at about 2.8 a set
  (1.5 in club 4) against 5.4, and club 4 takes 63–88 Open entries.

### Other thresholds (a model, not runs)

Sets per club from the measured rating per set. It gives 89 for the developed road at 420 (measured 87–89) and 100 at 480
(measured 95–96). It keeps the number of Championship sets fixed, so it ignores the stronger final.

| Thresholds | Developed: clubs, total | Without development: clubs, total |
|---|---|---|
| 36 / 100 / 190 / 320 | 11 / 14 / 18 / 26 = 70 | 11 / 19 / 29 / 92 = 151 |
| **50 / 150 / 290 / 420** | 14 / 21 / 27 / 26 = **89** | 14 / 32 / 47 / 92 = **185** |
| 50 / 150 / 290 / 480 | 14 / 21 / 27 / 38 = 100 | 14 / 32 / 47 / 132 = 225 |
| 70 / 220 / 420 / 620 | 17 / 32 / 38 / 39 = 127 | 19 / 49 / 68 / 139 = 275 |

Higher thresholds make the developed road longer only by adding Open sets. A longer road that stays interesting would need
something other than a higher number, which this TEST does not add.

### Surrender

A forfeit keeps the bracket until a set of it is decided on court, with the rating floor at 0 and no other penalty. Checked
on the court settlement: the draw after reload, one surrender counted once, a changed or invented result refused.

## Readiness

| Criterion | State |
|---|---|
| Developed athlete reaches the Crown | yes, 6 of 6 careers at 420 |
| Athlete without development reaches the Crown | measured at 480 only |
| No free new draw by surrender | yes |
| Tests and CI on the TEST branch | see PR 356 |
| A person has played club 4 | **no** |
| Real phone, Manual play | **no** |
| Merges with current `main` | **no**: PR 336 itself conflicts with `main` (7 files); this branch adds `record.ts` |

## Limits

- No real player and no real phone. Auto only: a person playing Manual will win at a different rate.
- The athlete without development was not played again at 420 and +4.
- The strategies are scripts. "optimized" is one heuristic and came out level with "normal", which may mean the choices it
  optimizes do not matter much, or that better ones exist.
- Nine careers on three identities: ranges, not averages to rely on.
- The careers with development played only bracket sets. Cups and tours also count for rating and would change the wait
  and the repetition.
- The what-if diagnostic sets an athlete's strength directly. It is a measurement of the court, not a career.
- Restoring a local backup rewinds the rating and the road. A hand-edited local save is outside the TEST's scope.
- A lost Championship set means playing the whole bracket again.
- The convergence candidate uses a distinct Road backup kind (`padel-pre-crown-road-test-career-v2`) and separate notes while retaining the existing Road database and signed payload schema. A prior experimental export carrying the old shared rating backup label is refused, not silently migrated; use a new isolated Road export. Ordinary, W61, Rating, Road, Gear, Skill and combined Athlete profiles are reciprocally fenced.
- English only.

## Open questions

1. Is about 90 sets to the Crown long enough for a developed player?
2. "Do not weaken club 4 in advance": 420 lowers its rating gate (chosen on a decision card); its opponents are not weakened
   and its champion is stronger. If the gate should stay at 480, it is one number.
3. After a person has played club 4: keep +4 or go back to the plain card.
