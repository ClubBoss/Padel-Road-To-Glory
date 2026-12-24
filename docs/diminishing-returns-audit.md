# Audit: how far this game can go without people (24 Dec 2026)

Owner request: compare with incremental games, sports games and short-session games (Brawl Stars), look at the phone first,
find what still moves the product, do one more wave, hand over. Nothing here is a score; SigmaDot gives the scores.
Sources: public design articles and reviews, read through search summaries, plus our own measurements. No source gave retention data for our design.

## Compared with others
| What works there | Where | Here before | After this wave |
|---|---|---|---|
| A match fits a short break, about 2-4 minutes | Brawl Stars, Retro Bowl (3-5), Tennis Clash (first to 7 points) | A Live set lasts 6-20 minutes at 1x, median about 10 | "Key points": 1-6 minutes, median about 3 |
| The player acts at the moments that decide | New Star Soccer, Retro Bowl (attack only) | All points equal | Break, golden, set and late tie-break points at 1x, control offered |
| Fast start | all | First button after 2.4 s on a 4x slowed CPU and 9 Mbit/s | same |
| Smooth on a weak phone | all | 11 frames a second on a 4x slowed CPU (software drawing, no GPU) | 25 in the same test; a phone that keeps up is not touched |
| New parts open one by one | A Dark Room, Melvor Idle | done earlier (`opening.ts`) | same |
| Return shows what grew | idle games | done earlier | same |
| Why a set was lost, and one thing to change | Football Manager | done earlier (`LossCoach`, set flow) | same |
| Career statistics | every sports manager | missing | "Career in numbers" |
| About even odds in ordinary play | match-made games | **see decision 1** | not changed |

Set lengths: Auto points of ten real career set-ups (sets 1-30), simulated tick by tick, then converted with the court's own pace (0.85) and the pause between points measured in the browser. A real title set, 2:4 with long rallies, took 4 min 25 s in "Key points" on Auto in Chromium, and opened its Result.

## Done in this wave (Career World TEST only)
- **Key points only** (`phoneCourt.ts`, `MatchPlayback.rush`): one tap on the pace button. Whole ticks, same set, same result. A touch during an ordinary point ends the mode; a touch during a key point keeps it. The time is close to plain 3x, but it is spent on the points that decide. The choice is remembered on the device.
- **Sharpness that follows the phone** (`CourtSharpness`): under 40 frames a second the court is drawn with fewer pixels, 2 > 1.5 > 1.25 > 1.
- **The screen stays on** during a set, where the browser allows it.
- **The browser is asked to keep the career** (`navigator.storage.persist`) after the first set.
- **Career in numbers** (`Numbers.tsx`): share of sets won, pairs, clubs, easiest and hardest pair, first set to today in match units.

## Needs the owner or SigmaDot, in order of effect
1. **Balance of aim and plans on court** (measured below). Drags straight up and sideways lose, a wide shallow lob wins about 90% of sets, "Net pressure" beats the other plans against every pair tested. This is the match law, so nothing was changed.
   *Correction:* this place used to name a "losing stretch" of 16% wins in sets 21-50. That came from scripted **Quick** careers. Before the Crown this profile offers only Live sets, and Quick makes title sets much harder (1 of 72, against 24 of 60 on court by Auto: the same three careers, plan Balanced). Played on court by Auto, careers win about half of their sets and reach the Crown after about 20-25.
2. **Losing the save.** The career lives only in this browser. Safari may clear a site that is not visited, and an app added to the iPhone home screen starts with its own empty storage. Needed before release: an account, or a signed save file. Do not advertise "add to home screen" before that.
3. **Shorter sets.** Late sets reach 60-76 points. A shorter format would change the match law and replays.
4. **Daily rotation or events** as in Brawl Stars: needs rewards or a server.
5. **iPhone vibration:** Safari does not offer it to web pages. Only a native shell would.
6. **Real opponents:** ONLINE-01.

## Blind spots measured afterwards (24 Dec, second cycle)
Question: what was never measured and would change a player's result? Whole Live sets, the unchanged kernel, real career states built by Live sets,
all 12 opponents (two pairs and the title of each club), about 300-390 sets per row. "Hand" = aim starts 0.3 s after the rivals' shot, random side, angle off by up to 12 degrees; movement stays automatic.

| Hold | Net pressure | Balanced |
|---|---|---|
| Auto, no touch | 63-66% | 37-43% |
| Hand, diagonal up (45 degrees) | **79%** | 50% |
| Hand, straight up | **34%** | 18% |
| Hand, diagonal up, key points only | 73% | - |
| Hand, straight up, key points only | 56% | - |
| Hand, straight down (lob) | 65% | - |
| Hand, wide and slightly down (62 degrees) | **90%** | - |
| Almost sideways (85 degrees), exact | 4% | - |

"Defend" on Auto won 27% where Balanced won 40% and Net pressure 61%.

- **Found:** the court invited the player to take over on key points and taught "up = drive, down = lob". Read literally, that is worse than not touching the screen.
- **Changed (Career World only, no input or match rule):** the hint and the dial show the four diagonals (`aimGuide.tsx`), the dial lights up while the thumb points to a corner, and Matchday shows the athlete's own saved balance on each plan above the plan buttons (`planRecord`).
- **Tried and not changed:** other coach rules for changing the plan. Median sets to the Crown over eight careers: 20 to 24.5 with every rule, within noise.
- **Not proven:** the script reacts evenly and never tires. Whether real players follow the diagonals is a question for a phone and people.

**Decision for the owner / SigmaDot:** (a) make a straight drag less costly, (b) weaken the wide shallow lob, (c) give Balanced and Defend situations where they are the better plan.
Any of these is a new kernel version, because replays depend on the current one.

## Where returns are now small
More cards, goals, stories or screen polish add little: each tab has one main action and few words. What is left is balance (1), saves (2),
real phones, real newcomers, sound and art. A further wave without them would mostly rearrange what is there.
