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
1. **The losing stretch.** Seven scripted careers (Quick sets, plans mixed by script, no easier opponents chosen) won about 16% of sets 21-50. Before set 10 and after the fourth club they win more. A new player may stop there. Options: opponents' strength per club, the title requirement, or a softer ordinary pool. This is match balance, so nothing was changed.
2. **Losing the save.** The career lives only in this browser. Safari may clear a site that is not visited, and an app added to the iPhone home screen starts with its own empty storage. Needed before release: an account, or a signed save file. Do not advertise "add to home screen" before that.
3. **Shorter sets.** Late sets reach 60-76 points. A shorter format would change the match law and replays.
4. **Daily rotation or events** as in Brawl Stars: needs rewards or a server.
5. **iPhone vibration:** Safari does not offer it to web pages. Only a native shell would.
6. **Real opponents:** ONLINE-01.

## Where returns are now small
More cards, goals, stories or screen polish add little: each tab has one main action and few words. What is left is balance (1), saves (2),
real phones, real newcomers, sound and art. A further wave without them would mostly rearrange what is there.
