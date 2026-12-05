# W14 Living Incremental Career

Baseline is W13 PR #24 at cd13de0b20dab18ac59a85eada8d308d598dae41.
W14 is stacked on work/w13-real-game.

- [x] Allow spending to zero and keep the legacy ledger field readable.
- [x] Centralize starter balances, paid activities, wages, equipment and housing prices, and base league prizes.
- [ ] Finish category curves and versioned historical receipts for future price tuning.
- [x] Add bounded coaching programs and persistent return receipts. Tests cover rollback, long absence, cancel, repeated settlement and malformed save awards.
- [ ] Confirm the scripted disconnect/reload scenario in browser CI.
- [x] Add a causal mid-set plan change to opt-in, reward-free tactical practice. The first two games are preserved and the remaining event record is deterministic.
- [ ] Extend tactical completion to a durable competitive attempt with one-time settlement.
- [x] Connect fans to actual league wins, seasons and titles, and deliver a bounded local sponsor contract. A fresh win is required to renew. Local tests cover 180-day absence and duplicate payout prevention.
- [ ] Add investment alternatives and integrate the career loop.
- [ ] Extend the simulator for separate active and elapsed time at 1, 7, 30, 90 and 180 days.
- [ ] Verify actual gameplay, offline return, real W13 saves, and mobile layouts.
- [ ] Publish final evidence and Atlas mappings.

The economy checkpoint passed typecheck, lint, 110 tests, balance simulation and build locally. The zero-cash strained scenario reached $52 and returned to trainable condition. The old $50 field no longer contributes to an affordability decision.
