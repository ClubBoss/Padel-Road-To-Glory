# Career continuity: recorded set experience → character reactions

Baseline / rollback: `06d9b29f669928f1acceb116ff2e3932fccd2d46` (tree `b1df96084249c91e062c5d275ac1b6ae1efac88c`).
Branch: `local/alpha-career-continuity-06d9b29f`. Donor: the commit that adds this file (see `git log -1`).

## Outcome
The existing optional clubhouse talk (no new engine) now reacts to **what actually happened** in the latest
credited ordinary Live set. That set is replayed read-only through `verifyLiveRecord` and authenticated by the same rule as
rematch scouting (`rematchScoutingRecord`: this career, this match seq, credited matchId, ordinary, unified).

- **Rival pair** leads with its own signature from the verified set, chosen by its style (Lob Tacticians → lobs,
  Glass Retrievers → glass returns, Power Finishers → smashes …; otherwise its busiest habit). It also gains a factual
  "Verified set" line. When the existing `opponentResponse` rule suggests a change, the first reply becomes
  **Answer with <plan>**, which uses the existing `resultCounterTarget` route: same credited rival, editable preparation, no match started.
- **Partner** speaks about their own part, in their own voice: Mateo his smashes and winners, Sofia her glass returns,
  Lucas his lobs and bandejas. It also shows a verified line with the partner's contacts, smashes, glass and winners.
- **Mentor continuity**: when the next opponent is the pair you just played, the mentor's answer adds the verified
  counter-plan reading of that set.
- With no verifiable set (Quick play, title, another career, reloaded session), every talk falls back unchanged to
  the eb76ba49 lines.

## Files
- `src/experimental/clubhouseTalk/setExperience.ts` (new): `verifiedSetExperience(state, record, credit)`, memoized per matchId.
- `src/experimental/clubhouseTalk/talkModel.ts`: rival, teammate and mentor take an optional `SetExperience`; `counter` action; `recorded` line.
- `src/experimental/clubhouseTalk/ClubhouseTalk.tsx` and `.css`: `credit` and `counter` routes; `ct-recorded` and `ct-action-counter`.
- `src/experimental/waveX2/WaveX2CareerView.tsx` (shared, SigmaDot notified before the edit): only the `clubhouseTalk` prop
  block. It adds `credit` and a `counter` route that mirrors the existing Result `onCounterPreparation`.

## Evidence (actual)
- `setExperience.test.tsx` plays one genuine Live set on a disposable `CandidateCareer` (MemoryAuthority), checkpoints and
  settles it, then reads it back. Verified: Nora & Sam 5–4 win with Mateo. Mateo had 174 contacts, 45 smashes and 4 winners; the hero had 165
  contacts and 1 winner; Nora & Sam played 109 lobs and 48 glass returns. The counter rule gives Defend.
  - EN rival: "48 balls off the glass, and you still won. We’ll need something new." Reply: "Answer with Defend".
  - EN Mateo: "45 smashes, 4 winners. That’s my job."
  - Mentor Elena adds "Lobs: 109. Defend gives your pair a deeper base to cover them."
  - RU: «Смэшей: 45, виннеров: 4. Это моя работа.», plus «Проверенный сет 5–4: …».
  - A wrong credit or a later matchSeq returns no experience; the state is unchanged after reading.
- Real 16-set save (127.0.0.1:5891, 375 px, EN and RU): four talks with no overflow (docW 375). There is no `ct-recorded` because the Live
  record lives only in session memory and is not persisted after reload. The fallback lines match eb76ba49.
- Checks: `tsc` clean; static lint 0 issues (930 src + 72 tests); vitest on clubhouseTalk, waveX2 and livingWorld7 gave 118 files,
  689 passed and 8 skipped; `vite build` OK, then `dist` removed.

## Limits
- The reaction is visible only in the session that played the Live set, as with rematch scouting. There is no new persistence by design (no schema change).
- No XP, reward, chemistry, economy, partner authority, protected availability or save changes. The dialogue remains a TEST voice pending canon review.
- No in-browser Live set was played on the real save, so that the save stays untouched. The genuine-set proof is the settled disposable career above.
