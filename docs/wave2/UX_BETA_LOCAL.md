# BETA measurement protocol and synthetic proof

The proof runs on a disposable in-memory career with an artificial clock. No application entry point calls it. It writes JSON to standard output and has no network, external SDK, persistence, or real-user input.

## Proposed schema version 1

| Event | Trigger once | Fields beyond event type and day offset |
| --- | --- | --- |
| `first_session` | First visible, actionable Home for a new opted-in test installation | None |
| `match_started` | A new rewarded career draft has started after player action | Number local to this career |
| `match_ended` | That numbered draft's settlement is confirmed persisted | Local match number and win or loss |
| `reward_received` | Display the committed earned case for a settled set | Local match number |
| `gear_equipped` | First successful equipment change per day | None |
| `attribute_upgraded` | First successful permanent upgrade per day | None |
| `return` | First actionable Home in a later day window | None |

The second distinct day-zero match start is derived from the start events. Exclude replay, merely opening a drawer, exhibition, failure to save, and background clock ticks. Use only relative day windows from first session: day zero is the first 24 hours, day one is hours 24–48 and day seven is hours 168–192. A real study would count only consented eligible installations whose relevant window elapsed and whose observation could complete. Report unknown or missing observation separately from no return. First-to-second match can be reported both per eligible first session and per first-match starter. Capture eligible denominators and excluded/missing counts with the aggregate.

Deduplicate starts, settlements and receipts by event type and local match sequence. Deduplicate first session, first equip/upgrade and return by event type and relative day. Production aggregation would keep any installation association locally and discard it after the study window. Do not collect athlete names, exact times, URLs, addresses, contacts, device fingerprints, save content, or individual inputs. A separately approved study would need an explicit consent/reset path, security and retention review, and a review of aggregation before any data can leave the device.

## Reproduce

```sh
node --import tsx scripts/qa/wave2-beta-local.ts
```

The fixture creates a real canonical draft and settlement, verifies an earned item can equip, spends XP on a permanent upgrade, and begins another rewarded draft. It reobserves the same settlement, retries the settlement itself, and simulates a day-one reopen twice. The expected packet contains eight rows, one first set end, one reward, one subsequent start, one simulated day-one return and zero day-seven returns. Asserts fail on duplicate observations or on a transition losing its premise. These synthetic counters are neither cohort observations nor retention rates.
