# Career Reputation TEST: handoff

Base `54f9d3f4`. Isolated profile on Service Rules V3 or V4 + Collection B + visual pilot. Every other profile keeps its save,
economy and rooms. **Historical donor:** not merged into main, not deployed. Its content is now available in the local unified TEST below.

## Integrated local Premium TEST (one athlete, one save)
The historical controls below remain available. For the unified, fresh career, use the built and sealed local Premium integration instead:

`node scripts/local-candidate-seal.mjs launch <path-to-this-build-seal.json> --unified-premium-test-v1 --lang=ru`

This one option includes Career Reputation, Sporting Choice V6, Racket Roles, Rarity Overlap, Regional rotation, fixed National/World draws and authored kit visuals. Default loopback port: 6302. The fresh save uses envelope v3 and its own DB suffix `_unified_premium_test_v1`; existing personal and individual TEST saves are not migrated. Changing competition entrants still requires legitimate qualification. Ordinary release and historical controls stay unchanged. Integration rollback: `50e1d465ab2995e377a9c04ef2a19439f821d20d`.

## Run the historical reputation-only donor
`bun run build`, then
`node scripts/local-career-profile.mjs --profile=full --stamina-career --career-mastery --preview --html-sha256=<sha256 of dist/index.html> --unified-premium-collection-b-test --visual-pilot-v1 --service-rules-career-v3 --career-reputation-v1 --lang=ru`
Add `--regional-rotation-test-v1` and replace V3 with `--manual-glass-career-v1` to play it with the newest Regional
rotation and Manual Glass Counter TESTs (merged from `8797b226`). Each combination has its own save.
Port 6166. Flag `careerReputation1=1`; DB suffix `_career_reputation_test_v1`. Rollback: omit the flag.

## What it adds (`src/experimental/careerReputation`)
- **Deeds and history.** Persisted facts (rivals, partners, defences, Arena, tours, collection, homes, clips, club projects)
  are logged once with their set number in `inc.career.log`. The log is the only source of renown.
- **Seven ranks, seven permanent choices of two habits.** Off-court effects only: drill credit, bank hours, clip fans,
  match fans, audience income.
- **Homes 5–8**: own rooms (`scripts/home-interiors/render.mjs`, derived from the project's Loft plate) and own benefits,
  kept after moving: +3 effort per short drill; bank +4 h; clips +25%; audience +10%.
- **Collection**: every two owned items add 1% match fans, each complete series 4%. The goal names the missing item, case,
  PP price, balance and published chance. Case odds are untouched.
- **Cash**: seven one-time club projects, $1.5k to $300k.
- **One next goal** in the existing Home card and Result. No new screen.

No change to the match engine, opponents, caps, PP, SP, prices or case odds. No new drop protection was built: it stays a separate TEST.

## Evidence
`scripts/collection-mastery/career-gap.mts`: 2 seeds x 2 visit habits, 1000 sets, baseline / train / profile picks, with one
clip per visit. This is a scripted policy, not a player.
- Sets 75–297: 31–34 deeds, longest gap 22–35 sets. Sets 298–1000: 23–25 deeds, longest gap 96–179 sets.
- Ranks near sets 70–80, 100–150, 150–200, 200–250, 300–350, 400–500, 600–750.
- Three of four scenarios earn the same wins, items and PP as baseline at sets 100/300/600/1000. In returning seed 1, projects
  delay trainers: 65 instead of 66 total axis points at set 150, both at the cap by 300; later results differ.
- Trade-off: buying every project costs the active habit about one home (5 instead of 6 at set 300). Fans are about 25–35% higher at 1000.
- The returning habit still holds about $470–535k at set 1000 (baseline about $580k): late Cash is reduced, not solved.

## Live and Regional rotation (`scripts/collection-mastery/live-rotation.mts`)
Earned Quick careers continued with full signed Live sets through the real authority; reload after every write, one
interrupted match per set, duplicate settlement refused. Scripted player, not a human.
- Two careers x 5 Regional editions: the draw advanced one veteran every edition, wrapped after the sixth pair, and did not
  change after a withdrawal. 34 sets, all settled once.
- Manual Glass Counter exists only in ordinary Live. Ranked events keep their protected kernel, so it does nothing in a cup.
- Same 28 ordinary setups: Auto V4 24 wins, the scripted gesture 25 under V3 and 25 under V4 (285 counters under V4).
  No visible power shift in this sample; it is too small to rule out a modest one.
- Ranked cup titles are deeds (Open, Regional, National, World; 1st, 3rd and a late step each, 2–4 renown), read only from
  the saved cup book and logged in the set that won the cup. The same 17 Live sets now add five deeds instead of two.
  A cup is named as a goal only while the player may enter it, and opens the existing cups screen. A title won in this TEST
  before this change is logged with the next saved action, so its set number is later than the real one.
  National and World titles are covered by unit tests only; no scripted career has reached them yet.
- Quick-only careers cannot earn these deeds, so the pacing above is unchanged for them; cup players rank up sooner.

## Court hall
The painted hall stays visible in every venue, continues to both screen edges, and the portrait court is up to 20% taller
(no gain at 320x568, where there is no spare height). Presentation only. Default in this TEST; `courtHall1=0` restores the
previous view. Municipal keeps the brick hall;
Clay, Coast and Arena have their own plates in `src/assets/integrated-match/court-halls/`, authored by
`scripts/court-halls/render.py` around the original turf, lines, net, near glass and side fences, so the projection is unchanged.
Only the hosting club's plate is loaded (about 190-245 KB); if it fails or is late, the brick hall is shown.
At 320x568 the HUD hides the upper motifs (lighthouse, sun, clock, scoreboard). Not checked on real devices.

## Open
- In the browser one Regional semifinal (EN 320) and one ordinary Live set (RU 390) were played to the end with scripted touch input. Screen readers and real devices were not checked.
- Human gates: is a habit choice interesting, are projects worth a slower home, do rooms read as progress.
- Two existing authority tests exceed their 5 s limit on this container, on the base commit too; they pass with a longer one.
