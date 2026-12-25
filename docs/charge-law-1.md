# Charge law 1: a stronger stroke takes longer and slows the player (Career World TEST)

Owner's request, 25 Dec 2026: the fuller the scale, the stronger the stroke and the slower the player, and it must not fill at once.

**Mark** `chargeLawV1` in draft and setup. A set without the mark replays as before; no save is converted. A later change of a number needs a new mark.

| | Before | Charge law 1 |
|---|---|---|
| Full stroke | 24 ticks (0.4 s) of holding | 48 ticks (0.8 s) |
| Slower player | nothing up to 55%, then down to 72% of the speed | evenly from the start, down to 66% |
| Faster ball | hardly visible: a held volley gained 10% | flight time of a held drive changes by up to half with the charge |

It counts only for a stroke the player holds. Auto, the partner and the rivals keep the short preparation, so Auto sets are identical.
A lob gains depth and precision, not speed. Power still fills the scale faster, tiredness slower.

## Measured (`scripts/charge-law.ts`, 500 sets a line, the pair moves by Auto)
Share of points won, first career set and a pair eight attribute points further. The error is about one point.

| Player | First set: before | after | Later: before | after |
|---|---|---|---|---|
| Auto | 65.1% | 65.1% | 61.3% | 61.3% |
| Drive, held from the rival's stroke | 61.0% | 61.3% | 63.3% | 62.8% |
| Drive, held 0.3 s later | 59.9% | 60.2% | 62.8% | 62.2% |
| Drive, held 0.5 s later | 59.9% | 60.5% | 62.7% | 60.3% |
| Lob, held from the rival's stroke | 64.6% | 65.8% | 53.8% | 52.3% |
| Lob, held 0.3 s later | 65.3% | 65.1% | 53.6% | 53.1% |

Ball speed of a held drive by quarter of the charge, m/s: before 20.0, 18.0, 17.9, 21.3; after 17.8, 18.4, 19.3, 23.1.

Limits: the simulated player always aims at the open side and never misjudges. Whether the wait feels right is a question for people.
