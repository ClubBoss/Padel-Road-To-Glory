# Release Bug Review (`b2d93ec6`)

Scope: release-reachable code from `src/release.tsx` (Career World profile), read-only review ahead of closed phone testing. No source code was changed.

No **loses progress** or **blocks play** bugs were found in the reviewed areas. Below are the 4 confirmed **wrong but playable** bugs, worst first.

---

## 1. Switching Auto → Manual → Auto mid-match wipes the player’s saved pace to 2×

- **Severity:** wrong but playable
- **Steps:**
  1. Start a set in **Auto** mode with pace set to **Key points** (`keyOnly = true`) or **3×**.
  2. Open the in-set settings menu (pauses the set) and select **Manual**.
  3. Switch back to **Auto** and resume.
- **What happens:** Selecting **Manual** runs `controls.current?.takeControl()`, which calls `endKeyOnly()`, `writeKeyPoints(false)`, `playback.select(1, ...)`, and `writeOrdinarySpeed(1)`. Switching back to **Auto** calls `writeControl('auto')`, which sees `readOrdinarySpeed() === 1` and overwrites it with `2`, and `takeAuto()` calls `handBack.choose(2)`. The player’s saved **Key points** or **3×** preference is silently lost and reset to **2×**.
- **What should happen:** Switching to **Manual** should force the current court to 1× without overwriting the saved Auto / Key points preferences in `localStorage`.
- **Cause:** `src/experimental/livePractice/LivePractice.tsx:1143-1153` and `src/experimental/careerWorld/controlMode.ts:24-28`.
- **Smallest fix:** In `takeControl()`, set `keyOnly = false`, `handBack.choose(undefined)`, and `playback.select(1, ...)` for the active set only, without calling `writeKeyPoints(false)` or `writeOrdinarySpeed(1)` when `ownSet` is in Manual mode (or remember the Auto pace separately from the active runtime speed).
- **Confidence & limits:** High (traced line-by-line across `controlMode.ts` and `LivePractice.tsx`). Not reproduced on a physical phone.

---

## 2. Auto mode’s 1.2 s hand-back timer does not reset while paused

- **Severity:** wrong but playable
- **Steps:**
  1. Start a set in **Auto** mode at 2×, 3×, or Key points.
  2. Touch the court to take over at 1×, then lift your thumb.
  3. Pause (or send the app to the background) within 1.2 s, wait more than 1.2 s, and tap **Resume**.
- **What happens:** `handBack.frame(now, busy, slowed)` only runs during `live`/`ready` frames, and `this.touched` stays set to the wall-clock timestamp from before the pause. On the very first animation frame after resuming, `now - this.touched >= 1200` is already true, so Auto jumps straight back to fast pace immediately instead of waiting 1.2 s.
- **What should happen:** Pausing or resuming should reset the hand-back timer so the player gets a fresh 1.2 s at 1× after resuming before Auto speeds back up.
- **Cause:** `src/experimental/livePractice/LivePractice.tsx:1260-1264` and `src/experimental/careerWorld/controlMode.ts:34-44`.
- **Smallest fix:** Add a `reset()` method on `HandBack` that resets `this.touched` (or records a pending reset so the next frame sets `this.touched = now`), and call it inside `pause()`.
- **Confidence & limits:** High (traced line-by-line). Not reproduced on a physical phone.

---

## 3. Unopened case satisfies “Wear what you won” quest before the player opens it

- **Severity:** wrong but playable
- **Steps:**
  1. In a new career, win the first set that awards a case.
  2. Dismiss the Result screen **without** opening the case.
  3. Open the Chapter 1 quest card on Home and tap **Wear what you won**.
- **What happens:** Home, Gear, and Athlete render `known` (`veiled(state, sealed)`), which hides new items inside unopened cases. However, `worldCareer` and `worldChapter` are computed from the unveiled `state`, so `wear(1)` sees `ownedSlots(state) === 1` and sets `wait: false`. The quest tells the player to **Wear what you won** and takes them to Gear, where the item is hidden until the case is opened (only the generic `CaseRow` button appears at the top).
- **What should happen:** The `wear(n)` quest steps should wait until the player has actually opened the case and the item is visible in Gear.
- **Cause:** `src/experimental/waveX2/WaveX2CareerView.tsx:1718-1727` and `src/experimental/careerWorld/quests.ts:48, 63`.
- **Smallest fix:** Pass `known` instead of `state` when computing `worldCareer`/`worldChapter` (or pass `sealed` into `chapterQuests` so `ownedSlots` uses `veiled(state, sealed)`).
- **Confidence & limits:** High (traced line-by-line). Not reproduced on a physical phone.

---

## 4. Chapter 2 quest “Play a set with Sofia” completes if the player played with Lucas instead

- **Severity:** wrong but playable
- **Steps:**
  1. Clear Club 1 without ever playing a set with Sofia.
  2. Clear Club 2 to unlock Lucas, then play a set with Lucas.
  3. Inspect Chapter 2’s progress / gold seal.
- **What happens:** `have` is computed as `state.athlete.story.pairHistory?.partner_sofia?.played ?? Math.max(0, partners - 1)`. Because `partner_sofia` is missing from `pairHistory`, the fallback counts any non-starting partner (Lucas), giving `have = 1`, marking **Play a set with Sofia** as done and awarding Chapter 2’s seal without ever playing with Sofia.
- **What should happen:** The quest should only count sets played with Sofia (`partner_sofia`).
- **Cause:** `src/experimental/careerWorld/quests.ts:70`.
- **Smallest fix:** Replace `state.athlete.story.pairHistory?.partner_sofia?.played ?? Math.max(0, partners - 1)` with `state.athlete.story.pairHistory?.partner_sofia?.played ?? 0`, matching `together()` on line 52.
- **Confidence & limits:** High (traced line-by-line).

---

## Areas Read and Found Clean

- **Saves & recovery** (`src/experimental/liveSettlement/UnifiedCareer.tsx`, `candidateSave.ts`, `src/experimental/incrementalV02/state.ts`, `extension.ts`, `src/experimental/careerWorld/model.ts`, `life.ts`):
  - Envelope checksum validation, replay verification, `recoverJournalOnly`, `salvage`, and `validWorld` / `validDeals` / `validThings` properly isolate optional world fields so old saves without new fields stay valid and damaged optional blocks do not corrupt money/progress.
  - `life.ts` maximum contract length (`34` sets at 4+ stars) stays within `validDeals`’s upper bound (`n.from + 40`).
- **Cases and rewards** (`src/experimental/careerWorld/sealedCases.ts`, `CaseOpening.tsx`, `WinPrize.tsx`, `WaveX2CareerView.tsx`):
  - Case rewards are committed atomically in the career save; `sealedCases.ts` only tracks unopened presentation state in `localStorage`.
  - Unopened cases survive restarts; `openCase` deduplicates opened indices so a case cannot be opened twice, lost, or paid twice.
- **Control modes: pointer / background / pause** (`src/experimental/livePractice/joystick.ts`, `playbackSpeed.ts`, `LivePractice.tsx`, `WaveX2Matchday.tsx`):
  - `pointerup`, `pointercancel`, `lostpointercapture`, `blur`, `pagehide`, and `visibilitychange` cleanly release pointers and return `{ x: 0, z: 0 }` in Manual mode and `null` in Auto/Assisted.
  - `MatchPlayback.reset()` clears only `accumulator`, preserving speed; `inert` blocks court pointer events while the settings menu is open.
- **Home progressive sections, Career road, partner side** (`src/experimental/careerWorld/homeCards.ts`, `opening.ts`, `Deck.tsx`, `CareerRoad.tsx`, `ownSide.ts`, `WaveX2Athlete.tsx`, `HomeLifeSection.tsx`):
  - `readHomeNote` correctly seeds `known` for in-progress careers (`matchSeq > 3`) and starts empty for new players.
  - `roadWindow`, `CHAPTER_CLUB`, `CHAPTER_FACE`, `BOOK_TWO_TITLES`, and `AHEAD` are all consistently sized for 12 chapters (0–11) with no out-of-bounds access for new, mid-career, or finished players.
  - `ownSide` persists in `localStorage`, writes `preferredSide` when `state.cleared > 0`, and overrides `lastSetup` on return from court.
- **Story & mentor lessons** (`src/experimental/careerWorld/storyline.ts`, `Story.tsx`, `lessons.ts`, `quests.ts`):
  - `STORY_MAX = 12` matches `CHAPTER_COUNT = 12`.
  - `counter()` deduplication cleanly prevents repeating `drill`, `wear-*`, `lesson-0-*`, and `project-*` steps in `left`.
  - All `lessons.ts` prerequisites (`tide-3`, `tide-4`, `slipstream-2`, `bedrock-1`, technique SP gates) are reachable.
