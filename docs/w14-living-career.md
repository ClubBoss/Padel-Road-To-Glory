# W14 Living Incremental Career

Baseline is W13 PR #24 at cd13de0b20dab18ac59a85eada8d308d598dae41.
W14 is stacked on work/w13-real-game.

- [x] Allow spending to zero and keep the legacy ledger field readable.
- [x] Centralize starter balances, paid activities, wages, equipment and housing prices, and base league prizes.
- [ ] Finish category curves and versioned historical receipts for future price tuning.
- [x] Add bounded coaching programs and persistent return receipts. Tests cover rollback, long absence, cancel, repeated settlement and malformed save awards.
- [ ] Confirm the scripted disconnect/reload scenario in browser CI.
- [x] Add a causal mid-set plan change to opt-in, reward-free tactical practice. The first two games are preserved and the remaining event record is deterministic.
- [x] Offer the changeover decision in league fixtures. The existing save-before-reveal command checks the full preview for stale input, then atomically records the selected plan and applies the career result. Leaving before the decision discards the preview without a reward or a new seed. The opening preview restarts after a reload.
- [x] Connect fans to actual league wins, seasons and titles, and deliver a bounded local sponsor contract. A fresh win is required to renew. Local tests cover 180-day absence and duplicate payout prevention.
- [x] Add a film review desk as an alternative to the higher-price active XP and wage desk. Visible equipment, coaching development and economic progression use the existing shop and delivery pipeline.
- [ ] Exercise the complete W14 career loop in the browser, including earned sponsorship.
- [x] Extend the simulator for separate active and elapsed time at 1, 7, 30, 90 and 180 days. Three exploratory policies vary attendance, build, daily time, kit and housing. The CLI checks minimum wallet, activity access and competitive participation. Match time is a provisional 24-second accounting allowance per automatic set.
- [ ] Verify actual gameplay, offline return, real W13 saves, and mobile layouts.
- [ ] Publish final evidence and Atlas mappings.

The economy checkpoint passed typecheck, lint, 110 tests, balance simulation and build locally. The zero-cash strained scenario reached $52 and returned to trainable condition. The old $50 field no longer contributes to an affordability decision.
