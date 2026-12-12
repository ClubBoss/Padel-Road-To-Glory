# Live practice and the B+ career: read-only mapping (corrected in Masterclass V)

Supersedes the Masterclass IV version, which used the historical five-slot equipment model (bed, desk, decor)
and a hypothetical 1-10 attribute range. Nothing in `src/core`, the stores, the economy or any save is changed.
The live Atlas remains authoritative; this is verified against repository source at `d67ece5` plus this branch.

| Live practice input | Actual B+ contract | Mapping |
| --- | --- | --- |
| Hero Power/Agility/Control | `AthleteState.axes` (permanent, integer, roughly 4-15 observed) | `SetupAthlete.permanent`. Alone decides talent eligibility (`rpgMatchInput`, permanent axis >= 5). |
| Equipment | Six B+ functional slots, `archiveBonus(loadout)`, additive into one triple inside `effectiveAxes` | `SetupAthlete.effective` is permanent plus that one additive triple. Slots are never added again, no duplicate bonuses. Historical bed/desk/decor items are not used. |
| Partner | `PARTNERS_CATALOG`, `getPartnerGrowth().effectiveAxes`, `partnerChemistry` | Second near athlete's effective axes. Chemistry (0-100) becomes `Build.sync`, which shortens or lengthens the partner's reaction by up to 2 ticks around 60. |
| Rival pair | `deltaRival` axes (one triple for the pair), `getRivalProfile().styleKind` | Both rivals get the pair triple. `net_crushers` maps to Net Pressure, `glass_retrievers` to Patient Defense, otherwise Balanced. |
| Tactical plan | `MatchPlan` | Hero side style (`net_pressure` to Net Pressure, `patient_defense` to Patient Defense). |
| Talents | `s.rpg` learned/active mask, `signature` | Frozen into `SportingSetup.talents` with `kernelEffect: 'none'`. Talents are contextual point effects in the Auto engine; the live kernel has no talent hook and this wave adds none. |
| Scoring | Core short-set rules (`validShortSet`) | `LiveSet` drives them; tests replay live sets through the core validator. |

## Scale: the kernel is relative, career axes are not
Kernel `Build` is 1-10 with 5 neutral. Career effective axes reach about 21 for an advanced hero. Three mappings were compared
(`scripts/sporting-setup.ts`, `docs/game-feel/setup-calibration.txt`, 60 kernel sets per cell, Auto engine = same career projection over 60 seeds):

| Stage | Auto engine set win | raw clamp | field-relative | field-steep | rival-anchored |
| --- | --- | --- | --- | --- | --- |
| early (hero 4/6/5 vs rival 4/4/4) | 63% | 52% | 60% | 75% | 52% |
| intermediate (12.4/13.1/12.7 vs 14/13/13) | 15% | 40% | 27% | 22% | 22% |
| advanced (18.1/19.1/21.4 vs 14/14/13) | 98% | 37% | 53% | 58% | 52% |

Raw clamp saturates 10 of 12 axes from the intermediate stage and is non-monotonic (advanced 37% below early). The relative mappings keep ordering
without resets or tier boundaries. Superseded by the Masterclass V convergence update: default is `pair-relative` (see `docs/live-practice-masterclass-v.md`): early 62%, intermediate 0%, advanced 68% against Auto 63/15/98.
Honest limit: even the steep mapping cannot reproduce a 98% advanced advantage. The kernel's attribute effects are small by design (single axis at 10 is worth about 5-6 points),
so the live set under-expresses late-career strength. That is an integration decision (kernel gain), not something tuned here to match Auto.

## Integration facts handed over by the integration thread
- A live record in `state.draft` fails `deserializeDelta`; keep it outside the draft.
- `state.last.match.sportingEngine` must equal `state.sportingEngine` (B+ is `causal_v4`).
- Cup objective v3 reads `event.causalExchange`, so glass and overhead score 0 for live events; a live-aware objective is needed.
- Forged but self-consistent records pass structural validators; use outcome-level replay (setup plus inputs, compare winner, cause, hits, ticks).
No settlement, reward or career mutation is implemented here.
