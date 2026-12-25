# Career World English Copy Review

Scope: release-imported English texts in `../padel-copy` (branch `antigravity/copy-review`, based on `origin/main`).
Skipped: `storyBeats.ts`, all Russian texts, tests, docs, and non-release code.
Proposals only — no code or data was changed.

---

## 1. Ten Most Important Fixes

1. **`Net Rush` description directly contradicts the match engine** (`src/experimental/talentV03/LiveSpecializations.tsx:34` and `ordinaryTechniqueCopy.ts:12` vs `src/experimental/livePractice/simulation.ts:1511-1514`).
   `LiveSpecializations.tsx` claims `Net Rush` finds *"a drop after back glass when both rivals stay back."* `ordinaryTechniqueCopy.ts` claims *"a comfortable volley near the net may find a short open corner."* In code (`simulation.ts:1511-1514`, `1129`), `net_rush` fires when rivals are **not** at the net and sends the ball to a **deep** corner (`z = ±8.72`), not a drop or short corner.
2. **`PP` is never spelled out where players first see it** (`src/experimental/careerWorld/CaseOpening.tsx:50`, `src/experimental/waveX2/WaveX2Athlete.tsx:1120-1139`).
   New players see `+X PP` and `38 PP for a sport case` without ever being told what `PP` stands for (same for `SP`, `XP`, `PWR`/`AGI`/`CTL`). Explain `PP` once on first sight and pick one plain name for the glossary.
3. **`Live` leaks into Career World copy even though `plainWords.ts` tries to hide it** (`lessons.ts:42,46,58,66,86`, `MergeShelf.tsx:18`, `coach.ts:89`, `RacketChoicePanel.tsx:36-53`, `LiveSpecializations.tsx:21`).
   Career World players never see a mode called `Live`, yet mentor lessons, gear mastery, and racket choice text all say `in Live` or `Live set` — and `plainWords.ts:25-28` blindly rewrites `Live` to `court`, producing broken phrases like `Earned court specializations`.
4. **The aiming hint is 39 words long** (`src/experimental/careerWorld/aimGuide.tsx:27`).
   On a small phone, nobody reads a 39-word legend. Cut it to under 15 words and keep the one rule players need.
5. **Technique hints say "the stick" on a touch-screen phone** (`src/experimental/talentV03/ordinaryTechniqueCopy.ts:57,61,65`).
   There is no physical thumbstick. Replace with `hold and drag` / `aim up` / `aim down` to match `firstTouch.tsx`.
6. **Same things called by different names across screens**:
   - Final cup: `World Cup` (`quests.ts:87`, `StoryBoard.tsx:24`) vs `World Championship` (`CareerWorld.tsx:256`, `view.ts:53`).
   - Spendable talent point: `development point` (`quests.ts:63`, `LiveSpecializations.tsx:41`) vs `SP` (`plainWords.ts:27`).
   - Reputation level: `renown` (`HomeMoment.tsx:26`, `view.ts:132`) vs `reputation rank` (`CareerWorld.tsx:88`).
   - Racket styles: `Power` / `Control` (`archiveLabels.ts:24`) vs `Drive` / `Precision` (`RacketChoicePanel.tsx:48`).
   - Chronicle tab: `Album` (`CareerWorld.tsx:428`) vs `Career story` (`CareerWorld.tsx:281`, which also duplicates `Story.tsx:100`).
7. **Padel rule inaccuracy in `voices.ts:25`**:
   *"Did we even get to serve? It felt like no."* Even in a 4:0 set, players alternate serving every game, so the losing pair served at least two games. Change the joke so it doesn't imply one pair never served.
8. **Repeated Sofia lunchbox joke** (`src/experimental/careerWorld/lessons.ts:70` and `src/experimental/livingWorld7/boardModel.ts:75`).
   Both places repeat *"I return everything except borrowed lunchboxes."* Keep it in one place and give Sofia a fresh line in the other.
9. **Unexplained padel jargon in partner cards & techniques** (`src/content/catalogs/gameCatalog.ts:726,729,744,756,758`, `ordinaryTechniqueCopy.ts:32,69`).
   New players will not know `x3 smash`, `chiquita`, `bandeja`, `Right (Drive)`, or `Left (Revés)`. Either swap for plain English or add a 2-word explanation.
10. **Several phone buttons exceed 3 words** (`CareerWorld.tsx:108,220,265`, `CourtEffect.tsx:83`).
    `Start the drill · 1 min` (6 words), `Choose my own goal` (4 words), `Make it my goal` (4 words), `Train Power · 1 min` (5 words). Tighten to 2–3 words so they don't wrap on narrow screens.

---

## 2. Glossary (One Agreed Name per Game Thing)

| Concept | Agreed Name | Replaces |
| --- | --- | --- |
| Match played by hand | **match** / **set on court** | `Live`, `Live set`, `ordinary Live`, `court set` |
| Match length | **match** (general), **set** (only for `games3`/`set`) | calling 1-game / 3-point matches a `set` |
| Final ranked tournament | **World Cup** | `World Championship` |
| Club/arena prestige score | **Renown** (`Renown rank 3`) | `reputation rank` |
| Unspent point for talents | **Skill point** (or `SP` only after spelling it out) | `development point`, `Live SP` |
| Case/milestone currency | **Case points** (short form `PP` only after first-use label) | unexplained `PP` |
| Shot attributes | **Power**, **Agility**, **Control** | `PWR`, `AGI`, `CTL` (except inside tight badges) |
| Racket styles | **Power**, **Control** | `Drive`, `Precision` |
| Match plans | **Standard**, **Aggression**, **Defence** | `balanced`, `net pressure`, `patient defense` |
| 4th club final unlock | **Arena title** (or **the Crown**, introduced once) | unexplained `the Crown` (clashes with `Crown` gear series) |
| Career history tab | **Album** | `Career story` (keep `Story` for chapters/quests) |
| Invest card / feature | **Investments** (or **Invest** on both) | mixing `Invest` and `Investments` |
| Awards shelf | **Awards** (tabs) / **Trophy cabinet** (Home trophies only) | mixing them |
| Player's own shots in stats | **shots** | `strokes` |
| Score vs plan record | **`4:0`** for game scores, **`3–1`** for set W–L | mixing `:` and `–` in similar contexts |
| Stars (disambiguate) | **Rival stars** (in Rivals book) / **Sponsor bond** (or **hearts/trust**) | bare `stars` for both |
| Peak Mastery tiers | **Peak I–X** (add 1 short line when first unlocked) | unexplained `Peak I`, `Peak IV` |
| Touch aiming control | **hold and drag** | `the stick`, `stick slightly up` |
| Equipment merge/leveling | **Merge level** (`Level II`) | `raises the item` |

---

## 3. File-by-File Review

### `src/experimental/careerWorld/lessons.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 42 | `Go back and beat two different pairs from earlier clubs in Live.` | Uses `Live` (internal mode name) | `Go back and beat two pairs from earlier clubs on court.` |
| 46 | `Win a Live set with no more than two errors of your own.` | Uses `Live` | `Win a set on court with at most two errors of your own.` |
| 58 | `Win a Live set from the left side and one from the right.` | Uses `Live` | `Win a set on court from the left side and one from the right.` |
| 66 | `Win a Live set and meet at least 35% of your shots without a full stretch.` | Uses `Live`; hint > 15 words | `Win a set on court reaching 35% of shots without stretching.` |
| 70 | `“I return everything except borrowed lunchboxes. You are close.”` | Repeated joke (also in `boardModel.ts:75`) | `“Nothing hit the floor cleanly that time. You are close.”` |
| 86 | `Win a Live set with at least three winners of your own.` | Uses `Live` | `Win a set on court with three winners of your own.` |
| 106 | `Win a title, cup or ranked set.` | Good, short. No change needed. | — |
| 118 | `Win five sets in a row against any pairs you like. A loss starts it again.` | Hint > 15 words (16 words) | `Win five sets in a row. A loss resets the count.` |

### `src/experimental/careerWorld/quests.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 63 | `Spend a development point` | Inconsistent with `SP` / `skill point` | `Spend a skill point` |
| 67 | `Fill all six slots` | Slightly unclear (`slots` of what?) | `Wear all six gear slots` |
| 75 | `Win a set in the World League` | Check: World League uses matches/sets; OK if set | `Win a World League match` *(check)* |
| 87 | `Win the World Cup` | Matches glossary (unlike `CareerWorld.tsx:256`) | — (keep `World Cup`) |

### `src/experimental/careerWorld/voices.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 25 | `Did we even get to serve? It felt like no.` | Padel rule: players alternate serving each game, so both pairs serve even in 4:0 sets | `Did we even hold serve? It felt like no.` |
| 37 | `We were ${n} games up. I will be thinking about that one.` | Good dry humour. Keep. | — |

### `src/experimental/careerWorld/morning.tsx`

No blocking issues found — warm, concise, characterful voice lines. Just keep score formatting consistent (`:` for game scores, `–` for win-loss records).

### `src/experimental/careerWorld/courtWords.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 23 | `15 · 30 · 40 · game` | Doesn't explain golden point / deciding point for newcomers | `15 · 30 · 40 · game (40–40: next point wins)` *(check layout width)* |
| 24 | `DECIDING_SHORT = 'Last'` | Unclear ("Last" what?) | `Game pt` or `Next wins` |

### `src/experimental/careerWorld/pointWords.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 6 | `'Hit own fence': 'hit their own fence'` | Says `their` even if the player hit it *(check caller context)* | `hit the fence on their side` / `own fence` *(check)* |
| 8 | `'Net contact': 'Touched the net'` | Ambiguous: ball clipping net vs player touching net (only player touching loses the point) | `Player touched net` |

### `src/experimental/careerWorld/plainWords.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 25 | `[/Live kit/g, 'On court']` | Replaces noun phrase with prepositional phrase | `['court kit']` or rewrite source strings directly |
| 28 | `[/\bLive\b/g, 'court']` | Blind swap creates awkward phrases like `Earned court specializations` | Fix source strings to avoid `Live` in Career World |

### `src/experimental/careerWorld/planNames.ts`

No issues — short, clear plan names (`Standard`, `Aggression`, `Defence`) and crisp hints under 15 words.

### `src/experimental/careerWorld/scouting.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 20 | `First to 3 points`, `One game`, `Full set` | Good, clear. Note `lessons.ts` says `set` for all of these. | Align `lessons.ts` / `quests.ts` or clarify *(check)* |

### `src/experimental/careerWorld/season.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 20 | `Finish the event you are in` | Slightly clunky / system-like | `Finish your current cup` |

### `src/experimental/careerWorld/feats.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 32 | `Win from 0:3 down` | Verify format: impossible in 1-game / 2-game matches | Keep if only meant for full/3-game sets *(check)* |
| 50 | `${n} stars in the rivals' book` | Bare `stars` clashes with sponsor `stars`; tab is called `Rivals` | `${n} stars against rivals` |
| 52 | `Win a set on court with 150 strokes` | `strokes` is ambiguous (own shots vs rally total) | `Win a set hitting 150 shots` |

### `src/experimental/careerWorld/moments.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 72 | `${name[0]}: Peak ${PEAK_ROMAN[n - 1]}` | `Peak` + Roman numerals unexplained to new players | `${name[0]}: Peak tier ${PEAK_ROMAN[n - 1]}` *(and explain on first Peak unlock)* |
| 73 | `A set of ${LONG_SET} strokes` | `strokes` vs `shots`; unclear if own shots | `150 shots in one set` |

### `src/experimental/careerWorld/life.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 44 | `STARS = [1, 3, 7, 15, 30]` | Same word `stars` used for rival progress and sponsor bond | Use `trust` or `bond` in UI copy for sponsors |
| 87 | `Deuce the parrot` | `Deuce` is unexplained tennis/padel jargon, though cute as a pet name | Keep (warm humour) |
| 104 | `Glass court` — `One to fifty, with working walls.` | `One to fifty` (1:50 scale) may confuse non-native readers | `A 1:50 scale model with working walls.` |

### `src/experimental/careerWorld/aimGuide.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 27 | `Drag along a diagonal to the edge of the circle: up to a corner for a drive, down to a corner for a lob. A green area is a drive past both rivals: they reach it late. A ball at a rival comes back sooner.` | Hint is **39 words** (max 15) | `Drag diagonally: up for a drive, down for a lob. Green beats both rivals.` |

### `src/experimental/careerWorld/CaseOpening.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 50 | `+{receipt.ppHalf / 2} PP` | `PP` unexplained on first view | `+{receipt.ppHalf / 2} case points` (or `PP` with tooltip/legend once defined) |
| 44 | `{series} {identity} {slot}` | Can wrap awkwardly on small phones when combined with `· Power` | Two short lines: series/rarity above, slot/style below |

### `src/experimental/careerWorld/MergeShelf.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 18 | `An exact duplicate from a case raises the item. Works on worn items in Live.` | Uses `Live`; `raises the item` is vague | `A duplicate from a case levels up that item. Applies when worn on court.` |

### `src/experimental/careerWorld/ComfortSheet.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 38 | `left ? 'Aim left, move right' : 'Now: move left, aim right'` | Inconsistent phrasing between states | `left ? 'Aim left, move right' : 'Move left, aim right'` |

### `src/experimental/careerWorld/CareerWorld.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 87 | `Opens after the Crown` | `the Crown` is unexplained and clashes with `Crown` gear series | `Opens after the Arena title` |
| 88 | `Opens at reputation rank 3` | Uses `reputation rank` instead of `renown` | `Opens at renown rank 3` |
| 108 | `Start the drill · 1 min` | Button is **6 words** (max 3) | `Start drill (1m)` |
| 220 | `Choose my own goal` | Button is **4 words** (max 3) | `Choose goal` |
| 256 | `World Championship` | Clashes with `World Cup` (`quests.ts:87`, `StoryBoard.tsx:24`) | `World Cup` |
| 265 | `Make it my goal` | Button is **4 words** (max 3) | `Set goal` |
| 281 | `Career story` | Clashes with `Album` tab name (`l.428`) and `Story.tsx:100` | `Album` |
| 404 | `Invest` | Clashes with `Investments` (`opening.ts:23`) | `Investments` (or `Invest` in both) |

### `src/experimental/careerWorld/CourtEffect.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 83 | `Train ${AXIS_NAME[duel.gap][0]} · 1 min` | Button is **5 words** (max 3) | `Train ${AXIS_NAME[duel.gap][0]}` |

### `src/experimental/careerWorld/view.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 53 | `World Championship` | Clashes with `World Cup` | `World Cup` |
| 53 | `Arena: Overhead Cup medal` | Long & inconsistent with `Overhead Cup` | `Overhead Cup medal` |
| 103 | `Next home, with every trainer level left` | Clunky, system-like | `Next home (+ remaining trainers)` |

### `src/experimental/careerWorld/coach.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 89 | `Live set` | Uses `Live` | `Set on court` |

### `src/experimental/talentV03/ordinaryTechniqueCopy.ts`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 8 | `A prepared volley near the net may land shorter on the diagonal.` | Code (`simulation.ts:1516`) also triggers on groundstrokes/bandejas up to `|z| <= 5..7` | `A prepared shot can drop short across court away from rivals.` |
| 12 | `A comfortable volley near the net may find a short open corner.` | **Code mismatch** (`simulation.ts:1511-1514`, `1129`): fires when rivals are not at the net and aims at a **deep** corner (`z = ±8.72`), not short | `When rivals sit back, a solid shot may drive into a deep open corner.` |
| 18 | `A difficult deep ball may become a lob over opponents pressing the net, giving you time to recover.` | Hint > 15 words (18 words) | `A hard deep ball may become a high lob, giving you time to recover.` |
| 28 | `A rear-glass return may go deep into an open corner when the opponents press forward.` | Hint > 15 words (15 words, tight) | `Off the back glass, may drive deep past rivals at the net.` |
| 57 | `Near the net, aim wide across court with the stick slightly up. A clean volley can take pace off the ball without changing your target.` | **25 words**; says `the stick` on a phone | `At the net, aim wide across court and slightly up for a soft angle.` |
| 61 | `Auto only: on a comfortable volley, attack the open corner. In Manual you pick the target.` | **16 words**; `Auto`/`Manual` jargon | `Auto play: targets the open deep corner when rivals stay back.` *(verify wording vs player mode)* |
| 65 | `Deep in court with both opponents at the net: hold down for a lob. On a hard ball it lands closer to your aim.` | **21 words** | `Deep against net rushers: hold down for a more accurate lob.` |
| 69 | `Under a hard high ball, aim without holding up: the bandeja lands closer to your aim.` | **16 words**; unexplained `bandeja` | `Under a hard high ball, aim without holding up for a safer overhead.` |

### `src/experimental/talentV03/LiveSpecializations.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 21 | `Earned Live specializations` | Uses `Live` (`plainWords.ts` turns it into `Earned court specializations`) | `Earned specializations` |
| 34 | `Can find a drop after back glass when both rivals stay back.` | **Code mismatch** (`simulation.ts:1511-1514`, `1129`): `net_rush` drives to a **deep** corner (`z = ±8.72`), not a drop after back glass | `Can drive into a deep open corner when rivals stay back.` |
| 39 | `Match proof still needed: use the equipped technique on a scoring point in Crown Mastery.` | **16 words**, system-message tone, jargon `Crown Mastery` | `Use this technique to win a point after the Arena title.` |
| 41 | `Needs one free development point.` | Inconsistent with `skill point` / `SP` | `Needs one free skill point.` |

### `src/experimental/waveX2/WaveX2Athlete.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 1120 | `Where PP comes from` | Unexplained `PP` | `Where case points (PP) come from` |
| 1124 | `Every 8 counted sets award PP. Win or take a game in an eligible match. Rematches can count while qualifying for a title.` | **21 words**, system-like | `Every 8 counted sets pay PP. Win or take a game to count.` |
| 1129 | `Replays and scoreless sets still pay Cash and XP, but no PP.` | Three terms/acronyms in one line | `Replays and 0-game losses pay Cash and XP, not PP.` |

### `src/experimental/waveX2/RacketChoicePanel.tsx`

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 48 | `Drive: more pace on prepared overheads. Precision: tighter placement after the glass. One permanent choice, same total stats, no PP. You can choose later.` | **23 words**; uses `Drive`/`Precision` vs `Power`/`Control` (`archiveLabels.ts:24`) | `Power: harder overheads. Control: tighter off the glass. Permanent, free choice.` |
| 51 | `...in ordinary Live. No PP cost. Leave this panel to choose later.` | Uses `ordinary Live` | `...on court. Free. You can choose later.` |

### `src/content/catalogs/gameCatalog.ts` *(check: verify whether bios/synergyTips are shown in release UI)*

| Line | Current text | Problem | Proposed text |
| ---: | --- | --- | --- |
| 726 | `dominates the net with fierce x3 smashes.` | Unexplained `x3 smash` jargon *(check)* | `dominates the net with smashes out of the court.` |
| 729 | `anchor the Right (Drive) side` | Unexplained `Drive` side jargon *(check)* | `play the right side` |
| 744 | `take the Left (Revés) side` | Unexplained Spanish `Revés` *(check)* | `play the left side` |
| 756 | `dismantles rushed opponents with chiquitas.` | Unexplained `chiquitas` jargon *(check)* | `dismantles rushed opponents with slow, low shots.` |
| 758 | `Tactical tempo shifts and bandeja depth` | Unexplained `bandeja` jargon *(check)* | `Steady pace control and safe overheads` |
