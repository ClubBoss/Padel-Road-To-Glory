# Collection Mastery & Premium RPG Convergence — handoff

Branch `local/collection-mastery-b61dfc8a` is local only and has not been pushed. It is built on SigmaDot's `b61dfc8a` (Vision Ranked Pro).

The donor checkpoint `ab6d64c4` is preserved as tag `road8-rpg-checkpoint-ab6d64c4`. It was not merged here. Its Living World ladder is simulated, so its titles could not count as earned trophies, and it would duplicate SigmaDot's genuine National and World competition. Only three of its accepted pieces were ported:

- Prime recognition milestones
- the equipment progression view, now in the upgrade target panel
- the Home ambition line

## Profiles

Both profiles run on exact Vision Ranked Pro (`visionLongTerm1=7`). Each has its own save database (DB suffix `_vision_ranked_pro_v1_collection_mastery_v{1|2}_test`) and the archive marker `upgradeTargetV1`.

| Profile | Launcher flag | Port | URL flag |
|---|---|---|---|
| A: same-rarity target | `--unified-collection-mastery-a-test` | 5977 | `collectionMastery1=1` |
| B: target + bounded protection | `--unified-collection-mastery-b-test` | 5978 | `collectionMastery1=2` |

Launch with the same arguments as SigmaDot's Ranked Pro preview (`--profile=full --stamina-career --career-mastery --preview --html-sha256=…`), swapping `--unified-vision-ranked-pro-test` for the flag above.

Plain Ranked Pro (5976) is unchanged. In the browser, without the flag, the new panels are absent and the banner is SigmaDot's.

## Mission 1: where the Merge bottleneck really is

Chest draws are about 79–80% common, 19% rare, 1% epic and 1% Legendary.

The rarity itself is fine. The real bottleneck is that a copy of one specific epic or Legendary model arrives about once per 600 cases, and a late career opens about 5–6 cases per 100 sets. Late duplicates are almost all commons, so they level gear nobody wears.

Tier progression is not the cause, and neither is duplicate allocation: all equipped late items are Tier 4.

### The challenger (`bplus/archive.ts`)

- **Choosing a target.** The player names one owned item, worn or not, as the target of a bought Sport case. The case costs the same earned PP, and the item's tier sets the case tier.
- **Target lock.** The target stays locked until it actually reaches its next item level. This is derived from receipts. Switching the target or the equipment cannot farm progress, and swapping gear leaves the lock state identical (tested).
- **Which draws can change.** Only a draw that is already a natural, unprotected duplicate can become a copy. These stay exactly as drawn: new models, Legendary rolls, and the slot, dry, apparel and Legendary protections. Existing copies are never consumed.
  - In A, the duplicate must have the target's rarity.
  - In B, after a bounded run of targeted cases without a copy, the next duplicate becomes a copy. The run is common 2, rare 4, epic 8, Legendary 12 (experimental numbers).
- **Unchanged rules.** The item level V cap is unchanged (+10%). Target copies do not reset the Legendary guarantee. Receipts replay exactly, and a forged target fails replay.

### Evidence

Source: `docs/collection-mastery-compare.json`. That is 18 careers (3 seeds × active/returning × control/A/B) on the existing harness, up to 2000 sets.

| Sets | Control: worn item levels above I | A | B | Owned (control / A / B) | Merge power (B) |
|---|---|---|---|---|---|
| 300 | 0.83 | 0.33 | 0.33 | 27.3 / 27.7 / 27.7 | 0.05 |
| 800 | 0.33 | 0.33 | 1.50 | 31.3 / 32.0 / 32.0 | 0.34 |
| 1500 | 0.33 | 0.00 | 1.83 | 33.3 / 34.0 / 34.0 | 0.44 |
| 2000 | 0.67 | 0.67 | 1.67 | 34.7 / 35.3 / 35.3 | 0.42 |

Worn epic or Legendary at Merge II, per career:

| Variant | Merge II | Merge III |
|---|---|---|
| Control and A | 2 of 6 by set 800, the rest at 2000 or never | 0 of 6 |
| B | all 6 by sets 363–800 | 5 of 6 by sets 800–1500 |

Legendaries owned and collection size are the same in A and B, so discovery is preserved.

**Verdict:**

- **A** (same-rarity only) gives no meaningful improvement. Epic and Legendary duplicates are too rare for same-rarity redirection to matter.
- **B** makes late equipment progression real but slow. The Merge bonus on the worn kit reaches about 2% of base gear power by sets 800–2000. That is bounded and well under the item cap.

These remain TEST numbers, not an economy adoption.

## Mission 2: unworn gear

Every model in a slot shares one direction vector (`VECTORS` × rarity/tier scale). An unworn item is therefore strictly weaker, never situationally better.

Honest situational loadouts would need models of one slot to lean on different axes. That is a sporting and catalogue decision (item axes feed the court), so it was not changed here.

What I did instead: the target picker and panel say when an unworn item's own item levels would lift it past the worn one ("beats worn at III"). Otherwise they state plainly that it stays a collection goal, with its best share of the worn item. Kit presets and the fitting panel already exist for voluntary alternative builds.

## Mission 3: after level 100

Prime is diminishing twice:

- the XP per Prime level grows 3% per level (75 XP at Prime 1, 199 at 30, 504 at 60, 1686 at 100);
- the on-court gain per level also halves every 30 levels.

That double slowdown is the late plateau: about +7 Prime levels per 50 sets at set 300, and about +2 later.

**Proposal to SigmaDot** (court authority, not implemented): hold the XP per level constant from Prime 30 (199 XP). The form keeps its cap of 2 and its half-life of 30, so each level still adds less, and the maximum on-court strength is unchanged. Only the late pace becomes steady.

In this TEST, the real late progression is the upgrade target B, and Prime milestones are shown as recognition only.

## Mission 4: one loop on Home

The trophy shelf shows only Cups the player actually won on court. These are SigmaDot's signed Cups (Open, Regional, National and World), counted from `rankedCupResult` champion placements, plus Cup finals reached.

It also shows three voluntary ambitions:

- the next Cup to win;
- the upgrade target's next item level, with copies;
- the next Prime milestone.

Nothing grants a reward.

## Checks

- `tsc` is clean.
- Static lint passes (1038 files).
- New tests: `collectionMastery/upgradeTarget.test.tsx` and `collectionMastery/careerLoop.test.tsx`; the launcher test is extended.
- Full regression (src/experimental, src/lib, scripts): 430 files and 2152 tests passed, 6 files and 23 tests skipped. `vite build` passes; `dist` was removed.
- Browser at 375 px, EN and RU:
  - profile B on an 800-set save shows the banner, the Home Cups and ambitions, the Prime title and the upgrade target panel, with no horizontal overflow;
  - plain Ranked Pro shows none of these.
- Not exercised live: buying a targeted case through a click, because the review save lacked PP. The purchase path is covered by the harness and replay tests.

## Rollback

Each of these returns to earlier behaviour:

- drop `collectionMastery1` (plain Ranked Pro);
- use `b61dfc8a`;
- use tag `road8-rpg-checkpoint-ab6d64c4`.

Saves in these profiles are fresh and isolated. No migration was made.

## Needs a decision

1. **Adopt B's bounded protection?** Its numbers are experimental. This is a new numerical reward rule and needs Owner GO.
2. **Item axis lean per model**, for real situational loadouts. This is a sporting and catalogue decision.
3. **Prime cadence** (constant XP per level from Prime 30). This is SigmaDot's sporting authority.
