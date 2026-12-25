# Kit law 1: equipment worth wanting, a partner of the athlete's own level (Career World TEST)

Owner's request, 25 Dec 2026: every item must be useful and wanted, nobody should finish the game with closed cases, and the partner
must be about as strong as the athlete, a little weaker or a little stronger, never the one who carries the pair.

**Mark** `kitLawV1` in draft, setup and digest: `{ v, bare, points, mate }`. It freezes what the athlete is without gear, what the kit
adds and the partner's distance. A set without the mark replays as before; no save is converted. A later change of any number here needs a new mark.

## What was wrong
| Fact | Measured |
|---|---|
| A kit almost vanished in a long career | whole kit +29 to +31 rating points at set 300; opened cases added +2 of them |
| Small slots | wristband, jersey and shorts gave a quarter of a racket or less |
| Merge levels and outfits | did not count in title sets and cups |
| Partner against Alex | from -198 to +47 rating points: a burden later, a crutch early |

## The rule
- **Points of an item** (`bplus/kitPoints.ts`, one source for the court and every screen): series and rarity set the size, the slot sets the
  share, level V equals the next rarity at level I. A whole outfit adds its bonus.
- **On court** (`livePractice/kitLaw.ts`): the points are added after the growth curve, so an item is worth the same to a beginner and
  to a champion. Ordinary sets, title sets and cups use the same rule.
- **Rivals wear a kit too** (`RIVAL_KIT`): club by club more, most in a title set. It is taken from the pair instead of being given to the
  rivals, so rallies keep the range for which the shot table was measured.
- **Partner** (`MATE_STEP`): the partner keeps the shape of their attributes and their manner, but stands at -60, -30, 0, +20 or +40 rating
  points from the dressed Alex, by the rank of the pair (so a better kit lifts both); up to +60 after years together. It is counted anew
  for every set, so a pair cannot drift apart. The partner tab shows it as a bar: just below you, your level, just above you.

## Before and after
Sets to the Crown on court, Auto, plans in turn, the same four careers (`career:court`); in brackets the longest losing run:

| Habit | Before | After |
|---|---|---|
| Opens everything, wears the best | 24, 22, 21, 23 (2-3) | 21, 23, 22, 23 (3-4) |
| Wears the first item of each slot | 24, 25, 28, 20 (3-7) | 25, 22, 21, 25 (3-5) |
| Wears nothing | 24, 36, 34, 23 (3-13) | 25, 45, 39, 40 (4-12) |

The same with 60 simulated careers (`gear:value`), new rule, median: best 25, free cases only 26, first 30, nothing 39 sets. The Crown stays
reachable for everybody, so the free career is whole. Partner against Alex there: -80 to +40.

After the Crown (4 careers, `--late`), what opened bought cases add over the free ones, in rating points:

| Set | 50 | 100 | 200 | 300 |
|---|---|---|---|---|
| Before | +18 | +10 | +2 | +2 |
| After | +54 | +51 | +45 | +86 |

So before the Crown the difference is made by wearing and changing gear; bought cases pull ahead later.

Tried and dropped: a title-set rival kit of 3.5 in the fourth club. Fully dressed careers took 25-29 sets and lost up to nine finals in a row; now 2.7.

One item in an empty slot: from +12 (common wristband, series 1) to +155 rating points (legendary racket, series 4) at level I.

## Looked at and left alone
A cheaper bought case (8 PP a tier instead of 12): 33 instead of 23 opened by set 300, but the advantage of opening them stayed the
same (+89 against +86 rating points). No price, odds or income changed.

## Limits
- That people *want* a case is a question for people. The simulation shows only that a closed case now costs something.
- Quick sets after the Crown still use the older gear values.

## Again
`npm run -s gear:value` (habits), `-- --late` (long careers), `-- --items` (each item); on court `npm run -s career:court -- --gear=best|first|none`.
