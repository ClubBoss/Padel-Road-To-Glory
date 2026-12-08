# T06.03 — Integrated Experience Consolidation (partial challenger)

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

Remaining gates: full animated replay human comprehension, actual on-device onboarding/reward/development journey, audio/haptic preference, fresh full career duration/economics, cross-tab race on route 8, expanded accessibility and hosted exact-HEAD CI. No final acceptance or retention/LTV claim.
