# Living court

The court implementation on `codex/court-life` is `48bdad773fbcd838ff4fabdae882a586dd0b84fe`, based on `origin/main` at `c6109c406104c106e4d7c870f8528fdb75ceac0d`.

## What players see and hear

- Spectators follow the ball with independent motion, lean forward at different moments and settle back in their seats. The celebration camera keeps the stands at least as low as their usual position. Fan pennants stay on the rail while the crowd cheers, and the tactics prompt fits above the stands.
- The winning near pair turns inward with rackets raised. Rivals use their existing painted victory poses, and the losing pair settles lower into its stance.
- Smash keeps its heavy impact and existing short airborne follow-through. A bandeja leaves a shallow slice at contact, a lob keeps its rising arc, and a return off the glass gets a teal double ring at contact. All marks follow actual strikes.
- The umpire calls scores in serving order with matching text, plus first and double faults. The partner cues come from the current legal return assignment, with glass tied to a real near-side rebound. There is at least a 22-second gap between partner calls and at most one per point. Speech uses the device voice and the court sound switch. Captions also work with the sound off.
- The aim dial is clipped around the player’s tag. A little more of the portrait floor goes to the court and the remaining strip shows the opposing pair’s scouted style and matching shots as they happen. Court names use first names.
- Best-rally replay shows progress and the finishing stroke. An unanswered winning shot and the last shot before an error get different labels. Replay selection still uses the existing merit rule.

## Review 2 recheck

Fresh main already had the stronger ball outline at the net, contact sparks, venue ambience, one Pause and Settings entry, live best-rally playback, body and head tracking for spectators, tinted shot trails, a small smash lift after impact, and authored rival victory poses. The existing on-court Mateo tag already used his first name. Those features did not need replacement. The ready-screen tactics button also already sat above the stands on the tested later-club baseline. The new framing protects the crowd as the camera moves between points, and the shorter prompt takes less room. Rally law 1 was already in main. This wave left error cadence and sporting logic outside its scope.

## Before and after frames

| Viewport | Held aim | Between points | Best-rally replay | Tactics between points |
| --- | --- | --- | --- | --- |
| 320×568 | [Before](court-life-evidence/verified-before/320x568-aim.png) · [After](court-life-evidence/verified-after/320x568-aim.png) | [Before](court-life-evidence/verified-before/320x568-between-points.png) · [After](court-life-evidence/verified-after/320x568-between-points.png) | [Before](court-life-evidence/verified-before/320x568-replay.png) · [After](court-life-evidence/verified-after/320x568-replay.png) | [Before](court-life-evidence/verified-before/320x568-tactics-between.png) · [After](court-life-evidence/verified-after/320x568-tactics-between.png) |
| 390×664 | [Before](court-life-evidence/verified-before/390x664-aim.png) · [After](court-life-evidence/verified-after/390x664-aim.png) | [Before](court-life-evidence/verified-before/390x664-between-points.png) · [After](court-life-evidence/verified-after/390x664-between-points.png) | [Before](court-life-evidence/verified-before/390x664-replay.png) · [After](court-life-evidence/verified-after/390x664-replay.png) | [Before](court-life-evidence/verified-before/390x664-tactics-between.png) · [After](court-life-evidence/verified-after/390x664-tactics-between.png) |

The same near-pair point win at 390×664 shows Mateo’s turn and the camera change. [Before](court-life-evidence/verified-before/390x664-pair-wins.png) · [After](court-life-evidence/verified-after/390x664-pair-wins.png)

## Painted frames still needed

Requested art sizes are per transparent frame. Keep foot and fist anchors, leave the racket separate and keep body scale consistent with the player’s existing frames.

| Move | Size | Poses | Players |
| --- | --- | --- | --- |
| Jump smash | 192×240 | Crouch and load, push off, airborne overhead contact with full extension, one-foot landing, ready | Alex, Mateo, Sofia, Mia, Leo, Nora and Sam. Add Lina, Hugo, Rafa and Bea for the dedicated regional banks. |
| Bandeja | 160×200 | Side-on setup with high elbow, high sideways contact, flat cross-body finish | Same court bodies. |
| Lob | 160×200 | Lower the racket, show an open face at contact, lift and finish forward | Same court bodies. |
| Back-glass recovery | 160×200 | Turn toward the rear glass, track the rebound over the shoulder, plant, low contact and return to ready. Paint forehand and backhand contact separately. | Same court bodies. |
| Pair celebration | 160×200 | An inward three-quarter turn and short raised-racket acknowledgement with each player’s face visible | Alex, Mateo and Sofia. Regional rival reaction variants for Lina, Hugo, Rafa and Bea. |

## Verification and limits

- Full suite ran once on the committed source. 3,648 passed, 58 skipped and one TODO. Targeted court, replay, scouting and audio checks, typecheck, static lint and release build passed. The build emits Vite’s chunk-size advisory. [Full log](court-life-evidence/full-suite.txt) · [Release build log](court-life-evidence/exact-build.txt)
- Chromium touch emulation ran at both requested sizes with no page errors. Each before/after opening set finished 2–3 with the same setup and outcome digests. The last four recorded attempts were identical. The opening attempt’s manually dispatched touch had different recorded input timing in the two builds. The later-club tactics frames show Marcos and Elena at 0–15, with a disposable career produced by the repository’s real recorder and settlement path. [320 px witness](court-life-evidence/verified-after/320.json) · [390 px witness](court-life-evidence/verified-after/390.json)
- Chromium emitted score and “Mine!” speech through an installed English voice. The actual Court sound switch kept speech silent while the score caption still appeared. Fault wording is covered by tests. Physical phone sound and a naturally occurring “Glass!” call were not verified. [Muted court witness](court-life-evidence/mute/390.json)
- No new painted bodies or poses were added. The existing smash lift is after contact. A takeoff, airborne contact and landing still need the frames above. There were no changes to match rules, outcome timing, odds, save or replay data, or economy. No merge into main or deployment. The session did not expose a selector for GPT‑6.2 Sol or High reasoning.
