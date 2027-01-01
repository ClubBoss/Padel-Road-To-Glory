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
  club. Its champion's way to the final is set by the story.
- The player moves through a bracket only by winning the set on court. A lost or forfeited set ends the event. The next
  entry is a new draw. Nothing else (tasks, challenges, gear, XP) moves a round.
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

## Rating thresholds (a hypothesis, not a rule)

Championship opens at rating **50 / 150 / 290 / 480** in clubs 1–4. In the code: `ROAD_TITLE_AT`,
`longTerm/preCrownRoad.ts`.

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

## Calibration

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

### Longer and shorter horizons (estimate, not measured)

Sets played in a club before its Championship opens, worked out from the first career's win rates and ratings, not from
new runs:

| Thresholds | Club 1 | Club 2 | Club 3 | Club 4 |
|---|---|---|---|---|
| 36 / 100 / 190 / 320 | about 12 | about 8 | about 1 | about 1 |
| 50 / 150 / 290 / 480 (built) | about 16 | about 26 | about 43 | about 75 |
| 70 / 220 / 420 / 700 | about 22 | about 52 | about 97 | about 177 |

With the low row the rating hardly matters after club 1 and the brackets alone set the length. With the high row the rating
becomes the main wait in clubs 3 and 4.

## Limits

- No real player and no real phone. Auto only: a person playing Manual will win at a different rate.
- The calibration athlete never grows, so club 4 looks harder than it is for a player who trains and upgrades.
- A forfeit costs 2 rating with floor 0, so at rating 0 it is a free new draw. Restoring a local backup rewinds the rating
  and the road.
- The Championship champion always reaches the final. This is a story choice and the draw line says who may come out of the
  other half.
- A lost Championship set means playing the whole bracket again.
- Rating notes on screen share their storage keys with the rating TEST.
- English only.

## Decisions for the owner

1. Horizon: keep 50 / 150 / 290 / 480, take a shorter or longer row, or wait for a human run.
2. Curated champion path in a Championship: keep, or let the champion fall there too.
3. Club 4 for a weak athlete: accept the long wall, soften its opponent band, or give a lost final a shorter way back.
4. Forfeit as a free new draw at rating 0: accept for now or close.
5. World pair strength bands per club.
6. Whether this road goes further than a TEST.
