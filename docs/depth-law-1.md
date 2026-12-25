# Depth law 1: builds you can feel, techniques you can see, rivals who keep growing (Career World TEST)

Owner's request, 25 Dec 2026: sporting depth (value of techniques, strong rivals, the partner's role, gear in Quick and on court) and
control on a phone. Measure first, then fix what is really weak. "Just adding stats" is not wanted.

**Mark** `depthLawV1: { v, rise, ranks }` in draft, setup and digest, only together with `kitLawV1`. A set without it replays as before;
no save is converted. A later change of any number here needs a new mark. Measured by `npm run -s match:depth` (`--late`, `--builds
--talents|--tech|--mates`, `--curve`). All numbers are Auto sets of simulated careers: they show walls and free wins, not fun.

## What was weak
| Fact | Measured |
|---|---|
| Late rivals stood still | athlete and partner reach about 2000 rating points by set 200, rivals stayed at 1385-1579: 39-40 of 40 sets won against five of the six kinds |
| Talent points vanished in the growth curve | nine points in one element changed the smash share from 12.5% to 11.7-15.0%, everything else was the same |
| Three techniques were almost never played | flat drive 1.1, net rush 1.8, soft angle 0.7 times a set at tier 3 |
| Quick was another game | its own engine: other weight of gear, no techniques, no partner manner, other rivals |

Not weak, left alone: the partner. Mateo, Sofia and Lucas change rallies (8, 12 and 9 strokes) and which plan suits the pair.

## The rule
- **Talent points are a character.** They move strength between the attributes after the curve (weighted sum unchanged) and add: Agility reads a
  hard ball sooner and is surer at the net and off the glass, Control is surer on almost every stroke, Power hits harder and smashes more.
- **A technique looks for its moment on more balls** (`wide`): flat drive also instead of a safe loft, net rush whenever the other pair is back,
  soft angle as a low short ball from inside the court. The kernel still plays it only when it gives the rivals less time.
- **The tour develops** with the number of sets of the career, never with the athlete's own strength: training, gear and merging still put you
  ahead. Only after the Crown. A club evening is level with the tour, a cup above it, an elite cup highest; Bruno & Alba stand lower and Santi & Clara
  higher, which offsets their styles only in part: Bruno's pair stays the hard evening. Above 1950 points better strokes no longer show in a rally, so the rest goes into reading the game.
- **Quick is the court set played by Auto out of sight** (`settleOnCourt`), saved, verified and paid by the same path as a set on court that is
  finished by Auto. A preparation without a court set (a trial partner) keeps the classic Quick.

- **A cup is played on court** (owner, 25 Dec 2026): Auto or by hand, no Quick and no "Finish automatically". Only a cup without a court set, for
  example with a trial partner, keeps Quick, so that nobody is stuck (`cupNeedsCourt`). Ordinary sets keep Quick.

## Before and after
Two careers, 20 sets a cell, sets won (share of points):

| | set 100 before | after | set 200 before | after |
|---|---|---|---|---|
| Bruno & Alba | 29/40 (57%) | 17/40 (51%) | 32/40 (62%) | 13/40 (48%) |
| Santi & Clara | 40/40 (73%) | 36/40 (63%) | 40/40 (72%) | 29/40 (57%) |
| Veteran pair | 40/40 (70%) | 39/40 (64%) | 40/40 (72%) | 22/40 (52%) |
| Glass cup | 40/40 (83%) | 23/40 (50%) | 40/40 (89%) | 39/40 (57%) |
| Overhead cup | 37/40 (63%) | 35/40 (56%) | 40/40 (69%) | 38/40 (58%) |
| Precision cup | 40/40 (83%) | 39/40 (62%) | 40/40 (84%) | 40/40 (58%) |

Techniques at tier 3 against an equal pair, 90 sets each (54% of points without any):

| | uses a set before | after | points after |
|---|---|---|---|
| Flat drive | 1.1 | 3.2 | 56.0% |
| Net rush | 1.8 | 7.9 | 56.5% |
| Soft angle | 0.7 | 13.2 | 57.3% |

Nine points in one element, equal pair: 57% Power, 53% Agility, 55% Control, 54% even. Smash share 17, 10, 14%; length of a rally 7.2, 9.2, 7.9.
Road to the Crown, the same two careers: 21 and 23 sets before, 22 and 22 after; the longest losing run 3 and 3, then 3 and 2.
Quick in the browser: 1.6 s, 3.7 s with a processor four times slower. The button says that the set is being played.

## Control with a thumb (Career World court only, `joystick.ts`)
- Near an edge the full throw is as long as the room there. Before, a lob could not be drawn in full from the bottom 48 px.
- The movement stick follows a thumb that went far, so turning back answers at once. Before, 55 px back after a long drag changed nothing.
- A thumb put down between two points counts when play goes on. Before, it was ignored until lifted.
- Turning from a drive to a lob through the middle keeps the hold. Lifting the thumb takes the stroke back.

Checked by touch emulation at 320, 375 and 393. **Needs a real phone:** comfort of the 60 px leash, size of the dial, speed of response, the edge swipe of iOS.

## Tried and dropped
- Taking the rivals' growth from our pair: the athlete's own smash disappeared as the career went on.
- A bigger smash bonus for Power: +7 points of share, the only right build.
- A soft angle as a high ball instead of a lob: 20 a set and worth nothing.

## Open
- Cups after about set 200 are still mostly won by a strong pair (19-20 of 20), though by fewer points. Reading is the only lever left and it is steep.
  Changed later on 25 Dec by whole court 1: 34 of 72 instead of 68 of 72 at set 200, see docs/whole-court-1.md.
- League, national and world rivals use the same rule but were not measured set by set.
- Income after the Crown falls a little with the lost sets; the thread that owns Cash measures it.
- Whether builds and rivals feel right must be checked on people.
