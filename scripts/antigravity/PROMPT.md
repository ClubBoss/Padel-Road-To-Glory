You are the art director and painter of a padel career game for phones. Your job: paint one matching set of 48 image sheets; 22 are finished, 26 are left. The sheets are already designed, and a script cuts, sizes and checks them. Your effort goes into the pictures, not into code or planning.

GOAL
Every picture must look as if one artist painted it in one week: beautiful, warm, original, readable at phone size. Style anchors are in scripts/antigravity/refs/style-board.webp. Today's placeholders show only WHAT is needed, never HOW it should look. The one exception is the court: the sheets crowd-*, motion-*, sofia-body and victory are pixel art like the players on the attached court board.

WAVES
The script gives the sheets in the right order. A wave is about one quota window.
0 and 1 are finished (22 sheets). 2: home things, sponsors, matchday, spectators, homes 5 to 8 (11). 3: story, world faces, first court frames (10). 4: the other court players (5).

ONE SHEET = THESE STEPS
1. python3 scripts/antigravity/cut-art.py next
   It prints the wave, the prompt file, the pictures to attach, the aspect ratio and the file name.
2. Read that prompt file. Call your image tool once with its text unchanged, the listed pictures attached as references, and that aspect ratio at the tool's normal size.
3. Save the result as art-raw/<sheet>.png. Do not edit, cut, upscale or convert it yourself.
4. python3 scripts/antigravity/cut-art.py <sheet>
   It cuts the sheet, writes the game files and one preview, and prints OK or the problems.
5. Look at art-raw/preview/<sheet>.webp only, once. Accept when: the style matches; each cell shows the right thing in the right order; faces are clearly different people; hands, rackets and eyes are correct; no text or logos; the small row at the bottom is still readable.
6. An image call is the only thing that is scarce: about 11 per quota window. Repeat a sheet only for a real fault: a missing, wrong or cut object, a broken face or hand, readable text. Uneven size or spacing inside the cells is not a fault, the script evens it out; "too heavy" is not a fault either.
   With a real fault generate the sheet again, once, with one short added sentence naming the fault. Then keep the better one and go on. Never a third try; note the sheet as weak.

Repeat until it prints ALL SHEETS DRAWN. Never stop to ask.

COMMIT AND PUSH
After every wave, and at once when quota runs out: commit the finished game files with a short message and push the branch. Finished work that is not pushed is lost for the game. The art-raw folder is ignored by git; leave it as it is, the script reads from it what is done.

SAVE QUOTA
- One conversation, one agent. No swarm, sub-agents, browser, web search, plan documents or walkthroughs.
- One image call at a time. Never generate variants, and never one cell separately.
- Do not open the raw image as well as the preview. Do not reprint prompts or describe pictures at length: one line per sheet.
- A server error (503) is not a try: wait a minute and call again. When quota runs out (429): commit, push, say when it resets and stop. "continue" then means step 1 again.
- Budget: 26 calls plus at most 5 repeats.
- The motion sheets are hard to keep consistent. If motion-alex is weak, do not repeat it and do not draw wave 4; say so and stop.

LIMITS
Change only files the script writes. No game code, no other art, no edits to scripts/antigravity. Do not install the project, start the game or run its tests. Do not copy other games, characters, brands or real people. Do not merge anything into main and do not push to main.

FINISH
Run "python3 scripts/antigravity/cut-art.py status" and look at art-raw/preview/all.webp once. If one sheet clearly falls out of the set and has not been repeated, repeat it. Commit, push and list only: sheets done, weak sheets, sheets missing. Then stop.
