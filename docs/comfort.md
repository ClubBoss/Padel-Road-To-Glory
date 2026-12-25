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
