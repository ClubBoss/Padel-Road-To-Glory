# Premium Career Experience challenger

Opt-in with `?premium=1` (for example `/?premium=1`; root adds `sportfirst=bplus-sport-hybrid-art`). Baseline behaviour without the flag is unchanged. Baseline commit `d67ece5b4ad3dbcc5b4819627827e6b8fbbb3336`.

## What changed (presentation only)
| Screen | Change |
|---|---|
| All tabs | One slim resource/sound/shop bar replaces title + resource card (~130px to ~56px). |
| Home | Compact next-objective card (club event, rival pair, one CTA); Train/Gear/Review tiles show live status (Free, n/6 worn, +XP). |
| Play | Next opponent with You-vs-Rivals attribute bars, counter hint from existing rival profile, context chips. |
| Athlete > Stats | Visual growth view: permanent + gear track, talent-gate markers (5/6), why-it-matters line, same XP purchase action. |
| Workshop / case result | Rarity-specific reward stage (common, rare, epic; duplicate is muted). Reads the settled case only. |
| Career | Ambition gallery: club identity, trophy shelf, who you will meet (existing frontier rivals). |

No change to drop odds, prices, currencies, duplicate compensation, stats, formulas, ownership, settlement or save format.

## File ownership manifest
Owned (new, feature-local): `src/experimental/premiumCareer/*`, `scripts/premium-career/*`, this doc.
Minimal shared touchpoints (flag-guarded): `src/experimental/w19/DeltaView.tsx` (import, `premium` flag, 8 conditional render sites; the match-view branch and PracticeMatchView call are untouched), `src/experimental/bplus/ArchivePanels.tsx` (one call site wraps the receipt in `RewardStage`).
Not touched: `integratedMatch/*`, `core/match/*`, `ui/components/PracticeMatchView.tsx`, court renderer, input, assets, App.tsx, main.tsx, package.json, CI, shared CSS tokens.

## Integration notes
- If the sporting stream edits `DeltaView.tsx`, expect textual conflicts only near the header, home objective, athlete stats, Play tab MatchDay and the `ExperienceReceipt` site; all are `premium ?` ternaries.
- `RewardStage` hides the legacy receipt header/comparison via CSS under `.pc-reward-actions`; Equip/Keep controls are the original ones.
- Match entry/result contracts are unchanged; the premium Play tab still passes the existing `courtPlay` action.

## Reproduce
`bun run dev`; `npx tsx scripts/premium-career/states.ts /tmp/states` (deterministic saves); then `node scripts/premium-career/capture.cjs|rewards.cjs|qa.cjs` (Playwright, from a directory where `playwright` resolves).
Mobile emulation only; not physical-device acceptance (T06.03).

## Wave 2 additions
Identity strip, welcome-back card, living home hero (isometric room kept for all tier-0 states with earned trophies and gear count overlaid), first-session note, growth-rise feedback, one panel/nav visual language. Touchpoints added: `DeltaLocation.tsx` (`premiumHero`, `earnedGear` props; default behaviour unchanged).

## Art requirements that cannot be met without new art (recorded for an authorized external route)
1. One consistent Alex render set (isometric home, pixel athlete, shop banner, court) wearing the same loadout; today the baked fresh-room Alex is a white polo while the sprite uses tan/teal kits.
2. A higher-fidelity Pro shop banner sprite (current one is a crude upscaled sprite).
3. Isometric room variants for housing tiers 1+ (only tier 0 has the authored plate; later tiers fall back to native low-res art).
4. Equipment-on-athlete reveal frames (equip moment) matching the authored sheets.
