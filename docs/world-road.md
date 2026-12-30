# The road after the Crown

What the career is about between the last club title and its end. Elmar asked for a very long road of many small steps, "almost impossible to finish quickly" (26 Dec 2026), and said yes to a stronger and better paid World League; no other price or odds changed.

Code: `longTerm/rankedCup.ts` (`CUP_GATE`), `longTerm/rankedWorld.ts` (divisions), `careerWorld/guests.ts` and `guestStories.ts` (old friends), `careerWorld/worldPlace.ts` (the place in the world), `careerWorld/season.ts` (what the Season card says). Tests: `careerWorld/afterCrown.test.tsx`, `worldRoad.test.tsx`, `season` parts of `oneGame.test.tsx`.

## Why

The World League was the entrance: one won set in it opened all four cups, and the World Cup could be taken 14 to 33 sets after the Crown. Nothing came after it. The League itself was endless evenings against the two Arena regulars, for no more than an ordinary set.

## The stages

1. Three Arena medals, as before.
2. **Four cups, opened by sets won for the Crown**: Open 3, Regional 10, National 22, World 40. Any call counts, whoever holds the Crown, and the number never falls, so a defeat costs time and not progress. Each cup still needs the title of the one before.
3. **The World League, last.** It opens with the World Cup. Division III, II and I need 8, 10 and 12 won sets. Wins add up over events, a defeat takes none away, and an event that was left keeps the sets won in it. Winning Division I is the end of the road.

| | Pairs, by place in the world | `TOUR_GAP` | Cash, won / lost | Ranking points for a win |
|---|---|---|---|---|
| Division III | 17-32 | 60 | $150 / $45 | as a national event |
| Division II | 9-16 | 110 | $200 / $60 | as an event of the world tour |
| Division I | 1-8 | 140 | $300 / $90 | as a major |

An ordinary set pays what it paid. The pairs of an event are drawn from the career and the number of the event (`divisionPairs`), so leaving and coming back does not change them. They play their own game through the same mark as a call (`callV1`), together with `rankedEventV1.div`.

## The list of pairs (30 Dec 2026)

Elmar asked whether the road could be long because of a long list of pairs to beat rather than harder sets. It now is, after the Crown.

- The list is every pair of the career's world that has no story of its own (about 80), weakest first by the starting strength the world gives it. The order is the same for a career opened again (`careerWorld/ladder.ts`).
- While no pair has come for the Crown, the ordinary set is the next pair of the list. It is played on court, through the same mark as a call (`callV1`): strength, pay and length of any Arena set. Only the pair's name, home and way of playing differ. The two regulars and any other pair can still be chosen, with Quick as before.
- The list goes three rounds (about 240 wins). In the second and third the pair comes back with another game, and only a win with a plan that has not beaten it yet counts (the rivals' memory already keeps wins per plan). One round alone was over by about set 220.
- A set of the list leaves the Crown, its count of wins and the cups as they were. A call is told from a set of the list by `seq > crown.from` (the pair was due).
- Nothing new is saved. A pair is beaten when the rivals' memory holds a win over it, however it was met.
- A later round that is not finished stays. Every tenth pair is marked on the result and by an award; awards pay nothing.
- **A set that does not beat a pair sends them behind the other two open pairs** (30 Dec 2026). The three weakest unbeaten pairs are open; the next set is the one never met, or else the one met longest ago. A defeat is no longer followed by the same pair again.
- **Games taken stay** (first round): a beaten pair counts four, a pair still standing counts the games of the closest set lost to them (up to three). The Rivals' book shows the total and four marks by each pair, the result says when a lost set took more games than before. Both are read from the rivals' memory; nothing new is saved.
- Screens: Home and Match name the pair and its place, Result counts, Career > Pairs and the rivals' book hold the whole list by tens.

### Why losses, and not Arena tours

Measured before this change, two careers of 500 sets with tours and two without (`npm run career:news`): 157-171 sets of 500 brought nothing new, and 94-99% of them were **lost** sets. Without any optional tour the number was nearly the same (157-166 against 167-171), so repeated tours are not the cause.

Sets of 500 that brought nothing new, same careers before and after (with tours 0 and 1, then without): 171 → 160, 167 → 141, 166 → 112, 157 → 137. More games taken than before now counts as new in the measure, and is the only news of 10-23 sets a career. The same pair three sets running: 8-21 times → 4-9; what is left is a holder of the Crown and Arena tour retries. Sets 300-500 changed little: in rounds two and three nothing new comes of a lost set.

## Careers that were already there

- A career that has won a League set keeps every cup open as before.
- A career that has ever entered the League may enter it again at any time; its next event is in Division III.
- Events without `div` are the old League and are read, replayed and paid as before. Nothing is rewritten in a save.
- Profiles outside Career World keep the old order.

## Old friends

After every second call the pair that comes is not a rival for the Crown but one of ten pairs the player beat on the way: the regulars and champions of the first clubs and the Arena champion. Each has a story of five evenings with its own words before the set, after a win and after a defeat. No more than three stories are open at a time, so a pair comes back while it is remembered. The set has the strength and the pay of a call. The Crown is not at stake, and the story goes on after a defeat. They do not come while somebody else holds the Crown or while one of the first three Arena medals or a cup of an open tour can be played.

State: `inc.world.guests`, `{id: [evenings, sets won, calls played by then]}`, checked by `validGuests`. Careers without it are read as before.

## The place in the world

The list is shown from the day of the Crown: the result of the last club title says "You enter the world list", the Career tab has one line ("#161 in the world, about #155 with the Open Cup"), the Season has the ladder. Before the first event the player has no points and stands last. The place after a title is an estimate: the other pairs go on playing.

## Smaller things

- A closed event names the open Arena tour ("Finish the Mastery tour (2/3) or leave it") and has the button to leave it.
- A mentor's lesson about a plan that an open Styles tour has already used says that it waits; a run of three with Defence that breaks says that it starts again.
- Mateo says "five each" only when the meetings are near even.
- When a pair has come during an Arena tour, Home names that pair, because Match opens that set.

## Measured

Three simulated careers, every set on court by Auto, always the next step of the road (`npm run career:road`). A person also trains, watches and loses time in menus, so these are the shortest roads. Hours are rallies only.

| | Before, sets | Before, hours | Now, sets | Now, hours |
|---|---|---|---|---|
| Crown | 21-27 | 1.2-2.1 | the same | the same |
| Open Cup | 24-32 | 1.4-2.4 | 33-38 | 2.2-3.2 |
| Regional Cup | 29-50 | 2.0-5.3 | 74-86 | 7.1-8.1 |
| National Cup | 35-53 | 2.7-5.6 | 116-131 | 11.5-13.4 |
| World Cup | 41-60 | 3.3-6.4 | 191-230 | 19.5-24.1 |
| Division III | | | 206-244 | 21.2-25.9 |
| Division II | | | 226-265 | 23.9-28.6 |
| Division I, the end | | | 259-291 | 27.5-31.6 |

That is the fastest road. When a pair that has come is played before the next event, as the button on Home has it, Division I was won at sets 288-385 (measured before old friends also came in the League years, so now a little later).

Sets that bring nothing new (`npm run career:news`, the same three careers):

| Sets | Before | Now |
|---|---|---|
| 101-200 | 43-47%, mean 45% | 30-53%, mean 40% |
| 201-300 | 53-57%, mean 55% | 21-36%, mean 30% |

Longest run without anything new after set 60: 3 sets before, 3-4 now. What is still empty is mostly repeated Arena tours, which one career spent half of the sets 101-200 on.

## Before changing a number

The gap and the purse of a division are part of a finished set: a saved last result is checked against them, and with another number the career does not open. Once a build with the League is out, a new number needs a new mark. `CUP_GATE` and `DIVISION_WINS` only decide what is open and may change, but a career must never lose what it has.

## Not known

- Whether a person feels the road as long and moving, or only as long. That is for the closed test.
- Whether the evenings with old friends are read.
