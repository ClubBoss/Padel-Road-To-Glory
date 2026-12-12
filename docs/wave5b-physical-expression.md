# Wave V.B · Physical Stat Expression and Technique Evolution

Base [PR92](https://github.com/ClubBoss/Padel-Road-To-Glory/pull/92) at `f565bc39d3efdb1befc001613fb17a621dd0a170`. Atlas §47.198 and T06.03. The isolated Wave V.B branch is the only writer for this experiment.

## Power

The Wave V.A projections remain fixed. In 48 PR92 Auto sets per stage and projection, Alex hit the 34 m/s ceiling on 435/1271, 654/1269 and 793/1466 smashes on physical-v1. Auto chooses the nominal corner by opponent spacing. A shorter overhead can have unused pace below the ceiling, but the faster bounce can also make the return easier.

The first candidate used Power, preparation and contact comfort to shorten short overhead flight. Intermediate physical-v1 base attempt-result share fell 3.22 percentage points in discovery (95% paired CI −6.31 to −0.14), without replication in holdout. Matched recovery snapshots also showed easier defensive reaches in some cells. The bounded correction gives the prepared short overhead the extra pace only if the same-court probe predicts a smaller defensive reach margin. It compares the ordinary and quicker flight along the same aim, using the current receivers, their court positions, reaction, recovery, bounce and glass. The probe cannot cause a winner or bypass contact, scatter or the 34/22 m/s caps. Player aim keeps its side and intended depth, and Auto keeps its existing risk-aware safety margin. Power does not change technique availability, racket readiness, mobility or recovery here.

Controlled holdout at 64 fixed strikes/cell (physical-v1, advanced, fully prepared):
- Held pressure 22.78 → 27.10 m/s, nominal available 27.54 m/s. Opponent floor 325 → 275 ms, 64/64 legal on both versions. Mean landing error 0.54 → 0.63 m; recovery 20 ticks on both.
- Auto 25.15 → 29.58 m/s, nominal available 30.07 m/s. The early matched contact retains 21.89 m/s. Finesse, compact tap and the deep aim retain their ordinary trajectories.
- On the same advanced projection at +5 Power, the first changed short smash per natural rally was faster by 2.12 m/s in 158 held-out opportunities (clustered by 40 set seeds; 95% CI 1.90–2.34). Return and point deltas had wide intervals. This is a capability gain with outcome uncertainty.
- Advanced Auto short contact on physical-v1, +1 Power means 29.58 → 30.03 m/s. +5 means 31.38 m/s. The Power component of the existing tier-3 rare racket (+2.25) gives 30.53 m/s. These are matched contact measurements. Win-rate lift from a single upgrade remains unresolved.

**Gate A passed for the disposable experiment.** The intermediate Agility concern did not reproduce in 220 additional paired sets. The difference in +5 Agility's marginal at the corrected execution was +0.65 percentage points in attempt-result share (95% CI −1.32 to +2.63). Held contact, coordination, recovery and Control probes retain their mechanics. No 34/22 m/s exceedances were recorded in the paired set runs. The Power gain is for a short overhead on an open return envelope. Other shots, tactics and Auto progression remain viable.


`racket-power-v1` has its own replay identity per existing projection. Legacy records, receipts and checkpoints from PR92 were minted on the exact exported source, then verified on the candidate. The same disposable IndexedDB transaction handles records and rewards.

## Technique Evolution

**Gate B failed.** The one candidate was High Lob through the game's existing learned Control signature. It reused title, permanent Control 6, 30 XP and pre-match signature switching, and ran through the same shot resolver in Auto or with held aim. There was no separate mastery progression. The stricter correction limited the variant to a fast, stretched defensive contact against two net players.

In 128 holdout Auto contacts, the corrected lob added 1.01 m to the apex and moved the reply about 1.49 m deeper and 0.37 s later. Both lobs produced 126 legal nominal landings on the same matched inputs. Conventional short, comfortable, deep-defender and off-glass lobs remained available. Defenders still returned the high lob. In a natural intermediate `physical-progression-v2` holdout, the correction lost 1.45 percentage points of attempt-result share (95% CI −2.63 to −0.26) and 11.76 points of set-win rate (95% CI −20.50 to −3.02). Deeper, steadier replies often replaced smash attempts. This incurred a material downside despite a distinct trajectory.

The draft contains Power only. Initial and corrected pilot patches, contact and match measurements and the pilot's reproducible scripts are archived in the local evidence packet.

## Career and compatibility

The disposable browser flow started at permanent 4/6/5, earned Power 5 via three ordinary training sessions, settled an uninterrupted EN Auto 4–2, equipped earned shorts, then settled an Assisted 1–4 with 11 recorded held inputs. Reload preserved both receipts. The two verified awards were 24 XP/+20 Cash and 12 XP/+6 Cash. A separate 320×568 Russian Auto run recorded and reloaded a `physical=2` receipt. EN 393×852 and RU 320×568 exercised the court's keyboard pause/resume and accessible control names. The scheduler was accelerated for these scripted runs. Real-time browser performance was sampled separately.

The canonical champion, cup and tour paths continue using the same career and reward code. Cup and tour matches remain event-dependent canonical sets. The historical production writer race remains outside the disposable safety result.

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

Code rollback is the clean Power checkpoint `46a994d1b908101e47dee7d4abe757a4658e7cf0`. PR92 is the execution rollback. For the exact final SHA, hosted checks and file hashes, use the handoff and manifest in the evidence packet.
