# Register of art to replace

One list of every picture in Career World that is temporary, and where its replacement comes from. Asked for by the owner on 25 Dec 2026.
Kept by the art lead (branch `claude/project-thread-w50iw2`). Other threads send new rows here instead of starting a second list.

**States.** `ordered`: in an Antigravity order. `next`: temporary, goes into the next order. `proposed`: an improvement the owner has not decided on. `after`: rebuilt by a script once other art lands.
`done`: painted file is in the game. `keep`: finished, not to be replaced.

**Styles.** Screens are painted (reference `scripts/antigravity/refs/style-board.webp`). The court is pixel art in the style of the players on court.
A replacement never changes size, name, layout or rules.

## Order 1: 34 sheets, 137 pictures
Exact names, sizes, weights and descriptions: `scripts/antigravity/set.json`. Prompt: `scripts/antigravity/PROMPT.md`. Files go to `public/assets/`.

| What | Where the player sees it | Pictures | File, size | State |
|---|---|---|---|---|
| Rivals | Matchday, result, mentors, story | 28 | `career-art/faces/<name>` 512×512 | done |
| Partners Mateo, Sofia, Lucas | Partner tab, matchday, ranking | 3 | `career-art/faces/<name>` 512×512 | done |
| Girl with a borrowed racket | Story | 1 | `career-art/faces/girl` 512×512 | done |
| World table faces | World ranking (letters today) | 40 | `career-art/world/<name>` 256×256 | done |
| Achievement emblems | Achievements | 15 | `career-art/awards/<id>` 256×256 | done |
| Club trophies, tour cups | Goals, cabinet, result, home ledge | 4 + 4 | `career-art/icons/trophy-club-*`, `cup-*` 256×256 | done |
| Arena medals | Goals, cabinet, journal | 3 | `career-art/icons/medal-*` 256×256 | done |
| Club emblems | Career road, matchday, result | 4 | `career-art/icons/emblem-club-*` 256×256 | done |
| Chests, closed and open | Cases | 8 | `career-art/icons/chest-*` 256×256 | done |
| Bag, camera, weights | Home room | 3 | `career-art/icons/home-*` 256×256 | done |
| Club views | Career, home, gear and training backdrop | 4 | `career-art/stages/stage-club-*` 960×480 | done |
| Funded projects | On top of the club views | 7 | `career-art/projects/project-*` 960×480, transparent | done |
| Matchday backdrops | Matchday, road, journal | 4 | `career-art/matchday/<club>` 720×1280 | done |
| Homes 5 to 8 | Home | 4, plus 4 thumbnails made by the script | `career-homes/<name>` 900×900 | done (PR 148) |
| Story chapters 8 to 12 | Story | 5 | `career-art/scenes/chapter-*` 720×1280 | done |

## Order 2: 7 sheets, 41 cells, same prompt and script
Runs after the last sheet of order 1. All places are wired: the keepsakes and the starting kit appear as whole families after `cut-art.py list`, the rest replaces files of the same name.

| What | Sheet | File, size |
|---|---|---|
| Rosa, the Maestro | `story-people` | `career-art/faces/` 512×512 |
| Rosa's bakery | `bakery` | `career-art/scenes/bakery` 720×1280 |
| Pink racket with the duck in 4 states, raffle ticket | `keepsakes` | `career-art/props/` 240×400 |
| Starting kit, 6 items | `starting-kit` | `career-art/icons/kit-*` 256×256 |
| Spectators, 9 people in 3 poses | `crowd-1`, `crowd-2` | `career-art/crowd/1` to `9`, 576×272 |

## Order 3: 12 sheets, same prompt and script
| What | Sheet | File, size |
|---|---|---|
| 22 things for the home, 5 sponsor signs | `things-1` to `things-3` | `career-art/things/<id>`, `career-art/brands/<id>` 256×256. Wired in `ThingArt.tsx`; each family appears once it is whole |
| Forehand and backhand, Alex only | `motion-alex` | Drawn and rejected: the hand and the side change from frame to frame. The other five players were taken out of the order |
| Sofia from behind, 8 poses | `sofia-body` | `career-art/motion/sofia-rear` 2560×400 |
| Victory, 2 poses, four rivals | `victory` | `career-art/motion/<name>-victory` 640×400 |

Alex and Mateo get three backswing frames instead of a ready and a recovery frame: fist at the waist, at the shoulder, above it (PR 141 lifts the hand with the charge).
A redrawn court frame needs a new line in `src/experimental/integratedMatch/grips.ts`; the court thread writes it, so tell it when frames arrive.

The last three rows are raw material: the court does not read them yet. They are checked and wired in code before they reach the game.

## Order 5: 12 sheets, Living Home trial and World League (26 Dec)
State on 26 Dec: equipment, mats, prizes and bag done and in the game; rooms accepted, in work; exercises see [art-5-handover.md](art-5-handover.md). Results come on `antigravity/career-art-5`. The prizes and the bag are wired; for the rest the art lead wires each family when it arrives, the drawn stand-ins stay until then.

| What | Sheet | File, size |
|---|---|---|
| Homes 2 to 4 with a narrow bed placed like the one of home 1 (asked for by the owner) | `room-2` to `room-4` | `career-homes/single-<n>` 900x900 |
| Six exercises, four frames each | `home-pushups` (the test), `home-rope`, `home-footwork`, `home-wall`, `home-throws`, `home-overheads` | `career-art/home/<drill>` 1280x320, the athlete of the rooms in his own shirt colours |
| Equipment, four kinds at trainer levels 1, 10, 50, 100, and two mats | `home-gear-1`, `home-gear-2` | `career-art/gym/<axis>-<0 to 3>`, `mat-0`, `mat-1` 256x256 |
| World League prizes (shields today), sports bag without tennis strings | `league` | `career-art/icons/league-1` to `league-3`, `home-bag` 256x256 |

Made in code: the skipping rope, flying balls, sleep under the blanket, the shirt of the worn series, hair and skin (masks by `scripts/hero-look-masks.py`), `ladder` (the frames of `footwork`).
The rooms with a narrow bed (homes 2 to 4) are in the game as `unified-career/room-1` to `room-3`. When a room is painted again, its thumbnail, `REST_SPOTS`, the points of `scripts/bed-covers.py` and a look at gear, clips, ledge and mat (`HomeRoom.tsx`) go with it.
If the push-ups fail twice, the other motions are not drawn and the exercises keep their movement in code.

## Waves
`make-pack.py` holds the order (`WAVES`). Both windows so far ended after 11 pictures, so the scarce thing is the number of image calls. On 25 Dec the open sheets were packed
tighter: 26 left instead of 31. 0 and 1: done (22 sheets). 2: home things, sponsors, matchday, spectators, homes 5 to 8 (11). 3: story, world faces, first court frames (10).
Wave 2 and chapter 8, then wave 3, arrived on 26 Dec: 43 sheets. The five sheets with strokes of the other players were replaced by four sheets with large cases (wave 4),
so the set is 47 sheets, and all of them are drawn.

Court frames that are good went to the court thread (PR 155); sources in `/mnt/project-files/release/visual/motion/`: `sofia-rear` (three cut hands put back) and four `<name>-victory`.
The rackets of chapter 11 came with tennis strings; we repainted the faces, so do not copy `scenes/chapter-11.webp` from the Antigravity branch again.
4: other court players (5), only if Alex's frames hold together. Results come on `antigravity/career-art-3`.
`emblem-club-0` came with strung tennis rackets; their faces were repainted as padel faces with holes in code, so do not copy that file again from the Antigravity branch.

## Not in order 1

| What | Where | Need | State |
|---|---|---|---|
| Spectators, 9 people | Court, behind the far glass, about 22×30 px, up to 1.4 times larger | `career-art/crowd/1.webp` to `9.webp`: 576×272, transparent, under 30 KB, three 192×272 frames: watching, clapping, cheering. Style of the players on court (`src/assets/integrated-match`, `mia_leo_full_motion_sheet`, `alex_front_hero`). Front view, body centred, feet or thighs on the bottom edge, top of the head about 40 px down, head inside the top 128 px. No yellow, teal or orange clothes, no text. Same name replaces. Leave free space above the heads: PR 115 puts rubber ducks there. Full brief: `docs/court-spectacle.md` | done |
| Large cases, 4 ranks in 3 states: closed, ajar with light in the gap, open | Opening a case, up to 190 px wide; 256×256 is a little soft on a phone | 12 pictures 768×768, transparent, same cases as `icons/chest-*`, one angle and size; one sheet 2×2 per rank keeps the detail. Not urgent | done: `career-art/cases/<rank>-closed`, `-ajar`, `-open`, 640×640 after `scripts/career-art-cases.py` (one spot for all three), used in `CaseOpening.tsx` |
| A woman's body for the near side: Sofia | Court. Hair, skin and shirt already follow her portrait; the body is Mateo's | One rear sheet with the same poses as `mateo_full_motion_sheet`, ponytail | PR 155: `career-art/motion/<name>.webp`, cut by `scripts/career-art-motion.py`, numbers in `integratedMatch/motionArt.ts` |
| Smoother players: forehand and backhand (first) | Court; Alex and Mateo from behind, Mia, Leo, Nora, Sam from the front | 5 to 6 frames each: ready, backswing, contact, follow-through, recovery. The body turns gradually out of the ready stance and back; no two neighbouring frames jump | PR 155: `career-art/motion/<name>.webp`, cut by `scripts/career-art-motion.py`, numbers in `integratedMatch/motionArt.ts` |
| Smoother players: side step | Same six | 4 frames right and 4 left: feet together, lead foot out, wide, trailing foot in. The body keeps exactly the ready stance, only the legs change (the owner disliked turning on the move) | proposed: not ordered, the legs already move in code and the owner likes the softer steps |
| Smoother players: victory pose | Mia, Leo, Nora, Sam | 2 frames each | PR 155: `career-art/motion/<name>.webp`, cut by `scripts/career-art-motion.py`, numbers in `integratedMatch/motionArt.ts` |
| Rosa, the old baker (PR 115) | Story | `career-art/faces/rosa.webp` 512×512: silver hair in a bun, cream blouse, warm | done |
| Maestro, the false former champion (PR 115) | Story | `career-art/faces/maestro.webp` 512×512: white shirt, vain | done |
| Rosa's small-town bakery (PR 115) | Story | `career-art/scenes/bakery.webp` 720×1280: inside, quiet lower third for text | done |
| Story keepsakes: racket, ticket | Story, home wall | Order 2 | done |
| Old photo of the lost pair | Story; drawn in code in `Keepsake.tsx` | Sixth cell of `keepsakes`; the paper, the line and the score stay in code | done |
| Starting kit: racket, shirt, grip, wristband, shorts, shoes | Athlete, gear at 44 to 69 px | 6 painted items 256×256, same hand as the 28 collection items; today pixel art beside painted items | done |
| Things for the home, 22, and logos of 5 invented sponsors | Home room at 40 to 60 px, home sheet, Sponsors card; drawn in code in `ThingArt.tsx` | 27 painted pictures 256×256, transparent, standing on the lower edge; same line and light as homes 5 to 8. Ids in `life.ts` | done |
| *Rules for all court player frames* | | Same person, kit colours and scale as `mia_leo_full_motion_sheet`, `mateo_full_motion_sheet`, `alex_rear_actions`; one foot line; right-handed, right hand closed as on a grip, NO racket drawn; no shadow; plain background; frames do not touch. Until then PR 111 moves the painted legs in code | |
| Share picture | Link preview of the release | `scripts/release-art.py`; its background is the painted arena view | done, on the painted arena |
| Alex in the shirts of four series | Home and Athlete | Recoloured by `scripts/career-art-gear.py`; good enough, own drawings optional | keep |
| 28 collection items | Gear, cases, collection | Painted | keep |
| Alex, Mia, Leo; homes 1 to 4; gym; pro shop; reward frames; game icon | Many | Painted | keep |
| Players and court | Match | Pixel art by design | keep |

## How a painted picture enters the game
1. Files with an unchanged name (rivals, homes, awards, story) work at once.
2. For the rest run `python3 scripts/antigravity/cut-art.py list`. It writes `src/experimental/careerWorld/painted.json`, whole families only, so one screen never
   mixes two styles. `paintedArt.ts` then swaps them in Career World; other profiles keep the older art.
3. Run `npx vitest run src/experimental/careerWorld/paintedArt.test.ts`, look at the screens at 390 px, run `read-looks.py` for new faces, then set `done` here.
4. New temporary art gets a row here in the same change that adds it.

## Portrait and court are one person
One table decides how a player looks: `people.json` (28 rivals) and `worldPeople.json` (40 names of the world ranking), both in `src/experimental/careerWorld/`.
The art order is written from it and `courtLook.ts` colours the court sprites from it: hair, skin, shirt, and a woman's or a man's body. No new sprites are needed
per person. When portraits arrive, `python3 scripts/antigravity/read-looks.py <name ...>` reads the colours back from the drawing (`world` for all 40). First four
accepted portraits: largest difference 26 of 441. Not matched on court: headbands, beards, earrings and single hairstyles, which would need drawn heads.
Alex's racket already follows the equipped model. Rivals show no racket on their portraits, so there is nothing to match yet.

## Entry for the Atlas (for the Strategic Manager)
> **Visual replacement register.** All temporary art of Career World is listed in `docs/visual-replacement-register.md`, one list for all threads.
> All 47 sheets are painted (26 Dec 2026): rivals, partners, awards, medals, trophies, chests, emblems, clubs with projects, starting kit, story people, bakery,
> keepsakes, home things, sponsor signs, matchday, spectators, homes 5 to 8, all story chapters, 40 world faces, large cases for the opening scene. The wiring is ready; a picture replaces its placeholder without changes to rules, layout or saves. Definition of done: no row left in
> `ordered`, `next` or `after`.
