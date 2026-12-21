# Reuse sealed journey evidence without replaying the scenarios

The existing technical candidate seal pins source and every packaged byte. The existing deep verdict still owns the wider FAST/DEEP/race suite. This smaller read-only mode just answers whether three bounded player journeys have reusable evidence **on the same sealed candidate and full local profile**:

```
node scripts/local-candidate-seal.mjs journeys /private/evidence/candidate.json /private/evidence/journeys.json
```

No preview starts, no matches play, and no career data is read by the game. An archived fixture is hashed as bytes only. The verdict emits fixed case IDs and reason codes, not paths, URLs, saves, records, names, or raw runner errors. REUSABLE is a technical report check, not independent attestation of what a runner observed or a formal, physical, human, or release approval.

## Contract and genuine runner reuse

Create one manifest (stored outside the served package and in the same local evidence parent as the referenced artifacts):

```js
{
  version: 1, candidate: {commit, tree}, profile: 'career-mastery', // or 'a633'; never mix modes
  cases: {
    'fresh-to-match': {report: {path: 'fresh/report.json', sha256}},
    'resume-one-payout': {report: resumeReport, fixture: resumeArchive},
    'late-next-step': {report: nextReport, fixture: lateArchive},
  },
}
```

Reuse existing runners; add a success-tail emission once to a runner you intend to reuse. E.g. the existing ordinary interruption runner that restores the pinned archive, verifies frozen setup/attempt prefix, settles its remainder, proves one exact receipt and leaves the next set unstarted can stamp the same observations:

```js
// Only after these existing assertions have all passed.
// Hashes come from the actual HTTP entry and JS bytes checked against the seal (not an assumed SHA).
const resumeReport = writeJourneyReport(evidenceRoot, 'resume/journey.json', {
  case: 'resume-one-payout', candidate: {commit, tree}, htmlHash, entryHash,
  route: observedPlaytestUrl, kind: 'authenticated-archive', fixtureSha256: checkedArchiveSha256,
  pass: true,
  facts: {isolated: true, ordinary: true, noPageErrors: true,
    startSeq: reopened.matchSeq, endSeq: settled.matchSeq,
    resumedSameSetup: true, retainedAttemptPrefix: true, exactReceipt: true,
    priorClaimsUnchanged: true, startedNewSets: 0, claimDelta: 1},
});
```

Import `writeJourneyReport` from this directory's `journey-evidence.mjs`. It strips all fields outside the contract and returns the manifest reference with its actual hash. Create its output directory before calling. It will not overwrite a report. This helper **does not** decide whether an observation is authentic; only the existing verified runner may classify its real fresh or authenticated archived flow. Keep the original report. Do not retrospectively stamp an earlier candidate or run a scenario just to fill a slot.

| Slot | Extra required observations beyond isolated ordinary route and no errors |
|---|---|
| Fresh | `kind: 'fresh-browser'`, empty career, seq 0→0, one ordinary Live admitted, no payout; stop before settlement. `enteredOrdinaryLive: true`. |
| Resume | `kind: 'authenticated-archive'`, one previously recorded interruption, same frozen setup and prefix, seq +1, exactly one verified new claim, previous claims unchanged, no new set. |
| Late | `kind: 'authenticated-archive'`, reached late career and legal next action staged without launching, preserved exact career, no claim or seq change. `reachedLateCareer`, `nextLegalActionReady`, `careerUnchanged`. |

Old output shapes intentionally yield `legacy-observation`; controlled fixtures are `controlled-only`. Keep them as context rather than guessing missing facts. Wrong commit/tree, package hashes, route, case, archive bytes, and absent or failed cases block reuse. Keep artifacts private; the verdict does not upload them.
