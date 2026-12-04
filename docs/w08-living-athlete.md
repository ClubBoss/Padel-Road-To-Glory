# W08 Living Athlete

## Design and interaction

W08 starts from W07 commit 36386336ea5f739642bb22b316b054bccff603ce. Its visual baseline is the W07 browser artifact from run 47409030410. The attic, neighborhood and club court from that revision remain the foundation.

- [Punch Club 2](https://store.steampowered.com/app/1161590/Punch_Club_2_Fast_Forward/) informs the warm, textured locations and readable silhouettes. Give each part of the day a place and an action. Original assets are drawn for the Baku setting.
- [Tennis Club Story](https://kairosoft.net/game/appli/tennis.html) informs the emphasis on watching the athlete train and compete. A work shift, a technical drill and a recovery session have separate locations or poses.
- [Pocket Love](https://hyperbeard.zendesk.com/hc/en-us/articles/38786641545751-Gameplay) informs interaction through visible objects and local controls. The bed, desk and bag have labeled keyboard-operable touch targets. Room hotspots still go through the existing interaction sheets.

An explicitly started away activity opens its scene with its timer, camera switch, progress, Stop and scheduling controls. The switch still allows viewing the empty apartment, and the player can immediately choose another tab. Time and rewards remain the responsibility of the activity engine. Suggestions retain their alternatives and detail. The coach message and career journal can be opened in place, and the equipment shop shows the equipped and candidate rackets side by side when expanded. Upgrade effects use existing signed deltas.

On court, the recorded source zone and shot choose the visible wind-up and contact pose. Receiving players step toward the ball; loft and pace use shot-specific visual curves. A point result uses its recorded winning pair for the reaction. The existing speed and skip controls remain available. Reduced Motion keeps static poses and the trace endpoint. Racket, glass and point feedback use the existing mute setting and synthesizer, with cues skipped at 4x and when the document is hidden. Visual motion, sound and layout have no write path to results.

Levels 4 and 8 already qualify the athlete for visual kit stages. These stages now carry the same hero face and distinct kit through the HUD, locker, home and court. Replays use the current hero kit and the recorded partner name. Appearance history remains out of the save format.

## Asset provenance

- Athlete atlas and roster portraits were authored for this project in `scripts/build-living-athlete-art.py`. The export uses integer pixel primitives, 48x52 transparent frames, 19 pose columns, nine identity/kit rows, and a shared feet anchor. Portraits are exported at 48x48. Run with Python and Pillow to reproduce.
- Four original views of the cafe, gym, promenade and street came from one prompt-generated source atlas with no input image. Each quadrant was exported at 672x448 as local WebP. The source image was preserved in the working session. The court activity reuses the existing W07 court.
- Audio is synthesized in code. No recordings are used. Existing W07 furniture and thumbnail shapes retain their source inventory. Inherited furniture rights still need independent review.

## Atlas evidence

| Task | W08 evidence | Acceptance remaining |
| --- | --- | --- |
| ART-01 | Stances and reactions, distinct athletes, shot-specific flight, replay and static motion mode on the W07 court. | Owner visual review and real phone motion/performance. |
| ART-02 | Shared athlete art and staged kit across views, four living locations, role-specific scenes and object interactions. | Owner acceptance, remaining furnishing detail and inherited rights verification. |
| PLAY-01 | Real browser playback, reaction, replay and highlight comparison. | Observe willingness to start another match. |
| PLAY-02 | Fresh work and fresh training starts, object shortcut and camera switch, equipment comparison and first league result. | Human 15 to 30 minute session with unprompted choices. |
| PLAY-03 | Findings from save, replay and route regressions. | Observe actual returns and D1/D7. |

Automated screenshots and smoke tests are product evidence. Visual approval, human preference, audio feel and native-phone performance require hands-on review.
