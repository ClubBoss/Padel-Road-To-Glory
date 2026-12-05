# W19 Delta Masterclass — experimental handover
Base: 9fbb82d4186e30f79e66156f4c70a0579eb097a0. Branch: experiment/w19-delta. Draft PR #26. Do not merge or migrate existing careers without owner acceptance.

## W19.A — ADR
Choose an achievement-gated incremental career rather than a wholly passive sports battler. Only player-initiated matches can create sporting achievements. Cash and nonphysical development accrue between visits. Named rivals, canonical deterministic match traces, existing ledger, artwork and perk effects are reused. Delta has its own versioned, checksummed local save. Alpha/Beta/Gamma remain available. No production save schema change. Existing PracticeMatchView accepts an optional experimental receipt; unchanged canonical callers retain their prior behavior.

## Research and design rationale
Mechanic inspirations, not proof of retention, monetization or exact EV:
- Idle Miner Tycoon: https://kolibri-games.helpshift.com/hc/en/3-idle-miner-tycoon/section/79-boosts-cash/?l=en — idle reward and collection vocabulary.
- AdVenture Capitalist: https://screenzilla.helpshift.com/hc/en/5-adventure-capitalist/faq/42-i-m-not-earning-any-offline-progress/ — managers and offline collection. In Delta the manager is earned and optional, not required for offline income.
- Idle Slayer: https://idleslayer.com/press-kit — skill unlocks and quests. Borrow staged qualitative discoveries, not mandatory resets.
- Melvor Idle: https://store.steampowered.com/app/1267910/melvor_idle — offline progression and skills. Limit to one explicit development task in this slice.
- Fable: The Lost Chapters: https://www.gamespot.com/reviews/fable-the-lost-chapters-review/1900-6136243/ — general and specialized experience; Delta deliberately uses just one spendable development XP balance.
- Tap Titans 2: https://gamehive.helpshift.com/hc/en/3-tap-titans-2/faq/67-builds/ — build identity and skill-tree choices; no monetized respec or prestige.
- Clash of Clans: https://supercell.com/en/games/clashofclans/blog/release-notes/may-update/ — parallel upgrade work; avoid mandatory waiting for ordinary upgrades.
- Punch Club 2: https://store.steampowered.com/app/1161590/Punch_Club_2_Fast_Forward/ — training, combat styles, match planning and narrative motivation. Avoid mandatory day chores.
- New Star Soccer: https://www.newstargames.com/new-star-soccer — athlete identity, career, lifestyle and sporting skill.

## W19.B — delivered playable slice
Court, Workshop, Home, Athlete tabs; continuing contracts at $0/$6/$12/$24/$42/$60 per hour after actual first win and four champion clears. Eight-hour bank cap; collection and optional earned auto-collection. No clock-driven matches; no automatic advancement from mere cash. Every boss requires two local wins; failed challenges grant modest XP/purse and preparation diagnosis. Match openings and all three tactical continuations frozen in a saved draft; chosen continuation settles exactly once. Reload/replay cannot create another receipt.

Workshop: 1/10/max purchase; price in cents = 500 + 180*level + 35*level^2. Gear limit 15+10*cleared, max 55. Class fitting at 5/15/25/35/45/55; 10s first, 30s subsequent; old gear usable, cancel/refund. Existing racket art changes at first class. Three housing investments $25/$70/$180; rental and loft art, increasing study reward. Base axes and gear bonuses separated, additive default; percentage alternative tested (bounded 25%). Three signature perks use existing causal effects, base-axis prerequisites and 30 XP to learn; free learned-perk switching, not full attribute respec. Partner choice unlocks after first champion; chemistry and partner history remain earned. One nonphysical film review can coexist with fitting, passive income, matches; manual pause, resume, cancel. No mandatory work, hunger, energy or recovery queue in Delta; readiness fixed for simulation. Three short skippable narrative beats tied to actual history. Four named circuits and recurring arena titles; finite authored contents, not an endless content claim. No ads, purchases or competitive economy added.

Local save defenses: checksum, state bounds, transaction ids, frozen trace validation, clock high-water mark, bank cap, stale-tab write detection, discard explicitly on corruption. Not tamper-proof: forward wall-clock manipulation, local save editing and competing writes cannot be fully secured in a local-only experiment. Trusted server time and signed receipts are a future requirement if commerce or competitive leaderboards exist.

## W19.C — evidence and constraints
Benchmark: scripts/w19-delta-benchmark.ts. Six starts per variant and short horizon (5/15/30/60m), three backgrounds; same initial athlete seeds; reference runners use actual W18.1 engine. Beta 24s ordinary highlights and Gamma 55% highlight duration are modeled, not actual browser timing; opponent strength and economies differ; navigation inputs omitted. Delta uses real trace-duration model and deliberate starts; corrected Gamma exhibition count as an explicit match input. Six starts are insufficient for a statistical product claim. Simulation measures game economics, not retention. Long-run: 15 configs through 730 days (three backgrounds x five policies), plus 18 sensitivity configs through day 90 (three backgrounds x three income scales x two gear modes). Long-run policies use fixed per-visit match caps and 5m modeled windows; these are policy scenarios, not human behavior forecasts.
Verified first benchmark job: https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47548907387 (benchmark job success; first implementation). 30m mean encounters Alpha 14.83, Beta .35 47.17, Beta 1.0 47.33, Gamma 20.00, Delta 18.17. Delta win rate 34.89%, active cash $535.80, 8h offline $176. All 15 long careers passed invariants. All reached gear level 55 by D180; D730 cash approximately $146k–$595k. Halving income still maxed gear in 90-day sensitivity; no claim that economy is durable. Study and housing choices need stronger meaningful differentiation. Fix early rival pacing before promoting Delta; do not add exponential sinks merely to hide exhausted content.

Technical initial checkpoint: https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47547817549 (151 tests). Later code checkpoint 1be79bf670e4d9bb44521619d4087052fdfb1613 technical CI https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47549027931 completed success. W19 evidence workflow performs browser capture and exact-base reproduction independently. Legacy smoke failure at home-alternative-train_wall_drills is reproduced on untouched W18.1: https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47548827589. Existing canonical browser test was not disabled or changed. First Delta smoke reached viewport, fitting, study, home and saved draft reload; failed because the Next control is named Next, not Next point. Corrected selector, rerun status must be checked on PR. Browser evidence is automated; visual quality and play satisfaction remain owner validation.

## W19.D — owner playtest
Checkout experiment/w19-delta (not main); bun install --frozen-lockfile; bun run dev. Open W18.1 comparison lab, then Play Variant Delta (W19 experiment). My Delta career persists independently. Owner preview selector offers 11 disposable scenarios, never overwrites career: fresh start, accumulated income, first investment, equipment milestone, parallel projects, strong rival, defeat/preparation, victory/income, qualitative unlock, partner/story, simulated 8h return. Replay with a different plan on a new match, not the same receipt. Compare first-match clarity, loss diagnosis, time to meaningful reinvestment, return motivation and narrative interest against Alpha/Gamma/Beta. No subjective product pass inferred from simulation.

## Progressive content roadmap (targets, not measured timings)
5m: borrowed frame, first deliberate match, first micro-investment, free film review. 15m: first actual win/contract, first gear fitting, response to defeat. 30m: challenge first champions; discover partner and technique choices. 60m: next circuit and stronger named opposition. D1: first accumulated cash return and housing choice. D7: multiple rival styles and workshop decisions. These are implemented systems, timing not guaranteed.
D30: proposed partner-specific side missions and tournament format variety. D90: proposed regional invitations, coach story, rival counterbuilds, equipment families. D180: proposed world tour, relationship payoffs, housing trophies and distinct tactical formats. D365+: proposed recurring seasons with different opponents, rule modifiers, event goals and cosmetic identity; no forced reset. Beyond: authored content packs and rotating challenge pools, preserve earned career, test economy before adding monetization. No D30+ authored content claim in this slice.
Narrative: coach Elena and borrowed racket -> first recognition -> missing doubles partner photo (implemented); investigate former partnership across regions -> personal rivalry -> reconciliation/choice at championship -> renewable seasons with new rival stories (proposed). No long mandatory dialogue or story-gated ordinary matches.

## Hypothesis registry
Status values: Technically supported (T), Promising, human validation required (P), Inconclusive (I), Rejected with evidence (R), Deferred (D). Implementation alone is not evidence of product superiority.
| ID | Original hypothesis | Status | Evidence / residual limitation |
|---|---|---|---|
| H42 | Named rival ladder and champion progression | T | Real wins; four frontiers; exact-once draft |
| H43 | Meaningful defeat, targeted preparation and rematch | P | Diagnosis, XP and purse; evaluate frustration |
| H44 | Tactical adjustments between games or sets | T | Common opening and three saved branches |
| H45 | Match duration according to encounter importance | D | All short sets; different lengths not delivered |
| H46 | Optional direct athlete control | D | No direct-action gameplay in this experiment |
| H47 | Simplification of queue and mandatory maintenance | T | No required maintenance queue |
| H48 | Reduced exposed statistical complexity | P | Cash/XP and three axes; cognitive load unmeasured |
| H49 | Optional or sport-only employment | T | No mandatory job in Delta |
| H50 | Relaxed idle rhythm and meaningful background progress | P | Offline bank and film review; human rhythm unmeasured |
| H51 | Equipment upgrade levels and qualitative milestones | T | 55 levels, classes, first actual racket change |
| H52 | Reinvestment of sporting earnings into effectiveness and opportunities | T | Cash purchases alter projected axes and development |
| H53 | Continuing earned sporting income | T | Actual win unlocks rate; defeats preserve rate |
| H54 | Accumulation caps and manager convenience | T | Eight-hour cap, earned toggle |
| H55 | Micro-investments and optional bulk purchases | T | 1/10/max, exact ledger |
| H56 | Milestone-only fulfillment timers | T | Fittings with cancellation; ordinary steps instant |
| H57 | Equipment modifiers and athlete-stat architecture | P | Additive default vs bounded percentage tested; not definitive |
| H58 | Unified XP inspired by Fable | T | Single development XP resource |
| H59 | Perk prerequisites, specialization, respec and visual signatures | P | Learned perk switch; full respec and bespoke visual identity deferred |
| H60 | Parallel development and pause/resume training | T | Nonphysical study only; physical auto-pause deferred |
| H61 | Incremental housing and visible improvements | T | Rental/loft reused; only three investments |
| H62 | Simplified or removed maintenance resources | T | Fixed readiness; no recurring chores |
| H63 | Shared Cash and simple XP economy | T | No extra premium currencies |
| H64 | Future voluntary commercial rewards | D | Research only; no commercial implementation |
| H65 | Renewable equipment tiers without progress resets | P | Gated gear limits; finite 55 levels, not truly renewable |
| H66 | Long-term renewable career | I | Repeatable titles, but economy and qualitative content exhausted |
| H67 | Progressive mechanics discovery | P | Achievement-gated contract, perks, partners and manager |
| H68 | Sustainable qualitative content variety | I | Roadmap only; long-horizon saturation observed |
| H69 | Single-athlete identity and partner recruitment | P | Selectable partners after first title, no full recruitment quest |
| H70 | Alternative partner-growth depth models | I | Chemistry/history reused; alternatives not compared |
| H71 | Lightweight narrative-driven career motivation | P | Three achievement-linked chapters; retention impact unmeasured |

Recommendation: keep Delta as a high-priority experiment, not accepted production winner. W20 should test early win pacing and the quality of progression choices using real owner sessions, then add qualitative long-term sporting structures if Delta earns acceptance. No EV estimate or revenue forecast without observed evidence.
