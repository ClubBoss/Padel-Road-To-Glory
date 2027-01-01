# Unified Alpha TEST: every accepted system in one new career

Status: isolated developer TEST, draft for review. Not merged, not published, no rating law chosen.
Open it on a local player build only: `/?unifiedAlphaTest=1`. Any other host, path, value, repeat or a second TEST in the same
address shows "Invalid Unified Alpha TEST" and opens no save.

> This page describes the base TEST (PR #374). The continuation with stronger clubs and the strength-based rating law is
> [unified-alpha-challenge.md](unified-alpha-challenge.md); where the two differ, a build with that page plays what it says.

## What is in it

| System | Source | In this career |
|---|---|---|
| One player rating, forfeit, safe resume | [unified-rating-test.md](unified-rating-test.md) | yes, its own ledger shape (v3) |
| Road to the Crown: 4/8/8/16, 50/150/290/420, club 4 champion +4 | [pre-crown-road-test.md](pre-crown-road-test.md) | yes, unchanged values |
| 108 models with the new balance | equipment balance V1 | yes |
| Skill Web without slots | [skill-web/context-career-test.md](skill-web/context-career-test.md) | yes |
| Collection milestones and court mastery badges | recognition views | always shown, no address hash needed |
| Win-only Arena tours, task PP, daily cases, court mastery marks | existing | yes |

"Collection Mastery and linked rewards" was read as: show both recognition views and keep the awards that already exist (career
deeds for series and level V, task PP, mastery marks). No new payout was added: the milestones still say "No bonus rewards".

It is a new career with its own database, notes, backup kind (`padel-unified-alpha-test-career-v1`) and file name. The ordinary
career and the seven older TEST profiles cannot read it, and it reads none of them. Nothing is migrated. Academy, art, prices,
odds, currencies and the default career are untouched.

Two screens were corrected for road careers, because the old title meter opens nothing there: Career now shows
"Championship · Rating 148/150" instead of "Title set 8/8 pts", and the forfeit question names the event that ends instead of
"Title progress". This is also visible in `?preCrownTest=1`. Other careers show what they did.

## Checks

- **Brackets:** a draw is fixed by career, club and event, has no repeated pair, is the same after a reload and after a
  forfeit. A weaker pair, an invented win or title, and a changed pair strength on an open or just settled set are refused.
- **Rewards:** for six sets in a row the finished record was settled again from the same and from a second tab, and a stale tab
  tried to write. Cash, PP, cases, items, copies, task PP, daily use, XP, rating, road and world block stayed the same.
- **Progress:** gear and a skill bought between sets are in the next signed court set; the save re-encodes to the same bytes;
  eight profiles refuse each other in storage, backup, relabelled backup and restore.
- **Browser** (Chromium, release build, 390×844 and 320×568): new career, restore of a copy with 34 sets, Home, Career, Skill
  Web, collection, bracket set on court, reload in the middle of it, forfeit, back to the road; at 390 also one bracket set played by Auto to
  its result (rating 148 → 154, the final is next after a reload). No page errors and no sideways
  scroll on the screens looked at. The ordinary career refuses the copy.

Tests: `liveSettlement/unifiedAlphaAuthority.test.ts`, `liveSettlement/ratingLaws.test.ts`, `scripts/release-page.test.mjs`.

## The four rating laws

`liveSettlement/ratingLaws.ts`. Whole numbers only. The TEST plays `fixed`; the others exist for this comparison. A forfeit
never costs less than 2, and the floor is 0.

| Law | Win | Loss |
|---|---|---|
| `fixed` | +6 | −2 |
| `eased`: newcomer protection, then a smooth slowdown | +8, one less per 100 rating, at least +3 | 0 below rating 50, then −1 … −3 |
| `rival`: strength of the pair | +6 against an equal pair, +2 … +10 | −2 against an equal pair, 0 … −4 |
| `hybrid`: `eased`, moved by the pair | `eased` ±2, +2 … +10 | 0 below 50, then `eased` ±1 |

Pair strength is power + agility + control on its card. A club's champion counts as the rating that opens that Championship.

## Comparison: 36 whole careers

Three career identities, each with the same seed for every law; three strategies (as in the road report, with Skill Web instead
of talents). Every set is played on court by Auto and settled by the career's own writes. Cells list careers 1 / 2 / 3.
All 36 careers reached the Crown.

| Strategy | Law | Sets to the Crown | Median | Wins | Losses | Rating at the Crown | Rating per set | First Championship set in club 4 | Championship entries |
|---|---|---|---|---|---|---|---|---|---|
| normal | fixed | 80 / 81 / 85 | **81** | 77 / 77 / 80 | 3 / 4 / 5 | 456 / 454 / 470 | 5.7 / 5.6 / 5.5 | 77 / 78 / 78 | 4 / 4 / 5 |
| normal | eased | 81 / 79 / 77 | **79** | 77 / 75 / 74 | 4 / 4 / 3 | 450 / 444 / 440 | 5.6 / 5.6 / 5.7 | 74 / 76 / 74 | 5 / 4 / 4 |
| normal | rival | 89 / 82 / 88 | **88** | 82 / 80 / 83 | 7 / 2 / 5 | 449 / 451 / 458 | 5.0 / 5.5 / 5.2 | 86 / 79 / 81 | 4 / 4 / 5 |
| normal | hybrid | 81 / 83 / 77 | **81** | 77 / 78 / 74 | 4 / 5 / 3 | 448 / 443 / 438 | 5.5 / 5.3 / 5.7 | 74 / 79 / 74 | 5 / 5 / 4 |
| optimized | fixed | 79 / 86 / 79 | **79** | 77 / 79 / 76 | 2 / 7 / 3 | 458 / 464 / 450 | 5.8 / 5.4 / 5.7 | 76 / 83 / 76 | 4 / 5 / 4 |
| optimized | eased | 81 / 79 / 79 | **79** | 76 / 74 / 75 | 5 / 5 / 4 | 445 / 442 / 440 | 5.5 / 5.6 / 5.6 | 78 / 76 / 76 | 5 / 5 / 4 |
| optimized | rival | 84 / 88 / 79 | **84** | 81 / 80 / 76 | 3 / 8 / 3 | 454 / 443 / 443 | 5.4 / 5.0 / 5.6 | 79 / 85 / 76 | 5 / 5 / 4 |
| optimized | hybrid | 81 / 84 / 83 | **83** | 76 / 76 / 79 | 5 / 8 / 4 | 439 / 436 / 448 | 5.4 / 5.2 / 5.4 | 78 / 81 / 80 | 5 / 5 / 4 |
| none | fixed | 203 / 331 / 463 | **331** | 111 / 169 / 229 | 92 / 162 / 234 | 482 / 690 / 906 | 2.4 / 2.1 / 2.0 | 185 / 193 / 211 | 11 / 77 / 141 |
| none | eased | 403 / 467 / 463 | **463** | 203 / 239 / 228 | 200 / 228 / 235 | 478 / 521 / 508 | 1.2 / 1.1 / 1.1 | 204 / 281 / 340 | 47 / 80 / 66 |
| none | rival | 255 / 446 / 332 | **332** | 136 / 239 / 181 | 119 / 207 / 151 | 443 / 482 / 460 | 1.7 / 1.1 / 1.4 | 212 / 198 / 215 | 14 / 107 / 68 |
| none | hybrid | 490 / 583 / 526 | **526** | 266 / 301 / 258 | 224 / 282 / 268 | 459 / 458 / 436 | 0.9 / 0.8 / 0.8 | 221 / 281 / 348 | 105 / 83 / 25 |

Control, road TEST alone without the new gear and Skill Web, normal: 89 / 84 / 89 sets, 10 / 5 / 8 losses. This repeats the
earlier report exactly.

Median sets per club:

| Strategy | Law | Club 1 | Club 2 | Club 3 | Club 4 |
|---|---|---|---|---|---|
| normal | fixed | 13 | 18 | 24 | 24 |
| normal | eased | 11 | 15 | 24 | 29 |
| normal | rival | 13 | 21 | 24 | 28 |
| normal | hybrid | 11 | 15 | 22 | 32 |
| optimized | fixed | 12 | 19 | 25 | 24 |
| optimized | eased | 12 | 15 | 25 | 29 |
| optimized | rival | 12 | 19 | 27 | 24 |
| optimized | hybrid | 12 | 15 | 25 | 30 |
| none | fixed | 17 | 35 | 48 | 220 |
| none | eased | 11 | 32 | 58 | 355 |
| none | rival | 17 | 50 | 49 | 215 |
| none | hybrid | 11 | 35 | 64 | 406 |

What a win and a loss are worth against the weakest regular pair of the club, when the Championship gate is reached:

| Club (rating) | fixed | eased | rival | hybrid |
|---|---|---|---|---|
| 1 (50) | +6 / −2 | +8 / −1 | +5 / −2 | +8 / −1 |
| 2 (150) | +6 / −2 | +7 / −2 | +3 / −3 | +6 / −3 |
| 3 (290) | +6 / −2 | +6 / −3 | +2 / −4 | +4 / −4 |
| 4 (420) | +6 / −2 | +4 / −3 | +3 / −3 | +3 / −4 |

## What it says

1. **The law does not make the road longer for a player who develops.** Medians are 79–88 sets under every law, and careers
   under one law and strategy differ by up to 9. With three careers per cell, smaller differences between laws are noise.
2. **The opponents are too weak for a developed athlete.** With the new gear and Skill Web it wins 93–95% of sets and loses 2–8
   on the whole road (91% in the control). 83–85% of its sets are Open sets played while the rating climbs. That waiting, not a hard
   final, is the length of the road today. No rating law cures it.
3. **`fixed` stops measuring strength.** It breaks even at 25% wins, so an athlete who never develops and wins half the sets
   climbs to 690 and 906. Under the other three the same athlete stays at 436–521.
4. **`fixed` pays the same for the weakest pair as for the champion.** Ordinary club sets count for rating, so choosing the
   easiest pair again and again is the best way to a gate. `rival` and `hybrid` take most of that away.
5. **Without development the road stays open but long**: 203–583 sets. Every one of those careers still took the Crown, mostly
   by many tries at the last Championship. Its length is set by the champion and varies a lot between careers.

**Recommendation, not a decision:** try `hybrid` in the next TEST. It is the only one that both protects a newcomer and stops
paying for weak pairs, and a developed player's road stays about as long (81 and 83 against 81 and 79). Its price: an athlete who
never develops needs the most sets under it (526 against 331). For a longer and more interesting road, tune the strength of
opponents in clubs 2–4 against the new gear and Skill Web. Raising the gates would only add more sets that are won anyway.

## Limits and open questions

- Auto only. No person, no real iPhone, no Manual. "normal" and "optimized" are scripts that buy whatever is open, at 12 sets a
  day; they skip ordinary club sets, cups and tours, so choosing weak pairs on purpose was calculated, not played.
- Skills are bought between two home exercises, as the game requires. A player who forgets does it later.
- Three careers per cell: good for the large differences above, not for a few sets.
- A strength law is checked against the signed record of the last set only. Before `rival` or `hybrid` becomes a rule, the
  strength of older ledger entries should be bound too.
- To decide: the law; opponent strength; whether ordinary club sets should count for rating at all.

Run again: `node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs --import ./scripts/qa/replay-once.mjs
scripts/qa/pre-crown-careers.ts <none|normal|optimized> <0|1|2> 600 <fixed|eased|rival|hybrid>`. `replay-once.mjs` keeps the answer
of a repeated record check; three careers run with and without it gave byte-identical output.
