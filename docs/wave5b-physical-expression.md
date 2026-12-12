# Wave V.B · Physical Stat Expression and Technique Evolution

Base [PR92](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/92) at `f565bc39d3efdb1befc001613fb17a621dd0a170`. Atlas §47.198 and T06.03. The isolated Wave V.B branch is the only writer for this experiment.

## Power

The Wave V.A projections remain fixed. In 48 PR92 Auto sets per stage and projection, Alex hit the 34 m/s ceiling on 435/1271, 654/1269 and 793/1466 smashes on physical-v1. Auto chooses the nominal corner by opponent spacing. A shorter overhead can have unused pace below the ceiling, but the faster bounce can also make the return easier.

The first candidate used Power, preparation and contact comfort to shorten short overhead flight. Intermediate physical-v1 base point share fell 3.22 points in discovery (95% paired CI −6.31 to −0.14), without replication in holdout. Matched recovery snapshots also showed easier defensive reaches in some cells. The bounded correction gives the prepared short overhead the extra pace only if the same-court probe predicts a smaller defensive reach margin. It compares the ordinary and quicker flight along the same aim, using the current receivers, their court positions, reaction, recovery, bounce and glass. The probe cannot cause a winner or bypass contact, scatter or the 34/22 m/s caps. Player aim keeps its side and intended depth, and Auto keeps its existing risk-aware safety margin. Power does not change technique availability, racket readiness, mobility or recovery here.

Controlled holdout at 64 fixed strikes/cell (physical-v1, advanced, fully prepared):
- Held pressure 22.78 → 27.10 m/s, nominal available 27.54 m/s. Opponent floor 325 → 275 ms, 64/64 legal on both versions. Mean landing error 0.54 → 0.63 m; recovery 20 ticks on both.
- Auto 25.15 → 29.58 m/s, nominal available 30.07 m/s. The early matched contact retains 21.89 m/s. Finesse, compact tap and the deep aim retain their ordinary trajectories.
- On the same advanced projection at +5 Power, the first changed short smash per natural rally was faster by 2.12 m/s in 158 held-out opportunities (clustered by 40 set seeds; 95% CI 1.90–2.34). Return and point deltas had wide intervals. This is a capability gain with outcome uncertainty.

`racket-power-v1` has its own replay identity per existing projection. Legacy records, receipts and checkpoints from PR92 were minted on the exact exported source, then verified on the candidate. The same disposable IndexedDB transaction handles records and rewards.

## Local entry and checkpoint

```sh
bun install --frozen-lockfile
bun run build
bun run preview --host 127.0.0.1 --port 4197
```

Open `http://127.0.0.1:4197/?liveCareer=1&physical=1&execution=power-v1`. Use `physical=2` to compare the existing linear projection or `lang=ru` for Russian. The PR92 control uses the respective projection without the execution selector. The production legacy-writer defect remains OPEN and real-save adoption remains HOLD.

## Reproduce

- `tsx scripts/wave5b/contact.ts` with `MODE=holdout` for the independent contact seeds and the isolated existing racket Power component.
- `tsx scripts/wave5b/power-sets.ts` with `N=56` or `MODE=holdout N=72`. `SHOW=axes` checks unrelated development; `SHOW=agility STAGE=intermediate` focuses the uncertain intermediate cell.
- `MODE=holdout N=40 tsx scripts/wave5b/power-opportunities.ts` for matched pre-impact trajectories and defender responses.
- `tsx scripts/wave5b/history.ts` on PR92 emits the historical fixtures. The same script takes that JSON path on the candidate and verifies the original record, receipt and reservation checkpoint.
- Mac evidence directory `Wave V.B Evidence` in the working project folder.

Gate A checkpoint. Power capability and historical replay checks pass locally. Intermediate Agility interaction is under focused confirmation. Technique work starts after Gate A. Browser claims and builds are reported after their corresponding runs finish.
