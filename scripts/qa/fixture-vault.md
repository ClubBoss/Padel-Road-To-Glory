# Private fixture vault (read-only index)

Use this when an existing detached ordinary Live record or sealed journey report answers a new technical question. The vault **does not store copies**, mint evidence, or run matches. Keep the originals, existing H68 manifests, seals, journey manifests, and this index together under a private QA evidence directory **outside all repositories and packaged dist**. Never point it at a personal save or browser profile. The owning QA operator first reviews the artifact as disposable; a record parser cannot infer whether a valid record came from a human account.

Run from the candidate repository:

```sh
./node_modules/.bin/tsx scripts/qa/fixture-vault.ts /private/qa/index.json /private/worktrees/sealed-candidate
```

The second argument is only needed for a sealed journey summary. It must be the clean exact checkout with its existing build. The command checks the sealed package, never builds it or binds a server. A blocked slot exits nonzero but does not hide other reusable evidence. A repeat against unchanged evidence is deterministic; stdout lists only descriptive keys, fixed case/selector IDs, and statuses. Keep record IDs and paths inside the private input manifests; use generic entry keys, not account names or receipt IDs.

## Index shape

```json
{
  "version": 1,
  "entries": [
    {
      "key": "court-contact",
      "kind": "h68",
      "sample": "detached-disposable-qa",
      "source": {"commit": "<full producing SHA>", "tree": "<full producing tree>"},
      "manifest": {"path": "court/archives.json", "sha256": "<SHA-256>"}
    },
    {
      "key": "late-continuation",
      "kind": "journeys",
      "sample": "detached-disposable-qa",
      "source": {"commit": "<full verified candidate SHA>", "tree": "<full candidate tree>"},
      "manifest": {"path": "journeys.json", "sha256": "<SHA-256>"},
      "seal": {"path": "candidate/seal.json", "sha256": "<SHA-256>"}
    }
  ]
}
```

For H68, `source` identifies the producing/pinning checkpoint of the manifest, not a claim that every witnessed set was played there. Reuse the existing H68 requirements (record hash, exact identity, scenario IDs, ordinary Stamina authority); even a correctly pinned career export is not a detached record. The pinned H68 manifest may refer to a sibling folder inside this same vault. The verifier runs against the current tooling source, not the historical runtime pinned as provenance.

For journeys, `source` must be exactly the sealed package and the source in the existing journey manifest. Reuse its exact artifacts and writer. There is no way to promote an older observation by changing the index; the existing verdict still checks runtime profile, SHA/tree, browser-loaded asset bytes, report authenticity class and fixture pins. Confirmed late coverage can remain reusable while fresh or interrupted cases are missing. An entry is local technical evidence only, never a human/device, maturity, version, or release decision.
