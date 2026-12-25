# Register of art to replace

One list of every picture in Career World that is temporary, and where its replacement comes from. Asked for by the owner on 25 Dec 2026.
Kept by the art lead (branch `claude/project-thread-w50iw2`). Other threads send new rows here instead of starting a second list.

**States.** `ordered`: in the first Antigravity order. `next`: temporary, goes into the next order. `proposed`: an improvement the owner has not decided on. `after`: rebuilt by a script once other art lands.
`done`: painted file is in the game. `keep`: finished, not to be replaced.

**Styles.** Screens are painted (reference `scripts/antigravity/refs/style-board.webp`). The court is pixel art in the style of the players on court.
A replacement never changes size, name, layout or rules.

## Order 1: 34 sheets, 137 pictures
Exact names, sizes, weights and descriptions: `scripts/antigravity/set.json`. Prompt: `scripts/antigravity/PROMPT.md`. Files go to `public/assets/`.

| What | Where the player sees it | Pictures | File, size | State |
|---|---|---|---|---|
| Rivals | Matchday, result, mentors, story | 28 | `career-art/faces/<name>` 512×512 | ordered; Nora, Sam, Inez, Dani reviewed and accepted |
| Partners Mateo, Sofia, Lucas | Partner tab, matchday, ranking | 3 | `career-art/faces/<name>` 512×512 | ordered |
| Girl with a borrowed racket | Story | 1 | `career-art/faces/girl` 512×512 | ordered |
| World table faces | World ranking (letters today) | 40 | `career-art/world/<name>` 256×256 | ordered |
| Achievement emblems | Achievements | 15 | `career-art/awards/<id>` 256×256 | ordered |
| Club trophies, tour cups | Goals, cabinet, result, home ledge | 4 + 4 | `career-art/icons/trophy-club-*`, `cup-*` 256×256 | ordered |
| Arena medals | Goals, cabinet, journal | 3 | `career-art/icons/medal-*` 256×256 | ordered |
| Club emblems | Career road, matchday, result | 4 | `career-art/icons/emblem-club-*` 256×256 | ordered |
| Chests, closed and open | Cases | 8 | `career-art/icons/chest-*` 256×256 | ordered |
| Bag, camera, weights | Home room | 3 | `career-art/icons/home-*` 256×256 | ordered |
| Club views | Career, home, gear and training backdrop | 4 | `career-art/stages/stage-club-*` 960×480 | ordered |
| Funded projects | On top of the club views | 7 | `career-art/projects/project-*` 960×480, transparent | ordered |
| Matchday backdrops | Matchday, road, journal | 4 | `career-art/matchday/<club>` 720×1280 | ordered |
| Homes 5 to 8 | Home | 4, plus 4 thumbnails made by the script | `career-homes/<name>` 900×900 | ordered |
| Story chapters 8 to 12 | Story | 5 | `career-art/scenes/chapter-*` 720×1280 | ordered |

## Not in order 1

| What | Where | Need | State |
|---|---|---|---|
| Spectators, 9 people | Court, behind the far glass, about 22×30 px, up to 1.4 times larger | `career-art/crowd/1.webp` to `9.webp`: 576×272, transparent, under 30 KB, three 192×272 frames: watching, clapping, cheering. Style of the players on court (`src/assets/integrated-match`, `mia_leo_full_motion_sheet`, `alex_front_hero`). Front view, body centred, feet or thighs on the bottom edge, head in the top 112 px. No yellow, teal or orange clothes, no text. Same name replaces. Full brief: `docs/court-spectacle.md` | next |
| Side step of the players | Court; PR 111 moves the legs of the ready stance in code until then | 4 to 6 frames per player, facing the play, left and right drawn separately, same scale and foot line as the ready pose, racket hand empty | proposed, with code; owner has not decided |
| Forehand and backhand in-between frames | Court; rivals reuse one pose twice | More frames per stroke, same sheet rules | proposed, with code; owner has not decided |
| Victory pose of the rivals | Court, after a point; the camera now shows it closer | A stroke frame stands in (`approximate` in `spriteAtlas.ts`). Needs a drawn pose and code | next, with code |
| Starting kit: racket, shirt, grip, wristband, shorts, shoes | Athlete, gear at 44 to 69 px | 6 painted items 256×256, same hand as the 28 collection items; today pixel art beside painted items | next |
| Share picture | Link preview of the release | `scripts/release-art.py`; its background is the old arena view | after `stage-club-3` |
| Alex in the shirts of four series | Home and Athlete | Recoloured by `scripts/career-art-gear.py`; good enough, own drawings optional | keep |
| 28 collection items | Gear, cases, collection | Painted | keep |
| Alex, Mia, Leo; homes 1 to 4; gym; pro shop; reward frames; game icon | Many | Painted | keep |
| Players and court | Match | Pixel art by design | keep |

## How a painted picture enters the game
1. Files with an unchanged name (rivals, homes, awards, story) work at once.
2. For the rest run `python3 scripts/antigravity/cut-art.py list`. It writes `src/experimental/careerWorld/painted.json`, whole families only, so one screen never
   mixes two styles. `paintedArt.ts` then swaps them in Career World; other profiles keep the older art.
3. Run `npx vitest run src/experimental/careerWorld/paintedArt.test.ts`, look at the screens at 390 px, then set `done` here.
4. New temporary art gets a row here in the same change that adds it.

## Entry for the Atlas (for the Strategic Manager)
> **Visual replacement register.** All temporary art of Career World is listed in `docs/visual-replacement-register.md`, one list for all threads.
> Order 1 (Antigravity, 34 sheets, 137 pictures) is running: 4 rival faces accepted on 25 Dec 2026. Next order: 9 court spectators and a rivals' victory pose in
> the players' pixel style, and the 6 starting kit items. The wiring is ready; a picture replaces its placeholder without changes to rules, layout or saves. Definition of done: no row left in
> `ordered`, `next` or `after`.
