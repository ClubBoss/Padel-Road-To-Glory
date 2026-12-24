# Asset brief: hand-painted plates for homes 5–8

The current plates are project-authored renders (`scripts/home-interiors/render.mjs`) with a paint pass. They match homes 1–4
in projection, scale, anchors and palette, but not in brush detail. They stay until painted plates pass review.

| File in `public/assets/career-homes/` | Room | Must contain | Light |
| --- | --- | --- | --- |
| `coach-house.webp` | Coach house | leather sofa, tactics board, table-tennis table, racket rail, kilim, coffee table | green lamp light, late afternoon window |
| `training-villa.webp` | Training villa | plunge pool, massage bench, treadmill, jersey frame, sea window | noon, cool bounce from the pool |
| `academy-wing.webp` | Academy wing | mini court, lockers, bench row, analysis screens, view of courts | cool evening, court lights |
| `champions-estate.webp` | Champions estate | fireplace, green sofa, bookshelf, chequered marble, trophy wall, racket on plinth | warm fire, dark wood |

- Size and format: 900×900 WebP, at most 145 KB; 256×256 copy in `src/assets/mobile-art/room-4..7.webp`, at most 14 KB.
- Projection: same isometric corner, floor diamond and wall height as `room-0..3`. No people, trophies, text or logos.
- Leave free the anchors in `HomeRoom.tsx` (`SPOTS`, `THINGS`): athlete's feet, trophy ledge, gear, trainer and camera places.
- Style reference: homes 1–4 (hand-placed wood grain, soft contact shadows, one warm and one cool light source, 2–3 px outlines).
- Route: needs an owner-approved illustrator or image generator; none was available in this wave.
