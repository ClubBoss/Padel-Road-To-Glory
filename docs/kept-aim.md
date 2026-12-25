# Kept aim: what lifting the thumb means (Career World TEST)

Owner's request, 25 Dec 2026: when the thumb is lifted before the ball comes, the target should stay.

**Rule.** The aim and the strength reached stay until the stroke. The strength does not fill on by itself, and the player stays as slow as that
strength makes them (charge law 1, numbers unchanged). A new drag aims again and fills further. A tap drops the aim. It also ends with the
partner's stroke, with the point, or after 4 s of play without a ball.

**Record.** The input carries `racket.kept`, so a set replays tick by tick. Older records never have it and replay as before: no setup mark, no
save is converted. Auto, the partner and the rivals never use it.

## Compared (`scripts/kept-aim.ts`, 250 sets a line, a thumb that starts 0.3 s after the rival's stroke)
Share of the hero's strokes that were the aimed one, swings that missed the ball, and points won. The error is about 1.4 points.

| Lifting the thumb | lifted after | aimed | missed swings | points | eight attribute points later |
|---|---|---|---|---|---|
| forgets the aim (before) | 0.13 / 0.33 / 0.53 s | 19 / 32 / 40% | 3 / 14 / 37 | 64 / 62 / 63% | 61 / 61 / 60% |
| **keeps aim and strength** | 0.13 / 0.33 / 0.53 s | 56 / 59 / 60% | 41 / 42 / 44 | 60 / 59 / 59% | 57 / 58 / 57% |
| keeps the aim, strength fills on | any | 59% | 48 | 59% | 58% |
| swings at once | 0.13 / 0.33 / 0.53 s | 28 / 55 / 46% | 2101 / 1164 / 732 | 64 / 61 / 64% | 55 / 59 / 61% |
| never lifted | - | 59% | 48 | 59% | 58% |

- Keeping is worth the same as holding: no free strength, no change of balance.
- Swinging at once misses the ball most of the time. Filling on takes the choice of strength away from the thumb.
- This thumb always aims at one open corner and is no better than Auto here, as in `charge-law-1.md`; where to aim decides (`place-law-1.md`).

On court: the target stays marked while the aim is kept and until the ball comes down, the arm stays raised at the strength reached.
