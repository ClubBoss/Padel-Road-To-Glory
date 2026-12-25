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

## Words on the court (25 Dec 2026)

Two walk-throughs of the game by simulated players found labels that said what failed and not what to do. `careerWorld/courtWords.ts` now holds the Career World lines, English only:

- A missed swing says "Move closer to the ball" or "Wait for the ball", a refused power shot says "Move closer for a power shot", a cancelled aim says "Hold right to aim again".
- The aim spread in metres is gone from the match, because the area on the court shows it. A line appears only after a hit with less than 90% chance to stay in: "Aim further from the side" or "Aim shorter".
- The key-points label is a button: one touch returns the set to 1x and keeps it there.
- Before the first serve of a match of one or two games the status line shows "15 · 30 · 40 · game". The deciding point says "Next point wins the game" in place of "GP".

These lines are about the controls. They never say where to play or what the rivals will do. A first title to two games takes about 17 points and two minutes of rallies at 1x; that is its format, not a slowdown, so it was left alone.
