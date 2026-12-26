# Court spectacle (Career World)

What makes a point worth watching. Drawing, sound and pacing only: `src/experimental/careerWorld/courtSpectacle.ts` reads recorded
events. Ticks, input, results, records and saves do not depend on it, and other profiles never create it.

| Moment | What happens |
|---|---|
| Any time | Spectators stand behind the far glass: 10 in the municipal hall, 17, 22 and 27 in the next clubs. Their heads follow the ball |
| Hit over 24 m/s | Wide trail, sparks, a short knock of the picture |
| Hit over 27 m/s | Also its real speed in km/h and an 85 ms pause (the same ticks, later) |
| Any movement between strokes | A foot stays on its spot until the body leaves it, then takes one step. Small adjustments shift the weight only (`courtGait.ts`) |
| Before a stroke | Our pair turns side-on about 0.35 s before contact, looks ahead along the flight (`courtWindup.ts`). Before, the whole turn took 0.05 s |
| Stroke | Three calm poses (turned, contact, turned back) instead of five in 0.3 s; the racket travels between them (`poseBlend.ts`). Contact: see the next row |
| Ball on the racket | At contact the ball is on the drawn racket face in all 204 measured strokes (47% before) and the wrist never bends more than 0.75 rad from the line of the arm. From the flight of the ball the renderer knows about 0.4 s ahead which painted stroke, as drawn or mirrored, reaches it (`chooseMeeting` in `strokePoses.ts`) and walks the drawn body there, up to 1 m; the feet take real steps. Knees bend for a low ball. Only the drawing changes: ticks and results do not |
| Stroke arc | While the player holds the aim, the outer arc in front of them spans the reach and a second one grows from the feet; they meet at a full charge (`strokeArc.ts`, rule: `charge-law-1.md`). Tried and dropped: one arc filling from left to right, where the maximum is less clear. It replaces the floor brackets and the bar under the name |
| Bounce, glass, hard stop | Turf sand, a ring on the glass, sand under the shoes |
| Before a point that decides | The camera leans in to the server and is back when the ball is served |
| End of a point | The camera goes to the pair that won, winners jump, spectators clap: polite, warm or big (`crowdReaction`) |
| Game or match won | Confetti. The match card waits 0.7 s and stands below the winners in portrait |

- Pace above 1x and reduced motion: no camera, jump, pause, sparks or confetti.
- Applause is synthesized in `src/adapters/audio/crowdSound.ts`, on the court's own volume and mute, with one voice of its own.
- Cost: one frame of a rally 6.3 to 6.6 ms, of a match celebration 6.5 to 7.8 ms (Chromium, software drawing, 390 x 760 at 1.5).
- Tried and changed: coarse spectators (did not match the players' drawing); the match card over the winners.
- Steps: before, 85% of the ground between strokes was covered in the ready stance with feet that barely moved, and the painted run
  poses, all facing right with the same leg in front, ran backwards to the left. Now the legs of the ready stance are moved in code
  (`steppingSprite.ts`), so any body or kit steps in any direction. During a stroke the feet still follow the painted pose.
- Tried and changed: steps driven by distance alone (4.3 a second for every player, without a pause: it flickered). Now 3.0 a second,
  0.7 when almost still. A sprint allows some sliding instead of a flutter: about 9% of all ground.
- Tried and removed: turning the body towards the travel by mirroring the stance. In a flat drawing it looked as if space broke.
  The body turns only in a stroke.
- Better than this needs art: gradual stroke frames for all six players, and a side step of 4 to 6 frames for each player, facing the play, in both directions.
- Not proven here: how applause sounds on a phone speaker, and whether people find a match more exciting.

## A new title

A win that brings a title the cabinet does not have yet (a club, an Arena medal, the first ranked cup of a tier) is celebrated on court in
full, at any pace of the match: the trophy comes down over the pair, gold paper falls for six seconds, the whole hall roars, the melody is
its own (`title_win`) and the card says "Title won". Repeats and title defences keep the ordinary applause, so the moment stays rare.
`titleStake.ts` knows before the set which title is at stake; the career brings what is owned (`bringTitles`), the court reads it. Picture
and sound only: the title is still settled from the saved record. With reduced motion the trophy simply stands there.

## Spectator pictures (placeholders, to be painted)
Today's nine spectators are drawn by `scripts/career-art-crowd.py`. New art replaces the files, no code changes.

- Files: `public/assets/career-art/crowd/1.webp` ... `9.webp`, one person each. WebP, transparent, 576 x 272, under 30 KB.
- Three poses side by side, 192 x 272 each, same person and scale: **watching** (arms down), **clapping** (hands at the chest), **cheering**
  (both arms up, mouth open). Facing the viewer, feet or thighs on the bottom edge, body centred in its third, nothing crossing into the next.
- The head stays inside the top 40% (128 px of 272), with the top of the head about 40 px down in the first two poses: the court moves that part to follow the ball.
- Style of the players on court: painted pixel art with a dark outline, light from the upper left. Must read at 22 x 30 px.
- Nine different people (age, build, hair, skin). Muted clothes: no yellow (ball), no teal or orange (the two pairs). No text or logos.

## Second owner's round (25 Dec 2026)
- **Net**: after a net fault the ball sinks into the net and drops on the hitter's side (`stopAtNet`, only the picture after the point).
- **Steps** have no sound in Career World.
- **Racket in the fist** (`integratedMatch/grips.ts`): the fist of every painted pose was measured, so the racket no longer stands on a forearm or
  beside the head; a hanging arm lets it hang. The painted fist is drawn over the handle. A pose is known by its frame size, so repainted
  frames keep the anchors of their own sheet and need a new line here.
- **Backswing**: the hero turns and the fist rises with the charge, before the face up to one half, then above the shoulder.
- **Arc**: thin and see-through, brighter with the charge, one flash when full. It and the arm take one number from `CourtWindup`. Before, the arc
  was hidden for up to two seconds whenever a line of text was shown and at any pace but 1x.
- **Energy** is a thin scale in the name plate under each player; the four scales at the top are left to screen readers.
- **Kept aim**: `docs/kept-aim.md`.

## Sofia's body and the rivals' winning poses (26 Dec 2026)
- `integratedMatch/motionArt.ts`, pictures in `public/assets/career-art/motion/`, made by `python3 scripts/career-art-motion.py FOLDER` from the
  delivered strips. A new strip needs its row of numbers there (box, feet, fist, racket angle), not in `grips.ts`.
- **Sofia** plays in her own painted body instead of Mateo's recoloured one. A stroke on her other side is the mirrored frame.
- **Rivals**: a clenched fist after a point they win, both arms up after a game. Colours still come from the portrait.
- Compared on 56 recorded points: 128 of 128 of the partner's strokes on the racket before and after, mean step to the ball .54 and .53 m.
- The match never waits for these pictures: until they load, or without them, the older look stays.

## Depth of the ball (26 Dec 2026)
A player said that the depth of a shot was hard to read: the ball was drawn with the same radius (4.6 px) on the whole court, because its
smallest size was larger than any size the perspective gave it. In Career World (`frame.ballDepth`, `integratedMatch/ballDepth.ts`):
- the ball is about 2.9 px at the far glass, 3.9 at the net and 5.5 near the player, and a little larger when it is high;
- its shadow has the size of that part of the court, dark under a low ball, wide and pale under a high one;
- the trail is as wide as the ball was there, so it narrows into the distance;
- a bounce leaves a flat ring and a spot for .75 s; with reduced motion the ring does not open.

Drawing only: flight, contact and landing points are the same.

## Every hit has a weight (26 Dec 2026)
Before, only hits above 24 m/s looked different, a smash looked like a fast drive, glass and floor sounded the same under a lob and a smash,
and the net did not move. `careerWorld/hitWeight.ts` reads the recorded speed and gives one of four steps to the eye and the ear:
- **soft, plain, strong, smash** (below 14, to 24, above 24, an overhead above 27 m/s): width of the trail, a ring at the racket, the knock of the
  picture. A smash alone has a white core with a wide ring, a longer breath (115 ms), a second ring where it lands and its own sound.
- **Glass, wire and floor** answer the speed the ball has left. **The net** gives way where the ball ran into it and swings back.
- **Sound**: in Career World the step from a touch to a full hit is wider, and no two strokes in a row have the same pitch.
- **Long rally**: the hall murmurs from the 12th stroke, louder at the 18th and 24th, and a spectator takes a picture now and then. A point won
  after 24 strokes gets the big applause and the closer camera.
- Reduced motion and faster pace keep the sound and drop the rings, the knock, the swing and the flashes. Other routes are unchanged.
