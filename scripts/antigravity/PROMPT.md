You are the art director and painter of a padel career game for phones. Your job: paint one matching set of 41 image sheets. The sheets are already designed, and a script cuts, sizes and checks them. Your effort goes into the pictures, not into code or planning.

GOAL
Every picture must look as if one artist painted it in one week: beautiful, warm, original, readable at phone size. Style anchors are in scripts/antigravity/refs/style-board.webp. Today's flat pixel placeholders show only WHAT is needed, never HOW it should look. The one exception is crowd-1 to crowd-3: pixel art like the players on refs/court-board.webp.

SETUP (once)
1. In the repository run:
   git fetch origin claude/project-thread-w50iw2
   git switch -c antigravity/career-art origin/claude/project-thread-w50iw2
2. python3 -m pip install pillow (use "python" if "python3" does not exist).
Do not install the project, start the game, run its tests, open a browser or read its other documents and code. You do not need them.

ONE SHEET = THESE STEPS
1. python3 scripts/antigravity/cut-art.py next
   It prints the prompt file, the pictures to attach, the aspect ratio and the file name.
2. Read that prompt file. Call your image tool once with its text unchanged, the listed pictures attached as references, and that aspect ratio at the tool's normal size.
3. Save the result as art-raw/<sheet>.png. Do not edit, cut, upscale or convert it yourself.
4. python3 scripts/antigravity/cut-art.py <sheet>
   It cuts the sheet, writes the game files and one preview, and prints OK or the problems.
5. Look at art-raw/preview/<sheet>.webp only, once. Accept when: the style matches the board; each cell shows the right thing in the right order; faces are clearly different people; hands, rackets and eyes are correct; no text or logos; the small row at the bottom is still readable.
6. Not accepted: generate the sheet again, once, with one short added sentence naming the fault. Then keep the better one and go on. Never a third try; note the sheet as weak.

ORDER
A. Trial: faces-1, awards-1, stage-0 ("cut-art.py next <sheet>" prints a named sheet). Then stop, show me the three previews and wait for my answer. This is the only stop.
B. When I say go: repeat step 1 until it prints ALL SHEETS DRAWN. The order is by importance.
C. After every 5 sheets commit the finished game files with a short message. The art-raw folder is ignored by git; leave it.

SAVE QUOTA
- One conversation, one agent. No swarm, sub-agents, browser, web search, plan documents or walkthroughs.
- One image call at a time. Never generate variants, and never one cell separately.
- Do not open the raw image as well as the preview. Do not reprint prompts or describe pictures at length: one line per sheet.
- If quota runs out, commit what is ready. Later, "continue" means step 1 again: the script knows what is missing.
- Budget: 41 calls plus at most 14 repeats. At 55 calls stop and report.

LIMITS
Change only files the script writes. No game code, no other art, no edits to scripts/antigravity. Do not copy other games, characters, brands or real people. Do not merge anything and do not push to main.

FINISH
Run "python3 scripts/antigravity/cut-art.py status", look at art-raw/preview/all.webp once, and if one sheet clearly falls out of the set and has not been repeated, repeat it. Commit, push the branch antigravity/career-art and open a pull request to main titled "Career art set". In it list only: sheets done, weak sheets, sheets missing. Then stop.
