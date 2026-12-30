# Rival identity: isolated TEST and fresh ordinary adoption

The first implementation was an isolated TEST for new careers only. Open the Career World profile with `rivalIdentityTest=1`. It has its own database (`…_rival_identity_test_v1`), and its save carries `rivalIdentityV1: 1`, written when the career is created and never added later. Release builds do not pass the flag through.

## The fault

The career keeps what it knows about a pair under the pair's name (`inc.world.rivals` and the head-to-head `delta.world.rivals`). The third pair of a club can share its name with a pair of the generated world. In the synthetic career used here, `Lara & Teo` is both a club pair and world pair `n40`, pair 1 of the list. An ordinary career therefore gives the world pair the club pair's games and wins.

The generator never repeats one of its own names, and never takes a name of the frontier or Arena pairs. The third club pairs are the only possible collision.

## The TEST law

A generated pair whose name a third club pair also has is kept under `Name#nNN` (`Lara & Teo#n40`). Every other pair keeps the plain name. Names, ids and order of the world, sporting rules, awards, prices, odds and ladders are unchanged. Screens show the plain name.

Code: `careerWorld/rivalIdentity.ts`. Tests: `careerWorld/rivalIdentity.test.tsx`.

## Fresh ordinary adoption (Owner GO, 31 December 2026)

New ordinary release careers receive both `rivalIdentityV1: 1` and `rivalIdentityEnrolledV1: 1` at creation, within the existing ordinary database. This distinct enrollment mark separates them from the isolated TEST. Legacy ordinary saves have neither mark, keep the original law on open and subsequent settlement, and are not migrated. A TEST career (marked but not enrolled), an ordinary career, and a Living profile cannot be imported into one another's protected authority. No historical progress is reassigned or revoked.

The isolated TEST still has its own database and is not passed through the public release address. Old games, already-closed claims, frozen setups, generated identities and sporting/economy rules are unchanged.

## Not covered

- Pre-existing, unmarked ordinary careers stay on the old law, byte for byte. Correcting their historical records needs a separate decision: which of the records under a shared name belong to whom cannot always be told from the save.
- Court habit, player type, scouting note and dialogue lines are still looked up by name, so the world pair plays and speaks like the club pair of that name. Changing that changes sporting content.
