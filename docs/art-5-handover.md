# Handover: art order 5 (Living Home), 26 Dec 2026

Written for whoever continues. Order and names: `docs/visual-replacement-register.md`, "Order 5". Art branch: `antigravity/career-art-5` (its files only, never merge the branch as a whole and never take its scripts).

## State
- Done: painted equipment and mats (`Equipment` in `src/experimental/livingHome/LivingHome.tsx`), three World League prizes, the bag.
- Rooms with a narrow bed: `public/assets/career-homes/single-2.webp` to `single-4.webp` on the art branch, accepted. They replace the plates of homes 2 to 4 together with their thumbnails, `REST_SPOTS`, the points in `scripts/bed-covers.py` (then run it) and a look at the buttons, ledge and mat in `HomeRoom.tsx`. Check on GitHub first: a separate pull request for this was in work.
- Push-ups: `public/assets/career-art/home/pushups.webp` on the art branch, accepted. The man is ours and the motion holds together; only the hair at the right edge is cut.
- Skipping rope: `public/assets/career-art/home/rope.webp` on the art branch, from commit `248c8abf`, accepted: one man, same arms, nothing cut. The rope itself is drawn in code.
- Still to be drawn: `footwork`, `wall`, `throws`, `overheads`. Antigravity's image quota ran out and returns about 1 January 2027, 07:05 UTC. Then the owner writes "continue" in the same Antigravity chat; the script goes on with `home-footwork`. Wire push-ups and rope without waiting for them.

## Take the exercise frames
1. `git fetch origin antigravity/career-art-5`, then `git checkout origin/antigravity/career-art-5 -- public/assets/career-art/home`. They arrive already cut: 1280x320, four frames of 320x320, feet on the lower edge. No cutting is needed. The raw sheets are only on the owner's Mac in `art-raw/`; there `python3 scripts/antigravity/cut-art.py <sheet>` cuts one again.
2. Look at each strip at double size. Accept when all four frames are the same man in the same clothes, looking the same way; the racket has round holes, no strings, and stays in one hand; in `throws` the ball is only in frames 1 and 2. Hair or a hand cut at the edge can be repaired.
3. Repair of the push-ups: the cut stops the hair at x = 319 in every frame. The missing tuft of frame 3 lies in the first 13 columns of frame 4 (rows 172 to 200): move it back, widen all frames, and give that hair edge to frames 1, 2 and 4.

## Put them into the game
1. Masks like `scripts/hero-look-masks.py` for hair, skin, shirt, shorts and shoes of each frame. Recolour with `paintLook` (`heroLook/heroLook.ts`), `JERSEY_RGB` and `applyWornPixels` (`integratedMatch/wornEquipment.ts`). `applyJerseyPixels` finds the shirt by height and does not fit push-ups. Without this the athlete would change his face colour or shirt when training starts.
2. In `HomeRoom.tsx` show the strip instead of the standing hero while `living.pose` is an exercise whose picture exists. `ladder` uses the frames of `footwork`. A standing man fills about 290 of 320 rows, so the frame is about 1.1 times as high as `spot.tall`.
3. Play four frames with CSS steps and remove `lh-push`, `lh-step`, `lh-swing` and `lh-hop` for that exercise in `living.css`. Push-ups run 1 2 3 4 3 2. With reduced motion show frame 1.
4. Draw in code: the skipping rope between the two handles, the ball of `wall` and `overheads`, the thrown medicine ball.
5. Run `python3 scripts/antigravity/cut-art.py list`, `npx vitest run src/experimental/careerWorld src/experimental/livingHome`, typecheck and lint, and look at all homes at 390 px (`/?career=living`, phone check in `docs/living-home.md`).

Until an exercise is wired the standing athlete keeps moving in code, so nothing is broken meanwhile.
