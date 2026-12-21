# Preparation that changes the next match: handoff

Base: integrated local baseline `7fe54c789c63d60ff7d0096064000a3b0f2f0632` (tree `f12b592c`). Branch `local/claude-prep-7fe54c78`.
Rollback: `git checkout 7fe54c78`. No save schema, price, reward, acquisition, cap, respec, kernel or sporting-law change.
Atlas: A5 / B5 / C4 / C5 / E5 (not edited). SigmaDot owns integration.

## The journey a progressed player now gets

On the ordinary Live Matchday, after choosing a named pair, the existing "What this Live set uses" list now carries
the decision and its consequence. Nothing new is added to the economy or the sporting setup. It connects two existing
choices that differ in a real way:

- **Coach session.** 30 s, uses one of the recharging appointments (the reserve).
- **Free Home drill.** 60 s, costs nothing.

Each is previewed by running the career's own development rule on a copy of the save. The row says
**"Control 11 → 12 for this set and every later one"** only when finishing it really raises a base attribute.
Otherwise it says **"Effort 63/65. No change for this set; it pays off when effort reaches the goal."** When neither
changes the set, it says plainly that playing now loses nothing. Play stays the main button throughout. Unfinished
training is still excluded, as before.

1. **Pick the pair and decide.** The player starts one preparation with its button. Only that click starts anything.
2. **Result before the set.** The row then reports the result from the saved career: "Your Home drill finished:
   Control stays 11 for this set" or "Your coach session finished: Control 11 → 12. This set will use it."
3. **Result after the set.** The next visit shows "Last set vs Bruno & Alba: won 4–1. It used Control 12 (11 before
   your coach session). One base point is a small edge; the score alone does not show it decided the set."
   The base value comes from the verified record's frozen setup, minus the permanent rank.
4. **Next decision.** The options for the following set are previewed again from the new state.

The started preparation is a tab-local note, carried across closing the app by the existing return carry and checked
against the saved career and set number. A started drill keeps running in the save. Nothing is started, spent or
equipped on return. The return notice now says exactly that.

## Evidence

All of this is on the existing 4-title disposable career. No new career was ground and no items were minted.

**Starting point**
- Base Power 4, Agility 6, Control 11; Control rank 7.
- Earned kit worn: +2.57 / +5.59 / +4.91.
- 2 coach appointments. Net Rush is locked and there are no free points.

**Before preparing, vs Bruno & Alba**
- Coach Control was previewed as "11 → 12 for this set".
- Home Control was previewed as "Effort 63/65, no change for this set".

**The honest case**
- I started the Home drill, then closed the tab and opened a new one with the drill at 43 s left.
- The notice read "Still prepared: vs Bruno & Alba · Defend · receive from the left".
- The drill was still running and the mark was restored. Nothing else had started.
- The drill finished with "Control stays 11 for this set".

**The decision changed**
- With effort now at 63/65, a free Home drill also lifts Control.
- I chose the coach session. It finished with "Control 11 → 12. This set will use it." Appointments went from 2 to 1.

**What entered the frozen setup**
- Bruno & Alba, Defend (defensive style), receive left.
- Hero permanent Control 19 (12 base + 7 rank), effective Control 23.91 (+4.91 kit).
- In the previous set vs Santi & Clara, effective Control was 22.91.

**The observable consequence**
- The set was played in Auto through the same recorder and settled `applied`. The record verified and its setup
  matched the frozen one.
- I compared it with a counterfactual: the same seed and setup with Control one lower, run but never settled.
  32 of the 40 rallies played out differently (different contacts and rally lengths).
- The score was identical (4–1, same outcome digest). The +1 Control changed how rallies went, not the result.
  The UI says exactly this and claims no win from it.

**The next decision**
- After reopening, the list showed the "Last set … won 4–1 … Control 12 (11 before your coach session)" line.
- Neither preparation could change the following set (Coach 46/70, Home 34/70, with the last appointment flagged
  as recharging), and the list said playing now loses nothing.

**Russian at 375 px**
- Every line is translated.
- No horizontal overflow, and the prepare buttons are 44 px tall.

**Automated checks**
- `returnLoop.test.ts` extends the existing real-authority career:
  - the honest Home drill, whose preview equals the authority result;
  - bounded repeats until an existing preparation lifts a point;
  - the frozen setup's permanent value equals preview plus rank;
  - the after-set outcome matches the verified record;
  - stale or foreign marks are ignored.
- `returnCarry.test.tsx` covers the EN/RU copy for "this set" against "later", the "neither helps" case, the
  last appointment, and the outcome lines.
- Full suite: 1905 passed (385 files), plus typecheck, static lint and build. The earlier Net Rush failure is fixed
  in the baseline.

This is technical proof plus AI assessment. There has been no human or device acceptance.

## Proposal for SigmaDot: missing authority

Under the existing rules, preparation changes the next set only when a base point is within one session's effort.
On this career that was true once (Control 51/65). Right after it, neither option could change the next set, so most
of the time the honest answer is "play now". Even when a point lands, +1 base moved the rallies but not the score.

**Proposal.** A one-set preparation output from training the player has already finished.
- Example: a coach session completed before an ordinary Live set adds a small, published, one-set modifier on its
  axis.
- It is frozen into `SportingSetup`, shown in the ledger as "only this set", and consumed at settlement.
- It must be equal for the Home and Coach paths in kind, and differ only in size or time, so the free path stays
  viable.

**Player benefit.** The "prepare first" choice would matter for the immediate match every time, not only on a
threshold.

**Why I did not build it.** It is a sporting input and a setup/settlement contract change, which SigmaDot owns.
