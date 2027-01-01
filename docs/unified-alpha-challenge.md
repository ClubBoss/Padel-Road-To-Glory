# Unified Alpha TEST, continuation: sporting challenge and career pacing

Status: isolated developer TEST. Not merged, not published. On 1 January 2027 the owner accepted `hybrid` and `ladder` as the
basis of this TEST; nothing is accepted for ordinary careers. Base: [unified-alpha-test.md](unified-alpha-test.md) (PR #374), which stays a delivery of its own.
Same address on a local player build: `/?unifiedAlphaTest=1`.

## What changes against the base

| | Base (PR #374) | This TEST |
|---|---|---|
| Pairs of clubs 2-4 | their cards | `ladder`: a fixed gain by club and by who the pair is |
| Rating law | `fixed` +6/-2 | `hybrid`: depends on the rating and on the pair |
| Ledger | v3; only the last set's pair is checked | v4; every entry's pair, strength, round and event are checked |
| Match screen | no stakes | "Rating: win +7 · loss −2" before the set starts |
| Storage and backup | `..._unified_alpha_test_v1` | `..._unified_alpha_test_v2`; careers of the base stay where they are and are not read |

Unchanged: all five systems of the base, brackets 4/8/8/16, gates 50/150/290/420, prices, rewards, odds, currencies, Skill Web,
art, Academy, old careers and the default career. Everything stays playable without purchases.

## Strength of the clubs

Higher attributes alone do not make a pair harder: the court law flattens out, so even +7 on every attribute moved Auto's wins
from 91% to about 90%. What does work is the existing court value for "what rivals gained since their card was written"
(`depthLawV1.rise`, until now 0 before the Crown). One unit is about 58 rating points between two pairs. It is part of the signed
set, so a prepared set keeps it after a reload.

It depends only on the club and on the pair's role, never on the athlete, the number of sets or earlier results
(`longTerm/roadFields.ts`). Training, gear and skills keep their full worth.

| Field | Regular pairs, clubs 1-4 | Champion in an Open | Champion in the Championship final | Outcome |
|---|---|---|---|---|
| `card` | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | 0 / 0 / 0 / 0 | control, the base |
| `even` | 0 / 4 / 4 / 4 | 0 / 4 / 4 / 4 | 0 / 4 / 4 / 3 | played in full |
| **`ladder`** | 0 / 2.5 / 5 / 4.5 | 0 / 3.5 / 6 / 5.5 | 0 / 4.5 / 6.5 / 3.5 | **played in full, recommended** |
| `champions` | 0 / 0 / 1 / 1 | 0 / 5 / 6 / 5.5 | 0 / 6 / 7 / 4 | dropped on short sets: 91-92% wins and only more waiting |

The final of club 4 gets less because that champion's card already has the accepted +4.

## Whole careers to the Crown

Same three careers and seeds as the base, every set played on court by Auto. The 36 careers of the base are the control and were
not played again. Cells list careers 1 / 2 / 3 and the median.

| Strategy | Law | Clubs | Sets to the Crown | Wins | Losses | Championship entries |
|---|---|---|---|---|---|---|
| normal | fixed | base | 80 / 81 / 85 (81) | 95% | 3 / 4 / 5 | 4 / 4 / 5 |
| normal | hybrid | base | 81 / 83 / 77 (81) | 95% | 4 / 5 / 3 | 5 / 5 / 4 |
| normal | fixed | `ladder` | 113 / 96 / 109 (109) | 80% | 26 / 15 / 24 | 11 / 4 / 7 |
| normal | hybrid | `even` | 97 / 86 / 105 (97) | 84% | 17 / 8 / 21 | 5 / 5 / 4 |
| **normal** | **hybrid** | **`ladder`** | **116 / 98 / 102 (102)** | **83%** | **25 / 14 / 16** | **6 / 5 / 4** |
| optimized | fixed | base | 79 / 86 / 79 (79) | 95% | 2 / 7 / 3 | 4 / 5 / 4 |
| optimized | hybrid | base | 81 / 84 / 83 (83) | 93% | 5 / 8 / 4 | 5 / 5 / 4 |
| optimized | hybrid | `even` | 93 / 89 / 88 (89) | 87% | 14 / 11 / 11 | 5 / 6 / 5 |
| **optimized** | **hybrid** | **`ladder`** | **106 / 91 / 98 (98)** | **84%** | **19 / 12 / 15** | **6 / 5 / 6** |

By club, normal (median sets, share of wins):

| Law, clubs | Club 1 | Club 2 | Club 3 | Club 4 |
|---|---|---|---|---|
| fixed, base | 13, 92% | 18, 90% | 24, 97% | 24, 99% |
| hybrid, `even` | 11, 91% | 18, 78% | 27, 88% | 40, 82% |
| **hybrid, `ladder`** | 11, 91% | 16, 83% | 30, 84% | 48, 80% |

The base got easier as it went on; now it does not. In the six `ladder` careers with `hybrid`, an athlete who develops never lost
more than 3 sets in a row and never went more than 8 sets without a new best rating.

Rating for a set that is not in a Championship, by club:

| Strategy, law, clubs | Club 1 | Club 2 | Club 3 | Club 4 |
|---|---|---|---|---|
| normal, fixed, base | 5.3 | 5.1 | 5.7 | 6.0 |
| normal, fixed, `ladder` | 5.3 | 4.0 | 4.6 | 3.9 |
| normal, hybrid, `ladder` | 7.1 | 5.7 | 4.8 | 2.6 |

## Farming weak pairs

`farm` never enters an Open. It plays the weakest regular pair of the club in ordinary sets, with the optimized tactics, until the
gate opens, then the Championship.

| Law | Clubs | Sets to the Crown | Wins | The same law on the normal road, through Opens |
|---|---|---|---|---|
| fixed | base | 76 / 88 / 82 (82) | 93% | 81 |
| hybrid | base | 90 / 94 / 97 (94) | 91% | 81 |
| fixed | `ladder` | 105 / 90 / 97 (97) | 82% | 109 |
| **hybrid** | **`ladder`** | **123 / 125 / 154 (125)** | 78% | **102** |

Under `fixed` the weakest pair is as quick a road as the Opens, and on stronger clubs it is the quicker one. Under `hybrid` it costs
about 23 sets: in club 4 such a set brings 1.7 rating against 2.6 on the road. Ordinary sets still count, they are just not a shortcut.

## What training, gear and skills are worth

The same prepared sets against the `ladder` clubs, 240 sets each, with one part taken away. "Without training" leaves the
attributes an athlete gets from sets alone.

| Auto wins in club | Everything | Without gear | Without skills | Without training |
|---|---|---|---|---|
| 2 | 80% | 74% | 77% | 41% |
| 3 | 68% | 67% | 65% | 43% |
| 4 | 62% | 37% | 52% | 45% |

One standard error is about 3 points. Training is a real advantage in every club. Gear matters most in club 4. In club 3 neither gear nor skills alone
can be told apart from chance. In club 4 an athlete without all three wins 9% (80 sets).

## Dead ends

| Strategy | Law, clubs | Result |
|---|---|---|
| `late`: no development until set 150, then normal | hybrid, `ladder` | Crown at 208 / 200 / 204 |
| `none`: never trains, buys or learns | fixed, `ladder`, career 1 | club 4 at set 450, no Championship entry there |
| `none` | hybrid, `ladder`, careers 1 and 2 | club 4 at set 450, no Championship entry there |
| `none` | base, control | Crown at 203-583 in all six careers |

There is no trap: an athlete who neglected development for 150 sets and fell behind in club 3 recovers and wins the Crown about 50 sets after
starting. But never developing no longer works. Such an athlete wins club 3, then wins about 20% of sets in club 4 and its rating falls
from 320 to 196-258. In the base it got there by many tries. This follows the rule that an athlete develops as a whole; nothing
of it needs a purchase. The game does not yet tell a player who is stuck that training is what is missing.

Careers of `none` were stopped at 450 sets, so "never" is not proved, only "not in 450".

## Every entry of the ledger is bound

`liveSettlement/ratedRoad.ts` runs at every write and every load of this TEST's career.

- The strength in an entry is never trusted. It is worked out again from the club the player was in, the pair and its role.
- For a bracket set the pair itself is worked out: the whole road is walked again from the ledger and must end exactly where the
  career stands. An Open or Championship still moves on only by what happened on court.
- The number of sets and wins against each pair must agree with the career's own memory.
- Reload keeps the prepared set, its pair and its stakes. A forfeit costs at least 2, ends the event and is an entry like any
  other. A repeated settlement changes nothing.

Tests change, drop and reorder entries of whole roads for all four fields and are refused. The check takes about 0.1 ms per entry
(about 24 ms for 240 sets on the build machine).

## Checks

- `npm run preflight` on ten affected test files: 95 passed, 2 skipped; static lint and TypeScript clean. The full suite is CI on the pull request.
- Chromium, release build, 390x844 and 320x568: new career, restore of a copy, Career, prepared Open final and Championship
  semi-final with their stakes, court, reload in the middle (same pair, same stakes), forfeit, back to the road. At 390 one Open final was played by
  Auto to its result: shown stake +8, rating 190 to 198, the same after a reload. No page errors, no sideways scroll.

## Limits and open questions

- Auto only. No person, no Manual, no real iPhone. How a loss in club 2 feels is not known yet.
- Three careers per cell: good for the large differences, not for a few sets. `even` and `ladder` differ by about that much; `ladder`
  is recommended because the clubs and their champions grow step by step and the Championship stays the harder event.
- In club 4 a win pays only 3-5 under `hybrid`, and the club takes about 48 sets. It is the longest stretch without a new club and
  the first thing to look at with a person.
- Decided: `hybrid` and `ladder` are the basis of the TEST. Open: whether they hold up when a person plays.

Run again (`C` = 0, 1, 2):

```
P="node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs --import ./scripts/qa/replay-once.mjs"
$P scripts/qa/pre-crown-careers.ts <normal|optimized|farm|late|none> C 300 <fixed|hybrid> <card|even|ladder|champions>
$P scripts/qa/road-forecast.ts   # sample, forecast and roles: see the head of the file
```
