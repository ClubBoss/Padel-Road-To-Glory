# Unified career rating and match integrity (TEST)

Status: isolated TEST, draft for review. Not a player-facing rule. Open it on a local player build only: `/?ratingTest=1`.
It is a new career with its own storage, notes and backup files. No existing career is migrated or changed.
Any other form of the request (a remote address, a repeated or wrong value, another TEST or career flag) opens no career.
Saves made by the first draft of this TEST (`ratingV1.v` 1) are not read.

The career also carries the W61 win-only tournament law: a lost Arena cup set ends the run, and no body or gear gate stands
before a title or an event (the club-title meter still does). W61's own TEST, `/?arenaWinTourTest=1`, stays as it was,
without the rating. The two addresses cannot be combined.

## Law 1 (a hypothesis to calibrate)

- One rating, integers, starts at 0.
- A won career set on court: +6. A lost one: −2. Floor 0.
- A confirmed forfeit of a started set: −2, same floor.
- Gear, XP, perks, NPC strength, league points and club-title progress never change it.
- Old qualification and standings rules are unchanged. The rating opens nothing yet.
- The old title meter keeps its rules; in this profile the screens call it "Title progress". A forfeit is a lost set for it:
  −2, floor 0, and a title that is open stays open. It is a separate change from the rating.

## What is rated

Every set of the career that is played on court: club, title, Arena tour, cup and league sets, including "Quick result",
which plays the same set on the same court with Auto. A set that is not a career draft (friendly, Practice, drills) and a set
settled without the court are not rated.

## Started, resumed, forfeited

- Until the first moment the court would move, cancelling is free. A court that is loading or held has not started.
- At that moment the save gets a start mark (`ratingV1.open`): reservation, set number, opponent, digest of the frozen court
  setup, and the event: cup or league number and leg, or the Arena cup with the open tour run that needs it. From then the
  set can only be finished or forfeited, and it can be settled only with that mark.
- Leave, close, crash and reload keep the same reservation, setup, seed and checkpoint. None of them is a loss or a new draw.
- Forfeit is confirmed in a dialog. The request names the reservation and setup digest, and the mark must still agree with
  the career. It writes one ledger entry and removes the draft in one transaction. No score, XP, money, case, case progress,
  set number or match receipt. An Arena tour run that still needed this cup ends and the qualifying count returns to 0,
  exactly as after a loss.
- A set for the Crown (crown-defence.md): forfeiting it moves the Crown exactly as losing it would. A defence hands the
  Crown to that pair; a second loss to its holder, played or forfeited, moves it on to another pair. The Crown keeps that
  loss in its own record of the pair, which is all that is written about them. A forfeit plays no set, so the wait for the
  next pair is counted from the sets already played. The dialog says what happens to the Crown before it is confirmed. The
  start mark and the ledger entry name the pair (`event: { call }`), and a ledger with more forfeits against a pair than the
  Crown records as losses is not read.
- Event withdrawal: forfeiting a cup or league leg closes the event, as Abandon does before the start. Legs already played
  stay as they were. No score or result is made for the forfeited leg or the leg after it.
- A finished record waiting to be settled is a real result and cannot be forfeited.
- If saved points can no longer be replayed by the game, cancelling is free again: the fault is not the player's.

## Where it lives

- `liveSettlement/ratingLedger.ts`: the law, the typed and versioned ledger `ratingV1`, and its strict validation against the
  career's own set history. Each court set must have exactly one entry with the same match id and winner.
- `liveSettlement/ratedSave.ts`: the start and forfeit transitions.
- A match entry is written by the same transaction that settles the match.
- The ledger names its profile and its career. Only the TEST profile reads a save with `ratingV1`, and it reads nothing
  without it. It requires the fresh V7 career with the win-only enrollment.
- The last signed result is still replayed. Only the TEST profile may differ from the replay, and only by what the forfeits
  recorded since that result prove: the title meter, by one lost set each, and the qualifying count, which goes to 0 only
  with the exact unfinished tour run that the entry names (its count, its rounds, and it is closed now). Existing signed
  records and the checks of other profiles are unchanged.
- Backup files have their own kind, `padel-rating-test-career`. The same fences hold in the authority itself: a restore of
  another profile's save is refused, and nothing replaces a started set (restore or start over).

## Boundary for a future signed unranked Quick Match

The ledger has an entry only for a career draft. An unranked match must not use `delta.draft`, the career reservation or
`delta.matchSeq`; it needs its own signed record and receipt. Then `validRating` needs no change and cannot rate it by mistake.
No Quick Match rewards or case logic are added here.

## Checks

- `liveSettlement/ratingAuthority.test.ts`. Its tour, cup and league cases start from
  `liveSettlement/fixtures/rating-after-title.json.gz`, a career that reached the title with every set played on court.
  `PADEL_RATING_LONG=1` plays that road again (about 150 sets); add `PADEL_RATING_FIXTURE=1` to rewrite the fixture. The
  league case enters its event directly, since the League opens much later; the cup case adds the Crown defences it asks for.
  The Crown cases compare a forfeit with a lost set of the same saved career.
- `liveSettlement/arenaWinTourTestAuthority.test.ts` (W61) and `scripts/release-page.test.mjs`.

## Limits

- The save is local. Restoring an older backup by hand, or clearing the site data, rewinds the rating like everything else.
- At rating 0 a loss and a forfeit cost nothing.
- After a forfeit the next preparation of that set has the same seed, so forfeiting buys no new draw, but the player has seen it.
- A forfeit is not a match: apart from the Crown's own record, it adds nothing to the records of the opposing pair. The
  title series of old imported careers does not exist here.
- The Crown's rule, unchanged here and in the ordinary career: while a new holder is still two sets away, a set of the list
  is treated as a set for the Crown, whether it is lost, won or forfeited.
