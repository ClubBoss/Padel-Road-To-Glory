# V10.D — Career, Legendary Clubs, Partners & Long-Term Aspiration

## Scope and controls
T08.05, accepted PR42 5e0379209ce3f98a4575e4fa57d9231e4701b2aa. Independent branch experiment/masterclass-v10d-career-world. Comparator and prior flags unchanged. No production merge, deployment, monetization, new currencies, energy, fees or new compulsory navigation. Atlas §§47.77–80, 47.84–89, 47.90–102, 47.104–107 and D01/D06/D21/D32/D38 are the decision context. Numeric series and elite reward policies are TEST, not production decisions.

## World bible (working canon, consolidated)
Contemporary fictional padel universe. One athlete, one permanent home, sport as the social fabric. The modest Backyard represents recognition and belonging; Northglass values defense as a pair; Saltline emphasizes court coverage; Crown is the public sporting pinnacle. Elena is a persistent mentor, not a mandatory quest giver. Meet Mateo/Sofia through first club title, Lucas after regional. Names, narrative and ending provisional. All places reached through sporting achievements, not travel, rent or calendar gates.

| Club/division | Title | Opponents and opportunity |
|---|---|---|
| The Backyard / Municipal | Backyard Shield | Mia & Leo, Nora & Sam, Inez & Dani; regional invitation and partner introductions |
| Northglass / Regional | Northglass Open | Existing regional ordinary and champion pairs; academy, circuit cases, Lucas |
| Saltline / Coastal | Coastal Masters | Existing coastal pairs; Arena invitation |
| Crown Arena / Championship | Crown Championship | Existing Arena pairs; cups and tours |

Exact roster is FRONTIERS in src/experimental/w181/idleBattlerEngine.ts; Road consumes that table. Twelve frontier pair entries, three post-title cup rivals and three stronger Elite variants (reused identities), three existing venue backgrounds, four original SVG road banners, eight new portrait palette assignments, three partner profiles, seven adapted optional chapters, four permanent title milestones and three named cups, plus existing style/mastery distinctions and tours. No claim of a complete campaign, distinct match AI or four distinct fully rendered venues.

## Architecture
- Two ordinary wins qualify. First to two short-set wins against the named title opponent, maximum three sets in each series. Each set settles full original Cash and XP; only a series win gives title, advancement and title entitlement. A lost series resets the series score, NOT the earned invitation, cash, gear, attributes or Home. Ordinary sets and changes of partner/equipment/training are allowed between sets: athlete achievement, not a registered-pair tournament.
- World v1 isolated local save key. Actual rival W/L history only from new settlements; PR42 history remains untouched and is not invented. Explicit import=pr42 copies source without altering it; a title set already underway under PR42 is grandfathered to its original stakes.
- Partner trial is free; permanent selection after actual shared set. Existing role/side, earned shared history and bounded rank preserved. In V10.D only, starting chemistry drives generic compatibility; earned chemistry still drives contextual coordination and rank. No extra partner system. Compare effective axes and side fit to incumbent. Existing matches are not guaranteed by a recommendation.
- Original V10.B qualification/title/cup cases, full Cash/XP, fixed eight frame profiles and closed PP exchange preserved. TEST: one existing title-1 case on completed Elite tour of three distinct cups, stable milestone:elite:FORMAT:INDEX; maximum nine additional pilot cases, no replay or expiration. Normal tours and individual wins do not grant these cases. No PP emitted directly. At cap, tours remain playable. This extends the finite 15-to-24 upper bound, NOT an infinite reward economy or a guaranteed target item.
- Road is contextual on Court, no new permanent tab. Home remains direct entry (two taps to an ordinary set). Existing tactical choice, quick result and replay retained. All new UI EN/RU. Source art: original SVG paths/palettes in CareerRoad.tsx and rivals.ts; inherited repository assets only, no new external assets. Existing art provenance unchanged.

## EV-Pipeline-5 decisions
Retro: PR42 has development and equipment, but no sustained visible aspiration or renewable case path.
Context: use Atlas evidence rather than broad research repetition. Tennis Club Story -> recognizable sporting opponents and events; Punch Club 2 -> character-linked progression; Game Dev Story / Football Manager -> comparative recruitment rather than manager simulator; Pocket Champs -> equipment as aspiration; Clash of Clans / Brawl Stars -> visible future unlocks and earned roads. These are design principles, not proof of retention or revenue.
EV analysis: new rating, cities, travel and independent partner growth would create duplication and gate risk. Reuse qualification, actual set engine and tours. Separate series progression and generic chemistry from earned familiarity; both are reversible candidate choices. Elite case extension uses existing atomic reward settlement; economy TEST.
Execution: isolated flag, real game outcomes, tests, browser screenshots and matched simulation. Reject prestige resets, new currencies, pay-to-skip, paid recruitment, forced partner replacement, random paid cases, broad match rewrite and cosmetic-only value thesis.

## Evidence and limits
Local: 236/236 tests (60 files), typecheck/lint/build PASS; inherited balance output byte-identical to PR42; V10.B and V10.C regression simulations PASS. Matched Chromium: 13 scenarios, 17 captures, zero console/page errors. See docs/evidence/v10d/browser.json and screenshot subset; CI workflow produces full evidence and production build. Fresh first set has identical receipt, equipment and athlete result; matched screenshots pr42-court-393 and v10d-court-393. Actual title 1:0 saved/resumed and won at set 9; second club unlocked. Trial and switching preserve pair history. Two tabs tested Web Locks and IndexedDB. EN/RU, 320/375/393/430/1440, keyboard, touch and reduced motion; 320 RU at 150% text. Crown and Elite screenshots are loaded from real engine-played saves (34 and 75 settled sets), not a full human/browser journey from fresh. Tests complete ten elite tours and verify nine-case cap, no extra case on tenth.

Matched strategy comparison: 5 policies x 12 seeds x 96 sets x 2 versions = 11,520 settled sets. Both branches preserve atomic full rewards. First title reached 12/12 per policy. Crown counts PR42 -> V10.D: free 1->0, power 12->7, agility 12->5, control 9->0, hybrid 12->12. Hybrid first title mean 6.0->9.17 sets; Crown mean 58.33->74.17. All rare frames found: free 8->8, power 10->8, agility 12->9, control 9->8, hybrid 12->12. No Elite tour reached within this budget; separate actual-play stress test reaches it. Free strategy means no Home training or purchased training equipment, not a test of optimized free training. Candidate has two coupled changes (series plus generic chemistry); cannot identify marginal effects from this comparison. Progression friction is a material issue, not a positive retention claim. T09.04: isolate each change, compare one-set/two-win/staged trophy variants, assess purse-per-minute and ability to acquire target items after cap. Do not finalize prices/odds. Human enjoyment, accessibility on physical Safari/VoiceOver, retention and WTP remain open. Dedicated visual art and distinct venue identities remain V10.E. Existing bundle size warning remains.

## Commercial discovery (not implementation)
| Player wants | Actual reason / free path | Possible voluntary known-value offer, future only | Risk / cheapest test |
|---|---|---|---|
| Desired racket | Named rival and axis trade-offs; earned cases + existing PP | Clearly identified fixed-profile racket with free equivalent | Sporting advantage, rarity pressure; interview after comparison and actual loss |
| Convenient development | Target next title; free Home program, XP, optional coach | Known-duration convenience bundle with meaningful free baseline | Artificial delay; matched timing & willingness survey |
| Recognizable identity | Persistent trophy and named partner; earned identity | Fixed visual kit or home personalization | Cosmetic-only demand weak; choice test with gear/content options |
| Functional Home | Owned equipment helps training for next rival; buy with earned Cash | Known-value optional functional furnishing with free access path | Pay-to-win or chores; compare desired training investments |
| New sports content | Crown and three cup/tour styles; existing full free route | Self-contained known-content optional adventure | Fragmentation, content cost; test concept after genuine endgame |
| Personalization | Partner comparison, chosen court side and style | Fixed optional aesthetic kit, never paid candidate rerolls | Attachment exploit; observe player identity preferences |
| New career adventures | Story, new club invitations, championship aspiration | Clearly scoped expansion; free base campaign remains complete | Artificial scarcity, unproven narrative value; playtest optional chapter/club pitch |

No price or commercial offer approved. D32 v2 research only; paid random rewards separately risk-reviewed, not here. Future human validation must compare actual sporting enjoyment, voluntary next match, clarity, credible free routes and later stated versus demonstrated willingness to pay; no synthetic LTV percentage.

## Reproduce
Checkout candidate branch; bun install --frozen-lockfile; bun run dev (or bun run build and bun run preview). /delta/?v10d=1; add &lang=ru; same-origin prior PR42 save: &import=pr42. Comparator /delta/?v10c=1. Scripts check-v10d-career.ts and smoke-v10d.mjs; dedicated masterclass-v10d-evidence workflow checks exact baseline. No public deployment.

## Next gates
Technical candidate for Manager review; not production acceptance. T07.04 only after Manager GO: integrated visual production, reduced density/clear status, world/venue art, home/trophy feedback; inspect screenshots and human touch. T09.04 isolate series/chemistry, free-path recovery, purse throughput, target equipment and finite entitlement, training cadence/respec and diverse viable builds. Human acceptance remains OPEN. Atlas read-only; exact patch in v10d-atlas-patch.md.
