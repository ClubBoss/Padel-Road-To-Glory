# Integrated Sporting RPG v1: functional maturity wave (A1, A2, A4, A5, C2)

Branch `local/rpg-maturity-119725f`, built on the verified baseline `119725f`. Not pushed, not merged.
Rollback is `git checkout 119725f`. Nothing from earlier kernels, saves or replays is changed.

## How to play it

```
npm run dev:career -- --profile=full
```
Then add `&rpgLive1=1` to the printed `/playtest` URL on loopback (127.0.0.1 or localhost).
A notice confirms the separate local career (`…_d23_rpg_v1` IndexedDB namespace). The normal save is untouched,
and "Back to normal career" drops the flag.

## What the player can now do in one career

| Capability | What exists now | Where it acts |
|---|---|---|
| A1 develop the athlete | Earned Athlete XP → points → permanent Fire/Air/Water/Earth ranks (existing selectors). Earth Endurance reserve stays the provisional TEST effect. | Every admitted ordinary Live set uses the earned build. |
| A2 choose a specialization | Two equal-budget techniques: Water · Soft Angle (existing) and new Air · Net Rush. Each: learn free after one finished set plus permanent rank 1 in its axis; equip for 1 refundable point. Both can be equipped. | Auto contacts only. Manual intent, explicit gestures and committed Manual shots are never rewritten. |
| A4 different sporting capability in real matches | One kernel identity, `racket-d23-rpg-v1` / `live-kernel-d23-rpg-v1`, composes Soft Angle, Net Rush, Endurance, rival profile placement and the racket vector. | Ordinary Live sets. Quick and title sets keep their usual rules. |
| A5 opponents that make choices matter | Every integrated set is prepared with a profile from the existing rival roster (e.g. Club Regulars all-rounders, Glass Retrievers). | The same rival placement policy that earlier ran only as a separate pilot. |
| C2 equipment variants | The earned first-case racket choice offers Standard, Control (−0.20 P, +0.20 C) and the new mirrored Power (+0.20 P, −0.20 C). Same tier, same total budget, no price, PP, reward or rarity change. | Ordinary Live only. |

The Matchday card "Live build for this set" lists exactly what the next set will execute (racket, techniques,
Endurance rank), read from the same state the frozen preparation uses.

## Net Rush (Air)

Reuses the 34-node design's Air branch and the existing rival `net_attacker` tendency selector. On an
unhurried Auto volley near the net, the hero may take the short far corner only when the ordinary court
probe (`preferSoftAngleA1(returnOpportunity(ordinary), returnOpportunity(alternative))`) says the return gets
harder. If the probe does not prefer it, the ordinary shot is played.

Rejected in this wave: Fire `power_finisher` as a hero tendency (it lowered points won by 20–30% on the
points where it fired) and a Bandeja Bite experiment (it either fired on almost every overhead and cost
points, or almost never fired). Both are removed; `HERO_TENDENCIES = ['net_attacker']`.

## Measured contextual differences (DISPOSABLE controlled comparisons)

Fixed seeds, intermediate career stage setup, one option changed per pair, the same kernel. These are
engineering measurements, not earned progression, balance evidence or player acceptance.

- **Net Rush activates where opponents come forward.** It fired in about 27% of points against net
  attackers and about 12% against lobbers (paired N = 1500). Points where it never fires are byte-identical.
  The test `livePractice/integratedRpg.test.ts` keeps this as a contract: activation vs attackers exceeds
  1.5× activation vs lobbers, and every changed point is a point where it fired.
- **Not universally superior.** Paired points won, only counting points where it fired: intermediate
  attackers 195 → 175, lobbers 95 → 92; advanced attackers 194 → 202, lobbers 83 → 92. The sign depends on
  opponent and stage. The contract test bounds the overall paired win delta below 8 percentage points.
- **Synergy is real but small.** Air + Water raises how often Soft Angle fires (7 → 17 of 1500 points)
  because Net Rush creates more net contacts. Soft Angle on its own is rare (4–10 of 1500).
- **Racket models (N = 800 per cell).** Against net attackers, Power produced 104 power attacks vs 86 on
  Standard and 84 on Control (+21%), and shorter points (818 vs 847 ticks). Win rates stayed within noise
  (47.8 / 48.6 / 48.0%). Against lobbers the differences are smaller still.
- **Equal-budget stat-only specializations** (all four elements) stayed within about ±2.5% of each other.

Plainly: the options change how rallies are played in specific situations, and none of them is a reliable
win button. Whether the difference is *felt* by a player is a human acceptance question this wave does not
answer.

## Contracts and authority

- New replay identity only; every existing kernel and replay hash is byte-identical (existing replay tests pass).
- `heroMasteryV1: 2` marks an integrated preparation. Older code rejects value 2 instead of misreading it.
- Tendency on any other kernel throws; Power model outside the integrated candidate is refused by setup
  validation, candidate save decoding and the authority action.
- RpgState gets optional `learnedNetRush` / `activeNetRush` (absent unless used). No migration; old saves decode unchanged.
- Changeover is disabled for integrated sets. Settlement keeps the bound-finish rule of the other D23 marks.

Tests added:
- `liveSettlement/integratedRpgAuthority.test.ts`: flag gate; a fresh in-memory career plays real sets,
  earns the racket offer, chooses Power, invests Agility, learns and equips Net Rush, plays an integrated set,
  checkpoints, resumes, verifies, settles exactly once, unequips with refund; earlier routes stay closed.
- `livePractice/integratedRpg.test.ts`: tendency whitelist and kernel guard, determinism, Manual
  preservation, labelled disposable controlled comparison.
- `waveX2/IntegratedRpgUi.test.tsx`: Net Rush block states (EN/RU), three-model racket choice only when
  integrated, Matchday build lines.

## Checks

`npx tsc --noEmit` clean · `npm run -s lint` 0 issues · full `npx vitest run` 1611 passed, 8 skipped, 1 todo
(one earlier full run timed out three long authority tests at the 5 s default under load; they pass alone and
on the rerun) · `npm run build` succeeds.

Browser (loopback, full profile + `rpgLive1=1`): notice shown; the admitted set saved `heroMasteryV1: 2` with a
roster profile; the set was finished through "Finish automatically" and settled as a Live result on
`live-kernel-d23-rpg-v1`; Athlete XP produced a point, invested in Agility, Net Rush learned through the UI;
Equip correctly disabled with no free point. The racket choice was verified in the authority test, not in the
browser (it needs the first won set).

## Limitations

- Technique effects on winning are within noise; the differences are in how and where points are played.
- Net Rush unlock gate (one set + Agility 1) mirrors Soft Angle for equal budget; it is not the full 34-node gate tree.
- The candidate runs in its own save namespace; moving it into the normal career is an integration decision.
- Quick and title sets do not use techniques or racket models.
- No on-court cue for Net Rush yet (Soft Angle has one).
- Human acceptance has not happened and is not replaced by these tests.

## For SigmaDot (shared kernel and replay ownership)

New identity `racket-d23-rpg-v1` / `live-kernel-d23-rpg-v1` registered in `liveSettlement/record.ts`. The
shared `hit()` path gains branches guarded by `rpgKernel`; with any other racket version the code path and
results are unchanged. Antigravity `dfaeceb` D3/E4/F2 files are not touched.
