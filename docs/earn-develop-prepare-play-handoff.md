# Earn → Develop → Prepare → Play: return loop handoff

Base: verified unified candidate `ca8a7de7df338ccffe0cee1ddfcfd59ecdf4c9e0` (tree `1934db14`). Branch `local/claude-loop-ca8a7de7`.
Rollback: `git checkout ca8a7de7` (the change is additive; no save, transaction, eligibility, economy or kernel change).
Not included: point reallocation, title-case quality, reward changes, new economy, A633 default, release. Atlas was not touched.

## What a returning player gets

1. **Return carry (A5/C4).** The Matchday choice (rival, plan, receiving side, plus the linked training preparation and
   the late review/journey hints) used to live only in sessionStorage, so closing the app lost it. It is now mirrored
   to a single localStorage key `<profile>:return-carry-v1` and restored only into a fresh session that has none of
   its own. Everything restored is re-validated by the existing consumers (`preparationChoice` and friends) against
   the authoritative save: career identity, match sequence and frontier. Nothing is written to the save.
2. **One-time notice.** "Welcome back · Still prepared: vs X · Plan · receive from the right · Nothing has started."
   or "Saved plan no longer applies … because a set has been played since / your career moved on / that choice is no
   longer available. Nothing was started, spent or equipped." Home's normal Play stays the fallback. EN/RU.
3. **Owned-gear choice after the Crown (B5/C2).** The existing Kit Fitting (compare worn → proposed, applied
   atomically through `develop`) previously appeared post-Crown only inside Crown Mastery. It now also appears for
   every post-Crown ordinary Live set. Same authority, same stale handling; nothing is equipped automatically.
4. **"What this Live set uses" ledger (C5).** On the Matchday, before Play: *Only this set* (plan, side) · *Worn gear,
   until you change it* (archiveBonus of equipped) · *Base attributes, permanent* · *Development ranks, permanent* ·
   *Training*: the running drill, its remaining time, effort it adds and the current effort/goal, with the rule that
   training pauses during a set so only a rise completed before you start counts. All values read from the save.
5. **After the Crown beyond "Suggested next" (E5).** The suggestion now leads with the player's own prepared set
   ("Your prepared set vs X · Plan · receive side · Live or Quick stays your choice" → Continue match setup). A
   Crown Mastery round for the rival the player prepared reuses their plan and side instead of the default.
   Ordinary Play remains a separate, always-available control; free paths unchanged.

## Evidence

Technical proof (this machine, disposable dev origin, one career seeded earlier through the real authority with 28
verified Auto Live sets, 4 titles, level 8, 12 earned models; no minting):

- Chose Santi & Clara · Net pressure · right. Fresh tab #1: notice "Still prepared…", all three selections restored,
  Home "Continue match setup".
- Kit fitting (Raise Control) proposed Power +2.57 · Agility +5.59 · Control +4.91 → applied, saved; ledger updated;
  selections unchanged. Fresh tab #2: notice again, kit persisted, button "Play Live set · receive right".
- Frozen ordinary Live setup decoded from IndexedDB: rival Santi & Clara, `courtSideV1: right`, near style
  `attacking` (Net pressure), hero effective Power 6.57 / Agility 11.59 / Control 22.91 = base 4/6/11 + kit
  2.57/5.59/4.91 (+7 Control from the permanent rank). seq 29.
- Played to completion; `verifyLiveRecord` ok, the record's setup equals the frozen setup, settled `applied`,
  match seq 29. Reopen: no draft, carry cleared, Home "Choose Live or Quick".
- Stale case: re-injecting the pre-set carry (seq 28) into a fresh tab → "Saved plan no longer applies … a set has
  been played since it was saved. Nothing was started, spent or equipped." Fallback Play available; nothing changed.
- Next decision: chose Bruno & Alba · Defend · left → Career "Suggested next: Your prepared set vs Bruno & Alba ·
  Defend · receive left" → Continue restores all three. RU at 375 px: notice, ledger and suggestion translated, no
  horizontal overflow.

Automated: `returnCarry.test.tsx` (mirror/restore-once/no-overwrite/removal/malformed, notice reasons, EN/RU copy,
ledger rows) and `returnLoop.test.ts` (MemoryAuthority career played to all titles → prepare → equip owned model →
fresh session restores and validates → frozen setup carries rival/side/plan and exactly the worn-gear delta →
settle → reopen gives `stale/set-played`, gear unchanged, no draft). `nextObjective`/`livingWorld` tests cover the
prepared-first ordering.

AI expert assessment, not human acceptance: the loop is now understandable and survives a real return. No human
or device acceptance was done.

## Biggest remaining gap

Equal-cost *alternatives* are thin: after the Crown the meaningful choices are owned-gear fitting and plan/side, and
a free Home drill only adds effort (a permanent base point lands only when effort reaches the goal, often several
drills away). So "train instead of play" rarely changes the very next set; it changes a later one. Making that
trade-off sharper needs SigmaDot's sporting/progression authority, not presentation.
