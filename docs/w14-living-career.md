# W14 Living Incremental Career

Baseline is W13 PR #24 at cd13de0b20dab18ac59a85eada8d308d598dae41.
W14 is stacked on work/w13-real-game.

- [x] Allow spending to zero and keep the legacy ledger field readable.
- [x] Centralize starter balances, paid activities, wages, equipment and housing prices, and base league prizes.
- [x] Version league prize curves, cup prizes, signed season contracts and sponsor schedules. Older receipts resolve against their original payout table.
- [x] Add bounded coaching programs and persistent return receipts. Tests cover rollback, long absence, cancel, repeated settlement and malformed save awards.
- [x] Confirm the scripted disconnect/reload scenario in browser CI.
- [x] Add a causal mid-set plan change to opt-in, reward-free tactical practice. The first two games are preserved and the remaining event record is deterministic.
- [x] Offer the changeover decision in league fixtures. The existing save-before-reveal command checks the full preview for stale input, then atomically records the selected plan and applies the career result. Opening the fixture saves the initial plan and candidate continuations. After reload the same opening is replayed, with the original partner and racket. Automatic completion remains available.
- [x] Connect fans to actual league wins, seasons and titles, and deliver a bounded local sponsor contract. A fresh win is required to renew. Local tests cover 180-day absence and duplicate payout prevention.
- [x] Add a film review desk as an alternative to the higher-price active XP and wage desk. Visible equipment, coaching development and economic progression use the existing shop and delivery pipeline.
- [x] Exercise an earned sponsorship, film desk purchase, and 48-hour return in the actual application.
- [x] Extend the simulator for separate active and elapsed time at 1, 7, 30, 90 and 180 days. Three exploratory policies vary attendance, build, daily time, kit and housing. The CLI checks minimum wallet, activity access and competitive participation. Match time is a provisional 24-second accounting allowance per automatic set.
- [x] Verify actual gameplay, offline return, real W13 saves, and mobile layouts at 320/375/393/430 px.
- [x] Record Atlas mappings and link the browser evidence in the checklist.

The economy checkpoint passed typecheck, lint, 110 tests, balance simulation and build locally. The zero-cash strained scenario reached $52 and returned to trainable condition. The old $50 field no longer contributes to an affordability decision.


## W15 balance inputs

The 180-day policies produced 90 to 540 league sets and 14 to 212 wins, with different active budgets. The shortest schedule recovered from $0 and later recorded a 36-loss streak. Daily control still won 212 of 540 matches and finished with $44,363.80. These are policy stress tests, with 24 simulated seconds charged per automatic set, and cannot rank builds independently of time played. W15 should test prize escalation, wages relative to sponsorship, late-game purchase sinks, losing-streak recovery and intermediate equipment prices.

## Atlas evidence

| Area | Evidence |
| --- | --- |
| Economy and investment | Available-cash ledger tests, historic schedule validation, original delivery flow and coaching XP comparison |
| Offline development | One-shot review, booked desk bonus, 48-hour return and repeat-load test |
| Match agency | Recorded opening preserved, distinct continuations, resumable fixture and one-time settlement tests |
| Fame and sponsorship | Sporting wins unlock the contract, capped payouts and zero duplicate rewards after returning |

The [browser evidence from 88ca814](https://github.com/ClubBoss/Padel-Road-To-Glory/actions/runs/47509588353) covers offline development, a purchased film desk, earned sponsorship and a real W13 save. Human playtesting and physical mobile hardware remain Manager acceptance work.
