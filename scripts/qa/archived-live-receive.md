# Archived ordinary Live: receiving-side witness (H68 TEST)

Runs locally on an explicitly supplied, trusted, **detached QA LiveMatchRecord JSON** and its SHA-256. Use only a record obtained from an authorized disposable QA archive through the existing local evidence process. Do not pass a career export, personal save, protected title/Cup record, unfinished checkpoint, or experimental A633 replay. Do not commit the supplied record or its report.

```sh
./node_modules/.bin/tsx scripts/qa/archived-live-receive.ts \
  "<detached-record.json>" "<sha256>" "<match-id>" "<exact pair name>"
```

The verifier reconstructs stored events from the existing bounded record. The helper selects the first legal scoring deuce reception, changes **only the receiving side** in a detached prefix, and reports each first return. It checks the same serve-time ball and far-pair positions, the same first legal floor bounce, and a deterministic repeat. The receiving formation does change by design. The alternative is not a played result and cannot award or alter anything. The command returns an error for unsupported or unverified records, mismatched identities/digests, and unavailable comparable episodes; it does not seek a friendlier seed. Each new pair uses the same selector but keeps its own existing match context; results do not isolate opponent-style effects between differently prepared matches.

The focused guard tests need no data. To also run the pinned Mia & Leo witness, set `PADEL_H68_MIA_RECORD` to the existing authorized detached QA record for that witness, then run `npm test -- scripts/qa/archived-live-receive.test.ts`. No game start, settlement, save IO, browser, or build step is needed.
