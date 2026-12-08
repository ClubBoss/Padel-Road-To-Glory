# T06.03 — Integrated Experience Consolidation (private playtest challenger)

Base: MC XI e53a7c01b50ccc45b8fd700c44ccd56a9af03e16. New route /delta/?sportfirst=8, independent save. No Atlas write, production merge, migration, engine/economy or monetization change.

## Evidence

- Fixed policy career 96 matches, seed 1796700000800. Matched projections (128 sets/cell, distinct seed ranges) hold rival, partner and match plan fixed. The strength curve substitutes only axes obtained during the earned career into an eligible snapshot; these projected states are never settled.
- Camila & Diego 11/10/11: 0, 22, 83, 117, 128, 128 wins of 128 at earned axes 4/6/5, 11/11/10, 13/14/13, 16/15/16, 22/22/22, 30/30/30.
- First qualifying near-peer loss, Nora & Sam, match 2: 2:4, power 7 to 9 (5 min home + 50 XP), next actual set 4:2. Matched wins 89 to 98; paired approximate normal 95% CI +2.1 to +12.0 percentage points. Near-peer proxy is a neutral 65/35 athlete/partner mean difference, not an Elo rating.
- First qualifying class-gap title loss, Helena & Marco, match 28: 0:4, control 16 to 19 (25 min free home, zero XP); next actual set 1:4. Matched wins 7,7,8,12,12,20; paired approximate normal 95% CI +4.5 to +15.8 pp. Do not force a victory.
- Separate factor projections: borrowed 21/128, earned Club Touch 22/128, minor agility talent 23/128, earned permanent axes at match 18 75/128, axes plus minor 75/128. Marginal gear/talent estimates are noisy; no signature-only proof in this fresh matrix (anchor XP 17). This does not establish equivalence. Do not buff or alter prices on this evidence.
- Replay images: first eligible deep and short player-pair lobs from match 1, recorded point indices 15 and 9 (zero-based), respectively. Two static snapshots each use actual RallyCourt component and exact recorded stroke/transition data. Deep lob followed by glass return; short lob followed by legally available opponent smash. Illustrative support movement and flight arc derived from recorded pair state; no tracking physics or proof of individual execution. Human blind comprehension remains OPEN.
- EN393/RU320 Chrome touch emulation: native equipment dialog, Escape, no horizontal overflow on checked screen, frozen match reload, exactly-once reload settlement, route 7 save unchanged. Browser JSON and six PNGs. Not an actual mobile device, not a complete accessibility or journey test.
- Route 8 alone: fewer routine captions, actual deep/short lob trajectory differentiation, support-player positioning, frozen kit colors, sparse successful-event cues, tap-to-compare bottom sheet and direct equip from owned reward. Existing reducer contracts and prices retained.

## Product decision

KEEP MC XI A/T1 as provisional baseline, T0 fallback. ITERATE visual-first presentation and inspect actual player comprehension; TEST reward desirability and talent value. DEFER a second talent currency: option A (same XP + one-time choices) is lower implementation cost but competes with permanent development; option B (milestone points) could clarify specialization and reduce opportunity cost but adds another resource, milestone pacing and migration complexity. Preserve current XP model for controlled human comparison; no change authorized. REJECT whole donor import, fabricated winner attribution, hidden winner multipliers and economy changes. GO isolated draft only; HOLD production.

## Private playtest protocol (not yet run)

Run npm/bun install using the committed lockfile, then bun run dev --host 127.0.0.1; open http://127.0.0.1:3000/delta/?sportfirst=8 (or port Vite reports). Start a separate new save, no migration. Test first match without hints; ask player to explain two unlabeled replay images; observe watch vs skip, reward reveal/equip, one permanent upgrade, a defeat and preparation/rematch, later milestone, and reload. Record confusion, taps, voluntary next match, equipment desire and satisfaction, not speculative retention. Repeat on real phone EN/RU, narrow and enlarged text. Keep human acceptance OPEN until observed. No public URL is provisioned by this branch.

## Reproduce

bun install --frozen-lockfile
bun scripts/check-consolidation.ts
bun scripts/consolidation-replay.tsx
# Start Vite at localhost:4698, then with an isolated Playwright installation:
# PADEL_BROWSER_ROOT=/path/to/browser-install SMOKE_URL=http://127.0.0.1:4698 bun scripts/smoke-consolidation.mjs

## Final technical consolidation — 08 Dec 2026

Compared with initial PR52 c2ce37c53f045a2a872786398b0a5654a55747aa, route 8 now has an explicit same-rival rematch only while the prior opponent remains eligible with unchanged axes, defeat preparation above inventory, permanent development first, pixel equipment icons, an expandable shop/collection, matched warm comparison sheet, clear active talent branches, recorded talent cues, selective bounce sound and reduced ordinary ball trails. Fixed visually observed overlap of home caption/buttons and clipped match controls at RU 320px/150% text. No engine, scoring, price, eligibility, reward, ownership or settlement reducer change. No extra TP wallet, physics, catalogue, leagues or haptic requirement.

Evidence:
- final-browser.json: 15 completed scenarios, zero page errors. 320px RU/150% root font size, 375/393/430px and 1024px. Caption/action collision checks, header button bounds, keyboard Enter/Escape focus restore, no horizontal overflow, fresh match settlement/reload and MC XI save isolation.
- EN/RU earned reward open/store/equip matches reducer ledger; same-rival near and class-gap rematches through UI; gap Control 16 to 19 across five free five-minute programs, no victory guarantee; active signature/minor learning, capacity, free reactivation and frozen reload.
- Full set playback at 1x and 4x from point zero, skip and cross-tab settlement of identical frozen selected match. Exact receipt, XP and equipment parity; race equality to expected entire deserialized state (cash 91880 cents, XP 78, PP 24, 8 entitlements).
- deep-animated.gif / short-animated.gif and animated.json: actual route-8 browser playback, matched against full original event and seed; 13/11 frames, 11 distinct sampled ball coordinates each, ordinary shot badges absent. No fabricated sporting outcome. GIFs sampled with a virtual playback clock, not a performance recording.
- journey.json: one fixed-seed, empty localStorage profile in production preview; actual touch UI, no save injection, trained weakest attribute and used affordable upgrade. First match win and earned/equipped Club Touch; second match loss; first club title won in fifth match; sixth match win and minor Recovery Footwork learned, final permanent attributes 9/9/8. Reload after match 2 and after talent preserved state. Simulated elapsed training time, not observed human session length. 
- Local production-preview cadence: 119 real RAF intervals each, route 7 median 16ms/p95 18ms and route 8 16ms/19ms, neither >33.4ms; same frozen save 298224 bytes. Short single desktop Chrome sample (touch emulation), not physical device performance. Advanced 96-match save 50714 bytes, local deserialization 30 samples median ~0.82ms/p95 ~1.27ms. New assets are small CSS/inline SVG; no external art dependency.
- 307/307 local tests, 75 files, typecheck, static lint zero, inherited balance simulation and production build pass. Existing chunk-size warning remains. New workflow Consolidation private playtest checks exact PR head, runs route-specific browser QA and packages private web build; hosted status must be checked on actual HEAD. Local browser uses installed Playwright 1.66 alpha; hosted pinned 1.51.1, so report hosted result separately.

## Private launch and checkpoint isolation

Production preview on the development Mac: bun install --frozen-lockfile; bun run build; bun run preview --host 127.0.0.1 --port 4699; open http://127.0.0.1:4699/delta/?sportfirst=8. Existing local preview was HTTP 200. A production preview port has its own browser storage origin. The CI artifact padel-private-playtest-web can be extracted into a separate directory and served using Vite preview or a local SPA-capable HTTP server. Do not open a raw file:// index. No public deployment or physical-device build. Do not treat insecure LAN HTTP as equivalent to localhost secure-context testing.

Checkpoints are valid saves from fixed-policy real reducer careers, kept only under docs/evidence/consolidation/checkpoints/ and loaded explicitly by isolated automation. Never write over a normal user save. manifest.json lists fresh, first-reward, near, gap, intermediate, active-talent, advanced. Use an isolated browser profile for any checkpoint run. For human clean-start testing use a fresh browser profile, no seeded checkpoints.

## Reproduce final tests

Run from exact PR52 head with frozen lockfile. Install isolated Playwright; set PADEL_BROWSER_ROOT to installation root and SMOKE_URL to built preview. Run:
- node_modules/.bin/tsx scripts/consolidation-checkpoints.ts
- node_modules/.bin/tsx scripts/smoke-consolidation-final.mjs
- node_modules/.bin/tsx scripts/consolidation-journey.mjs
- node_modules/.bin/tsx scripts/consolidation-animated.mjs (ffmpeg required; local proof generator)

Human gates remain OPEN: enjoyment, understanding uncaptioned causality, desire for equipment and talents, audio preference, retention, WTP and contribution LTV. Haptics deferred because physical feel cannot be validated here; sound control exists. Keyboard/touch/zoom checks are targeted, not a full WCAG conformance audit. Physical iOS/Android and real-world frame pacing are untested. No production merge or deployment; Atlas remains manager-only. Do not open another research wave. Recommend private human playtest once exact-head CI passes.
