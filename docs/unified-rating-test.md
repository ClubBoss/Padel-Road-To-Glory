# Unified career rating and match integrity (TEST)

Status: isolated TEST, draft for review. Not a player-facing rule. Open it on a local player build only: `/?ratingTest=1`.
It is a new career with its own storage, notes and backup files. No existing career is migrated or changed.

The career also carries the W61 win-only tournament law: a lost Arena cup set ends the run, and no body or gear gate stands
before a title or an event (the club-title meter still does). W61's own TEST, `/?arenaWinTourTest=1`, stays as it was,
without the rating. The two addresses cannot be combined.

## Law 1 (a hypothesis to calibrate)

- One rating, integers, starts at 0.
- A won career set on court: +6. A lost one: −2. Floor 0.
- A confirmed forfeit of a started set: −2, same floor.
- Gear, XP, perks, NPC strength, league points and club-title progress never change it.
- Old qualification and standings rules are unchanged. The rating opens nothing yet.
- The old title meter keeps its rules; in this profile the screens call it "Title progress".

## What is rated

Every set of the career that is played on court: club, title, Arena tour, cup and league sets, including "Quick result",
which plays the same set on the same court with Auto. A set that is not a career draft (friendly, Practice, drills) and a set
settled without the court are not rated.

## Started, resumed, forfeited

- Until the first moment the court would move, cancelling is free. A court that is loading or held has not started.
- At that moment the save gets a start mark (`ratingV1.open`). From then the set can only be finished or forfeited.
- Leave, close, crash and reload keep the same reservation, setup, seed and checkpoint. None of them is a loss or a new draw.
- Forfeit is confirmed in a dialog. It writes one ledger entry and removes the draft in one transaction. No score, XP,
  money, case, case progress or match receipt. A cup or league run ends; sets already played stay with it. An Arena tour
  run that still needed this cup ends and the qualifying count returns to 0, exactly as after a loss.
- A finished record waiting to be settled is a real result and cannot be forfeited.
- If saved points can no longer be replayed by the game, cancelling is free again: the fault is not the player's.

## Where it lives

- `liveSettlement/ratingLedger.ts`: the law, the typed and versioned ledger `ratingV1`, and its strict validation against the
  career's own set history. Each court set must have exactly one entry with the same match id and winner.
- `liveSettlement/ratedSave.ts`: the start and forfeit transitions.
- A match entry is written by the same transaction that settles the match.
- One check of the last signed result is narrower than before, and only here: after a forfeited tour run, which the ledger
  records, the qualifying count may be 0 where the last result left it higher. It can never be higher or anything else. Only the TEST profile reads a save with
  `ratingV1`, and it reads nothing without it. Existing signed records and their checks are unchanged.
- Backup files have their own kind, `padel-rating-test-career`. A backup is refused while a started set is open.

## Boundary for a future signed unranked Quick Match

The ledger has an entry only for a career draft. An unranked match must not use `delta.draft`, the career reservation or
`delta.matchSeq`; it needs its own signed record and receipt. Then `validRating` needs no change and cannot rate it by mistake.
No Quick Match rewards or case logic are added here.

## Checks

- `liveSettlement/ratingAuthority.test.ts`; the real Arena tour forfeit (about 150 court sets) runs with `PADEL_RATING_LONG=1`.
- `liveSettlement/arenaWinTourTestAuthority.test.ts` (W61) and `scripts/release-page.test.mjs`.

## Limits

- The save is local. Restoring an older backup by hand, or clearing the site data, rewinds the rating like everything else.
- At rating 0 a loss and a forfeit cost nothing.
- After a forfeit the next preparation of that set has the same seed, so forfeiting buys no new draw, but the player has seen it.
- A forfeit is not a match, so it moves neither the title meter nor a title series. A losing title or club set is
  therefore cheaper to forfeit than to lose there. This needs a decision at calibration.
