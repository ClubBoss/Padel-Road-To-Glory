# Skill web: design and developer TEST

Status: **TEST and proposal. Nothing here changes the game.** No career can carry the new effects, no save changes, no UI.
Node list for the UI: [`nodes.json`](nodes.json) (generated from `src/experimental/skillWeb/manifest.ts`).

## 1. What exists today

| Area | What the code does |
|---|---|
| XP | A finished set gives 12 XP for a win and 10 for a loss. |
| Levels and points | Short profile: 8 points at 10 to 160 XP. Long profile: 100 levels, but only 3 more points (levels 12, 25, 45), 11 in total. |
| Skill ranks | Power, Agility, Control: +1 on court per rank. Endurance: every energy cost gets smaller. Home drills add a rank at 30 and 90 effort. |
| Techniques | Seven in the catalogue (five admitted, Reset Lob and Patient Bandeja in the second catalogue). An equipped one costs 1 point, at most three. Tier follows the rank of its element. Requirements count skill ranks, not trained attributes. |
| Talent shaping | Careers with the depth law also move strength between attributes and add touch and reading from the same ranks. |
| Talent preview screen | 14 nodes. Only Soft Angle is live; the others have no physics. |
| Equipment | Adds to court numbers. It never qualifies a skill. |
| Respec | Older rule: 25-set cooldown, $40 for each remaining set to skip it, after the Crown. Careers with daily tasks: free once in 24 hours after the first club title. Learned techniques are kept. |

Measured on matched contacts and Auto rallies (these shaped the effects):

- A comfortable waist-high drive flies at the same speed with Power 5, 9 or 14. Flat Drive is held by net clearance.
- A smash is already at the speed limit, and a tired smash at the lower tired limit.
- In Auto, overheads are about half of the hero's contacts. Plain drives are 5 to 7%, volleys 3 to 7%.
  Passives that read only drives or volleys would almost never fire, so most of them read smashes and bandejas too.
- The Reset Lob height is very sensitive. 1% longer flight added about 3.5 points of rally win share, 8% about 12.

## 2. The tree

34 nodes, the size of the Atlas 34-node candidate, no filler added.

| School | Attribute | Foundation | Passives | Signature | Version A / B | Capstone |
|---|---|---|---|---|---|---|
| Fire | Power | 5 ranks | Clean Transfer, Heavy Contact | Flat Drive | Deep Pressure / Efficient Drive | Vibora Whip* |
| Air | Agility | 5 ranks | Early Split-Step*, Quick Recovery | Net Rush | First Step / Light Feet | Net Poach Timing* |
| Water | Control | 5 ranks | Line Discipline, Calm Hands | Soft Angle | Fine Touch / Easy Touch | Chiquita Dip* |
| Earth | Endurance | 5 ranks | Grounded Stance, Rally Reserve | Reset Lob | Deep Reset / Economy Lob | Iron Rhythm* |

Hybrids, all six pairs: Overhead Finish (Fire+Air), Glass Counter (Air+Earth), Patient Bandeja (Earth+Water),
Heavy Angle* (Water+Fire), Sustained Attack (Fire+Earth, opposite), Moving Placement (Air+Water, opposite).

`*` = proposal: no effect, cannot be bought, nothing buyable depends on it.

Changes from the candidate:

- Water's "Sharp Angle" is replaced by **Fine Touch**. A sharper angle would move the target, which does nothing for a hand-aimed shot.
- Glass Counter and Moving Placement now ask for Quick Recovery, because Early Split-Step is not built.
- Passives were moved to the shots that happen (see the measurements above).

Kinds of purchase: passives are small steps on an ordinary shot; signatures are techniques (take one of three slots);
A/B versions are mutually exclusive (more effect for the same energy, or the same shot for less); hybrids need both schools.
Baseline shots, Auto and Manual stay as they are, and no node moves a hand-made aim. Effects of one kind never add up:
the largest eligible one counts.

## 3. Levels, points and gates (proposal)

**Curve.** Level 1 to 25 are the thresholds the game already has. From 25 to 30 the growth of each step eases from 2% to 3.5%,
then stays at 3.5%. At about 11 XP a set:

| Level | 25 | 30 | 50 | 75 | 100 |
|---|---|---|---|---|---|
| XP, this proposal | 401 | 494 | 1068 | 2641 | 6358 |
| XP, long profile today | 401 | 488 | 939 | 1822 | 3270 |
| Sets, this proposal | 36 | 45 | 97 | 240 | 578 |

**Points.** One per level, 100 in all. Buyable today 144 (168 with the proposal nodes), so the tree cannot be filled.
XP gives points only, never attributes or power.

**Gates.** Player level, the athlete's **own trained attributes** and earlier nodes. Equipment and bonuses from the tree never count.

| Node | Costs | Level | Own attribute | Also needs |
|---|---|---|---|---|
| Foundation | 1, 1, 2, 2, 3 | 1, 4, 8, 15, 25 | none | |
| Passive | 1, 2, 3 | 6, 16, 30 | 5, 10, 15 | foundation 1, 3, 4 |
| Signature | 1, 2, 3 | 5, 20, 45 | 5, 15, 20 | foundation 1, 3, 5 |
| Version A or B | 3 | 30 | 15 | signature 2 |
| Capstone | 3 | 60 | 20 | foundation 5, signature 3, passive 2 |
| Hybrid | 1, 2, 3 | 12, 30, 55 | 5, 10, 15 in both | both foundations 2, 3, 5 and the named nodes |

**Other proposed rules.** No cooldown on any node. Three active techniques, as today. Respec free once in 24 hours, knowledge kept,
version A or B chosen between matches. No new currency, decay or paid reset.

## 4. The TEST

`src/experimental/skillWeb/` plus one optional field on the court build (`livePractice/skillTestHooks.ts`).
The field holds functions, so no saved setup, record or replay can carry it. The kernel refuses it outside the ordinary
technique kernel and for anyone but the hero. Without it the court behaves as before. The node data is not in the production bundle.

`bun run test src/experimental/skillWeb` checks every node marked `test` on a matched contact: same ball, same athlete, node off and on.
`bun scripts/skill-web/report.ts 4000` runs the measurement below (about 5 minutes).

### One measurement: rally points won, Auto, 4000 points a row (noise about ±1.5)

Own attributes 8 / 14 / 20, rivals 3 higher, rivals without skills. "Existing only" is the same idea with skill ranks and today's techniques.

| Build | Early, Lv 25 | Middle, Lv 55 | Late, Lv 100 |
|---|---|---|---|
| No skills | 46.0 | 49.9 | 51.2 |
| Fire + Air, existing only | 53.6 | 62.9 | 54.3 |
| Fire + Air, with new effects | 52.5 | 65.3 | 57.2 |
| Earth + Air, existing only | 49.9 | 61.9 | 50.9 |
| Earth + Air, with new effects | 48.2 | 65.0 | 55.1 |
| Water + Earth, existing only | 50.3 | 62.4 | 51.8 |
| Water + Earth, with new effects | 49.6 | 63.5 | 53.8 |

Version A against B, late build: Efficient Drive 57.2 / Deep Pressure 57.3; Light Feet 57.2 / First Step 57.1;
Fine Touch 53.8 / Easy Touch 54.1; Economy Lob 55.1 / Deep Reset 56.0.

What it says:

- Early, a point in a passive is worth less than a point in a foundation rank (about 1 to 2 points of win share lower).
- From the middle on, the new effects add 1 to 4 points of win share. No school pair dominates.
- No version is the obvious pick, but most differences are too small to see in match results.

## 5. Limits

- Auto only. Manual players were not measured, and techniques do not fire for a hand-aimed shot.
- Rally points with stamina carried between them, not careers or full matches. Rivals have no skills.
- Matched contacts prove the effect happens, not how often it matters.
- No UI, so no screenshots. No respec, save format or migration was built.
- The six proposal nodes have no effect.
- Net Rush and Soft Angle read the new windows only on courts with the depth law; older careers pick them the old way.

## 6. Definition of done

TEST (this change): the manifest and the validator agree; every node marked `test` changes a matched contact; nothing changes without
the hooks; tests, typecheck, lint and build pass; nothing is reachable from a career.

Before it can be a game: Elmar approves the curve, points and costs; the choices are saved in a versioned career field with a
new law mark; new careers only unless a migration is approved; UI from `nodes.json`; Manual and Auto played on a phone;
re-measured with whole matches.

## 7. Open questions for Elmar

1. Take the curve: levels 1 to 25 as today, level 100 after about 580 sets instead of about 300?
2. Early passives are weaker than a foundation rank. Keep it (attributes first, specialization later), or make early passives stronger?
3. Is +1 to 4 points of win share enough to feel a specialization, or should effects be bigger?
4. Should gates count trained attributes, as proposed, instead of the skill ranks that techniques ask for today?
5. New careers only, or also existing ones?
