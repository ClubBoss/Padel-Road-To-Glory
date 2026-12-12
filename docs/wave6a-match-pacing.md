# Wave VI.A: match pacing and manual takeover

Authority: Atlas §47.199, H46, T06.03. Base: PR93 `38151e24afd01970d2e327043d3220f8d15c5838`. Experimental, disposable Power career route only (`/?liveCareer=1&physical=1|2&execution=power-v1`). Not default, no save migration.

## What changes

- `MatchPlayback` (`src/experimental/livePractice/playbackSpeed.ts`) owns the existing fixed-step accumulator. It multiplies frame time by 1, 2 or 3 and still advances whole `STEP` ticks. At 1x the arithmetic is the PR93 loop (`x * 1` is exact), so 1x is bit-identical.
- Speed changes scheduling only: the same `PracticePoint.step` runs every tick, with the same inputs, seeds, AI, physics, scoring, settlement and replay records. Catch-up stays bounded by the PR93 0.1 s frame clamp; at 3x a slow frame advances at most 18 ticks and no tick is skipped.
- Takeover: at the start of every frame, before any input is sampled or any tick advances, a pressed pointer, an unsampled drag or committed gesture, a held racket, an explicit stroke in progress, an active aim or manual authority returns playback to 1x and shows "You have control · 1×".
- Releasing the controls never re-accelerates. The player picks 2x or 3x again with the compact speed button, which is disabled while anything manual is pending.
- Pause, blur, page hide and point start reset the accumulator and keep the chosen speed. Touch cancellation and lost capture still never commit a swing (PR93 rule).
- Between-point and between-game delays shorten by the same factor. The career clock and rewards do not depend on wall time.
- Control: 44 px round button in the header (EN/RU labels, keyboard operable, hidden help text). Below 360 px wide it sits under the serve line on the right so the PR93 header row is unchanged.

## Checks

- `bun test src/experimental/livePractice/playbackSpeed.test.ts`: 1x parity with the PR93 loop, no skipped ticks, identical full Auto career sets (matchId, outcome digest, attempts) at 1x/2x/3x for both physical projections, takeover at 3x with no stale input or swing and identical outcome when the resolved inputs are replayed at 1x and 2x.
- `node scripts/qa/wave6a-pacing-browser.mjs` (built `DIST`, optional `BASELINE_DIST`): layouts 320/393 EN/RU both projections, takeover and touch cancellation on video, 1x and 3x videos, one complete real-time 3x Auto set settled once and reloaded, matched frame sample against PR93.

## Rollback

Revert this commit, or return to PR93 `38151e2`. The comparator route without `execution=power-v1` never shows the control.

Real-device, human-reactable pacing still needs testing on phones.
