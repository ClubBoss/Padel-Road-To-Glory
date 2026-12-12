# Wave II career and private candidate

## Entry and scope

- `/` opens the canonical rewarded career. It keeps the existing B+ save, revenue and sporting rules. The ordinary live-exhibition entry still displays its unrewarded status.
- `/?liveCareer=1` is the explicitly opted-in, disposable authority demonstration. Start a preparation to reveal **Play this set live** or **See canonical result**. The browser creates an independent IndexedDB database, `padel_wave2_disposable_v1`. The route has no migration path or import UI. Add `&lang=ru` for Russian.
- `/practice/live?audio=compare` opens the synth and Court comparison. The Court samples are original procedural audio. Use the menu to switch the profile, adjust volume, mute and enable haptics when the browser advertises support.
- Ordinary and champion matches use the verified live route. Cup and tour results use canonical event logs and objectives. Assisted input is optional. Saved court side is present in the sporting setup digest, but PR79 live formation does not consume it. The canonical court uses the existing side rules.

## Persistence and recovery

The disposable format is `padel.disposable-career` version 1. Its result discriminant selects an independently validated canonical result or a replayable live record. A live record carries its frozen preparation and a receipt bound to the career generation, match sequence, preparation reservation, setup digest, kernel version, match ID and outcome digest. Reload replays that record, recalculates the receipt and checks the resulting progression against the active career. B+ reward computation consumes a sporting score directly. The adapter does not create a fake canonical match. The default canonical deserializer still requires its legacy match events.

Preparation, purchases, equipment, training, result settlement and reset all commit through a single IndexedDB authority. A compare-and-swap revision fences stale tabs. The live result and claim are written in one IndexedDB transaction. The disposable route never uses the localStorage mirror. It stores completed serve attempts and can resume at the next serve boundary after reload. An interrupted point starts over. If the complete record was saved just before a reload, **Recover live result** retries the exact record. **Discard preparation** drops the trial without paying it. The confirmed test reset rotates the career identity without touching the player's canonical data.

The browser refuses to settle an unfinished or unverified live set. An attempt that exceeds the recorder limit exits the disposable court with the preparation and last completed checkpoint still available. This boundary remains an activation blocker. See [matched balance and reproduction](BALANCE.md).

## Recovery sources

| Source | Disposition |
| --- | --- |
| PR83 and Claude's `claude/wave1-wip` | Exact `150af1763a88261692450a1ffcb5e55035d736e9`, independently verified and used as the Wave II base. The historical local worktree at `136d8a6` was clean and left in place. |
| [Claude PR87](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/87) at `901cb6a` | Recovered Wave I disposable B+ journey, real exhibition, PR82 authority proof and rAF acceleration technique. The Wave II LAN proof adapts that technique to an actual persisted candidate. The earlier proof and branch remain available. |
| [Claude PR85](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/85) at `ef5dd66` | Recovered separate Wave I reach/racket-occlusion proof. The accepted PR83 checkpoint already carries its integrated reach direction. Preserved the donor branch. |
| [Claude PR86](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/86) at `78e57ec` | Recovered Wave I phone-launch checklist and exhibition rematch challenger. Reused clean-build and private-LAN checks. Preserved the separate rematch behavior for Manager review. |
| Local evidence | PR83 contact, sprite and quality artifacts still exist in the Mac evidence folders and local integration scratch. The Master Integration zip includes the portable Duet, sporting and career archives. |
| Interrupted Wave II | No newer Wave II commits, stash, dirty historical checkout or accessible Wave II donor artifacts were found. An unsynced Claude environment or its unexported drafts could not be recovered. |

## Reproducible private launch

Use [Wave I's private playtest procedure](../wave1/PRIVATE_PLAYTEST.md) from a clean exact checkout of the SHA named in the delivery report. Build with Bun 1.4.5. Stamp the **SHA and entry bundle** in `dist/candidate.txt`. Bind preview to the Mac's numeric private LAN address using `bun run preview --host "$LAN_IP" --port 4329 --strictPort`; use a different port for each player. Open `/` on the phone and confirm `/candidate.txt` from that phone. Stop preview after the session.

For the automated Mac-side LAN proof, set `LAN_URL`, `CANDIDATE_SHA`, `PADEL_BROWSER_ROOT` and `OUT`, then run `node scripts/qa/wave2-lan.mjs`. It checks the production stamp, actual default career write without Web Locks, isolation from the disposable database, a real saved serve, recovery from an independently played record with two tabs, reset fencing, and actual court settlement from a verified last-serve checkpoint with 4× test-only rAF. The rAF path does not measure speed on a phone.

To roll back a local build, stop preview, check out `150af1763a88261692450a1ffcb5e55035d736e9` in a new directory and build. The isolated database can be left in place. A Manager can revert the Wave II commit range if the shared draft needs to roll back. Keep the original accepted checkpoint and the local art branch for review.

## Decisions

- **Reward activation HOLD.** Review the live setup-to-strength mapping with new holdout seeds and resolve the recorder boundary. Keep cups and tours canonical until each live event objective has an accepted mapping.
- **Existing save adoption HOLD.** The Wave II schema and reset behavior apply to the disposable authority only. Authorize any import or real migration separately.
- **Audio and art.** Choose whether to adopt the Court profile after listening on real devices. Approve targeted generated art rights and normal-speed identity/motion before adding it to the shared draft.
- **Playtest and BETA.** Human sessions and physical devices remain open. Authorize any real BETA collection separately after consent and privacy decisions. G5 and T06.03 remain under Manager review.
