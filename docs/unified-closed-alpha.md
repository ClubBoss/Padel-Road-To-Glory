# Unified Closed Alpha (local review only)

Rollback: `0c6a0d6e116ee006d50c828a069e46366cd0ba46`. Its Long Athlete profile and the separate equipment and ordinary profiles are unchanged controls. Use a new local save; there is no migration or inventory/progression transfer.

From this checkout:
```sh
node scripts/local-candidate-seal.mjs seal /tmp/padel-unified-alpha-seal.json
node scripts/local-candidate-seal.mjs launch /tmp/padel-unified-alpha-seal.json --unified-closed-alpha
```
The sealed preview binds only to loopback (default port 5940). This one profile includes the existing rarity pacing and chest/duplicate rules, four-piece outfits, independent racket and grip, existing five-technique tree, long athlete progression and world/career, and Unified Stamina. No A633, Flat Drive-only profile, Dual Stamina, external device/release approval or economy redesign.

Only this complete route opens the `_unified_alpha_v1` save namespace; the athlete-development profile marker 3 and exact equipment/outfit/pacing markers must match both live and frozen career state. Ordinary Live freezes each worn item ID and Merge level alongside the effective attributes and separate permanent technique qualification. Replay identity `live-kernel-d23-unified-alpha-1` reuses the previous technique simulation under a separate recorded binding. Quick and protected match routing stay under the previous rules.

The authority journey starts from a fresh combined state, constructs one deterministic earned progression carrier with existing settlement and chest reducers, then exercises the actual combined authority for the final duplicate purchase, outfit fitting and independent gear, allocation, signed ordinary Live, technique learning/equipping, subsequent signed Live, duplicate claim rejection and reopening. This is a technical integration fixture, not player balance or human validation.
