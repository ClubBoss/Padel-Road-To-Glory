# Release by Atlas: table and waves

Base `fbb0a463`, 25 Dec 2026. **Atlas** = Manager estimate in the live Atlas (21-23 Dec, older builds). **Now** = this thread's
own estimate of the current build after the 24-25 Dec waves; the Atlas itself is written only by the Manager.
**Cap** = the most that can be proven without people, a real phone or an owner decision.

| | Direction | Atlas | Now | What stands between it and 10 | Cap | Gain |
|---|---|---|---|---|---|---|
| A1 | Four attributes | 7 | 7.5 | does a player read fatigue and choose by it (people) | 7.5 | 0 |
| A2 | Techniques | 6 | 7 | seven work, every attribute has one; perceived use (people) | 7.5 | 0.5 |
| A3 | Coaches, drills | 7 | 7.5 | whether lessons carry over (people) | 7.5 | 0 |
| A4 | Builds | 6 | 7 | balance measured (`players:table`); preference (people) | 7.5 | 0.5 |
| A5 | Growth after the cap | 7 | 7 | long motivation (people) | 7.5 | 0.5 |
| A6 | Who the athlete is | 7 | 7 | 28 rackets share 2 drawings | 8 | 1 |
| B1 | Earn and spend | 6 | 7 | late pace needs prices (owner) | 7 | 0 |
| B2 | Home | 7 | 7.5 | homes 5-8 flatter (artist) | 8 | 0.5 |
| B3 | Passive income | 7 | 7.5 | real return habits (people) | 7.5 | 0 |
| B4 | Fans, sponsors | 6 | 7 | new offers (owner) | 7 | 0 |
| B5 | Training | 6 | 7 | long pace (people) | 7.5 | 0.5 |
| C1 | Six slots | 8 | 8 | items look alike at 38 px | 8.5 | 0.5 |
| C2 | Item roles | 6 | 7 | measured equal; choice (people) | 7.5 | 0.5 |
| C3 | Cases | 7 | 7.5 | drop pace (owner) | 7.5 | 0 |
| C4 | Collection | 6 | 6.5 | series 3 and 4 use the drawings of series 2 | 8 | **1.5** |
| C5 | Kit on court | 6 | 7 | shown in m/s and cm; understanding (people) | 7.5 | 0.5 |
| D1 | Pair movement | 7 | 7.5 | feel (people) | 7.5 | 0 |
| D2 | Control by hand | 6 | 7 | a real finger on a real phone | 7 | 0 |
| D3 | Rivals | 7 | 7 | 28 pixel faces beside painted heroes | 8 | **1** |
| D4 | Partner | 7 | 7.5 | attachment (people) | 7.5 | 0 |
| D5 | Plans | 7 | 7.5 | no plan dominates; use (people) | 7.5 | 0 |
| E1 | Clubs | 7 | 7.5 | recognising a club (people) | 7.5 | 0 |
| E2 | Mentors | 6 | 7 | attachment (people) | 7.5 | 0.5 |
| E3 | Story | 7 | 7.5 | does it move anyone (people) | 7.5 | 0 |
| E4 | Tournaments | 7 | 7.5 | variety over time (people) | 7.5 | 0 |
| E5 | Long career | 7 | 7 | screens slow down at 300 sets | 7.5 | 0.5 |
| E6 | Chronicle | 7 | 7.5 | people | 7.5 | 0 |
| F1 | Look of screens | 8 | 8 | two art styles side by side | 8.5 | 0.5 |
| F2 | Court picture | 7 | 7.5 | real screen | 7.5 | 0 |
| F3 | Sound, feedback | 7 | 7.5 | real speaker | 7.5 | 0 |
| F4 | Phones | 5 | 6 | a slow phone waits up to 0.8 s for a tab; no real device | 7 | **1** |
| F5 | Release, reliability | 8 | 7 | no release build: `/` opens the old app, the game needs an address with 60 marks; save lives in one browser | 8.5 | **1.5** |
| F6 | First minutes | 7 | 7.5 | real newcomers | 7.5 | 0 |

## Waves
1. **F5 + F4 + E5**: a release build with a clean address, and fast screens in a long career.
2. **C4 + C1 + A6**: gear drawings of the brief. Then **D3 + F1**: faces, one pair as a trial first.
3. Balance check of whole careers (B, D); change only what is measured as broken.

## Result, 25 Dec
| Direction | Before | After | Evidence |
|---|---|---|---|
| F5 | 7 | 8.5 | `release-build.md`, `scripts/smoke-release.mjs` at 320, 375 and 390 px, RU and EN |
| C4 | 6.5 | 8 | 28 drawings, one colour and mark per series |
| C1 / A6 | 8 / 7 | 8.5 / 7.5 | items seen at 46-64 px instead of 22-36; the shirt on Alex is the shirt in the picture |
| D3 | 7 | 7.5 | 28 painted faces; four heads behind them, so 8 needs an artist |
| F1 | 8 | 8.5 | one art style on the main screens |
| F4 | 6 | 6.5 | Career tab at 300 sets 862/761/658 ms to 577/418 ms, 4x slowed processor; 7 needs a real phone |
| E5 | 7 | 7.5 | the same measurement |
| A4, D5 | 7, 7.5 | same | measured below, nothing broken, nothing changed |

### Wave 3: whole careers on court
Question: is any part of the way to the Crown a wall, and does one plan carry a career? Decision that depended on it: change
`RIVAL_EASE` or the plan table. Tool: `npm run -s career:court`, Auto only, real purchases, training and cases.

| Plan for the whole career | Careers | Sets to the Crown | Longest losing run |
|---|---|---|---|
| changed every set | 4 | 21-24 | 2-3 |
| Net pressure | 4 | 19-24 | 3-5 |
| Standard | 4 | 23-26 | 4-5 |
| Defend | 4 | 22-39 | 3-15 |

Every career reached the Crown. With `--plans` (12 pairs, 3 careers, 24 sets each) Standard is usually best against
all-round pairs, Net against defensive ones and Defend or Net against attacking ones, by about 3-6% of points. Only a player who
keeps Defend against all-round pairs meets a wall: Helena & Marco, 9 of 72 title sets against 27 of 72 with Standard. Any
other plan ends it, so the table stays. Whether people do change the plan after a loss: check on people.

### Stopped, and why
- At the cap without people: A1, A3, A5, B3, C2, C3, C5, D1, D2, D4, E1-E4, E6, F2, F3, F6 and, after wave 3, A4 and D5.
- Needs the owner: F5 (hosting; save backup comes later by his decision). B1, B4 and C3 were measured in wave 4 and stay.
- Needs an artist: homes 5-8 (B2), own drawings for each rival (D3).
- Not raised although the table hoped for it: A2, A5, B5, C2, C5, E2 (half a point each). No measurement here would prove the gain.
- Known remainder: on court the racket keeps its role colour, and the grip and wristband have three colours for four series.

### Wave 4, 25 Dec (after PR #106 was merged)
Owner's answers: merge if it is a plus; saves later; art in Antigravity, placeholders until then; prices, odds and offers only
if the change is a gain for the player and should raise lifetime value.

| Fact | Change | Evidence |
|---|---|---|
| A rival's portrait and court figure were two different people (Valeria pink in the picture, blonde on court) | hair and shirt of the portrait on court, one table for both: `careerWorld/people.json`, `integratedMatch/courtLook.ts` | court screenshot, `courtLook.test.ts` |
| The picture in the collection card covered the item's name; art was 30 px behind a plate | 84-88 px drawing beside the text, three service lines removed | screenshots at 320 and 390 px |
| About 100 kinds of label at 9-11 px | 11.5 px or more, no sideways scroll at 320 px | text scan of four careers |
| Drive, Precision, Merge, Hammer, "In Live" in Russian text; two titles cut at 320 px; a 13 px tick box | player words, titles wrap, 24 px box | the same scan |
| Empty page for 2.2 s, then a bare line of text; old pixel icon; a lost file could end in an empty page | first picture with the page itself, new icons, share picture, home-screen manifest, a way back on failure | slowed network: first picture at 0.6 s, was after the code |

**Prices, odds, offers: measured, not changed.** Question: is there a stretch with nothing to earn? `npm run -s career:pace`, five careers
of 600 simulated sets. Up to set 300 the longest run without a purchase, case or new item is usually 1-6 sets (once 13), up to set
500 it is 3-17. Only after about 500 sets, when all eight homes are finished, does Cash have little left to buy. That is weeks of play,
so no price is broken. A higher lifetime value cannot be shown by simulation: it needs return visits of real people.

Proposed scores: C4 8 to 8.5, D3 7.5 (own drawings still needed), F4 6.5 to 7 (first picture), F5 8.5 to 8.8, F6 stays.

### Phones, 25 Dec (own branch, release build; everything below is emulation, no real phone)
| Fact | Change | Evidence |
|---|---|---|
| A reload without a connection opened nothing; the first match did not start if the line dropped right after opening; pictures were missing offline | the phone keeps its own copy of the game, `release-build.md` | Chromium: reload, four tabs, a match and its result with the host switched off; WebKitGTK 2.52: reload with the host off |
| "Court did not load" stayed on screen after the line came back | the page opens the saved set by itself on reconnect | Chromium: court file blocked, then the line restored: saved set is back and opens |
| First screen's code came in three steps, one after another | asked for at once | time to Home, 1.6 Mbit/s and 6x slowed processor: 6.8, 7.4, 7.6 s to 6.0, 6.0, 6.1 s; 9 Mbit/s and 4x: 2.3-2.9 s to 2.2-2.4 s |

Checked, nothing broken, nothing changed: WebKit plays the first match to its result with no errors; hiding the page and turning the phone
pause the match; no visible button under the notch or the home bar (59 and 34 px); an idle Home takes about 5% of a 4x slowed processor; five matches in a row
keep the heap at 17-21 MB. Match smoothness cannot be judged here: this machine draws the court without a graphics chip
(59 frames a second at full speed, 24 at 4x slowed), so it stays on the list for a real phone.

### Wave 5, 25 Dec: story, quests and awards as one line

| Fact (before) | Change | Evidence |
|---|---|---|
| Story ended at sets 59-79, careers go on for 400+ | five chapters on the ranked road, 18 scenes with six people | `story.test.tsx`, scenes at 320 and 390 px |
| 1-3 side steps vanished on each page turn; an impossible Open Cup step in chapter 6 | steps carry over, gold seal, steps for all twelve chapters | `career:story`: steps lost 0 in 3 careers x 400 sets |
| After the four cups the road was empty | the nearest reputation deeds become the steps | `story.test.tsx` |
| 154 awards, all counting volume, no page of their own | page with 15 shelves; +33 awards for character, tactics and team; 24 lessons counted | 211 awards, bot earns 18 of the 33 |
| Story, steps, mentors and reputation did not point at each other | Club board, "New chapter" on Result, giver's face on a step, emblem opens awards | browser run from a first set to the scene |
| The athlete of the Home room showed through the Result sheet | the room is its own layer | screenshot |

Not improved: a player who takes no lesson, no second partner and no ranked cup still meets a stretch of 37-40 sets without a new award after
set 320. The new content is on exactly those roads. Whether the story makes people come back: check on people.

### Wave 6, 25 Dec: life after the Crown

| Fact (before) | Change | Evidence |
|---|---|---|
| Longest stretch without anything new: 64 and 82 sets (after about set 440) | sponsor contracts, things for the home, 16 awards | `career:story`, same 2 careers x 600 sets: 24 and 31 |
| Cash only bought trainers, homes and club projects | 17 things from $150 to $40,000 and 5 gifts, seen in the room | all eight rooms, 320, 375 and 390 px |
| A sponsor was a number per hour | five sponsors, a choice of three contracts, stars | `life.test.tsx`: paid once, refused when damaged |
| One fixed line per rival pair | 15 kinds of reaction by rival, partner or mentor | `voices.test.ts`; about one set in four |

Not solved: a player who rests a lot still has $65,000 on hand after 600 sets (the next club project costs more than that); late Quick is won by anyone
(the tactics thread owns it). Whether people want the things and read the voices: check on people.

### Wave 7, 25 Dec: open doors after the Crown

About 90% of simulated sets after the Crown fall inside an Arena tour, where Home was half closed. Goals, training, investments and the story now stay open; tour rules are unchanged.
Points are moved on one board in one step. Details: `career-world-handoff.md`, "Open doors after the Crown".
