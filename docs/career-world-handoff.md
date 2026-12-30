# Career World TEST: handoff

**Integrated Premium TEST (24 Dec).** Launch the sealed build with `--unified-premium-career-world-v1` (loopback 6306). This starts one **fresh** isolated Unified + Club 4 + Career World athlete with a single intentional home drill and no queue. Older unified careers are unchanged, not imported. The queue-based measurements and legacy command below describe immutable donor `da1dabf8`, **not** a launchable profile or progression feature in this candidate.

Isolated TEST on top of Career Reputation. Launcher flag `--career-world-v1` (needs `--career-reputation-v1`), URL `careerWorld1=1`,
database suffix `_career_world_test_v1`. The profiles refuse each other's saves. Default profile, Atlas and `main` are untouched.

## What it adds
| Zone | Change |
| --- | --- |
| B5 | One tap repeats the last home drill. A queue of ordinary drills: 1 place from home 3, 2 from home 5, 3 from home 7. It continues offline. |
| B3 | Return summary: income and drills of the absence, next goal, repeat drill, and a Play button that opens Matchday. |
| E2, A5, E5, B4 | Four mentors with six voluntary lessons each. A lesson asks for a way of playing, not a number of matches. Steps 1–2 open with the club, 3–4 after the Crown, 5–6 at the third reputation rank. |
| E3 | Rival memory: streaks, best and hardest set, the win that broke a losing run, and the plan that works against this pair. Shown where the plan is chosen. |
| E6 | One chronicle: titles with score and date, lessons, turned rivalries, deeds. It opens with the next goal. |
| E1 | Season calendar on Career: pair above and below, next Major, end of season, points per title. Uses the existing ranking. |
| A3 | Court facts from verified Live sets (shot speed, shots met without a full stretch, shots without an error), compared before and after an attribute grows. Observed, not causal. |
| B1, B2 | "What to spend on" with price, gain and consequence. Trophies with date, rival and score. |

Lessons, chronicle and rival memory pay nothing. No price, Cash, XP, PP, SP, opponent, case or match rule changed.

## How it looks
Pictures first, one short line of text at most. Existing art only, no new image files.
- Result: `SetFlow` draws the set from its own points (`inc.world.path`, one string, last set only). It is left out unless the points add up to the final score.
- Mentors are four club doors with portraits; the ranking is a ladder with rival faces; the season is a track with a trophy at each Major; the story is a shelf; titles stand in a cabinet; Cash uses are offers with a picture and a bar.
- With Career World on, the reputation card is an emblem. Its history and club project live in the story shelf and in Invest.
- Animations run once on Result and are off under reduced motion. Every picture has a text label for screen readers.

## Where it lives
- `src/experimental/careerWorld/`: `model.ts` (saved block, settlement, validation), `lessons.ts`, `queue.ts`, `view.ts`, `CareerWorld.tsx`.
- Saved as `inc.world`, written once per settled set in `incrementalV02/state.ts` `reconcile`. A damaged block restarts alone.
- `CandidateExtension.verified` (optional, new) hands the verified Live points to the extension before settlement. Other profiles do not install it.
- New commands: `world-lesson`, `world-queue`, `world-stop`.

## Rules to keep when merging
- A queued drill is the existing free home drill: same length, effort and trainer bonus. A test compares it with drills started one by one.
- Stopping the running drill clears the queue. Nothing starts by itself afterwards.
- Ranked events already refuse to start during a home drill. A queue makes that wait longer, so the drill card says so and has Stop.

## Evidence
- Full test suite: 2,720 passed, 0 failed (two shards, 60 s timeout). Lint, strict types and build are clean.
- Four scripted careers with 43 signed Live sets, reloaded after every write: rival memory, form and lessons matched each record. The last 12 sets also checked the set picture.
- Browser: Russian at 390 px and English at 320 px, no page errors, no sideways scroll, no button under 44 px, no cut text. A two-hour absence was simulated with the page clock.
- Pacing (`career-gap.mts`, returning player, modes `world` and `queue`). Without the queue the career is identical to Career Reputation. **A player who always fills the queue grows faster:**

| Seed | Sets | Wins without / with queue | Attributes without | Attributes with |
| --- | --- | --- | --- | --- |
| 0 | 300 | 215 / 230 | 30 30 30 | 30 30 30 |
| 1 | 200 | 110 / 126 | 25 26 25 | 27 25 29 |
| 2 | 200 | 110 / 137 | 25 27 25 | 29 26 28 |

The home reached is the same. To soften the effect, change `queueSlots` in `queue.ts`; no other number depends on it.

Not verified: real phones, screen readers, a human career, and whether people find the lessons interesting. Difficulty was read from
scripted Live sets, not from people. Existing saves of other profiles are not migrated.

## Screens cycle: room, goal first, picture gear (24 Dec)

Presentation only, inside `careerWorld1=1`. Prices, rewards, opponents, the save format and settlement are unchanged; other profiles keep their layout.

- **Home room** (`careerWorld/HomeRoom.tsx`). The plate is shown whole and the athlete stands in it at true size (`SPOTS`, 24–27% of the plate; it was drawn at about 57%). Earned trophies stand on the ledge each room already has (`onLedge`), a running drill shows above the athlete, the bank is a coin button (`collect`).
- **Objects with a job** (`THINGS`). Every home has exactly one object for gear, training and clips. Objects missing from a plate (padel bag, weights, camera) come from `scripts/art/home_props.py`. Beds and sofas have no game function and are not buttons.
- **Home order**: play, shortcuts, training, one goal, money, reputation, one trophy cabinet; the gym and "More at home" are folded.
- **Career order**: `CareerGoal` (club road and one goal), mentors, season, story, then two folds (`cw-career-pairs`, `cw-career-archive`) holding every earlier card. The active lesson stays with the mentors instead of repeating as the goal.
- `unfold()` opens every fold around a target. Use it whenever code scrolls to a card that may now be folded.
- **Tour cups**: four drawn cups from `scripts/art/tour_cups.py`, used by the cabinet, the story, the prize row and the room.
- **Athlete**: owned gear is a tile with one arrow per attribute (`GearTile`); exact numbers open on tap.

RU 390 late career, folds closed: Career 851 → 449 words and 4653 → 1964 px; Home 307 → 204 words and 3276 → 2322 px; Athlete 267 → 177 words.
Open: homes 5–8 are drawn in a flatter style than homes 1–4; repainting them needs an artist or image generation. Human review of the new screens has not happened.

## Marathon cycle: development, career, world, legacy (24 Dec)

Base and exact rollback: `b73a94e70cd1a4c5b0ec93983b480ab2b141bfbc`. Everything is inside the Career World TEST; other profiles keep their screens and rules.
No price, reward, case rule, attribute, opponent, competition rule, queue or save version changed. No migration: new saved fields are optional.

| Player sees | Where |
| --- | --- |
| A defeat names one cause from the recorded set and offers one action that opens the right place (lesson, drill, plan). | `coach.ts`, Result |
| The player chooses what the career is for (home, attribute, partner, rival, club project, cup, reputation). The choice leads Home, Career and Result until it is reached. | `ambition.ts`, op `world-ambition` |
| A funded club project appears in the club picture, dimmed before the purchase. A new home, wing or project gets one short before/after moment. | `clubs.ts`, `HomeMoment.tsx`, `scripts/art/club_projects.py` |
| A season road, five competitions with their real field, own record against each pair, the last run as a bracket, and what opens a locked cup. | `season.ts`, `SeasonCard` |
| Every trophy and story card opens an album page: score, opponent, partner, replay when the last Live record belongs to that set, rematch. Unknown facts are named as unknown. | `albumPage.ts`, `Album.tsx` |
| The ranking is personal. A winning pair adds the event's points to each player; each keeps their own total after a partner change. | `longTerm/personalRank.ts`, `RankGain` on the Result |
| Rewards, goals, meetings and cup runs are icons, bars, portraits and brackets instead of sentences; the full sentence stays for screen readers. | `Visual.tsx`, `HomeGoals`, `GoalArt`, `DeedArt` |

### For integration
- New saved fields, both optional and validated: `inc.world.ambition`, `inc.world.mates` (title id to partner id, written at title settlement from now on; older titles stay unknown).
- Files that overlap SigmaDot areas, all presentation: `ActualWorldRankCard.tsx` (`partner` prop), `RankedHomeEntry.tsx` (`personal` prop), `matchHighlights/WatchRally.tsx` (`back` label), `waveX2/LivingResult.tsx`, `WaveX2Career.tsx`, `WaveX2CareerView.tsx`, `WaveX2Home.tsx`. The match engine, eligibility and settlement are untouched.
- Personal ranking (Owner decision, 24 Dec). The player's points are the last 20 ranked events; a partner's points are only the events played beside the player; a former partner keeps theirs; a new partner starts at 0. Other world pairs never split. Equal points put the player below. New optional validated field `inc.world.duos` records which partner played each ranked event; an older career is credited only when it had a single partner. `actualWorldRanking.ts` got one additive output, `events` (the verified cycles it already read). Points per event, seeding, eligibility and settlement are unchanged.
- `followGoal` moved from `HomeLifeSection.tsx` to `CareerHorizonCard.tsx`.
- The repainted homes 5-8 replace `public/assets/career-homes/*.webp`, which other profiles also show; these four images are the only change visible outside the TEST.
- QA: `scripts/collection-mastery/unified-ranked.mts` builds a career with real signed Live league and cup history.

### Interface pass (24 Dec)
All in `careerWorld/careerUx.css` plus small world-only branches; other profiles keep their screens.
- One fold style with one arrow, 12 px text floor, Athlete sections with an icon and the full word.
- Short phones (up to 740 px high): the game plan is no longer hidden under the play button.
- Home: the athlete card buttons no longer overlap; the second gym shortcut is gone.
- Gear: compact item names, Merge as pictures with level and copies (`MergeShelf.tsx`), fold tools in a grid.
- Partner: place and points, plain chemistry value, no TEST or engine notes. Talents: the unused design preview is hidden.
- `UpgradeTargetPanel` wording (no TEST mark, copies "x of y") is shared with other profiles.

### First steps, chapters and scenes (24 Dec)
Owner request: tasks that lead a new player in, sections that open one by one, a story that is seen. View of saved facts only: no new reward, price, gate on a match, or canon.
- **Sections open one by one** (`opening.ts`): gear, mentors, investments, talents, clips, pairs, goals, partner. Every rule also opens by sets played (all by set 12), so defeats never keep a section shut. A control that leads to a closed section still opens it. "Open all" shows everything at once. Other profiles are not affected.
- **Chapter steps** (`quests.ts`, `QuestCard`): three to five steps for each of the seven chapters, on Home under the next match and as one line on Result. A step that cannot be finished today is never the suggested one. Steps are optional; the chapter still turns on the existing milestone.
- **Scenes** (`storyBeats.ts`, `StoryScene`, `StoryShelf`): the approved seven chapters of "Unfinished Final" cut into lines, with the existing portraits, clubs and noticeboard. `storyBeats.test.ts` checks that the lines joined together equal the approved text in EN and RU. Never opened by itself; can be left at any moment and seen again in Career. D21/D22 are unchanged; "The Forgotten Champion" is not used.
- New optional saved field `inc.world.guide` (`story`, `seen`, `all`) and operation `world-guide`; validated, view only. Older saves open unchanged.
- Overlap: `StoryOpening.tsx` now exports its picture as `OpeningBoard`; small world-only branches in `WaveX2CareerView`, `WaveX2Home`, `WaveX2Athlete`, `WaveX2Career`, `HomeLifeSection`, `LivingResult`.

### Pre-release wave (24 Dec)
Plan, results and what is left: `docs/pre-release-wave-plan.md`. For integration:
- `livePractice/simulation.ts` only exports existing maths (`axis`, `speedOf`, `controlSpread`); match results do not change.
- New optional validated fields: `inc.world.moments`, `streak`, `peaks`. An older career starts counting from its next set; no past is invented.
- **Shared with other profiles:** `piece.tsx` replaces `lazy` in `WaveX2CareerView`, `UnifiedCareer`, `OwnWarmupDialog` and `WatchRally`; `UnifiedCareer` names a full device and checks the server before reloading a court that did not load. `candidateCareer.writeSnapshot` may return `full: true` beside `unavailable`.
- `LivePractice` carries `data-career-world`; the landscape layout applies only there.

### Phone wave (24 Dec)
Audit against other games, what was done and what to decide: `docs/diminishing-returns-audit.md`.
- `livePractice/playbackSpeed.ts` gained `rush`; it stays 1 in every other profile, where the pace button also keeps its 1-2-3 order.
- `LivePractice.tsx` uses the new parts only when `careerWorldPage()` is true. No new saved field.

### Aim and plans (24 Dec, second cycle)
Measurements and the balance decision: `docs/diminishing-returns-audit.md`, "Blind spots".
- `livePractice/joystick.ts` has an optional `corner` test that only sets `data-aim-corner`; it is set by the Career World court and undefined elsewhere. Sampled input is the same.
- `careerWorld/aimGuide.tsx` replaces the up/down legend there. If the kernel's aim changes, this text and `towardCorner` must change with it.

### Core match: court law 1 (24 Dec, wave "Foundation")

Owner-approved for this TEST only. Full rules, numbers and limits: `docs/court-law-1.md`.
- Matches start at three points and grow to a full set; Cash follows length, experience stays per match.
- Early levels weigh most. Plans are Aggression, Standard, Defence; each answers one rival style, none is always right, and a wrong
  one only costs an edge. Matchday shows counted rival habits and never names the answer.
- The plan belongs to the pair: the player may run, aim, do both or neither, and the partner keeps the plan.
- New frozen mark `courtLawV1: 1` (draft, setup, digest). Earlier sets and records replay as before. The kernel changed only in the
  width of its build clamp, which old builds never reach.
- Atlas needs a DEC for the law if it is ever adopted outside this TEST.

### Needs an Owner decision (nothing implemented)
1. **Long gaps late in the career.** In a scripted 500-set career, new reputation deeds had gaps of 56, 33 and 22 sets, and the next home cost about 1.7 times the Cash held at set 300. Options: more deeds, or cheaper late steps.

### Evidence
- Full suite in two shards at `fce1084e`: 2,860 passed, 0 failed, 58 skipped, 1 todo (base: 2,828 passed). After it only one CSS rule and this document changed. Lint, strict types and build are clean.
- Browser: careers of 4, 30, 150 and 300+ sets, RU 390 and EN 320/375, all four tabs, no sideways scroll and no page errors. A Quick loss and win, a club project and a home purchase with reload, cup goals and album pages were played through.

- Personal ranking and interface pass: full suite in two shards, 2,865 passed, 1 timed out at its own 15 s limit while browser checks shared the machine (`flatDriveAuthority.test.ts`; passes alone in 11 s). Two Result tests were added afterwards and pass. The Result points are proven by render tests, not by a ranked Live event played in the browser.

- First steps, chapters and scenes: full suite in two shards, 2,880 passed, 0 failed, 58 skipped, 1 todo; afterwards one guard line changed, and the Career World, story and waveX2 tests (728) were run again. Browser: a new career played one Live set to its Result (a loss) and followed the next step; every open step of careers with 1, 4, 12, 30 and 70 sets leads to the right screen; RU 390, EN 320/375, no page errors. Not yet observed with real newcomers.

- Pre-release wave: full suite in four shards with a 30 s test limit (this machine exceeds the 5 s default on two authority tests, the same on the previous commit), 2,899 passed, 0 failed, 58 skipped, 1 todo. A first Live set was played by Auto to its Result in Chromium.

- Phone wave: full suite in four shards, 30 s test limit, 2,908 passed, 0 failed, 58 skipped, 1 todo; lint, types and build clean.

- Aim and plans: full suite in four shards, 30 s test limit, 2,911 passed, 0 failed, 58 skipped, 1 todo; lint, types and build clean. Afterwards one CSS offset changed.

### Open gaps
- Homes 5-8 are still flatter than homes 1-4: `docs/career-homes-asset-brief.md`.
- No human has played this candidate. A complete manual Live match was not finished in the browser here; Live history comes from scripted signed sets.
- Some pairs of the world list have no portraits (for example Raul & Zoe) and are shown as initials.

## Mega cycle "6.9 to 7.3" (25 Dec, on top of main `0168b206`)
All inside Career World TEST. New frozen marks on a prepared set: `lateLiveV1`, `courtLawV1: 2`, `partnerMannerV1`, `shotSkillV1`;
on the athlete: `techniqueCatalogueV2`. Every older record and save reads as before; no save is migrated.

| Part | What changed | Read |
|---|---|---|
| Late tour, Arena | can be played on court; Quick stays; one reward; exit and reload keep the match | `court-law-2.md` |
| Faces, gear | empty slots and a brief; today's art is a placeholder, another agent draws | `art-brief-career-world.md` |
| Techniques | Reset Lob and Patient Bandeja open after an ordinary court set | `partner-manner-1.md` |
| Shots and players | one difficulty table, one hidden Elo rating, five types, two measuring commands | `player-formula-1.md` |
| Sound | a phone palette: every impact has most of its energy above 500 Hz | `adapters/audio/phonePalette.test.ts` |
| Partner | own shots on court; "Our story": record, titles, first set together, closest win (`inc.world.pairs`) | `partner-manner-1.md` |
| Career page | newest ten moments, the rest on tap: 818 to 212 words at 500 sets; longest silence 43 to 22 sets | `moments.ts` |
| Two builds | side by side, one tap each | `MatchBuildsPanel.tsx` |

`inc.world.pairs` starts from the first set after this build. "First set together" is written only if it really was the first.

**Pictures instead of sentences** (`careerWorld/MiniCourt.tsx`, `careerUx.css`): plan and receiving side are drawn on a small court; the
plan buttons carry the athlete's own record; wardrobe sections and pre-match tools are icon tiles; case progress is a bar and eight
pips; a saved build shows its six items. The removed sentences stay for screen readers. "Save this plan for later" is hidden
unless a plan was already saved, because "My builds" does the same.

## Release cycle (25 Dec, on top of main `fbb0a46`)
Plan and scores: `release-atlas-plan.md`. Release build: `release-build.md`. No rule, price, odds or save format changed.
- **Speed.** Opening Career on a 300-set save under a 4x slowed processor: 862/761/658 ms before, 577/418 ms after. The
  save text is parsed once per exact string, the page address once per address, and the Career page is prepared while Home is idle.
- **Words.** `careerWorld/plainWords.ts` replaces working names inside Career World only.
- **End of a court match.** Two pairs side by side, winners framed.
- **Drawn gear and faces.** 28 items and 28 rivals replace pixel art through `careerArt.ts`; both sets are redrawn by
  `scripts/career-art-gear.py` and `scripts/career-art-faces.py`. The shirt on Alex follows the picture (`JERSEY_RGB`), on screens and on court.
  The racket on court keeps its role colour (power red, control teal), and the grip and wristband on court still have three colours.
- **Whole careers on court** can be replayed with `npm run -s career:court` (add `-- --plans` to compare plans pair by pair). Results: `release-atlas-plan.md`.
Wave 4: rivals wear their portrait's colours on court (`courtLook.ts`, read from `people.json`); colour only, so records replay unchanged.

## Equipment, cases and partners (25 Dec)
Every worn item counts in every kind of set, level V included; rivals wear a kit too; a partner always stands near the athlete's own level.
Rule, numbers and how to measure again: `kit-law-1.md`. Mark `kitLawV1`; older sets replay as before.

## Story cycle (25 Dec, on top of main `5e41ae9`)

Owner's request: story, quests, tasks and awards as one organism; then more thought about which awards are needed.

- `storyline.ts`: twelve chapters. The first seven turn as before and keep every approved word; `storyCount` adds one for the first World
  League win and one for each ranked cup. Also six people with three scenes each. Nothing is stored except `guide.seen` marks.
- `storyBeats.ts`: **the text of chapters 8-12 and of the people is new and waits for the owner's reading.**
- `quests.ts`: steps for every chapter. A side step left behind stays in `left`; a chapter with every side step done gets its gold seal.
  After the World Cup the steps are the nearest reputation deeds, so the road never runs dry.
- `feats.ts`: 33 awards for how a career was played (character, tactics, team), read from memory the save already keeps. Two of them need a new
  moment row, `skill-clean` and `skill-long`, written once in `moments.ts`. Awards pay nothing; only deeds give renown, as before.
- `achievements.ts` + `StoryBoard.tsx`: one card on Career with chapters, people and awards (15 shelves, 211 awards).
- Result shows a turned page first (`ResultSteps`), Home shows a waiting scene of a person, the reputation emblem opens the awards.
- Pictures under `public/assets/career-art/awards`, `scenes` and `faces/girl.webp` are placeholders: replace the file, keep the name.
- `npm run -s career:story` prints chapters, lost steps, quiet stretches and awards for simulated careers.

**Court spectacle** (spectators, camera, weight of a hit, celebration): `court-spectacle.md`. Drawing and pacing only, records replay unchanged.

## The lost pair (25 Dec, on top of main `c90cc7d`)

Owner's request: bring back the agreed idea (a world that lives by padel, a silly first racket won by accident, the road to the championship) as a
hybrid with what is written, and tell only what the game can show. Plan: https://claude.ai/artifact/S9EaJq2GhZz5Fcjv5MMtvh . D21 direction kept; exact canon is still TEST.

- `storyBeats.ts`: chapters 1-7 keep every approved word (`storyBeats.test.ts`); lines marked `added` bring the raffle and the clues. Chapters 8-12 are
  rewritten. New lines are English only (owner, 25 Dec), so the Russian screen shows them in English.
- `Keepsake.tsx`: the raffle racket. A thing of the story, never an item: no slot, value or strength. It hangs at home (`HomeRoom`, `NAIL`), and its sticker
  lifts with watched chapters only, so the wall never runs ahead. After chapter 12 the raffle ticket hangs there. A tap opens the chapter it belongs to.
- A brand-new career (no set played, nothing watched) opens the first scene by itself once; it can be skipped at any line. Older saves are not interrupted.
- `duckFans.ts` + `courtSpectacle.ts`: from chapter 8 some spectators wear a rubber duck. Drawing only.
- Rosa is the seventh person: three scenes by sets played, written so that they give nothing away before chapter 11.
- Left out on purpose: a newspaper after each win and a pink racket in the player's hand on court. Elena lends an ordinary racket instead.
- No new saved field, reward, price or gate. Placeholders: `faces/rosa`, `faces/maestro`, `scenes/bakery`; the racket, ticket and old photo are drawn in code.

## Rarity at a glance (25 Dec)
`careerWorld/rarity.css` paints the plate behind an item everywhere it is shown: grey, blue, violet, gold with rays and a moving light. Gold belongs to
Legendary only, so the chosen slot has a white ring (it used to be gold). Gems still repeat the rarity without colour. A bought case scrolls its prize
into view and names the rarity. New places need only `CollectionItemArt` or a `x2-r-<grade>` class.

## First ten minutes (25 Dec, on top of main `11bf663`)
A new career was played in the release build from the first opening, through a win and a loss, to a return 20 hours later. What a newcomer met, and what changed:

| Fact | Change |
|---|---|
| The first match plays itself, and the way to join in was six lines of small print ("Your partner keeps the plan") | `firstTouch.tsx`: a moving finger shows the run, then the aim. Each lesson ends with the player's own gesture and is remembered on the phone (`padel_rtg_career_world_first_touch_v1`). Only in the three-point matches that open a career; later ones keep the written legend |
| The first item could be worn only three screens below the score | "Wear it" beside the score, for every new item that is an improvement; the old receipt stays below |
| Result offered a paid trainer before investments open, a second link to the same chapter and "Skip effect" | hidden in Career World until they mean something |
| The sponsor pays from the first win, day and night, and nothing said so before the player left | a line on the first win's Result and the hourly sum in the room while there is nothing to collect |
| Coming back, the button to play was below a list of changes | money, collect and play first, the list below |
| "Wall or fence before bounce", "second bounce" | `pointWords.ts`: "missed the court", "nobody got to it" |

No rule, reward, price, odds or save field changed. New words are English only. Auto alone wins the first match in 50 of 60 tries (`career:court -- --careers=1 --cap=1 --plans --sets=60`), so it was left alone.
**Check on people:** whether they touch the court in the first match, put the item on, and come back the next day.

## Depth of the match (25 Dec, branch `claude/project-thread-r6tg0n`)
New frozen mark `depthLawV1` (only with `kitLawV1`): talent points shape the athlete, techniques look for their moment, rivals develop with
the number of sets after the Crown. Quick in Career World plays the court set by Auto out of sight (`settleOnCourt` in `UnifiedCareer.tsx`).
Thumb rules of the Career World court are in `joystick.ts` (`thumb`). Numbers, what was dropped and what needs a real phone: `depth-law-1.md`.
Measure with `npm run -s match:depth`.

## Life beside the court (25 Dec, on top of main `a0ff858`)

Agreed long ago and missing until now: Cash for the athlete's life and decor (D29, D35), sponsors tied to how the career is played (D35),
partners, rivals and mentors who react to what happened (D21). Rules in `life.ts` and `voices.ts`, screens in `OffCourt.tsx`, drawings in `ThingArt.tsx`.

- **Sponsors.** After the first club title Home offers three contracts of five invented sponsors, such as "Win 3 sets with Defence" within 9 sets.
  One at a time, by choice; missing or dropping it costs nothing. The money is taken by hand, once. Offers depend only on how many
  contracts were closed, so a reload never changes them, and a contract can be dropped only after a set. Kept contracts raise a
  sponsor's stars: it asks for more, pays for that much more, and after three sends a thing for the home.
- **Pay** is a share of what the career earns by itself in an hour (`hourCents`). Simulated, 600 sets: 0 to 6% more Cash per hundred sets for a player who also rests,
  15 to 47% more after set 100 for one who only plays and earns little while away. The bot does not bend its play to contracts.
- **Things for the home.** 17 to buy for $150 to $40,000 and 5 sponsor gifts, in three places: a friend, a corner, a wall. They move along to every next home,
  help nowhere on court and are never needed for a move. An ordinary debit, outside the refundable money of the home. The pet is
  glad after a won set and answers a tap.
- **Voices.** At most one sentence after a set, only for a real event (revenge, comeback, slump, long run, lost lead), with its real number: about one set in four.
  A voice never names a plan. All of these texts are new, English only, and wait for the owner's reading.
- **Awards.** One more shelf, "Off court", with 16 awards that pay nothing (227 in all).
- **Save.** Four optional fields in `inc.world`: `deals`, `things`, `slump`, `said`. An older save opens as it is; no migration.
- `npm run -s career:pace` and `career:story` take contracts and things as well; `--life=off` and a third argument `off` show the career without them.

## Open doors after the Crown (25 Dec, on top of PR #120)

Fact: in 600 simulated sets about 90% of the sets after the Crown (487 of 538 to 548, three careers) are played with an Arena tour open, and the
screens hid training, investments, goals and the story step for all that time, although the career rules allow them.

- `tourShut` in `WaveX2CareerView.tsx` is the old gate for every other profile. In Career World goals, training, Invest, the story step and the
  trophy shelf stay usable. A goal that needs a set leads to the running tour. What the rules lock stays locked: techniques, the racket choice,
  moving points and other competitions. No tour rule changed.
- **Move your points** (`talentV03/MovePoints.tsx`) replaces four drop-downs and a separate place to spend the points again. Take, put, see the court change, confirm once.
  `respec-v2` takes an optional `place`; the save, the 25 set wait and the price of skipping it are the same.
- Seen on the way: with a strong late kit the court scale is full, so three points of Power added nothing to Drive. The board shows it honestly.

- **Aim and elements on court (25 Dec, after depth law 1):** see `docs/aim-and-elements.md`. Drawing and a read-only forecast only.


## Phone screens (25 Dec, on top of PR #121)

Measured, not judged by eye: `scripts/qa/phone-careers.ts` plays careers of 1, 4, 30, 110 and 320 sets, `scripts/qa/phone-audit.mjs` opens every screen of each in the
size a phone browser leaves with its own bars open (393x660, 375x553, 320x454) and says how many screens long it is and how far the thing the player came for is below the fold.

| Screen, 375x553, 320 sets | Before | After |
|---|---|---|
| Home | 5.7 screens, 53 buttons | 2.5 screens, 33 buttons |
| Career | 6.6 screens | 2.8 screens |
| Match: the plan | 483 px below the play button | seen at once |
| Gear: other items for the slot | 1204 px below | their tops are seen, 111 px short of whole |

- `Deck.tsx`: one row of tabs instead of a column of cards. Home: Train, Goals, Invest, Sponsors, Titles. Career: Story, Mentors, Season, Stats, Album. A hidden section stays in the page,
  so `unfold(node)` brings it to the front from anywhere; call it before any `scrollIntoView` into Home or Career. A dot means something waits: a free point, a habit to choose, a sponsor
  without a contract or with money, a purchase larger than a trainer that can be paid now.
- The home gym lives in Invest, the athlete's next step in Train. The row of three shortcuts on Home is gone: the same three are in the room and in the tabs.
- Match: plan, side, then what is known about the rivals. Gear: other items are a swipe row right under the figure, the worn item after them. Result: "Other options" beside the main button.
- Sizes live in `phoneFit.css`, only for Career World. No rule, price, reward, text of the story or save field changed.
- Not solved: at 320x454 the plan of a tour match is 12 px short, and the first other partner on 375x553 still needs a swipe. Training and Talents were short enough and stay as they were.
**Check on people:** whether they find Invest, Sponsors and the mentors behind the tabs, and whether the dots are noticed or annoy.
  Since depth law 1 points still shape the athlete then, so the board also draws the character (`BuildShape.tsx`: smashes, net and glass, sure strokes) and hides the bars that do not move.

## Your own player, prizes and contracts (25 Dec, wave 3 after the Crown)

- **Your player.** A new Career World career opens with one screen: skin (5), hair (6), name, Start. The pencil beside the name at home opens it again.
  The choice is stored beside the profile name in `localStorage`, one per career (`heroLook/heroLook.ts`); the save, the kernel and the match record know nothing of it.
- Colour only. `scripts/hero-look-masks.py` finds hair and skin of the four painted pictures and writes `career-art/look/*.webp` (3 KB in all); `heroArt.ts` paints them once per look.
  Court frames have no masks: `courtHero.ts` finds hair and skin on the untinted frame. The painted hero is untouched byte for byte.
- Use `HeroFace` (or `useHeroFace`) wherever the hero's portrait is shown. New art of the hero needs new masks. Another haircut, another sex and a left-handed hero need new art, and the last one kernel work.
- **Prizes.** `winPrize` in `deltaEngine.ts` asks the same rule that settles the set, so the match and every pair to choose from show the money and the item that a win really brings
  (`winPrize.test.tsx` settles every case). A repeat against a beaten pair shows a quieter, approximate sum.
- **Contracts.** Fact: an Arena tour takes one win with each plan, so "win 3 to 5 sets with one plan" in 9 to 13 sets was kept 15, 1 and 0 times of 100 by a player who wins 55% and tries.
  Now these contracts last 14, 20 and 26 sets (about 75 of 100), and "in a row" 12, 19 and 26. Pay per contract is unchanged.
  Whole careers (2 a habit, 400 sets, `--court=on`), before and after: contracts kept 24.5 of 48 and 22.5 of 36 (active), 20 of 45.5 and 26.5 of 38 (returning);
  all income of the career -1% and +2%, so nothing else had to be rebalanced. The simulated player does not always bend its plan to the contract.
- `career:pace` takes `--court=on` (every set by the court rules, as Quick plays it) and `--from=`.

## The rivals' book (25 Dec, wave 4 after the Crown)

Fact, three simulated careers of 400 sets by the court rules: after set 300 more than half of the sets bring nothing new. The simulated player does not
play ranked cups, lessons or other partners, so a person meets fewer empty sets. After about set 53 ten of the fifteen pairs were never met again:
earlier clubs can be revisited, but nothing asked for it.

- `rivalStars.ts`: four stars a pair, a win with each plan and a 4:0. Read from `world.rivals`, so nothing is stored, paid or unlocked and old careers have theirs at once.
  Listed are only pairs that can still be met: 12 after the Crown, 48 stars. Champions of the first three clubs are played once and are left out.
- Seen on the club board (tab Rivals, a tap arranges the set), on the opponent buttons, in "Revisit earlier clubs" and on the result when a set brings a star.
  Three new awards (12, 24 and 40 stars) pay nothing, like the others on that shelf.
- During an Arena tour no other match can be arranged, so the book says so. That rule is unchanged.
- **Check on people:** whether the four signs are understood without words and whether anybody goes back for a star.

- **Place law 1 (25 Dec):** a hand-aimed drive past both rivals reaches them late, one at a body comes back sooner. Mark `placeLawV1`, numbers in `docs/place-law-1.md`.

League, ranked cup and club-evening sets use the same hand controls as ordinary sets: [whole-court-1.md](whole-court-1.md).

## Fame you can see (25 Dec, wave 5 after the Crown)

Fact: a champion of all four clubs was still called "Unknown name" at set 60 (25 of 26 renown), and nothing on court showed fame.

- `careerReputation/model.ts`: before the first renown rank the name comes from club titles (Club, Regional, Masters, Arena champion). The first rank is now "Name of the season". Thresholds, perks and lesson gates did not move.
- `careerWorld/courtFame.ts`: picture only, the same pattern as `duckFans.ts`. `fameLevel` = club titles (0-4) + renown rank (0-7). It adds spectators (never fewer than the club has, 14 a row at most) and one to three banners with the player's own name, each in its own pane of glass; a name wider than a pane hangs once. Banners are lifted for a point won and stand still in calm motion.
- The set that wins a club title shows the banner on the result (`cw-result-fans`), next to the higher sponsor rate that was already there.
- The flag stays set while the court is open, because the career view is unmounted there.

## Imitated players, first pass (25 Dec)

Two AI agents played the release build as ordinary people, seeing only the phone screen: a novice with no interest in sport (393x660) and
someone who plays in two-minute bursts (375x553). Each played a new career for 12-16 minutes, then a later one (30 and 150 sets) for 9 minutes.
This finds what is unclear or broken. It does not prove interest or return: **check on people**.

- **Broken, fixed:** the result of a won Arena cup was cut off. The sheet had `overflow: hidden`, so focus could scroll it (226 px in the same
  match before, 0 after) and a finger could not bring it back. The sheet is `clip` now; only the receipt body scrolls.
- **Both players:** "+" on an attribute seemed dead, because the Invest button opened under the tab bar. It now comes into view.
- Invest on Home opens the gym at the purchase that was tapped (`HorizonRoutes.buy`), not at its first line. Before a move is possible it stops at
  "Fund all trainers". It buys nothing by itself.
- After a defeat the advice (`ResultWorld`) stands before the replay and the course of the set.
- The case button says "Finish the saved set first" when a paused set is what blocks it. "Cases · 3 PP" read as a price; it is now "3/12 PP".
- Not a fault: a won item that is worse in one attribute offers Compare, not Wear now.
- Passed to the owners of those parts: finger hints and the scoring change (court), the welcome card above Play (screens), pets earlier (career).
## Phone screens, second wave (25 Dec, on top of PR #122 and #125)

- Talents: the chosen technique is a short card, the tree stands right under it (four elements in one row on screens under 740 px), attributes move below unless there are points to invest.
- Partner: a short current pair, the available partners in one swipe row (`cw-partner-row`). Training: four attributes in one row. Career: "Go" and the own goal share a row, rivals stand two in a row, awards four.
- Back after a break (`ReturnSummaryCard` with `onPlay`): one line of income, drills and fans, then Play; the income button of the room collects, so the card has no second one.
- Match: the page ends at the tab bar, the build on court (`liveBuild`) is above the play button, the record with a pair says won and lost. Home: income and pet buttons stand at the edges of the screen.
- 375x553, before and after, 30 sets: Talents 2.6 to 2.1 screens, Partner 2.5 to 1.7, Career 2.4 to 2.2; Play on the return card 652 to 419 px from the top (the tab bar starts at 489).
- `phone-audit.mjs` RESULT=1 now also finds the "View reward" button, which mid-career title sets use. Without a graphics card a full set takes many minutes.

## The mentor watches the set (25 Dec, wave 6 after the Crown)

Fact: the story asks for mentor lessons, but on court nothing showed that a lesson was running or how it stood.

- `careerWorld/courtLesson.tsx`: the career view hands over the running lesson (`bringLesson`), the court shows a note on the point card: after a point that moved the lesson and at the end of a game. Winners, own errors and lost games are dots, balls reached in time are a bar with the 35% mark; other lessons show the face, the title and the sets already counted. A cross means this set can no longer finish it.
- Reading only. The lesson is still settled from the verified set (`lessons.ts`, `readSetForm`). A set opened in the middle shows nothing, because its earlier points are not there to count. A lesson about a plan is silent on another plan or after the plan was changed, as such a set does not count.
- Lesson texts call the plans by their names on the buttons: Defence, Aggression.
- Home training shows the attribute with the points the player added, the number Athlete shows (`own` in `DrillQueueCard`); it was 13 on Home and 17 on Athlete in the same career.
- Career numbers no longer run into one another from 100 sets on.
- The paw on Home (pets and things) opens with the first win instead of the first title or the tenth set. Prices are the same.

## The closest set (25 Dec, wave 7 after the Crown)

Fact, measured on court rules (`playCareer` with `court`, 5 careers): 4 to 8 losses in a row before the last club champion, and the game answered with "losses in a row, the hardest 0:4". The scores do not grow evenly from try to try, so the game does not say that they do.

- `RivalMemory.near`: the closest loss of the open losing run; a win takes it away. An optional field, old saves read as before.
- After two losses in a row the defeat screen and the pair's card on Matchday show it as games won out of the games needed, and say so when the set just played is the closest yet. Odds, rivals and pay are unchanged.
## Imitated players, second pass (25 Dec)

The third agent played as a club padel player who likes builds and tactics (new career, then a career of 70 sets with a tour open), on the build with the first fixes.

- It tried a plan against one pair, won with it and with the opposite one, and no screen said whether the plan had done anything. The result now shows
  the share of time each pair spent within 4.2 m of the net (`netTime.ts`, the scout's line; balls met there do not follow the plan, see `whole-court-1.md`) and every plan's record against that very pair.
  It recommends nothing. Point events are not in the save, so after a reload only the records remain.
- "Learn for free" and "Move your points · Free" stayed bright while an Arena tour kept them shut, and did nothing. Both now say until when
  (`closedUntil.ts`). The rule itself is unchanged.
- The record under each plan on Match was the whole career's; since the walk-through of 26 Dec it is against the shown pair.

## Imitated players, fifth pass (25 Dec, main 6817733)

Three imitated players on main 6817733: a busy person (six sittings with breaks of 10 to 120 hours), a lover of builds (30 sets) and a veteran after the Crown (one tour match). They show what is unclear. They do not show comfort in the hand, sound, enjoyment, or whether a person comes back.

- **A learned technique without a point.** The build lover learned techniques and could equip none: no free point, the next one about seven sets away, and nothing said so. The card now shows the way to the next point as a bar and a number of sets. Before the last free point goes into an attribute, the review names the technique it could put on court instead.
- **Codes under the techniques** ("3/2", "T2/3", "2+2", "R3") are words now: `On court`, `Learned`, `Learn free`, `Play 1 set`, or the missing rank (`Earth 2`).
- **Fourth day after five losses.** The partner repeated the same closest score through the whole run. From three losses in a row the words change with every set and say when the score gets closer ("0:3, then 2:3"). A shorter match never counts as closer.
- **Two different numbers for one attribute.** The advice after a loss counted trained ranks only ("you have 5") while Training shows the total ("7"). The advice now says "They have trained this more than you", which is what is compared.

Not changed: points can be moved only after the Crown. Opening that earlier is a change of the rules and of what a save may hold, so it needs the owner's yes. Findings on Home, Match, Result and Career went to the thread that is reworking those screens.

### Titles by an imitated hand (25 Dec, main after step law 1)

`scripts/title-hands.ts`: four careers built by Auto, the first title set of each club replayed 30 times per career with each kind of hand on the Standard plan. Movement stays with Auto. Sets won (120 sets a cell, one standard error about 4.5 points, more between careers):

| Club title | Auto | First evening | Usual player | Practised player |
|---|---|---|---|---|
| 1 Inez & Dani | 54% | 52% | 61% | 62% |
| 2 Camila & Diego | 31% | 37% | 43% | 52% |
| 3 Valeria & Tomas | 52% | 68% | 86% | 91% |
| 4 Helena & Marco | 40% | 51% | 71% | 96% |
| All | 44% | 52% | 65% | 75% |

The delays and errors of each hand are guesses, written at the top of the script. Aiming by hand is a way to win a title, and it grows with practice. The second title is the hardest for every hand, harder than the third and the fourth: the road is not even there. Odds were not changed; that needs the owner's yes.

## Imitated players, third pass (25 Dec, main after PR #136)

The novice again from the first screen (27 minutes), and a collector of things (new career, then 30 sets, a day away). One agent is one player: it shows
where a screen misleads, not how often people do.

- **Novice:** lost the first title set four times with three development points unspent. A lost title set never named them. The defeat now says
  "3 development points to use" with one button, and the Athlete tab carries the number. The fifth set was won after the points went into Power and the plan changed.
- **Novice, both rounds:** "Fund all trainers" emptied the wallet and named only the last trainer bought. It now shows every trainer, before and after (`FundedTrainers`).
- **Novice:** 10 of 12 PP for a case, then the first title made it 10 of 24. The price rule is unchanged. When the current case is out of reach the case card also
  offers the best case of a series already passed, at its own old price; it was sold before too, three folds deep in the collection.
- **Collector:** the collection was two screens down behind two closed rows. "10/98" beside the case button opens it at once.
- **Collector:** in a compact case receipt the series mark was drawn at 44 px over the item, so half of the prize was black. A case of a passed series now opens like any
  other case (`ChestRevealStage`), the prize large.
- Left for real people: whether the defeat run before the first title makes them leave, whether 98 things are a goal anyone wants.

## Sponsor contracts on the whole court (25 Dec, wave 8 after the Crown)

Measured with `career:pace --court=on`, three careers, sets 101-200, Auto. Before is the build of wave 3, so the change holds everything done to the court on 25 Dec, not one PR.

| | before | today's court | with new lengths |
|---|---|---|---|
| Sets won | 198 of 300 | 144 of 300 | 144 of 300 |
| Contracts kept | 30 of 34 | 13 of 28 | 20 of 25 |
| Earned | $204k | $193k | $195k |

Only the number of sets a contract gives changed (`TASKS` in `life.ts`), never its pay. A contract already signed keeps its own length.

The second club's champion, Camila & Diego, is a wall only on one plan: 60 Auto sets a plan gave Standard 16 wins, Aggression 19, Defence 27. The pair was left as it is.

## A reason to come back tomorrow

- An empty home bank says what will wait and when ("+$217, 8 h"), not a rate per hour. The numbers are the bank's own capacity and hours.
- After four hours or more the partner meets the player with one sentence about the exact point where the career stopped: the closest set
  still open with the next pair, a title, a run (`careerWorld/morning.tsx`). Read from the saved world block, never settled, shown with the
  existing return card; Play stands right below. English only.
- The room follows the clock of the phone: morning, day, evening (as painted), night. CSS only.
- Whether this brings anybody back is a question for the closed test: ask how many returned the next day.

## The road after the Crown

- Career used to lead a finished four-club career to counters such as "100 set wins over Santi & Clara", while the World League and its cups
  lay folded at the bottom. Now the road goes on: Crown, World League, Open, Regional, National, World Cup, and its next step is the first
  goal on Career and Home (`careerGoals`, `WorldRoad`). The same step opens chapter 8 of the story.
- A goal the player chose stays first. After the World Cup the usual order returns. During an Arena tour the only button is the tour's own.
- Admission, draws, points and rewards of ranked events are unchanged.

A lesson that asks for a plan, a side or a partner is not shown on Matchday before a club title set (`lessonWaits`): an imitated novice
took "Win a set with Defence" into the final and lost it 0:2. The lesson still counts there if the player does it.

Settings for text size, motion, touch and the left hand, and two more imitated players: [comfort.md](comfort.md).

## The start, told in order (25 Dec)
The owner played the start on a phone and could not follow it. Chapters 1-3 (first screen to the first title) are written anew for somebody who knows
nothing: where I am, what I get, who this is, what I want, what to do now. One thought a line; a name appears with the words that say who it is
(`storyBeats.test.ts` checks this). The old photo with the empty square moved from chapter 1 to chapter 2, the archivist is gone (Sofia brings the
invitation), and the last scene of chapter 12 repeats Elena's new first words. `livingStory/storyModel.ts` is untouched.
- `NameBoard` (`Story.tsx`): the real pairs of the hometown club, with the player nowhere, at the bottom, at the top.
- `pageToTell` (`storyline.ts`): chapters 2 and 3 open by themselves once, when the result is closed on Home or Match. "Play next set" on a result goes
  through the scene to the Match screen instead of starting the set over it. A career that never watched the story is not interrupted.

**Chapters 4-12** were reread the same way (Antigravity's review, branch `antigravity/story-review`, checked against the game and taken in part). The plot
is the same; the approved words of chapters 4-7 are no longer kept line by line. Every chapter says what was won and what comes next; Lucas, Sam, Helena
and the Maestro are introduced; the two finals are told apart (Elena's own, and the older one of the lost pair); Rosa says plainly that she held the
racket. The number of marks in a line follows the painted racket (`props/duck-1..3`: one, three, four). `storyBeats.test.ts` checks clue before use.

## Calm screens and closed cases (wave 3 of the phone screens)

Elmar: the screens are overloaded, the win panel scrolls, a case must be opened before the player sees what is in it.

- One main button per screen, no frames inside frames, one dark background. Styles live in `careerWorld/calm.css`; everything secondary sits in a bottom sheet (`careerWorld/Sheet.tsx`). Sheet content stays mounted, so links into sections (`unfold`, `showDeckCard`) still open it.
- Result: title, score, case, cash, XP and the next step on one screen without scrolling at 393x660, 375x553 and 320x454. Statistics, advice, net time and lessons are behind Details.
- Home and Career: the goal, then a row of round icons (`Deck sheet`). Match: pairs, plan, side, play; rival numbers behind "You and them", preparation behind "Opponents and kit".
- Closed cases: `sealedCases.ts` keeps a presentation-only note in localStorage. The reward is settled and saved as before (odds, prices and contents untouched); only the display hides it until the case is opened. A case left closed survives a reload and waits on Home and in Gear.
- Do not key `CaseOpening` by its place in the archive: the state is rebuilt by the save and the scene would start again.
- A story page never opens over the case scene (`told` waits for `!unboxed`).

## Festive case, Home one picture at a time, the side chosen once (Elmar's answer to wave 3)

- Result with a closed case: `CaseHero` is the one bright button (rays, breathing glow, light over the lid, a jump now and then), the next step stays quiet until the case is open. Only transform and opacity move; calm motion stops all of it. Chest art is 256x256, shown at up to 190 px.
- Home: `homeCards.ts` spreads out what a first title would open at once (More from set 5, Goals 6, Titles 7, Sponsors 9). A new picture is gold with "New" until opened. Careers already under way keep everything they see; the note is presentation only.
- Side: chosen on the partner page (`ownSide.ts`, localStorage), used by every set; Match no longer asks. A lesson may ask for the other side for its own set, then Match shows one line about it. Until a choice is made the last set's side is used, as before.
- Career: Elmar chose the road (25 Dec). `CareerRoad.tsx` draws seven of the twelve chapters over the current club: watched ones, the current one, what waits ahead and two pairs beside it. The goal and its button stand under the road; the club emblem row is hidden because the road says the same. On a screen lower than 520 px the road is a strip without labels, so the button stays in sight.

## Words of the game (Antigravity's copy review, taken in part)

Review: branch `antigravity/copy-review`, `docs/copy-review.md`. English only. One name per thing:

- **skill point** (was development point; SP is its short form), **World Cup** (was World Championship), **Padel Points (PP)**, spelled out on an opened case and in its help, **on court** (never "Live"), **shots** (was strokes), **Album** for the career history.
- Net Rush in Career World goes deep into the open corner while the rivals are off the net (the wide technique law). `techniqueMastery.tsx` and `matchupRead.ts` say so there; older profiles play another law and keep their words.
- Not taken: "case points" for PP, "Power / Control" for the Drive and Precision rackets (those are their names), "Arena title" for the Crown (Arena cups are something else), partner bios in `gameCatalog.ts` (not shown in the release).

## Changes from the market review (26 Dec)

Three small ones from `docs/market-review.md` on branch `antigravity/market-review`, checked against the code first.

- **First aim lesson** (`firstTouch.tsx`): it said "Up: hard. Down: high lob" while the legend and `forgivingAim` are about corners. It now says "Toward a corner" first. The moving finger already drew diagonals.
- **Coach after two losses on one plan** (`planToTry`, `coach.ts`): it offered the first untried plan of a fixed list, so after Standard against Camila & Diego it named
  Aggression, the weakest of the three. It now names the plan that answers the pair's style (`LAW_STYLES`, `planFit`), with the reason, and never one the style beats.
  Pairs without a known style keep the old order. Before a match the game still names no plan. No odds changed. Auto at the title, sets won of 40 a career, after title ease 1:

| Pair | Careers | Standard | Aggression | Defence |
|---|---|---|---|---|
| Camila & Diego | 4 | 80 of 160 | 63 of 160 | 94 of 160 |
| Valeria & Tomas | 2 | 30 of 80 | 55 of 80 | 13 of 80 |

- **A line for next time** (`nextTime.tsx`): after three sets in one sitting Home names one near thing: a move a full bank can pay for, a set lost by one game to the
  next pair, a skill point about two sets away, or the money left to the next home. Silent otherwise. No button, no timer, nothing saved. English only.
- The owner then chose both remaining ideas: the career file (section "Career copy in a file") and the practice rally (its own thread).

## Gear, Training, Talents and Partner in the calm look (wave 6 of the phone screens)

- `careerWorld/Tool.tsx`: a round picture in a `cw-launch-row` that opens a sheet. Its content stays mounted; `bringTool(node)` opens the sheet that holds `node` and closes any other, so every link into a section goes through it. A new secondary card on these pages belongs in a `Tool`, not in the column.
- Gear: figure with six slots, the other items of the slot, the worn one in two rows. Cases, Collection, Upgrade (target and Merge), Fit kit and Stats are pictures; the rim of Cases fills with PP, the rim of Collection with the album. A bought case shows its receipt in the Cases sheet.
- Training: attribute, one drill, one button. Focus and coach, Elements, Attributes, Goals, Profile are sheets. At rank 30 the attribute has nothing left to train, so its element drill takes the place of the dead button.
- Talents: the chosen technique and the tree. A tap on an element opens its techniques. The Athlete's own pictures join the tree's row through `MoreTools`.
- The rival row with Match setup shows only when the player picked a rival other than the next one (`TrainingMatchTarget.chosen`); otherwise Match in the bottom bar leads to the same place.
- Only Career World (`gearTiles`) changes. Older profiles keep their folds.

## Career copy in a file (26 Dec)

Settings, last section: Save a copy, Restore. Code: `liveSettlement/careerFile.ts` (file, notes, actions), `careerWorld/CareerFile.tsx` (screen), `restore` in `authority.ts`.

- **The file** (`padel-career-<date>.json`, about 300 KB at 30 sets) holds the stored save byte for byte and the notes that belong to that career only: name, look, kit colour, builds,
  unopened cases, cards met, side. Phone settings are not in it. No save format changed.
- **Reading** uses the game's own strict decoder. Three answers: not a career copy; damaged (cut or changed, the checksum fails); another version of the game (whole, but the rules here do not accept it).
  A copy from an older build opens exactly when that build's save opens after an update. A new career-bound note must be added to `noteOf`, or it stays behind.
- **Replacing** always shows both careers first. One IndexedDB transaction writes the new row, clears the settlement ledger (the restored career plays the same set numbers again) and keeps the replaced career under
  `before-restore`; Settings then offers it back. A career without a set is not kept, so it cannot push out a real one. Any failure leaves everything as it was.
- Tabs opened before the restore are refused their next write as before; Reopen now leads them to the restored career (`rememberRestored`). A change the player did not make is still reported as a mismatch.
- The recovery screen (career cannot be read) offers Restore too.
- Time between the copy and the restore counts as time away, within the usual cap. A player can go back to an older copy to replay a lost set; there is no one else to be unfair to.
- Safari and the home-screen icon keep separate careers on an iPhone; the file is the way to move one.
- Check again: `node scripts/qa/career-file.mjs <release build> <careers folder> <shots folder> [<older careers folder>]`.
- **Only a real iPhone can tell**, from Safari and from the home-screen icon: that Save a copy opens the share sheet with "Save to Files"; that Restore opens the file picker and the saved copy can be chosen, not greyed out.

## Partners who talk, mentors who notice

- Before: the partner was silent on court and spoke once on the result, about the set in general. Nobody spoke of a title won together or of the sets behind the pair, and no mentor noticed progress.
- **On court** (`careerWorld/courtMate.tsx`): face and one line in the panel under a finished point, where the lesson note stands. Three a set at most, three points apart, each kind once a set, never beside a
  lesson note, a repeated serve or the end of the set. After the first point: what the save knows of this pair (last defeat, a title or first set together, a one-game win, a run, a new pair, a round set number).
  Later: the partner's own miss or winner, the player's winner, the player's second miss, a won rally of 14+ shots, two games down, level again. At a quicker pace only the first word is said.
- The next serve waits 1.4 s longer after a remark (`MATE_READ_MS`), about 2.5 s on the screen in all. Nothing in the rally, record or reward knows about it. No plan is ever named.
- **After a set** (`voices.ts`): new voices `crown` (a new title) and `round` (10, then every 25 sets together), both the partner's.
- **Partner card**: "Next story 5/10 sets", from the scenes in `storyline.ts`. Pays nothing.
- **Mentors** (`mentorEye.ts`): one line on the board when the last five sets on court are clearly better than the first five still in memory (40 sets). Elena counts misses, Sofia late balls, Marco the speed of
  the ball, Lucas whichever moved most. Silent otherwise; real numbers only.
- Not known: whether people grow fond of them. That is for the closed test.

## Every club has its own court

- After the Crown sets, tours, ranked cups and evenings at earlier clubs are played at four clubs with four bounces: mark `groundV1`, numbers, calendar and measurements in `docs/ground-1.md`.
- `RivalMemory.at` (optional) counts wins over a pair by club. The Match screen shows them as four small courts (`careerWorld/GroundStrip.tsx`), the result names a first win at a club.
- "Revisit earlier clubs" now stands under the Play button, so the strip does not push Play down.

## One game, not twenty waves (walk-through of main after PR 141-165)

The whole game was walked as one player: a new career set by set, a third-club title, the weeks after the Crown and a career of 320 sets. The seams were in words and order, not in rules. No price, chance, reward, mode or story event changed.

- **After the Crown one set had four names**: "Next cup" (Home), "Club set" (Match), "Win a set in the World League" (Career), "Review qualifying set" (Result). `careerWorld/arenaStep.ts` is now the one place that says what the next set is for; all four read it. A new screen that names the next set after the Crown must read it too.
- **Career's first goal after the Crown** (no goal of the player's own): the open tour, then the three Arena medals (chapter 6), then the World League and its cups. Before, it named the League first, which an open tour forbids and which the story asks for only in chapter 7.
- **The record under each plan on Match is against the shown pair** (`planRecord(world, rival)`), like the total on Home. The whole career's balance stood there without saying so: 6-4 beside a 0-7 record. This replaces the note in the fifth pass of the imitated players.
- **"Set" everywhere.** Match said "Club match / Play match", the rest "set". A short format now ends with "You won" / "You lost", a full one with "Set won" / "Set lost".
- **Home button** no longer turns into "Continue match setup" after a look at Match.
- **Home shows one piece of news** above the story: a closed case, else a new section, else "Next time". A new section is not announced when the story step below leads to the same place. "Next time: a new skill point" is silent while a point is waiting.
- **The story row** names the chapter when its step is the set the button above already offers.
- "Now open: Mentors" is not repeated on every Athlete tab; only sections that live there are announced there.
- Career road: the label of the current stop no longer covers the goal in chapter 3.

### Second walk: what two imitated players tripped over

- **"Play a set with Sofia" opens that set** (`stepPartner` in `quests.ts`, `playWith` in `WaveX2CareerView`): the first time it queues the one trial set and shows Match with Sofia; with the pair already formed it goes straight to Match. A partner already tried but not chosen, an open tour, a League or cup event still lead to the partner page.
- **The result stays open after the partner choice.** One line, "How was it with Sofia?", and one button. Not choosing keeps the usual partner, so there is no second button. Before, "Keep Mateo Vega" closed the result with an unspent point and the advice on it.
- **During a League or cup event** Home speaks about the event's next pair (`homeRival`), the chosen plan is highlighted, the side is not asked again (it belongs to the partner page), and the button reads "Go to the set" on Home and "Play set" on Match.
- **"View league standings"** opens the Ranked sheet on the League card, through the same route as every other link to it.
- **On court** "Ask about tactics after Game 1" is offered only between points.
- "First win at Champions Arena" was per pair but did not say so: now "First win over them at ...".

## Imitated players, sixth pass (26 Dec, main cda284a)

A novice who has never held a racket (two evenings, 25 minutes, 7 sets) and a veteran after the Crown (29 minutes, 4 sets). They show what is unclear or broken, not comfort, enjoyment or return. They aim blindly, so their losses say nothing about difficulty.

- **Lock-up, fixed.** During a World League event or a ranked cup, taking the bank was refused, and the note about it kept Play and every other button shut until the game was reopened. The bank can now be taken between the sets of an event (only `collect`, only without a prepared set), and in Career World a refused action's note goes away after 3.5 s. During an event it says "Finish or leave your event first."
- **The same pair four times running.** The novice would have quit at the second loss to Lina & Hugo; the busy person of the fifth pass lost to them five times. After two losses in a row to an ordinary pair, the result and Home now offer the club pair with the best record (`otherPair` in `coach.ts`). Its win already counted for the title set; nothing said so. The rematch stays the main button; rivals and odds did not change.
- **"Welcome back / Still prepared" and "Saved plan no longer applies"** are not shown in Career World. The match ticket shows the next set anyway.
- Seams between screens went to the thread that works on them, late-career findings to the late-career thread.

## Growth you can see in one stroke

- Before: training, talents and gear made the pair win more, and nothing on court said so. A result could even show "Power 9 → 10, average shot 56 km/h → 56 km/h".
- **The stroke** (`careerWorld/growthShot.ts`): every stroke of the player is decided by one draw against a chance to miss (`shotSkill.ts`). The same draw, ball and stretch are asked once more with the athlete of an
  earlier set. When today's athlete made it and that one would have missed, the stroke belongs to growth. Exact for that stroke; it says nothing about how the rally would have gone on. Reach and running are
  left out, because a slower athlete would have met the ball elsewhere.
- **On court**: after a point that was won, the ball is drawn as it went (gold) and as it would have died in the net (pale), and the panel says "6 sets ago you'd have missed that · Agility 6 → 9". One a set, never beside a
  lesson note, never at a quicker pace; it takes the partner's place for that point. A step of growth is told once until the app is reopened. The kernel also misses long; the picture always shows the net.
- **Result**: "You made 9 shots you would have missed up to 8 sets ago" with the most frequent reason. On the first screen after a win, unless a first win at a club stands there; in Details after a defeat. After a reload it is gone.
  The before and after card of a training, here and on Home, shows only a gain: over two or three sets a stronger pair can hide it.
- **Memory**: optional `inc.world.grown`, the athlete of the last 20 sets on court and of every 25th before them (12 at most). Older careers start to remember from their next set.
- The kernel only hands over the draw it already made (`lastOwnLuck`): the order of draws, records, digests, rewards and all numbers are the same.
- Measured by Auto, three careers of 14 sets: first such strokes in set 4 or 5, then 1 to 13 a set, a point won with one in 20 of 29 sets from the fifth on. At set 100 and 200 about 1.5 a set, thanks to the 25th sets.
- Not known: whether people notice and believe it. That is for the closed test.

## The Crown is defended

- After the last club title pairs of the world come for the Crown one at a time: `careerWorld/crown.ts`, rules and measurements in `docs/crown-defence.md`. Mark `callV1`, state `WorldBlock.crown` (optional).
- `callIntent` in `waveX2Model.ts` names the call as the next set; `NextMatch.call` carries it to Home, Match and Result. The way to the cup still comes from `arenaStep.ts`: a call counts as a club win.
- No new window: a gold line on Match, one line on the first screen of the result, a shelf in the rivals' book.
- Any pair with two painted faces now shows them wherever a pair is drawn (`worldFaces` in `paintedArt.ts`, used by `resolveX3PairArt`).

## What tomorrow is for

- **A small picture in the room** under the name of the home (`careerWorld/saving.tsx`): what the career saves for, how much of it is paid, and in the pale part of the bar what one more full bank adds. It is the next home with its
  trainers; a Legacy Wing after the last home; a club project when the player chose to build up the clubs. Prices are those of the Invest card. It adds no row to Home. The word under it is the step that is really next: "$348 to go", "Collect!"
  (the bank covers the rest, a tap takes it), "Move in!". It appears with the Invest section, after 3 sets.
- **"Next time"** (`nextTime.tsx`) had nothing to say on most evenings. Now, in this order: a home the bank finishes by itself, a set lost by one game, a section that opens within three sets, a contract one mark short, a skill point, and otherwise how much
  the bank brings closer. The hour is said as people say it ("by tomorrow morning"). If money waits in the bank, the line says to collect it first: a full bank earns nothing more.
- **It no longer waits behind an old "Now open".** A section leads on Home only right after the set that opened it; a newly opened one goes before one the player has passed by. After three sets in a sitting the line may take its place.
- **The promise is kept aloud.** When the money of the absence was what the next home still missed, the partner's first words say so (`keys` in `morning.tsx`).
- **The new home is seen at last.** The "Welcome home" picture opened behind the Invest sheet, so a move left the player among trainers. The sheet now closes for it (`HomeMoment.tsx`).
- No price, income, chance or reward changed; nothing new is saved. Whether anybody comes back for it is a question for the closed test.

## A cup, a home and the shop, walked as a player

A whole World League event and whole Open Cups (lost in the semi-final, won in the final, left halfway) were played on a phone of 393x660; the changed screens were also looked at on 375x553 and 320x454.

- **One place for ranked events: the Season card.** The "Ranked" sheet of the Career deck listed the same events a second time in old cards and is gone in Career World. The button on the Season card now really enters the event ("Enter Open Cup");
  it says beforehand that gear, talents and partner stay as they are until the end, with "Check gear" beside it. `revealRankedCompetition` leads to this card when the old list is absent.
- **During an event** Home and Match look as before any other set (`careerWorld/EventBoard.tsx`): the pair, the step ("Semi-final", "Set 1 of 2"), the road with played scores, the court, the plans, one button. What is known about the pair is in a
  sheet; leaving asks first and says what it costs. Admission, draw and settlement still belong to the ranked layer.
- **A won cup is seen.** The result shows the cup itself and the button names the next one ("Next: Regional Cup"); after a defeat "Open Cup again". The repeated list Gear, Techniques, Partner is gone there: the Season card has it.
- **The next home has a page** in Invest (`NextHome.tsx`): its picture, what it gives, the five parts of the gym with the same level numbers as the gym, and one button that is always the next step: fund the parts evenly, save, move in. Only existing
  purchases are used, prices are those of the Invest card.
- **Gear is chosen by picture** (`ItemPick.tsx`) in Upgrade and Fit kit instead of system lists. In Fit kit the effect on court and "Apply this kit" stay at the bottom of the sheet while the rows scroll. A case shows the odds of each rarity and how
  much of its series is owned before it is bought (`CaseInside.tsx`); the odds are the old ones (`drawShare`).
- In the home gym of a late career the level badges and "Peak Mastery" no longer run over the card.
- No price, odds, reward or saved field changed. Other profiles keep their screens.
- Not walked: Regional, National and World Cup (same screens), a real phone.

## The first week, one road

Two new careers were played on the release build (390x664 and 320x568), and saved ones of 3, 13 and 36 sets were opened after 20 hours away. Code: `careerWorld/roadToTitle.ts` (facts), `ClubRoad.tsx`, `clubRoad.css`. Everything is read from the saved career; it pays, unlocks and saves nothing.

- **Result shows the road to the club title after every club set**, won or lost: the two wins, the trophy, and the word that is true now ("1 win to the title set", "Title set is open"). It replaces the grey sentence about the first win or the opened title set.
- **A loss says what stays**: "This loss takes nothing away", "The title set stays open". In a losing run it shows games, "Closer: 0:2, then 1:2", only when the last set really was closer; otherwise the closest one, if there was one.
- **A won club title introduces the next club** on the first screen: its place among the four, both pairs with faces and the way they play, what the sponsor pays now, the trial of Sofia and sponsor offers. The last title keeps the World entry.
- **Home** has the same two wins and trophy under the faces of the next pair, and a pair never met before shows how it plays instead of an empty corner. No row was added.
- **A return after hours away fits the first screen** on every portrait phone: the room gives way to the partner's words and Collect. The short card now serves the whole road to the Crown (before: the first 30 sets), so there is no second Play; Repeat training stays in it.
- No sports law, price, currency, odds, reward or saved field changed. Off: cups, tours, returns to earlier clubs, the time after the Crown, Russian.
- To go back: revert the commit of this section; careers need nothing.
- Not known: whether people come back. That is for the closed test.

## The club draw, days two to seven

Twelve careers were played by Auto on court up to the Crown (19 to 29 sets each, not people): 138 of 258 sets repeated a pair already met, title sets went 36 won and 70 lost, the fourth title took up to 11 tries. The club has three pairs, and the game showed them two taps deep. Code: `careerWorld/clubPairs.ts` (facts), `ClubDraw.tsx`, `clubDraw.css`.

- **Career shows the club as a small tournament** until the Crown: the four clubs with the titles won, the two wins and the trophy, both ordinary pairs, the pair that holds the title, and what the title opens. Each pair has its way of playing, the score of sets with it, the stars, or the closest lost set.
- **One gold row is the set Match would open.** It stands for the old goal card and its button. Any other open row chooses that pair on Match through the choice Matchday already accepts (`selectable`, `matchIntent`). The title row has no button until the title set is open.
- **A title try after a lost one says what changed in the player** since that set: attributes with skill points, and worn gear (`inc.world.grown` of the last 20 sets against the same rule today). Nothing is said when none of these differ, because endurance and techniques of that day are not in the save. It is a fact, it holds nobody back.
- **A goal the player has chosen** keeps its own card and button; the draw stands under it without a gold row.
- **Home** shows the score with a pair already met, and the closest lost set, where the corner was empty. At 390x664 the room gives way so that Play stands whole above the dock.
- The road map loses its two unnamed pairs while the draw is there, and on short phones its caption; the chapter number stays.
- No sports law, price, reward, admission, rating or saved field changed. Off: before the first set, during a match or tour, after the Crown, Russian, other profiles.
- To go back: revert the commit of this section; careers need nothing.
- Not known: whether people choose their pairs with it. That is for the closed test.

## Free development in the first days

A career that only plays (nothing spent, worn or trained) was simulated on court: it lost twelve title sets in a row with seven points unspent (one career, not a rate). Over 60 seeds, Auto only, the first title set went 12/60 with nothing done and 17 to 25/60 once the two earned points were spent; wearing the owned items alone gave 14/60. Skill points are the lever that matters most, so three things were changed, all presentation.

- **One number for one attribute.** The attributes sheet showed points only ("Power 0") under tiles saying "Power 4". Its cards now show the tile's number (base + points) and "+1 from a point"; the review says "Control 5 → 6", and so does the saved line.
- **The way back to court is in the sheet.** After a point is saved: "Match setup · rival", one tap, gold once no point is left. The same target as the Training tab's row.
- **Match shows points waiting.** A small "3 skill points" button beside the game plan opens the sheet directly. Play never waits for it; it is absent during a saved set, a tour, a trial or a competition.
- Nothing is spent for the player. No law, price, odds, rating, reward or saved field changed. English Court Noir only.
- Not done, belongs to the Athlete screen (`WaveX2Athlete.tsx`): the main training button gives 12 of 30 effort and no rank, while the free coach (+24) sits behind "Longer drill or coach".
- To go back: revert the two commits of this section; careers need nothing.

## The room says why to play on

- **All homes as pictures.** The "2/8" beside the home's name opens eight large rooms, from the first to the last. It only shows; the button under it opens the existing page of the next home with its conditions.
- **Try before buying.** Decor shows the player's own room with the looked-at thing already in its place. Looking buys and moves nothing. The purchase, prices and saved fields are unchanged.
- From the review of a reference game; its timers, currency and mini-games were not taken. English Court Noir only. To go back: revert the commit of this section; careers need nothing.

## Three quieter screens, 30 Dec
Living Training shows each exercise as its own small drawing. Court stats (Kit & upgrades) is one bar per quality: teal is the athlete, gold is what the worn kit adds. Pairs after the Crown opens with the next pair on the court of that set (`CrownLead`) and the real count of Crown wins to the next cup; Crown Mastery shows both pairs before it starts. Presentation only.

Home is calmer (Elmar, 30 Dec: "экраны превратились в бухгалтерию"): the Living Home trial now has the layout of an ordinary Home. Under Play stands one row, Home activities; training, decor, titles, the title's demands (`world.ready`) and the story are inside it. The row names only the one number a title waits for (`living.hint`). The strip above the room is the name, the "2/8" button and saving. Do not add rows outside the room.

### Collection page and the line over the court, 30 Dec
- **S30 Catalogue** is one album page: rarity runs across, racket shapes run down, a missing piece is a quiet drawing without "Missing" and "In current cases" (the button name still says both). Series, count, filter and All series share one row. A series with four rarities keeps two columns.
- **S19 Court, English career:** between points only "Alex serves" stands over the court; the venue or title is named before the first point, the control mode returns with the rally. Ranked labels, set point, cup set and the touch hint are unchanged. No match rule, input, price or odds change.
- `tsconfig.tsbuildinfo` is a build cache and is no longer tracked.

### Every win counts: daily win cases and the club rating, 30 Dec
Approved by Elmar on a card ("Да, после замеров"). **New ordinary careers only** (option `clubSeasonV1`); the Living Home trial and every older career keep their rules and their bytes.
- **Up to 5 win cases a day.** A real win brings one ordinary case (95/5 common/rare, the odds of the existing common case; PP once in five, no cash). A win that already brings a milestone case counts toward the five, so before the Crown most days show milestone cases. A loss brings none and keeps cash and XP. State: `archive.dailyWinsV1 {day, used}`, case kind `daily`; the day never goes back with the clock.
- **One rating per club.** Win +6, loss -2, never below 0; the title set opens at 8 and stays open. A title starts the next club from 0. State: `delta.clubRatingV1 {points, open}`. The two wins of the old rule still hold as well.
- **On screen.** One bar with the cup of the club on Home, Career and Result; "+6" beside the prize on Match; the sealed case says "Win n of 5 today". After any loss (old careers too) the line under the road says what the rematch pays, by `winPrize`.
- **Measured** on 8 seeds x 200 sets, 12 sets a day, against the old rules: the last club comes at most 10 sets earlier in one or two careers, others the same; 1 to 9 more items at 200 sets. Prices, odds and cash rules are unchanged.
- **To go back:** a build before this section cannot read careers started with it. Do not revert the whole commit once people play it; turn `clubSeasonV1` off in `UnifiedCareer.tsx` for new careers and keep the readers.

### Practice, upgrade by hand and a third pair, 30 Dec
Approved by Elmar on a card ("Да, все четыре"). Taken from the TEST build of Dots and moved onto the real careers; no TEST flag, address or separate database came along.
- **Practice (everybody).** The button on Match opens one sheet (`careerWorld/PracticeHub.tsx`): four shots (back glass, volley, lob, smash), a 30 s free rally and a friendly set. A shot made by one's own hands gives a star, kept in a browser note per career (`shotStars.ts`), with no XP or cash.
- **Friendly set (everybody).** Any pair of any reached club in one tap (`waveX2/quickMatch.ts`). It has no recorder, so nothing can be won or lost.
- **Upgrade by hand (new careers only).** Copies are kept, and a level is taken by the button "Upgrade": in the case that brought the copy, in Gear and in Collection ("Ready to upgrade"). Same thresholds 1/3/6/10, no price. State: `archive.manualMergeV1.claims`, one row a level, replayed on load by `validManualMerge`; action `manual-merge-upgrade`, refused while a set or a cup is open. `claimedMasteryCopies(archive)` is the only reader of levels for both kinds of career; do not call `masteryCopies(cases)` for power.
- **Third pair in every club (new careers only).** Gala & Ivo, Eva & Pablo, Lara & Teo, Irene & Omar (`liveSettlement/threePairRoster.ts`). `FRONTIERS` stays as it was, because it seeds the World pairs; ask `pairsOf(state, club)` or `deltaFrontier(state)`. After the Crown the old roster applies. State: `clubRatingV1.pairs = 3`, always together with `manualMergeV1`. Careers begun on PR 257 have neither and stay valid.
- **Measured.** 60 friendly sets a pair with the same career: the third pair of a club is beaten 50, 34, 33 and 24 times, the two others of these clubs 39-47, 26-34, 39-42 and 21-31, so none is a free win or a wall. Two careers of 120 sets on court before and after: the Crown at sets 22-23 against 25-26, 65-87 wins against 68-73 (two careers, a hint only). Six careers of 300 sets by Quick before and after: wins, homes, cash and purchases differ by no more than single careers do; new items 40-48 against 35-47.
- **To go back:** as above, turn `clubSeasonV1` off for new careers and keep the readers.

## After Codex's review of PR 252-258, 30 Dec

- **Win case for every settled win.** A set settled without the court (Quick after the Crown with a partner on trial, an Arena cup, a round of the Crown series) pays the case of the day too, as the prize on Match says. `settledNow` in `candidateCareer.ts` is the only door through which the rating and the day may change outside `settle`.
- **Clean sweep.** A third pair leaves with the club title, so afterwards it no longer blocks the achievement; before the title it counts.
- **Third pair on Result** has the club, the first-win headline and the set summary. **Practice stars** of two tabs are merged; the career file carries them and the delivery box of the Living Home. A Russian career has the same Practice sheet, in English.
- **By design:** a milestone case (first wins, a title) comes on top of the five a day and never waits for the next day.
- **Known limit:** the day is the phone's own. Moving the clock forward opens a new day early, moving it back gives nothing until the calendar catches up. A game without a server cannot tell an honest clock from a moved one.

## The first days open quietly, 30 Dec
Elmar: a newcomer must not be frightened, and content must keep opening. The section rules of `opening.ts` were already there; the small doors inside the screens were all open from the first second.

| Sets played | Opens |
|---|---|
| 0 | Play, Train with the mentor, game plan, Scout rivals, Match preparation, Story |
| first win or 2 | Gear, Mentors (as before) |
| 1 | Attributes (the first skill point), Records |
| 2 | Practice (announced, new), Training goals, Athlete profile |
| 3 | Invest (as before), Trainer and rank plan |
| 4 to 8 | Talents, Clips, Pairs, Titles, Career goals (as before); at 7 daily Tasks (docs/daily-tasks.md); at 8 the whole-career totals in Story |
| 9, club title | Sponsors, Partner (as before) |

- `doorOpen` opens everything with a club title or "Show all sections". A career with fewer than 3 sets and no title sees some buttons return a set or two later; nothing owned or saved changes. The new `practice` mark in `guide.seen` is a plain word older builds accept.
- Home says what its marks are: "Home 1/8", "Next home · $612 to go". The trial's room has the same Train button as the ordinary one.
- A first sponsor offer carries no "Bond 0/5" and "0/3 kept".
- Measure again: `scripts/qa/newcomer-audit.mjs` lists what can be tapped on every screen at 0 sets and at saved early sets.
- Presentation only: no price, odds, reward, law, mode or save field. To go back: revert the commit of this section.

## A ready upgrade is seen, 30 Dec
The combined TEST rules (daily win cases, club rating +6/−2 with the title set at 8, upgrade by hand) are already the rules of every new ordinary career; no TEST profile came back. A walk through a fresh release build at 390x664 and 320x568 found one break in the road: after the case was closed, nothing outside Athlete → Gear said that an upgrade was waiting.
- The Athlete tab carries a dot while a seen copy can be taken (not during a set, a tour, a trial or a cup, and never for a closed case). Skill points keep their number instead.
- From another Athlete tab, Gear carries "Up".
- "N upgrades" opens the list of ready items, not the item upgraded last.
- Presentation only: no law, price, odds, reward or saved field. To go back: revert the commit of this section.
