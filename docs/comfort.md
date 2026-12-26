# Comfort: settings for the player's eyes, hands and phone

Atlas F4 (6, the lowest direction), part of F3, D2 and B5. Base `eb45ce18`, 25 Dec 2026. No rule, price, reward, odds or save field changed.

| Fact (before) | Change | Evidence |
|---|---|---|
| 626 of 1200 texts on seven screens of three careers are under 13 px; the only text-size switch was in the old app | **Bigger text**: the 320 px layout across a wider phone, the court included (`viewportFor` in `comfort.ts`) | 393 px phone: 1.23 times larger, 430 px: 1.34; screenshots |
| Calm motion only through the phone's own settings | **Calm motion**: styles and code get the answer "reduce", also while a set is paused | endless animations on Home 2 to 0, kept after a reload |
| Vibration existed only in a laboratory view | **Feel your shots** on contact, at real pace only; hidden where the phone has none (iPhone) | not felt on a real phone |
| Left-handed aim and clear marks could be found only on court | also in Settings, the same stored choice | imitated left-handed player |
| The letters "RU" stood on every screen of an English game; a phone in Russian, Azerbaijani and ten more languages opened a half-Russian game | Settings gear in that place, language at the end of the sheet; the first opening is English | `release-page.test.mjs` |
| With reduced motion parts of Home lay over an open sheet | `.x2-enter` is always its own layer | screenshots |

## Control: Auto, Assisted, Manual (26 Dec 2026)
Owner's request: everyone picks the way to play that suits them. One choice in Settings and in the menu of a set (`controlMode.ts`), kept on the phone, changed at any moment.

| | Thumb down | Thumb lifted | Auto pace | Quick |
|---|---|---|---|---|
| Auto | you lead at 1x | the game plays; the chosen pace is back after 1.2 s | 2x at first, then the last one chosen | as before |
| Assisted (default) | you lead at 1x | the game helps, the set stays at 1x | as before | as before |
| Manual | you lead | the player stands | none | only where there is no court set, so nobody is stuck; a rematch opens the match page |

- Assisted is the court as it was, so running careers go on unchanged.
- In every mode the swing at a ball within reach is made by the game, because there is no swing button. Without an aim it is the ordinary stroke.
- Rules, rewards, odds, rivals and saves are the same: in Manual a standing player is recorded as a thumb at rest.
- Points won, `scripts/step-law.ts --modes`, 400 sets a line (error about 1 point), first set and eight attribute points further:

| | First set | Later |
|---|---|---|
| Auto or Assisted, never touched | 66.6% | 61.6% |
| Manual, thumb 0.1 s / 0.25 s / 0.5 s behind the ball | 67.5 / 65.6 / 62.8% | 62.8 / 60.0 / 53.0% |
| Manual, never touched | 45.0% | 25.9% |

So Manual is harder for a slow hand and can still be won, and the unaimed stroke needed no change. The simulated person always runs to the right place; a real one will not.

Measured and left alone: contrast. Every one of the 1200 texts, compared with the pixels really under it, meets 4.5:1 (3:1 for large). Ball and pairs stay apart in a deuteranopia picture.

## Two imitated players (AI, new build)
Greta, 61, without her glasses (new career, 15 min), and Tom, 34, left-handed, red-green colour blind, queasy from shaking (career of 30 sets, 22 min). Both found their settings
at the first try. This finds what is unclear or broken; it does not prove comfort or enjoyment: **check on people**.

- **A tab opened where the last one was scrolled to.** On a phone the page scrolls inside `#root`, and `window.scrollTo` did nothing there. `pageTop.ts` now; measured on Home, Career, Match and Athlete: 0 instead of 415 to 870 px.
- "Hold right to aim again" was shown to a player who aims with the left thumb.
- "Learn for free" without a free point seemed to do nothing. The technique now says "Learned · needs a point" and has an open book on the tree, so it differs from an unlearned one without colour.
- After a win the next set silently went back to Standard. The last plan and side stay, won or lost (`lastSetup.ts`).
- An attribute with a kit bonus ran out of its card at 320 px; a level badge covered the number of items; the new-page dot covered a letter; the losing pair was brighter than the winners on the result.
- "0 development points left" beside "+1 to invest" now begins with "After this:".

Not done: another sex for the hero needs new art. The fixed lower part of the result still takes a third of a very low screen. VoiceOver and a real phone: check on people.

## Practice rally (26 Dec 2026)

Elmar chose it on a card. A quiet **Practice** button under Play on the Match screen opens a court without a score for about half a minute, for every kind of match.

- New rallies start only in the first 20 seconds and the last one is played to its end: 31 to 34 seconds in five runs in a browser. Then: *Back to the match* or *Practice again*. The arrow leaves at once.
- Three things to try, ticked off as the thumb does them: run, aim, lob. Then free play. In Manual the first line says that only the player moves, and in practice too nobody moves the player without the thumb.
- The rivals are an ordinary pair of the club and serve softly to the player, also before a title or a cup.
- It gets a copy of the career without the match, tour, drill or trial partner under way, and returns nothing. Compared before and after in a browser: only the clock and the usual hourly income moved.
- Not in the pause of a match: it would have to keep a second court beside the running one.
- To check on a real phone: whether half a minute is enough to feel at home in Manual.

Code: `careerWorld/practiceRally.ts`, `careerWorld/PracticeCourt.tsx`, flag `freeRally` in `livePractice/LivePractice.tsx`.
