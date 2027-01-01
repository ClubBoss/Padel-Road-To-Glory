# The Crown is defended

What happens after the last club title. Code: `careerWorld/crown.ts` (who comes and when), `longTerm/callPair.ts` (the pair on court), `careerWorld/CrownCard.tsx` (what the player sees). Tests: `careerWorld/crown.test.tsx`.

## Why

After the Crown a career met the same two Arena pairs in turn. In three simulated careers 73 of the sets 101-200 and 81 of the sets 201-300 brought nothing new, with up to 24 such sets in a row. The game already held a world of 96 pairs that grow and fade (`longTerm/npcWorld.ts`), but they could be met only in the National and World cups.

## The rule

- Two sets after the last club title a pair of the world comes for the Crown. The same career always meets the same pairs in the same order.
- **A win** keeps the Crown. The next pair needs two sets.
- **A loss** gives the Crown to that pair. The rematch can be played at once.
- **A second loss in a row**: another pair takes the Crown from them and comes two sets later. Nobody is stuck against one pair.
- **Every third call** a beaten pair comes back with another game: the one that gives least to the plan it was beaten with (`ANSWER`, from the plan and style table in `courtLaw.ts`). They come back at the earliest three calls later.
- A pair always plays at the same club of the four (`docs/ground-1.md`), so its court is part of who it is.
- During an Arena tour the call is played before the next set of the tour, and Home names it.
- After every second call an old friend comes first, and won calls open the cups: `docs/world-road.md`.
- A set played while the next pair is still on the way is not for the Crown, also when another pair holds it: a set of the list leaves the Crown where it is.
- The call is offered first on Match. Any other pair can still be chosen, and an unplayed call never expires.

What does **not** change: the club title stays won, a call pays what a repeated Arena set pays, it has the length of an Arena set, it counts as a club win toward the next cup, and it has no Quick because the Crown is played on court.

## Three games

| Game | Positions | Time at the net | Lobs | Smashes | Shots in a rally |
|---|---|---|---|---|---|
| `power` | attack | 50% | 5% | 20% | 7-8 |
| `agility` | deep | 35% | 25% | 5% | 11-17 |
| `control` | mixed | 40% | 20% | 15% | 8-16 |

Counted in 80 Auto sets a game, the same way as `HABITS` in `scouting.ts`; "You and them" shows them. The card sums to 42 like the cards of the two regulars. `CALL_GAP` in `livePractice/depthLaw.ts` keeps each game about as hard as an evening with the regulars; without it `power` won clearly more and `control` clearly less.

## The mark

`callV1 {v, id, name, style}` is written in the draft, the setup and the record. A set without it is prepared, replayed and paid as before. The save itself says who comes: `prepare` with `crownCall: true` is refused for any other name, before the pair has arrived, for Quick and for a revisit. `WorldBlock.crown` is optional, so a career from before starts with its first call.

## Measured

Three careers (two visit patterns), 330-345 sets each, every set on court by Auto. "New" is a chapter step, deed, award, star, item, home or person event, and now also: a pair met for the first time, a return with another game, the Crown lost or won back. A plain defence against a known pair and a lost rematch are not counted, and stars of the calling pairs are not counted on their own.

| Sets | Nothing new, before | after | Sets won, before | after |
|---|---|---|---|---|
| 1-100 | 42% | 29% | 62% | 61% |
| 101-200 | 73% | 44% | 51% | 54% |
| 201-300 | 81% | 51% | 39% | 45% |

Longest run without anything new after set 60: 15-24 sets before, 3-7 after. Calls won: 264 of 466.

The first version kept the Crown with one pair until it was beaten. One career lost 34 calls in a row to the same pair, so the second-loss rule was added.

## Not known

- Whether people feel the Crown as theirs. That is for the closed test.
- The world holds about 88 pairs that can come. A career meets most of them by set 350; after that only returns are left.
