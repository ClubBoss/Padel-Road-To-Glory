# Living Career & Sporting Relationships: clubhouse talk

Baseline and rollback: `9f8ddc250112f4fb4ad3955319d8bf4106b95ce8` (tree `3746830d`), branch `local/alpha-premium-career-9f8ddc25`.
Scope: R40–R49 (Living Career / Story), E1–E6, D3/D4. This is a technical candidate only. It makes no score and no human-acceptance claim.

## What the player gets

The Unified Alpha Career tab now has an **At the club** card, placed directly under the club header. It shows one short, optional conversation at a time. Each one comes from facts the career already saved, and the player answers with one of two replies. A reply gets an in-character answer. Where an existing, legal route fits, it also offers one button that uses that route. Answered talks give way to the next one. A talk comes back only when its facts change, for example after the next set.

| Talk | Who speaks | Built from | Reply can lead to (existing route) |
|---|---|---|---|
| Rivalry | The pair from your latest ordinary set | `world.rivals` record plus the committed latest set (state.last, or the host's Live record). Arc stages: first win/loss, breakthrough, level, ahead, edge, slip, trail, grudge. | Rematch preparation (`matchIntent` legal only) |
| Teammate | Your selected partner (Mateo / Sofia / Lucas) | Only when that partner actually played the latest set. Shows pair history and the real duo rank (`getPartnerGrowth`). | To Matchday, or a Matchday plan that fits the partner's catalogue archetype (Mateo: net pressure, Sofia: defend, Lucas: balanced) |
| Mentor | The reached club's school mentor (Elena, Sofia, Lucas or Marco; same as the board) | The next prepared ordinary opponent's style, the head-to-head, and the school's approved creed | That school's existing optional court drill (`schoolDrillOffer`, no rewards) |
| Nemesis | The pair you trail most (by 3 or more) across the career | Recorded sets. A pair from a club you have left gets no rematch button and no promise; it quotes that club's canonical philosophy. | Rematch only when the pair is in the current legal roster |
| Challenger (after the Crown) | The Crown resident pair you met least, or trail most | Recorded sets. This rotates after every set. | Rematch preparation (post-Crown ordinary) |
| Arena legends (after the Crown) | Helena & Marco | Arena medals actually won, then completed tours | The existing Arena cup route or Arena tours route, only while the Arena is open |
| Waiting partner | A partner you have played with, not your current pick, below Championship Pair | Pair history | Open the partner roster |

Chemistry, rewards, XP, cash, eligibility, saves and the sporting kernel are untouched. The only thing stored is presentation memory: the answered talk ids, in localStorage under `<namespace>:clubhouse-talk-v1`, scoped to the career and capped at 40 entries.

## Observed evidence

- On the real 16-set Regional save (EN and RU, at 375 px) the card showed four talks in order:
  1. Rafa & Bea (first win, 4–2).
  2. Mateo (Trusted Duo, 16 sets together).
  3. Sofia on Lina & Hugo.
  4. Inez & Dani (12–1, Municipal title held).
- Clicking the routes on that save:
  - Mateo's "What would you change?" opened Matchday with Net pressure selected. I set it back to Balanced afterwards.
  - Rafa & Bea "Bring it" opened Matchday against Rafa & Bea.
  - Sofia's reply showed the real Slipstream drill button: "Standard practice athlete · no rewards".
- No horizontal overflow in EN or RU (document width 375). No match was started and nothing was collected. I cleared the talk memory afterwards.
- Fixture tests in `src/experimental/clubhouseTalk/clubhouseTalk.test.tsx` (11 tests) cover:
  - every rivalry stage;
  - post-Crown challenger rotation after a set;
  - a current-club nemesis;
  - Arena legends for cups and tours, and staying hidden when the Arena is closed;
  - the waiting partner, with the state unchanged byte for byte;
  - no teammate talk after a set with a different partner;
  - silence during a draft, before the first set and without the functional world;
  - RU quotes and gendered verbs;
  - the storage scope;
  - static render.
- Checks:
  - `tsc` clean.
  - Static lint 0 issues.
  - vitest on clubhouseTalk, livingWorld7 and waveX2: 115 files, 684 passed, 8 skipped.
  - `vite build` OK, and dist was deleted.

## Files

- New, owned here: `src/experimental/clubhouseTalk/talkModel.ts`, `ClubhouseTalk.tsx`, `clubhouseTalk.css`, `clubhouseTalk.test.tsx`.
- Shared files (coordinate with the visual stream):
  - `src/experimental/waveX2/WaveX2Career.tsx`: one optional prop `clubhouseTalk`, and one render line under the header that adds the cup and tours routes.
  - `src/experimental/waveX2/WaveX2CareerView.tsx`: one prop block next to `schoolDrills`. It is gated to `unifiedLife && clubhouse && living && playtest && presentationNamespace && mayNavigateJournal && !draft && !tour`. Every route re-checks `matchIntent`; the plan route also respects `matchdayKitWrite`/`quickBusy`.
- Antigravity can restyle the card or move it inside the Career layout. The selector and routes do not depend on where it sits.

## Limits and gaps

- The new dialogue lines are new TEST copy. They are grounded in canon (catalogue bios and nicknames, school creeds, club philosophies, the board's Sofia lunchbox line, which shows only after that chapter). They still need canon and wording review (D21 LOCKED / D22 TEST).
- Partner × rival history does not exist in saved state, so no talk claims "you beat them with Sofia".
- The post-Crown challenger and Arena legends talks are proven by fixtures only. No real post-Crown save was reachable without a full career run.
- The waiting-partner talk did not appear on the real save, because only Mateo has recorded sets there.
- Replies have no lasting consequence beyond routing and presentation memory. That is deliberate: no new rules.

## Choices that need Owner GO (not implemented)

1. **Relationship consequences.** Should a reply ever change chemistry, or unlock a partner session? That would be a new rule touching partner authority.
2. **A saved rivalry log.** Should a per-set rival and partner history be saved, so talks can recall "last time with Sofia" or streaks? That is a save change.
3. **Canon adoption.** Should this TEST copy become canon, or stay a TEST voice layer next to the Journal?
