# Match Feel TEST

Status: isolated developer TEST, draft for review. Not merged, not published. On only under `/?unifiedAlphaTest=1` on a local
player build, in an English career set played on court. Ordinary and older TEST careers keep their court as it was.

## What the player gets

- **Why the point ended, large, at the top of the point card:** OUT, NET, TWO BOUNCES, OWN SIDE, OWN FENCE, FAULT, DOUBLE
  FAULT, BOUNCED OUT. The words are read from the recorded `PointResult`. The old line under it is unchanged. When fast Auto
  takes the card away at once, the word stays with "Point won" or "Point lost" until 1.3 s have passed.
- **The pairs and what is played for, before the first serve of a set:** the event (club set, round of a bracket, title set,
  cup, league), both pairs, what a win brings where a record says so, and the rating change when the career counts one. It
  leaves by itself after 3.6 s, takes no touch and holds nothing back. A pause or a touch ends it. It is shown once for a set:
  `localStorage` keeps the last 12 set keys (`padel-set-intro-seen-v1`), outside every career.
- **CLEAN or STRETCHED by Alex's racket** at 1× speed. From the recorded stroke: CLEAN is under 0.7 of the reach on a ball below
  20 m/s (the kernel's comfortable contact), STRETCHED is 0.95 of the reach or more (no pressure shot from there). Between them
  nothing is shown. No PERFECT, no bonus. In three sampled Auto sets about a quarter of contacts were under 0.7.

## Also fixed: the court stopped redrawing while an aim was held

In a career with a learned Skill Web, `foreseeAim` threw `DataCloneError` (the hero's court hooks are functions) on every frame
of a held aim while a ball was coming, and that frame was not drawn. Present before this change. The preview copy now sets the
hooks aside and puts them back. The live point, its inputs and its record are not touched (`aimForecast.test.ts`).

## Checks

- `careerWorld/matchFeel.test.tsx`, `careerWorld/aimForecast.test.ts`.
- Chromium, release build, 390×844 and 320×568: championship final and ordinary club set, start and points before and after;
  Auto speed-up, held aim by touch, pause and resume during the introduction, reload before the first point, end of a set.
- Not checked: a real phone, sound, a person's reading of the words.
