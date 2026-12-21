# Archived ordinary Live scenario checks (H68 TEST)

Run on detached **trusted disposable QA LiveMatchRecord JSON**, not a career export or a personal save. Pass the artifact's SHA-256, match ID and exact rival. Record IDs and reports stay out of commits. The game verifier checks completed ordinary Stamina records; unfinished, legacy, A633 and protected title/Cup/series records are refused.

```sh
./node_modules/.bin/tsx scripts/qa/archived-live-receive.ts --manifest "<manifest.json>"
```

The local manifest accepts 1–8 archives. To add a named rival or another available situation, edit only the manifest. Paths are resolved relative to the manifest, or may be supplied explicitly as absolute paths. Example schema (replace the placeholders; don't commit the real manifest):

```json
{
  "archives": [
    {
      "file": "<record.json>",
      "sha256": "<64 lowercase hex characters>",
      "matchId": "<exact recorded ID>",
      "rivalName": "<exact recorded name>",
      "scenarios": ["deuce-receive", "post-glass"]
    }
  ]
}
```

| Selector | What is verified |
| --- | --- |
| `deuce-receive` | First legal scoring deuce reception. Flips only receiving side, checks the same serve-time ball and far-pair positions, same first legal floor bounce and a deterministic alternative; reports the actual receiving contacts. |
| `post-glass` | First scored Alex contact preceded by his side's glass. Exactly reproduces the existing event prefix and determinism of the ball/athlete state at glass and contact; **no alternative** is reported. |

The command verifies each archive once for both selectors, reusing the attempt prefix to recover score, serve order and stamina. It never seeks a friendlier seed. A missing/unmatched contact is explicit `status: "unavailable"` with a reason. Invalid/patched records or determinism failures produce errors. Rival comparisons remain descriptive across different records; only a receiving-side comparison inside one record isolates a choice. A report is not a new played result or earned reward. No game startup, settlement, save IO, browser or build is needed.

The original single-record positional command remains supported for `deuce-receive`: pass `<record.json> <sha256> <matchId> "<rivalName>"`. Focused guard tests need no data: `npm test -- scripts/qa/archived-live-receive.test.ts`. Add the existing detached Mia & Leo QA archive via `PADEL_H68_MIA_RECORD` to also check both real scenarios.
