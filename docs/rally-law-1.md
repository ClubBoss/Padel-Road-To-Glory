# Rally law 1: longer rallies at the first clubs (Career World TEST)

Chosen by the owner, 30 Dec 2026, from three measured variants ("lively rallies"). The first sets were lost and not won: 84 of 100 points of set 1 ended
with an error, 57 of them in the net, and every third point was over within three strokes.

**Why it was so.** A beginner has about -3 of skill where a plain drive asks for -9, and most balls are reached stretched, so every plain stroke missed 11 to 25% of the time.
On top of that a beginner accepted a 42% worse chance for the sake of a smash: smashes were every tenth stroke and a third of all errors.

**Mark** `rallyLawV1` in draft and setup, only on top of title ease 1. A set without it replays as before; no save is converted. A change of a number needs a new mark (`livePractice/rallyLaw.ts`).

**Rule.** All four players of a set get the same help. It fades club by club. The fourth club, Arena cups and every set after the Crown play as before.

| Club | Plain shots, skill | Smash, skill | Appetite for a risky smash |
|---|---|---|---|
| 1 | +6 | +8 | 60% of the usual |
| 2 | +4 | +6 | 70% |
| 3 | +2 | +3 | 85% |

## Measured
`scripts/early-rallies.ts`: `--capture` keeps the prepared sets of whole careers, `--measure --law=on|off` plays them again. Auto, 8 careers, 320 sets a row. A first fault is not a point.

| Set of the career | Strokes in a rally | Points over in 3 strokes | Won by a shot | Lost in the net | Points of ours | Sets won |
|---|---|---|---|---|---|---|
| 1 | 6.2 -> 9.0 | 37 -> 22% | 13 -> 27% | 57 -> 37% | 67 -> 66% | 81 -> 78% |
| 2-3 | 8.2 -> 9.3 | 24 -> 17% | 22 -> 36% | 40 -> 22% | 57 -> 56% | 68 -> 68% |
| 4-10 | 9.9 -> 9.5 | 20 -> 20% | 30 -> 43% | 35 -> 20% | 48 -> 50% | 48 -> 53% |
| 11-20 | 10.4 -> 9.8 | 21 -> 21% | 40 -> 45% | 26 -> 21% | 51 -> 52% | 58 -> 57% |

One standard error of a share of sets is about 3 points. Titles on Auto, 160 sets each: 56 -> 53%, 44 -> 44%, 66 -> 63%.
Eight whole careers reached the Crown at set 22.5 before and 23.3 after on average, about 1.3 of standard error each.

**By hand** (imitated, `scripts/title-hands.ts`, 4 careers, 160 sets a cell), first try at the title:

| | Club 1 before | after | Club 2 before | after |
|---|---|---|---|---|
| First evening | 53% | 61% | 49% | 59% |
| Usual player | 60% | 70% | 52% | 69% |
| Practised player | 59% | 74% | 73% | 88% |

A good hand is worth more, because an aimed shot now lands. The plan made for a style is still the best or level with the best against most pairs (2 careers, 60 sets a cell).
Rafa & Bea became easier, by about 4 to 12% of points depending on the plan: a wall lives on other people's errors.

## Tried and dropped
- Only fewer errors (+3, +4, 60%): rallies as long, but 11 of 100 points won by a shot in set 1.
- The longest rallies (appetite 40%): 11.0 strokes in set 1, 17 of 100 won by a shot, and a practised hand won the second title in 94%.
- No risky smashes and nothing else: 96 of 100 points end with an error.

## Not known
Whether people feel the difference, and whether the titles become too easy for a real thumb. That is for a phone and the closed test.
