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
