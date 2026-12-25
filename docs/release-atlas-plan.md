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
| Defend | 2 | 29 and 39 | 8 and 15 |

Every career reached the Crown. With `--plans` (12 pairs, 3 careers, 24 sets each) Standard is usually best against
all-round pairs, Net against defensive ones and Defend or Net against attacking ones, by about 3-6% of points. Only a player who
keeps Defend against all-round pairs meets a wall: Helena & Marco, 9 of 72 title sets against 27 of 72 with Standard. Any
other plan ends it, so the table stays. Whether people do change the plan after a loss: check on people.

### Stopped, and why
- At the cap without people: A1, A3, A5, B3, C2, C3, C5, D1, D2, D4, E1-E4, E6, F2, F3, F6 and, after wave 3, A4 and D5.
- Needs the owner: B1, B4 (prices, offers), C3 (odds), F5 (hosting, account or save backup).
- Needs an artist: homes 5-8 (B2), own drawings for each rival (D3).
- Not raised although the table hoped for it: A2, A5, B5, C2, C5, E2 (half a point each). No measurement here would prove the gain.
- Known remainder: on court the racket keeps its role colour, and the grip and wristband have three colours for four series.
