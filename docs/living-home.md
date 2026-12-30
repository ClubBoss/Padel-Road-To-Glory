# Living Home

The home rules began as a trial and are now part of every **new ordinary career** of the release build, next to the club rating, daily cases and upgrades by hand. A career started earlier keeps its own rules: nothing is migrated. The separate trial career still exists for those earlier careers.

## New ordinary careers

- Created with `delta.livingV1` and the mark `delta.livingEnrolledV1`. The trial has the block without the mark, so a save or a copy file of one never opens as the other (`incExtension`, `adoptLiving`; `careerFile.ts`).
- No `Trial` tag, and no door to the trial in Settings.
- A minute of home training counts for the daily task `Do 2 drills at home`, the skipping rope too.
- A match that asks for stronger gear also offers a ready upgrade by hand.
- The hint after repeated losses stays, as in earlier ordinary careers.

## The trial

A separate career with its own save. With the mark off it is not reachable.

- Release build: the row at the top of Settings opens the trial and brings the main career back (`careerWorld/careerChoice.ts`). The choice is remembered on the phone, because a home-screen icon always asks for `/`; a yellow `Trial` tag in the top bar shows which career is open. `/?career=living` still opens it by address and remembers nothing.
- Copies: a trial copy is named `padel-living-home-…`. Each career refuses a copy of the other. The small notes a phone keeps for one career at a time (unopened cases, cards met, side) have a separate key in the trial.
- Internal profile: Career World marks plus `livingHomeV1=1`. Database suffix `_living_home_test_v1`.
- Code: `src/experimental/livingHome/`. `rules.ts` (training, numbers, saved block `delta.livingV1`), `demands.ts` (what titles and cups ask), `hook.ts` (ties to the career clock and sets), `LivingHome.tsx` (sheet, demands card, room things).
- Numbers are part of saved careers. Once a build with them is out, a new number needs a new `v`.

## Training

One long training of one exercise. Full energy is 2 hours and gives 150 effort, multiplied by the trainer of the attribute. It goes on while the game is closed, waits during a match and can be stopped or changed at any time without losing anything. When the energy ends the athlete lies down for 30 seconds. Nothing starts again by itself. Matches never need energy.

Four exercises, one for each attribute: push-ups, footwork, wall ball, skipping rope. Combined ones open in homes 3, 5 and 7 and split the same effort between two attributes. Endurance uses the common scale up to 30; its two court ranks open at 12 and 18.

A set gives 40 effort times the trainer to the attribute in training, or 20 flat to one attribute in turn when nothing is trained. Match XP no longer buys attributes.

## All directions

| Asks | Weakest attribute | Gear strength |
| --- | --- | --- |
| Club titles 1 to 4 (also two wins) | 5, 8, 10, 12 | 1, 3, 6, 9 |
| Open, Regional, National, World Cup | 14, 16, 19, 21 | 10, 12, 14, 16 |
| World League III, II, I | 22, 22, 23 | 17, 18, 19 |

Second and third level of a technique need 15 and 20 in its attributes. Every missing demand is shown with a button that leads to it. A title set that has begun is always played out.

`npm run career:living -- 120 5` (Quick, five careers, median set of each club title):

| | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Everything | 5 | 11 | 15 | 24 |
| No training | 11 | 33 | 57 | 97 |
| No gear | never in 120 | | | |
| Matches only | never in 120 | | | |

`npm run career:living -- 120 5 12` (the same five careers as a new ordinary one plays, 12 sets a day; `without home` is an ordinary career before this change, with the simulated player's short drill every sixth set):

| | 1 | 2 | 3 | 4 |
| --- | --- | --- | --- | --- |
| Without home | 8 | 16 | 31 | 61 |
| Everything | 5 | 11 | 15 | 24 |
| No training | 11 | 33 | 55 | 86 |
| No gear | never in 120 | | | |
| Matches only | never in 120 | | | |

A player who starts a short drill after every set in the old rules wins the titles at 8, 15, 20 and 28, so the home rules do not speed up an attentive career by much and slow down one that skips training. No number was changed.

The whole road on court (`npm run career:road -- <career> 1 420 --new` and with `--home`; one or two careers each, so read it as a scale and not as an average), set at which each step is reached:

| | Crown | National Cup | World Cup | World League I |
| --- | --- | --- | --- | --- |
| Home rules | 17 to 19 | 88 to 91 | 143 to 147 | 300 to 314 |
| Without, short drill every sixth set | 23 | 101 | 167 | 241 |
| Without, short drill after every set | 22 | 95 | 163 | 212 |

## Stand-ins and open points

Push-ups and skipping rope now use four authored exercise frames, painted with the athlete’s current look and clothing; the rope is drawn between the handles. The remaining drills still move the standing athlete in code until their approved frames arrive; see [art-5-handover.md](art-5-handover.md). Equipment is painted (`public/assets/career-art/gym`) and changes its look at trainer levels 10, 50 and 100. The new look arrives in a box (see below). The road after the Crown has been walked by Auto only. Not seen on a real phone.

Phone check: `LIVING=1 npx tsx scripts/qa/phone-careers.ts <folder>`, then `LIVING=1 CAREERS=<folder> node scripts/qa/phone-audit.mjs`.

### A new thing comes in a box

`delivery.ts`, `DeliveryBox.tsx`, `delivery.css`; the trial only. A new career starts with an empty mat and a free box with the starter kit. When a trainer reaches level 10, 50 or 100, its next thing waits in a box in the training corner; several waiting things share one box. Opening it shows the new thing beside the old one, the old one goes into the box and the new one takes its place. A tap ends the scene early, and reduced motion skips it. The trainer works from the moment it is bought: the box changes only what is drawn. What was already unpacked is a note in localStorage, not a saved field, so losing it only skips the surprise. A career played before this shows its things without boxes.

While an exercise runs, the things that raise its effort are lit (`using` of `Equipment`). Footwork goes over the cones or the ladder (beside the mat while a box stands on it), and a rope that lies on the floor is hidden while the athlete skips with it. Nobody lifts the dumbbells: that needs new frames.

### Home decisions and returns (mobile browser)

Training shows one exercise, its attributes, next level and energy. Exact effort rates (including the split of a combined drill) are in Training details. Invest previews the rate of the **Living** exercise, not ordinary careers’ short-drill reward. New exercises are named when the next home actually unlocks them. The room plan keeps individual stations in Gym breakdown; funding uses the quoted one-level buy or the existing even bundle. Moving shows the room actually bought. Ending a running sponsor contract takes an explicit confirmation, not a second close icon.

On signed 10- and 30-set Living careers at 320×568 and 390×844, paying for 10 levels deducted $75.81; paying for 23 deducted $409.80, respectively. Both careers moved to the next house using their own collected income, without new sets or kit changes. On a cold, clock-advanced second-day visit, one completed wall-ball session was reported; on day seven, no stale gain or automatic restart. Browser evidence, not measured real-world retention or a physical-phone test.
