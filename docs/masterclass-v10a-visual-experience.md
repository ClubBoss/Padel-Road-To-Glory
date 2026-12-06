# V10.A Sunny Pixel Sports RPG

The V10.A flag changes presentation for the existing Delta career. The immutable V9.A comparison commit is `3128ac9d6b7e2bd0d43c69d0b23249ef44a3a2a2`. Start both games on the same host with separate ports or on the candidate host with the separate route namespaces. Keep the same flags in a comparison.

| Experience | Route |
| --- | --- |
| Exact V9.A, earned rackets and three-review batch | `/delta/?v9a=1&gear=earned&prep=auto` |
| V10.A, same controls and direct reveal | `/delta/?v10a=1&gear=earned&prep=auto` |
| Optional bag on either route | Add `&reveal=bag` |
| Russian, sharing that route’s save | Add `&lang=ru` |
| Single manual review or existing rewards | Omit `prep=auto` or `gear=earned` independently |
| Cash-only keepsake control or manual development focus | Add `&reward=cash` or `&guided=0` respectively |

For a fresh career use a new browser profile or private window. If running both variants in the same private session, open each exact route once and keep its tab for the session. Actual starting seed is generated when the career starts. Automated comparisons fix that clock and use matching decisions.

## Reproduction

Run `bun install --frozen-lockfile`, then typecheck, lint, test, `bun run balance:sim` and `bun run build`. The V10.A GitHub workflow checks out the exact comparison, builds both versions and runs `scripts/smoke-masterclass-v10a.mjs` against two production servers. For a local run set `SMOKE_URL`, `V10A_BASELINE_URL` and `PADEL_BROWSER_ROOT` to the candidate URL, baseline URL and directory containing Playwright. Optionally set `PADEL_CHROMIUM` for a system Chromium binary and `V10A_OUTPUT` for evidence output. Paths prefixed with `fixture` within screenshot filenames are separately labelled accelerated career states. The fresh paths run through the UI with an empty save.

## Product decisions

Atlas §§47.43–47.57 describe the owner’s response to the dashboard, Claude’s reproduction and the Manager’s constraints. The baseline replay reproduced the dense hierarchy, indistinct action shapes, hidden resumed bag and sparse equipment comparison. The current release remains a low-risk control. A color-only revision would preserve layout and affordances that are part of the problem. A broader new application or asset migration would cost more, complicate matched verification and displace sporting work. The selected shared visual layer uses the original art and current actions across the connected career. It can be reverted by route and involves no persistent data migration. Improved enjoyment, continuity and commercial appeal are hypotheses for owner and participant testing.

The projection reuses existing effective-stat calculations and transactional equip functions. A pending game remains authoritative. The UI previews a draft-free copy and never writes a selection unless the player clicks Equip and the existing guard succeeds. Reward presentation uses the settled event and its saved `opened` flag. Cash exchange is preserved and visible. The receipt during historical playback refers to the saved reward. A bag cannot grant credit or reroll. The existing prepare, queue, pause, stop and offline code remains authoritative. No product decision depends on the art donor. A future renderer can consume existing `careerAppearance` with semantic character, racket and outfit IDs, independently of reward identity and catalog storage.

## V10.B design recommendation

**TEST** full sporting Cash plus a seeded earned fixed-profile item against the same Cash plus a choice from the same eligible pool. Measure sporting utility, comprehension, voluntary choice and repeat acquisition. Keep earned event identity as the idempotency key and preserve the exact saved outcome before reveal. Define eligibility by career frontier and sporting achievement. Make model identity a catalog reference. Add an owned instance identity only once an approved experiment needs per-copy state. Keep rarity, career tier and investment level independent. Use matchup and tactic simulations across multiple seeds alongside the three attribute values to test sporting alternatives.

| Alternative | Decision | Main trade-off |
| --- | --- | --- |
| Full Cash plus seeded fixed-profile drop | TEST first | Simple comparability and discovery. Under a short catalog, repeated models can crowd out new choices. |
| Same Cash plus earned item choice | TEST as control | Direct agency and useful comparisons. May concentrate choices on familiar profiles. |
| Bounded discrete specialization | TEST challenger after fixed profiles | Distinguishable identities and meaningful variants. Requires balance, inventory and migration checks for each variant. |
| Continuous bounded modifiers | DEFER | Item instances, comparison noise and optimization pressure arrive before player value is demonstrated. Screenshot evidence supports readable modifiers, with no evidence of the source game's generation algorithm. |
| Optional duplicate recycling toward a target | DEFER pending duplicate experience | Can make repeats useful and acquisition predictable. Start with deterministic eligible-copy handling and preview. Protect the equipped copy and final useful copy. Keep any irreversible action explicit. |
| Bounded merging or item-level growth | DEFER | Competes with existing career and Carbon tuning, and can push toward strict power ladders. A future trial needs previews, source protection and a migration policy. |
| Additional slots | DEFER | Consider only for an additional sporting decision with a clear action that fits the existing athlete view. |

Current `v9aGear.prizes` is a bounded ordered grant log, Club ownership is derived from that log, and Carbon ownership/tuning belongs to the workshop. Core racket effects continue to come from `EQUIPMENT_CATALOG` and core tuning, while Delta career tuning persists across rackets with its existing Carbon factor. A later schema must preserve the previously equipped identity, all legally owned Club models and Carbon entitlements/levels, validate unique instance/event IDs, eligibility/version, item references, counts and equipped references, and replay historical saves without granting again. Introduce quantities only if a specific duplicate action needs them. An existing owned distinct item of a useful profile merits protection in any recycle or merge interface. Design the preview and confirmation before committing any irreversible conversion. No new currency is justified in this scope. Equal stat sums give no assurance of competitive balance. A seeded draw can be unpredictable to the player and reproducible for audit.

The 36-career D90 scripted earned cohort reaches about $39k Cash and 63 duplicate events out of 180. This makes saturation and duplicate desirability worth testing. It does not estimate human return behavior or justify a price increase or artificial sink. D32, D35, D38 and the current sporting/economic rules stay locked. V10.B needs a separate Manager GO.

## Formative human comparison

Recruit 5–8 fresh participants for an initial round. Separate first exposure by build or counterbalance the order for a second exposure. Match route flags, starting conditions, language and viewport as nearly as the protocol permits. Give a neutral goal such as “Start a padel career and play until you decide to stop.” Ask permission before recording, use anonymous IDs, keep notes locally and document retention/deletion. Allow participants to stop or decline follow-up.

Observe the first unaided meaningful action, their description of the sporting goal, elapsed time and assistance to the first set, expectations before and after the result receipt, whether saved bags are discovered, and the rationale for keeping or changing a racket after a comparison. Leave free-play time without prompting. Ask why the participant accelerated or skipped if they did. Record voluntary continuation and separately any actual later voluntary return under a consented access window. Record qualitative evidence separately from automated timing and simulated economies. This formative sample does not estimate population retention, conversion or willingness to pay. Human comprehension and acceptance remain OPEN.
