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
| World table faces | World ranking (letters today) | 40 | `career-art/world/<name>` 256×256 | ordered |
| Achievement emblems | Achievements | 15 | `career-art/awards/<id>` 256×256 | done |
| Club trophies, tour cups | Goals, cabinet, result, home ledge | 4 + 4 | `career-art/icons/trophy-club-*`, `cup-*` 256×256 | ordered |
| Arena medals | Goals, cabinet, journal | 3 | `career-art/icons/medal-*` 256×256 | done |
| Club emblems | Career road, matchday, result | 4 | `career-art/icons/emblem-club-*` 256×256 | ordered |
| Chests, closed and open | Cases | 8 | `career-art/icons/chest-*` 256×256 | ordered |
| Bag, camera, weights | Home room | 3 | `career-art/icons/home-*` 256×256 | ordered |
| Club views | Career, home, gear and training backdrop | 4 | `career-art/stages/stage-club-*` 960×480 | ordered; club 1 accepted, waits for the other three and the projects |
| Funded projects | On top of the club views | 7 | `career-art/projects/project-*` 960×480, transparent | ordered |
| Matchday backdrops | Matchday, road, journal | 4 | `career-art/matchday/<club>` 720×1280 | ordered |
| Homes 5 to 8 | Home | 4, plus 4 thumbnails made by the script | `career-homes/<name>` 900×900 | ordered |
| Story chapters 8 to 12 | Story | 5 | `career-art/scenes/chapter-*` 720×1280 | ordered |

## Order 2: 7 sheets, 41 cells, same prompt and script
Runs after the last sheet of order 1. All places are wired: the keepsakes and the starting kit appear as whole families after `cut-art.py list`, the rest replaces files of the same name.

| What | Sheet | File, size |
|---|---|---|
| Rosa, the Maestro | `story-people` | `career-art/faces/` 512×512 |
| Rosa's bakery | `bakery` | `career-art/scenes/bakery` 720×1280 |
| Pink racket with the duck in 4 states, raffle ticket | `keepsakes` | `career-art/props/` 240×400 |
| Starting kit, 6 items | `starting-kit` | `career-art/icons/kit-*` 256×256 |
| Spectators, 9 people in 3 poses | `crowd-1` to `crowd-3` | `career-art/crowd/1` to `9`, 576×272 |

## Order 3: 12 sheets, same prompt and script
| What | Sheet | File, size |
|---|---|---|
| 22 things for the home, 5 sponsor signs | `things-pets`, `things-floor`, `things-wall`, `gifts` | `career-art/things/<id>`, `career-art/brands/<id>` 256×256. Wired in `ThingArt.tsx`; each family appears once it is whole |
| Forehand and backhand, 5 frames each, six players | `motion-<name>` | `career-art/motion/<name>-forehand`, `-backhand`: 1600×400, five frames |
| Sofia from behind, 8 poses | `sofia-body` | `career-art/motion/sofia-rear` 2560×400 |
| Victory, 2 poses, four rivals | `victory` | `career-art/motion/<name>-victory` 640×400 |

The last three rows are raw material: the court does not read them yet. They are checked and wired in code before they reach the game.

## Waves
`make-pack.py` holds the order (`WAVES`), about one quota window of 11 pictures each. 0: done (11 sheets). 1: first minutes, trophies, chests, clubs (11). 2: home things, sponsors,
matchday, spectators (11). 3: homes 5 to 8, story, world faces (12). 4: frames for the players on court (8). Every wave ends with a push to `antigravity/career-art-2`.

## Not in order 1

| What | Where | Need | State |
|---|---|---|---|
| Spectators, 9 people | Court, behind the far glass, about 22×30 px, up to 1.4 times larger | `career-art/crowd/1.webp` to `9.webp`: 576×272, transparent, under 30 KB, three 192×272 frames: watching, clapping, cheering. Style of the players on court (`src/assets/integrated-match`, `mia_leo_full_motion_sheet`, `alex_front_hero`). Front view, body centred, feet or thighs on the bottom edge, head in the top 112 px. No yellow, teal or orange clothes, no text. Same name replaces. Leave free space above the heads: PR 115 puts rubber ducks there. Full brief: `docs/court-spectacle.md` | ordered, order 2 |
| A woman's body for the near side: Sofia | Court. Hair, skin and shirt already follow her portrait; the body is Mateo's | One rear sheet with the same poses as `mateo_full_motion_sheet`, ponytail | ordered, order 3; needs work in code after it arrives |
| Smoother players: forehand and backhand (first) | Court; Alex and Mateo from behind, Mia, Leo, Nora, Sam from the front | 5 to 6 frames each: ready, backswing, contact, follow-through, recovery. The body turns gradually out of the ready stance and back; no two neighbouring frames jump | ordered, order 3; needs work in code after it arrives |
| Smoother players: side step | Same six | 4 frames right and 4 left: feet together, lead foot out, wide, trailing foot in. The body keeps exactly the ready stance, only the legs change (the owner disliked turning on the move) | proposed: not ordered, the legs already move in code and the owner likes the softer steps |
| Smoother players: victory pose | Mia, Leo, Nora, Sam | 2 frames each | ordered, order 3; needs work in code after it arrives |
| Rosa, the old baker (PR 115) | Story | `career-art/faces/rosa.webp` 512×512: silver hair in a bun, cream blouse, warm | ordered, order 2 |
| Maestro, the false former champion (PR 115) | Story | `career-art/faces/maestro.webp` 512×512: white shirt, vain | ordered, order 2 |
| Rosa's small-town bakery (PR 115) | Story | `career-art/scenes/bakery.webp` 720×1280: inside, quiet lower third for text | ordered, order 2 |
| Story keepsakes: racket, ticket | Story, home wall | Order 2 | ordered, order 2 |
| Old photo of the lost pair | Story; drawn in code in `Keepsake.tsx` | Sixth cell of `keepsakes`; the paper, the line and the score stay in code | ordered, order 2 |
| Starting kit: racket, shirt, grip, wristband, shorts, shoes | Athlete, gear at 44 to 69 px | 6 painted items 256×256, same hand as the 28 collection items; today pixel art beside painted items | ordered, order 2 |
| Things for the home, 22, and logos of 5 invented sponsors | Home room at 40 to 60 px, home sheet, Sponsors card; drawn in code in `ThingArt.tsx` | 27 painted pictures 256×256, transparent, standing on the lower edge; same line and light as homes 5 to 8. Ids in `life.ts` | ordered, order 3 |
| *Rules for all court player frames* | | Same person, kit colours and scale as `mia_leo_full_motion_sheet`, `mateo_full_motion_sheet`, `alex_rear_actions`; one foot line; right-handed, right hand closed as on a grip, NO racket drawn; no shadow; plain background; frames do not touch. Until then PR 111 moves the painted legs in code | |
| Share picture | Link preview of the release | `scripts/release-art.py`; its background is the old arena view | after `stage-club-3` |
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
> Order 1 (Antigravity, 34 sheets, 137 pictures) is running: 11 sheets with 51 pictures accepted on 25 Dec 2026, 50 of them in the game. Orders 2 and 3 (19 sheets) are ready:
> story people, bakery, keepsakes, starting kit, spectators, 22 home things, 5 sponsor signs, new stroke and victory frames and Sofia's own body. 42 sheets are left in four waves. The wiring is ready; a picture replaces its placeholder without changes to rules, layout or saves. Definition of done: no row left in
> `ordered`, `next` or `after`.
