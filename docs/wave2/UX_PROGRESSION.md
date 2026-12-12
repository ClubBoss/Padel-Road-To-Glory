# H67 discovery map and mobile career UX

Source baseline is PR83 `150af1763a88261692450a1ffcb5e55035d736e9`. The map follows the premium root career. Every gate below is a state predicate or an available action. Time windows are observation slots for a future playtest.

## What players can discover

| Checkpoint | Current gate | New action or decision | Progress feedback |
| --- | --- | --- | --- |
| First screen and set | Fresh career | Start a canonical doubles set as Alex with Mateo, choose between two local pairs, select Balanced, Press the net or Defend deep, read Elena's opening entry, try free Home practice and film review, inspect the locker, or launch an unrewarded live exhibition via Play | Home shows the first win goal; first match opens without an upgrade or story requirement |
| First sporting win | First ordinary career win | Equip or compare the earned item immediately; collect the club contract when it accrues | First earned case, Cash/XP, contract income and journal chapter 2. Cash/XP and rarity are progression values |
| First invitation | Two club wins on the frontier | Play a title set against a new rival pair; a qualifying record survives title losses | Qualification counter and named title goal. Existing imported active series can finish under their prior rules |
| Backyard Shield | First title | Enter Northglass; trial Sofia on the next ordinary set and then switch to a tried partner; choose left or right and weigh court fit | Manager auto-collection becomes available; Tier 2 shop, chapter 3 and trophy |
| Northglass Open | Second title | Enter Saltline Academy; trial Lucas and keep a different regular pair if desired | Tier 3 shop, chapter 4 and trophy. A higher gear tier expands the catalog but uses the same compare/equip decisions |
| Coastal Masters | Third title | Enter Crown Arena, meet the final league's roster and qualify for its title | Tier 4 shop, chapter 5 and trophy |
| Crown Championship | Fourth title | Select Glass, Overhead or Precision cup and play the chosen fixture after two club wins. After that cup is won, pursue its optional sporting mastery target | Three distinct trophies; chapter 6. Cup set, cup win and mastery are distinguished by the result UI |
| All Arena cups | All three trophies | Select an optional Styles or Mastery tour. Styles uses distinct final plans while accommodating the featured cup's plan constraint. Mastery requires the individual point-based cup objectives | Chapter 7 and separate tour records. Tour rounds do not expire |
| Elite | Complete either standard tour once | Repeat either format with the fixed Elite rival boost; featured cup rotates across completed Styles tours | Higher rival axes are a difficulty change. Earned Elite case pilot caps at nine; repeat tours remain available |
| Parallel development | XP/effort, Cash, permanent stat and owned kit predicates | Allocate permanent Power/Agility/Control, target training, select an eligible signature, collect and equip across six slots, decide between an equipment sidegrade and another case, improve Home | Gear contributes to match attributes; only permanent attributes satisfy talent thresholds. Housing purchases advance housing independently of club titles |

### Observation windows

| Window | Existing material to observe | Question for the playtest |
| --- | --- | --- |
| 5 minutes | Home, first set, score and reward, optional preparation | Can a player find the match and name their athlete unassisted? |
| 15 minutes | Earned item, equip or keep, next goal, second set | Can they explain the item trade-off and enter the next set? |
| 30 minutes | Title invitation and alternative ways to prepare, if qualified | Can they tell a qualification win from a practice result? |
| 60 minutes | First title, partner trial and side choice, when earned | Does the first real roster decision arrive before the experience feels repetitive? |
| Day 1 | Last goal, incomplete qualification, journal and return card | Is there an understandable next objective after reopening? |
| Day 7 | Clubs, available partners and visible endgame invitations, according to actual state | What changed in how they play? |
| Days 30–365+ | Only reached milestones count: cups, mastery, tours, Elite and archive completion | After the last distinct objective, is the sporting loop enough to return without a new unlock? |

There are no calendar-day gates in the current career. Free match entry, optional training and bounded eight-hour income leave room for different play frequencies. The cadence from first set to first title remains a human measurement.

## Actual content inventory

- Four clubs, each with two ordinary rival pairs and one title pair; three additional cup-specific pairs. Mateo, Sofia and Lucas are the playable partners.
- Three tactics. Three named cups, their three mastery objectives, two repeatable tour formats and two corresponding Elite variants. The Styles rule changes the permitted choices in a tour; Elite's flat strength increase is numerical.
- Seven optional authored journal entries. Four Home states from Borrowed room through Loft. The three upgrade transactions cost 2,500, 7,000 and 18,000 ledger cents. Trophies and housing are separate.
- Three permanent attributes, targeted 60-second and 5-minute Home programs, optional 30-second coach sessions with replenishing free appointments, film review and unlockable talents. Contextual talents create build decisions; repeating an unchanged activity for additional XP is quantitative growth.
- Four earned Sport tiers across six equipment slots. The catalog has 84 functional models: 18 each in Tiers 1–2, 24 each in Tiers 3–4. This is a model count, not an art coverage claim. The active archive has ordinary sport draws, eligible earned entitlements, permanent discovery and Cash compensation for duplicates.
- One rewarded canonical entry and an unrewarded live exhibition. Existing practice, comparison and legacy routes are outside the normal private player entry.

Sources in code include [the ladder definitions](../../src/experimental/v10d/career.ts), [rival roster](../../src/experimental/w181/idleBattlerEngine.ts), [eligibility, housing, match and Arena rules](../../src/experimental/w19/deltaEngine.ts), [journal](../../src/experimental/v10f/story.ts), [programs](../../src/experimental/v10c/development.ts) and [archive catalog](../../src/experimental/bplus/archive.ts).

## Discovery gaps

- The first win already gives feedback and a new equipment decision. The first qualitatively different pair decision follows the first title. Observe whether players see that upcoming opportunity while qualifying; the implementation has no timer enforcing when it arrives.
- The middle clubs offer new rival styles, venues and partner options. Much of the later visible feedback is stronger gear, income and stats. A story chapter is optional reading, so a chapter alone does not establish new sporting play.
- Tours and cup mastery add meaningful planning constraints, but require four titles before the first cup. The time from a sustained early qualification loop to a distinctly different objective remains unknown.
- After the nine Elite reward milestones and full desired loadout, the replayable sporting objectives remain but qualitative authored unlocks thin out. Nothing here establishes recurring novelty or a retention effect.

## Athlete identity and current UX

The canonical turf plate carries a small upward pointer only for the owned athlete. The marker uses placement and silhouette in addition to the existing localized “You” text. The equivalent accessible court name identifies the owned athlete and the actual match side. The same renderer is used by the live route. The crown result's direct action opens the existing Arena choice screen; other results pair the primary next-set action with the current career objective. The underlying qualification and settlement state drives both.

Optional naming is technically plausible because athlete state and match records already carry a name, but the default is Alex, initial creation trims to 18 characters, and premium story/identity copy includes authored references to Alex. A future presentation-only name would need localized truncation and screen-reader checks, explicit handling of historical match names and a decision about the journal's authored voice. The default remains Alex. Athlete → Partner is the existing side control after the first title. It can change freely between matches, is frozen in the pending match and affects pair fit. Existing loadout modules already change visible kit; use the same slot/visual layer mapping for any future appearance variant. A female-athlete variant needs a distinct approved identity sheet, pose and grip anchors at each facing, kit/racket layering, normalized hit silhouettes, continuity proof and matching prebaked/runtime sprites. This wave adds no new rig, identity asset or naming control.

## Reward and housing investigation

On the accepted build a forced raw `archive-item-reveal` selector timed out in premium while matching a deliberately hidden nested comparison element. The comparator using that selector passed. The current route-aware baseline also passed both modes. The strengthened test requires the visible premium status card or comparator receipt, exactly one saved first-win entitlement, the actual drawn portrait ID, and the win heading. The loss replay verifies historical labeling and unchanged persisted state. The premium and comparator gave the same first result, 4–1, and the same earned tier-1 common wristband. The title-4 fixture has `housing: 0` and no housing purchase. Its Home node and heading match that tier in both languages. The separate upgrade journey verifies a purchase changes the tier; the Borrowed room label needed no change.
