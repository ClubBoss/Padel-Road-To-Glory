# Live practice: read-only mapping to career contracts (future integration)

Status: reading only. Nothing in `src/core`, the store or the economy was changed. This
maps what the isolated live-practice kernel would need if it were ever wired to the career.
The live Google Sheets Atlas stays authoritative where it differs.

| Live practice input | Existing career contract | Mapping notes |
| --- | --- | --- |
| `build {power, agility, control}` 1-10 (5 neutral) | `PrimaryAxes {power, agility, control}` on `AthleteState.axes` | Same three shared attributes. A future adapter would normalise the career axis range to 1-10 around a neutral anchor. The kernel only reads these three numbers. |
| Racket feel (flatter arcs, scatter, reach) | `RacketSpecs` `powerMod`, `controlMod`, `maneuverabilityMod` (-15..+15), weight, balance | Additive and trade-off shaped, no Power Score. Mods could shift the effective axis by a small additive amount before the kernel reads it, so equipment never becomes a universal multiplier. |
| Other equipment slots | `EquipmentSlotId` (racket, bed, training_gear, desk, decor) and `getEquipmentAggregateEffects` | These modify recovery, XP and pay, not rally mechanics. No live-practice effect is proposed for them. |
| Permanent talent / training eligibility | `AthleteState.skills`, `perkMastery`, `loadout` | A permanent training-based talent could unlock a style or gesture (for example a pressure finish) only as an eligibility gate, never as a hidden stat bonus. |
| Style (balanced/attacking/defensive) | Archetype / loadout concepts | Style stays a tactical choice. It must not become a rank. |

Open contract questions for the Manager and Atlas: whether practice results may grant
any career reward (currently none, isolation is the point), and which axis range is canonical.
Constraints kept: permanent ownership, no new economy, no save writes from this route.
