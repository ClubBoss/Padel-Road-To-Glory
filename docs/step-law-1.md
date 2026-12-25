# Step law 1: the player obeys the thumb (Career World TEST)

Owner's remark, 25 Dec 2026, played on an iPhone: "the player does not listen to me perfectly when walking, as if the game was not fully handed to me."
Rule: while the thumb is down on the movement side, only the thumb moves the player. Help comes back when it is lifted.

## What was in the way

| Cause | Before | Now | Needs the mark |
|---|---|---|---|
| Length of the drag to full speed | 48 px; a usual drag of 25 px gave 42% of the speed | 26 px; 25 px gives 95% | no |
| Slanted drag: angle between the thumb and the way on the screen | 21° | 10° | no |
| Resting thumb, up to 8 px | the game went on moving the player | the player stands | no |
| Thumb kept down from one point to the next | lost until it was lifted and put down again | goes on leading | no |
| First touch of a rally at 1x | time slowed to 30% for a quarter of a second | no slowing; it stays when a fast Auto set is taken over | no |
| Turning back at full speed, until the player goes the other way | 317 ms | 217 ms | yes |
| Waiting for the serve, 18 to 33% of the time | the player stood still whatever the thumb did | walks, unless the player serves | yes |
| 0.25 s after the hit | 47% of the speed | grows evenly back to 100% | yes |
| Safari: text loupe, swipe back from the left edge | could cancel the touch | the court refuses them while the ball is in play | no |

Touch to a visible step (2 px) sideways: 100 ms before, 83 ms now, of which the thumb itself needs about 10 to leave the dead zone.

**Mark** `stepLawV1` in draft and setup, only on top of place law 1. A set without it replays as before; no save is converted. A later change of a
number needs a new mark. The drag length and the angle are read before the input is recorded, so they are free to change.

## What still slows the player, on purpose
- Holding a stroke: evenly down to 66% (charge law 1). The swing itself, 5 ticks before the ball: 47%.
- Tiredness, and the walls and the net.
- After the thumb is lifted the pair's own Auto leads again at once.

## Measured (`scripts/step-law.ts`, 900 sets a line)
Share of points won. The person runs where Auto would send them, some time late, and leads the whole rally. The error is about 0.7 of a point.

| Player | First set: before | now | Eight attribute points further: before | now |
|---|---|---|---|---|
| Auto | 66.5% | 66.5% | 62.5% | 62.5% |
| Person, 0.1 s late | 65.5% | 66.8% | 60.4% | 63.8% |
| Person, 0.25 s late | 65.1% | 65.4% | 58.1% | 60.7% |
| Person, 0.1 s late, also walks before the serve | 65.5% | 67.7% | 60.4% | 62.4% |

Leading by hand used to cost points against Auto; now it does not. Braking harder also during the swing was tried and taken out: the player stopped
short of the ball and lost about two points.

## Open
- Whether 26 px and the angle feel right, and whether Safari keeps the touch at the left edge, needs a real iPhone.
