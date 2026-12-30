# Screens-3 Fixes (from review-2)

Base commit: `f971743eaba70942e103ccee928715f66dd862a6` (`origin/main`)  
Branch: `antigravity/screens-3`  
Verification: `npm run typecheck`, `npm run lint`, `npm run build`, and `npm test` (3,631 passed across 735 active test files; 10 skipped).  
Updated test copy assertions (2 lines matching intentionally plain English text on Attributes):
- `src/experimental/athleteMastery9/noirDevelopment.test.tsx:220` (`Base + development · no gear` → `Your athlete stats · gear adds on court`)
- `src/experimental/waveX2/earlyDevelopmentLoop.test.tsx:34` (`Base + development · no gear` → `Your athlete stats · gear adds on court`)

## 1. Case shop (`UX-S29`)
- Showed the case price (`24 PP`) in the hero price slot via `showPrice` on `CaseShopHero`, moving balance and remainder underneath (`Have 32 PP · 8 PP left`), while keeping the progress bar when short of PP.
- 320×568: [before](screens-3-img/UX-S29-320x568-before.jpg) → [after](screens-3-img/UX-S29-320x568-after.jpg)
- 390×664: [before](screens-3-img/UX-S29-390x664-before.jpg) → [after](screens-3-img/UX-S29-390x664-after.jpg)

## 2. Collection by slot (`UX-S30`, `UX-S31`)
- Replaced raster art on unowned/locked rackets with clean vector diamond/round `RacketRoleIcon` silhouettes so no garbled text appears on locked rackets.
- Added source labels (`In T2 cases`, `Past T1 case`, `Club N cases`) to every unowned card, including current-series missing items.
- 320×568: [S30 before](screens-3-img/UX-S30-320x568-before.jpg) → [S30 after](screens-3-img/UX-S30-320x568-after.jpg) · [S31 before](screens-3-img/UX-S31-320x568-before.jpg) → [S31 after](screens-3-img/UX-S31-320x568-after.jpg)
- 390×664: [S30 before](screens-3-img/UX-S30-390x664-before.jpg) → [S30 after](screens-3-img/UX-S30-390x664-after.jpg) · [S31 before](screens-3-img/UX-S31-390x664-before.jpg) → [S31 after](screens-3-img/UX-S31-390x664-after.jpg)

## 3. Gear & item tier badges (`UX-S27`, `UX-S26`, `UX-S65`)
- Moved `STARTER` cleanly below the slot name on `UX-S27` so it never overlaps slot icons, and adjusted Locker spacing so nothing peeks or hides under the bottom dock at `390x664` or `320x568`.
- Replaced the unclear SVG dash/slash (`—`, `/`) corner mark in `CollectionItemIdentity` with a readable `T1`–`T4` pill badge across Gear, Collection sets, and Case Rewards (`UX-S26`, `UX-S65`, `UX-S67`, `UX-S31`).
- 320×568: [S27 before](screens-3-img/UX-S27-320x568-before.jpg) → [S27 after](screens-3-img/UX-S27-320x568-after.jpg) · [S26 before](screens-3-img/UX-S26-320x568-before.jpg) → [S26 after](screens-3-img/UX-S26-320x568-after.jpg) · [S65 before](screens-3-img/UX-S65-320x568-before.jpg) → [S65 after](screens-3-img/UX-S65-320x568-after.jpg)
- 390×664: [S27 before](screens-3-img/UX-S27-390x664-before.jpg) → [S27 after](screens-3-img/UX-S27-390x664-after.jpg) · [S26 before](screens-3-img/UX-S26-390x664-before.jpg) → [S26 after](screens-3-img/UX-S26-390x664-after.jpg) · [S65 before](screens-3-img/UX-S65-390x664-before.jpg) → [S65 after](screens-3-img/UX-S65-390x664-after.jpg)

## 4. Talents (`UX-S43`, `UX-S44`, `UX-S45`)
- Compacted the `320x568` Talents layout (`UX-S43`) so Row 1 (`Flat Drive`, `Net Rush`, `Soft Angle`, `Reset Lob` including `Endurance rank 2`) clears the bottom dock without clipping.
- Replaced locked technique cards inside empty slots on `UX-S44` with three dashed empty slots (`Slot 1–3 · Empty`) and moved the recommendation into a separate `Next to unlock` block below.
- Turned the top-right SP pill into a clickable `Spend N SP ›` button opening the existing Attributes sheet across `UX-S43`, `UX-S44`, and `UX-S45`, and fixed the `UX-S45` branch filter strip into compact horizontal scrollable pills.
- 320×568: [S43 before](screens-3-img/UX-S43-320x568-before.jpg) → [S43 after](screens-3-img/UX-S43-320x568-after.jpg) · [S44 before](screens-3-img/UX-S44-320x568-before.jpg) → [S44 after](screens-3-img/UX-S44-320x568-after.jpg) · [S45 before](screens-3-img/UX-S45-320x568-before.jpg) → [S45 after](screens-3-img/UX-S45-320x568-after.jpg)
- 390×664: [S43 before](screens-3-img/UX-S43-390x664-before.jpg) → [S43 after](screens-3-img/UX-S43-390x664-after.jpg) · [S44 before](screens-3-img/UX-S44-390x664-before.jpg) → [S44 after](screens-3-img/UX-S44-390x664-after.jpg) · [S45 before](screens-3-img/UX-S45-390x664-before.jpg) → [S45 after](screens-3-img/UX-S45-390x664-after.jpg)

## 5. Defeat (`UX-S23`) & Pause (`UX-S21`)
- Defeat (`UX-S23`): folded the recommended counter-plan (`REMATCH · DEFENCE` + hint) into the single Rematch button and removed the duplicate advice rematch button.
- Pause (`UX-S21`): showed Alex + Mateo portraits beside `Alex & Mateo vs Camila & Diego` on one line (removing the lone Mateo portrait above the title), added a visible `STAMINA` header with `You · Rivals` color key above the four bars, and tightened `320x568` spacing so the footer fits without clipping.
- 320×568: [S23 before](screens-3-img/UX-S23-320x568-before.jpg) → [S23 after](screens-3-img/UX-S23-320x568-after.jpg) · [S21 before](screens-3-img/UX-S21-320x568-before.jpg) → [S21 after](screens-3-img/UX-S21-320x568-after.jpg)
- 390×664: [S23 before](screens-3-img/UX-S23-390x664-before.jpg) → [S23 after](screens-3-img/UX-S23-390x664-after.jpg) · [S21 before](screens-3-img/UX-S21-390x664-before.jpg) → [S21 after](screens-3-img/UX-S21-390x664-after.jpg)

## 6. Mastery (`UX-S41`) & Attributes (`UX-S39`)
- Replaced system terms with plain words: `Club rank limit: X of Y · N free sessions ready` (`UX-S41`), `3 points to spend`, `Your athlete stats · gear adds on court`, and `How stats & gear work` (`UX-S39`).
- Fixed the blank exercise art on `UX-S41` at `320x568` (overriding the `42x42` sprite-crushing rule) and ensured both sheets fit cleanly at `320x568` with no clipping.
- 320×568: [S41 before](screens-3-img/UX-S41-320x568-before.jpg) → [S41 after](screens-3-img/UX-S41-320x568-after.jpg) · [S39 before](screens-3-img/UX-S39-320x568-before.jpg) → [S39 after](screens-3-img/UX-S39-320x568-after.jpg)
- 390×664: [S41 before](screens-3-img/UX-S41-390x664-before.jpg) → [S41 after](screens-3-img/UX-S41-390x664-after.jpg) · [S39 before](screens-3-img/UX-S39-390x664-before.jpg) → [S39 after](screens-3-img/UX-S39-390x664-after.jpg)
