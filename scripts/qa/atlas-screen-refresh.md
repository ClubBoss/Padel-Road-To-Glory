# Atlas screenshot refresh — deterministic native capture

This is a local QA extension of the existing phone-careers/phone-audit and
browser-helpers, not an Atlas mirror or another evaluation system. It opens
the real release build in disposable Chrome contexts, visits approved read-only
screen paths and emits a compact manifest + JPEG per verified viewport.
No AI call or grading is needed per image. Historical result readback is supported only for a signed receipt whose match ID and outcome digest exactly match an already-applied claim; a fresh disposable session sets the app's existing pending-receipt view marker, and protects the entire original ledger. No match is simulated or settled. Such screenshots are PARTIAL, not proof of an actual new result transition. No new matches during browser screen capture, purchases, training,
equip, allocation, case claims, live player saves, Atlas/HQ edits or publishing.

## Inputs

Export the **current** Atlas screen register IDs/names into a local QA input
manifest (without summary/journey rows). Do not treat this file as authoritative.
Copy only previously generated/signed **disposable QA** carrier exports into the
manifest directory and pin their SHA-256, producer SHA/tree, match sequence and
claim count. Never point this utility at a human save, browser profile, or game
storage directory. Signature validation happens in the actual app's load path;
the tool compares protected source and restored ledgers and refuses evidence if
they differ. The existing phone-careers.ts can produce legitimate engine-driven
inputs; the old raw row alone may lack claims needed by current app authority.
Use the existing signed QA runner output with matching claims. No fabricated
state or manual save edits to make a route available.

Example index (the register should contain all current Atlas screen IDs):

    {"version":1,"sample":"detached-disposable-qa",
     "register":[{"id":"UX-S03","name":"Home fresh — Play"}],
     "samples":{"early3":{"sample":"detached-disposable-qa",
       "path":"fixtures/early3.json","sha256":"<actual SHA256>",
       "seq":3,"claims":3,"producer":{"commit":"<full SHA>","tree":"<full tree SHA>"}}}}

The mapped recipe IDs are mapped in atlas-screen-recipes.mjs. All other
registered screens are explicitly UNKNOWN, not fake screenshot substitutes.
For fresh Home, normal UI creates a real new disposable browser career; no
carrier file exists. For signed fixtures, the clock is pinned to the saved
fixture time for deterministic ordinary snapshots. This does not demonstrate
an actual absence/return duration, sleep, advanced award, or physical device.

## Run

Use a clean exact checkout separate from the utility's working tree and output
directory (durable QA folder, never /tmp). The command rebuilds the release once
from that clean source before capture and verifies full built file bytes are
unchanged. Run serially per checkout; do not use a checkout actively edited or
built by another process. One browser context per fixture/viewport/readback mode, with many
screen routes in that context. The route whitelist does not click gameplay,
purchase, training, equip, point allocation, or settings toggles.

    PADEL_BROWSER_ROOT=/path/with/playwright \
    CHROME_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
    node scripts/qa/atlas-screen-refresh.mjs \
      --source /path/to/clean/candidate \
      --index /path/to/durable/qa/index.json \
      --out /path/to/durable/qa/refresh-NEW-SHA \
      --sizes 320x568,390x664

Add --ids UX-S03,UX-S16 to capture a bounded subset. Add
--previous /path/to/older/manifest.json for incremental reuse.

## Incremental and evidence

The previous image bytes must verify its existing hash, the exact producer tree
must exist in Git, and the fixture/viewport/recipe fingerprint must match. The
only currently audited screen-local exclusion is Court Noir Matchday CSS. A
change touching only that file requires Matchday captures, not Home/Athlete/
Career/Settings. Runtime changes with unresolved dependency scope trigger
refresh of all mapped routes; don't assume the absence of a direct import means
source equivalence. Docs, QA and file-named tests do not affect the packaged
runtime; runner fingerprint changes separately invalidate reuse. A reused
image preserves its original capturedAtSource, and reuseEvidence lists the
committed diff and scope. Missing/altered previous evidence is recaptured.

Manifest row states:

- FULL: all configured native viewport variants for that stated screen scope
  reached and preserved protected ledger. This is NOT an independent UX score,
  every possible variant, maturity level or physical/human proof.
- PARTIAL: genuine capture exists for a declared subset of the Atlas screen
  scope (e.g. ordinary/title Matchday, not Crown) or some configured views fail.
- UNKNOWN: no verified current capture. Unmapped routes and physical-only states
  remain UNKNOWN. An unreachable or controlled synthetic screen is never
  claimed as authenticated. Failure reason and specific missing genuine route/carrier are retained; no grade assigned. Failed mapped captures exit nonzero, while unmapped UNKNOWN rows do not cause a false build failure.

Each capture records candidate or original source SHA/tree, actual viewport,
fixture hash/producer (none for fresh), recipe fingerprint, relative JPEG path
and SHA-256, direct screen anchor geometry, optional explicitly mapped primary target geometry, visible clip/hit/44px measurements (not aesthetic ratings), and a bounded rendered-screen text sample; capture/reuse classification and
private local evidence. The manifest lists all register rows, build package hash,
entry hash, elapsed build/capture/total time and coverage counts. Read the
manifest from HQ/Atlas ingestion and copy only valid, exact-source/current-
equivalent screenshot files. Preserve the previous independent scores,
references and formal approval gates. This utility does not itself write HQ,
Atlas, or publish anything.

Add new route recipes only after a real reachable fixture/action path has been
identified and verified. Never simulate an award, skip a locked route, or
fabricate a screenshot to fill a missing register slot.

## Additional actual QA carrier and view modes

The bounded optional `atlas-screen-carriers.mts` generator uses the existing MemoryAuthority and actual LiveMatchRecorder, checkpoint verification, and settlement to earn every recorded claim in a disposable QA career. It gives itself no stats or gear: only legal allocation of earned points is allowed. Strict elapsed/set bound and no player storage. Pin each generated row/claims export to the exact runtime commit/tree and hash. The browser runner refuses any mismatch. A long run is not evidence of a human playing.

The first-win case mode starts with an actual app-created empty same-identity disposable career and preserves only its real auto-generated unopened-case note (never crafts a note). It restores the signed earned carrier unchanged, validates existing applied claims, and uses actual reveal buttons/timers. The case was already granted at legal settlement; reveal changes only the disposable presentation note, not currency, gear, points, or claim ledger. No Wear click. It records actual opening, item, Cash, PP, aggregate, and Keep/Reload; these are PARTIAL because the browser did not play a new set to earn it. Summary images S26/S67 describe the same genuine stage, not independent gameplay evidence.

Interrupted court mode starts from an actual two-point recorder checkpoint with the complete applied-claim prefix. The native game opens the genuine saved match, captures the real court, pauses and opens Settings without toggles. Protected claim, athlete, archive, inc/world, result, reservation and interrupted checkpoint must match byte-equivalent parsed authority before each shot; any new settled result or unexpected checkpoint change rejects evidence. No full set continuation claimed.

Where a route cannot actually appear (e.g., Home chapter card inside a closed parent sheet on 6ed69276), record UNKNOWN with exact blocker, never substitute a related Career gallery.

## Living Home and genuine Practice extension

The six Living recipes create an actual fresh browser-only Living Home trial at `/?career=living` and require the only IndexedDB database to have the isolated `_living_home_test_v1` suffix. No ordinary profile is opened. The exact app's controls select Push-ups, start, show active exercise, stop, and show the saved note. Controlled clock advances are exactly 5 minutes for stop and 2 hours + 30 seconds for exhausted rest/wake, not a claimed real-world absence. Only the documented Power effort/level, exercise energy/state, clock and Power drill count fields may differ; all other decoded authority fields and claims must match the fresh state hash. Expected exact transitions are asserted: start at Power 4, five minutes yields 6 effort/no rank, stop persists; full energy run yields Power 8, one counted drill, tired/0 energy; 30 seconds wakes at full energy without restarting. Every authenticated shot contains a separately hash-verified raw signed disposable state artifact and immutable-authority hash. No real save, model or music/image generation. AG06 remains UNKNOWN when no compatible genuine signed 30-set Living carrier with complete claims exists.

Actual Practice starts from the signed prior title-loss carrier's eligible Matchday; it uses the real General practice button and waits at most 50 seconds for the app's own completion (30 seconds active play, possibly finishes the current point), no fast-forward or fake completion. Its own Back to Matchday action must restore the exact same unstarted title rival and enabled Play, with no score, reward, draft, claim, or other protected change. U15 and S69 are PARTIAL because they witness one specific native route.

For two independent viewport runners, use the durable launcher and merge helper: clean exact source/tree, runtime package/entry, register, runner/recipe, fixture, viewport and JPEG hashes must match. Where native signed state files are present, copy and verify those hashes as well. No merge of missing/failed captures.

## Optional supplemental native states (not part of the default refresh)

The main registered-screen capture stays unchanged. For a targeted inspection of
the existing four shot drills or a genuine Work bank, run the separate sidecar
against an already-built source and its exact native manifest. It never adds
Atlas IDs, changes coverage counts or writes to HQ. An optional manifest has its
own PARTIAL entries (the drill evidence relates to U15/S69; Work is an
unregistered supplemental view). No new build is invoked by the sidecar.

    PADEL_BROWSER_ROOT=/path/with/playwright \
    node scripts/qa/atlas-optional-evidence.mjs \
      --source /path/to/clean/candidate \
      --index /path/to/durable/qa/index.json \
      --runtime-manifest /path/to/native/manifest.json \
      --out /path/to/durable/qa/optional-NEW-SHA \
      --families shots,work

Select only `work` or `shots` as needed. The pinned early13 carrier is used for
the four actual drill journeys and the signed later60 carrier for positive Work
bank; both are already in the native index. On each viewport, Auto earns no
star; a native touch drag must earn the real manual star and return directly
to the same title setup, with no authority or claims change. Four learned stars
are witnessed in the actual hub after reload. Work opens the real Home
Activities → Work panel, verifies the positive signed bank/capacity and true Collect availability
(the current later60 bank is below $1), but never collects. The ready-bank
variant remains unproved without an actual compatible carrier. No elapsed-time fraud or fake state.

Add `--previous /path/to/optional-OLD/optional-manifest.json` to reuse the
complete requested family/viewport only when the exact source/tree, fixture,
recipe, package and entry pins match and every prior image byte is verified.
Reused evidence needs no browser or rebuild. Any other source is conservatively
recaptured only for the explicitly selected families; do not claim its previous
visual evidence current. Default 90/91 screenshot refresh does not call this
sidecar. A real-time drill batch may take several minutes; use it only after
relevant changes or for explicit evidence. No human or physical device score.
