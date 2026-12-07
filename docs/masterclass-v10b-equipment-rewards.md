# Padel: Road to Glory | V10.B

## Play the candidate

The experiment starts at PR40 `a8f2df3538ffbc76b05b2feda8b00e93e6bcc6ff`. See [draft PR #41](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/41) for the verified head and matching CI artifacts.

```sh
git clone --branch experiment/masterclass-v10b-equipment-rewards https://github.com/ClubBoss/Padel-Road-To-Glory.git
cd Padel-Road-To-Glory
bun install --frozen-lockfile
bun run build
bun run preview --host 127.0.0.1 --port 4291
```

Open [V10.B](http://127.0.0.1:4291/delta/?v10b=1) or [V10.B in Russian](http://127.0.0.1:4291/delta/?v10b=1&lang=ru). The optional `&import=pr40` flag copies the guided Living Home bag career from the **same browser origin** only when the V10.B save does not exist. A PR40 profile on a different port is a different browser origin. To keep a single origin for migration, run each build sequentially at the same port. The PR40 route is `/delta/?v10a2=1&homeproof=1&gear=earned&prep=auto&reveal=bag`.

## From a match to the next set

- A recorded match commits its full purse, XP, sporting changes, and at most one case entitlement in a single career write. A winning opening gives a Club case. Each of the four active frontiers has two qualifying ordinary wins, with the first win also satisfying the debut milestone. Additional sets pay their existing purse and XP. A first title at each frontier and the first non-elite win in each distinct named Arena cup grant their own case. The result says what was earned. The player can open a case instantly, use a motion-free reveal, or leave it in their locker and play on. The result retains free defeat recovery.
- The eight original racket profiles use Power, Agility, and Control. The model affects the axes the match simulator actually consumes. The saved draft freezes the profile, inputs, and recorded continuations. Athlete attributes and career tuning remain visible separately from equipment. Home shows the equipped model and its sprite through the existing kit entry; the athlete and match scenes use the existing racket-style projection. The kit has a contextual comparison, direct equip, and permanent model discovery. The Workshop offers the Copper Sparrow as a deterministic Cash purchase. Its model and the borrowed racket are outside the PP pools and protected from exchange.
- Padel Points (PP) come from owning an exact duplicate at opening or confirming the exchange of a spare model. A model previously exchanged can be reacquired. The wallet carries forward. The trade screen shows the exact amount, and a purchased case settles the debit and result together. Identical conversion and later voluntary exchange are mutually exclusive for the same unit of gear. Currently equipped and last useful gear are protected. The retained borrowed racket guarantees equipment access at zero resources.
- New V10.B saves have their own namespace. Existing PR40 equipment, earned cosmetics, completed records, wallet, and unresolved draft are carried forward by the optional copy. Historical Cash receipts keep the earlier result. Historical unequipped models retain ownership and discovery; the copy does not backfill additional PP or cases. Previously paid Academy tuning carries over on those two legacy models. New cases have fixed profiles and do not create per-model tuning tracks.

## Technical design

- `catalog.ts` holds fixed item profiles, model-specific exchange values, and three version-stamped racket pools. Each entitlement stores its pool ID at creation. A seeded draw uses the career seed and entitlement ID, so reload, replay, and advancing the career cannot change the draw. Future weight changes require a new pool ID.
- `rewards.ts` owns case receipts, equipped/current/permanent collection records, and the PP ledger. Sporting receipt IDs come from the true frontier, qualification win, title or cup. PP purchase and trade require the revision the player saw. The guarded career writer uses a per-save Web Lock and stale-tab checks. IndexedDB serializes the write where Web Locks are unavailable. Cash uses the existing ledger and PP stays in the same checksummed save envelope. This is a local-first game, so a manually rewritten save is outside the threat model.
- All prices and weights are TEST parameters. A PP case costs 38. The maximum returned value of a new draw is 27, so an open-and-exchange cycle burns at least 11 PP even on its best outcome. The Club pool costs the same and returns at most 16. At two titles the Circuit pool replaces the Club pool for future PP purchases. The Champions pool is reserved for sporting entitlements. Existing deterministic Cash tuning and free recovery remain available.

## Why this design

| Reference | Applied | Deferred or rejected |
| --- | --- | --- |
| [Brawl Stars Starr Drops](https://support.supercell.com/brawl-stars/en/articles/starr-drops-5.html), [Records](https://support.supercell.com/brawl-stars/en/articles/records.html) | Earned surprise, fallback, visible milestones | Daily reset, repeated rarity taps, separate progression screen |
| [Golf Clash surplus exchange](https://playdemic.helpshift.com/hc/en/6-golf-clash/faq/1290-how-do-i-trade-in-my-club-cards/), [Hearthstone crafting](https://hearthstone.blizzard.com/en-us/news/10245930) | Make a spare item contribute to a future useful reward at a stated value | Upgrade prerequisites, scheduled shop refresh, additional currency, and deterministic PP crafting until earned cases are evaluated |
| [Pocket Champs gadget rebalance](https://hub.pocketchamps.com/news/news/%F0%9F%8C%9F-the-gadget-rebalancing-is-live-to-all-players-), [Tennis Clash equipment cards](https://tennisclash.zendesk.com/hc/en-gb/articles/12709737526417-What-are-equipment-cards-and-how-can-I-upgrade-them) | Compare context and sporting effect through the same three attributes | Mandatory duplicates, rarity as a universal ranking, new slots, and per-item upgrade trees |
| [Punch Club 2 Fight School developer blog](https://store.steampowered.com/news/posts/?enddate=1686337666&feed=steam_community_announcements) | Make the athlete's chosen style visible in the existing room, kit and match | New schools or progression systems during the equipment wave |

These are observable mechanics and design precedents. Their revenue and retention effects do not establish effects for Padel.

## Evidence and provenance

Run `bun run typecheck`, `bun run lint`, `bun run test`, `bun run balance:sim` and `bun run build`. The matched workflow pins PR40, checks inherited balance output byte-for-byte, runs `scripts/check-v10b-economy.ts`, and serves both production builds to `scripts/smoke-v10b.mjs`. Its artifacts include browser and economy JSON, screenshots, and a ready-to-serve candidate. No hosting is needed. All battle traces and progressed screenshots are generated from actual recorded game actions.

The eight racket tiles and case tile are wholly original authored pixel artwork in `public/assets/v10b`. The production master is `scripts/build-v10b-equipment-art.py`, rendered with Pillow 12.2.0. Palette, shape, decorative markings, shadows and camera perspective are encoded in the source. None of the shapes use external reference files, logos, fonts, or third-party imagery. Existing built-in match/Home scenes and audio retain their repository provenance. A4 remains a separate prototype.

Human playtesting and visual acceptance remain open. Before moving beyond V10.C scope, preserve the working Home-to-match and optional discovery/equip path. V10.C should make the existing equipment and useful Home changes visibly belong to the athlete while keeping the PP parameters provisional. In the later consolidated test, ask the player to describe the earned purse, compare the two frames, and continue or stop without instructions. Observe 5/15/30-minute play and a later real return, plus VoiceOver and physical phone touch/readability. The seeded tests establish technical behavior, and do not measure enjoyment or retention.
