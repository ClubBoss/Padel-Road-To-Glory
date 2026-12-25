# Honest aim and elements on court (Career World TEST)

Wave of 25 Dec 2026, before place law 1. Drawing and a read-only forecast: no shot, draw, tick, saved record or mark changes, so no save is touched.

## Aim: the area the ball can really come down in
Before, the circle under the aim always had the same size, and the real scatter was drawn only after the stroke.
- `PracticePoint.foreseeAim()` plays the real rule ahead on a copy of the point with the aim and the run the thumb holds now, up to the hero's
  contact. It returns the bounds of the scatter and the chance to miss, never the place where the ball will land.
- `careerWorld/aimForecast.ts` turns that into an area and a chance to stay in play. The area is drawn while the aim is held and through the wind-up.
- Under 90% (`RISKY`) the area turns red, its line is broken and the chance is written above it.
- It narrows with Control, a comfortable position, a full charge and a safer target, because the rule itself does.
- Nothing is drawn when the partner takes the ball or nobody reaches it.

Measured on 1,066 aimed contacts of three careers: the forecast was equal to the real scatter every time. Middle half width 1.09 m at set 12,
0.51 m at set 60, 0.46 m at set 150. Forecast against strokes that really stayed in:

| Set | forecast | really in | strokes |
|---|---|---|---|
| 12 | 97% | 99% | 141 |
| 60 | 87% | 89% | 47 |
| 60 | 91% | 93% | 30 |
| 60 | 99% | 99% | 289 |
| 150 | 89% | 81% | 21 |
| 150 | 93% | 97% | 115 |
| 150 | 99% | 99% | 362 |

Groups under 12 strokes are left out. One forecast takes about 0.3 ms on the build machine and runs at most every third tick.

## Elements: Fire, Air, Water, Earth
`careerWorld/courtElements.ts`. A learned technique leaves the racket with the sign of its element, a coloured trail with sparks, wisps, drops or
earth behind the ball, and a mark where it first comes down.
- Fire: flat drive, overhead finish. Air: net rush, glass counter. Water: soft angle, patient bandeja. Earth: reset lob.
- An athlete whose talents lean by two points or more to one element tints the trail of all their strokes; an even one does not.
- The ball itself stays yellow: the trail next to it is painted first. With reduced motion only the colour of the trail stays.

## Open
- Whether the red area makes people choose a safer aim, and whether it is seen under a thumb, needs a real phone and real players.
