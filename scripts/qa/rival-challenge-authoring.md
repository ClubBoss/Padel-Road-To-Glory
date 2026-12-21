# Review rival challenge drafts (developer only)

Use `--catalog` to list the **existing ordinary** rivals, styles, ordered D23 profiles and available H68 contexts. To add an authoring case, edit a local JSON file; do not branch by rival name or add a profile to the game.

```sh
./node_modules/.bin/tsx scripts/qa/rival-challenge-authoring.ts --catalog
./node_modules/.bin/tsx scripts/qa/rival-challenge-authoring.ts --check draft.json
./node_modules/.bin/tsx scripts/qa/rival-challenge-authoring.ts --check draft.json --link-h68 archive-manifest.json
```

Example draft, three catalog styles and two reusable contexts:

```json
{
  "version": 1,
  "challenges": [
    {"id":"regular-receive","rivalName":"Mia & Leo","context":"deuce-receive","question":"Who takes the deuce return?","ordinaryFallback":"Keep the usual receive side."},
    {"id":"striker-receive","rivalName":"Bruno & Alba","context":"deuce-receive","question":"Which athlete handles the first reply?","ordinaryFallback":"Keep the regular receive assignment."},
    {"id":"veteran-wall","rivalName":"Santi & Clara","context":"post-glass","question":"What reply is available after the rebound?","ordinaryFallback":"Use the ordinary legal return."}
  ]
}
```

The review expands each named pair from the current catalog and rejects protected/unregistered rivals, missing ordinary alternatives, duplicate IDs or pair/context cases, and any extra gameplay fields. At most 12 cards are checked. A link to an H68 manifest is a **reference only**: the tool reads manifest metadata and never reads its game records. It marks entries `linked-not-verified` only when both rival and selector match. Run the existing H68 command separately to verify an archive and its result. `post-glass` is an exact reproduction, not a tactical alternative test.

Stdout is a review artifact, not a runtime catalog. No admission, AI policy, challenge activation, reward, match, save, replay or public data is changed.
