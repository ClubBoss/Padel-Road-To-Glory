# Court spectacle (Career World)

What makes a point worth watching. Drawing, sound and pacing only: `src/experimental/careerWorld/courtSpectacle.ts` reads recorded
events. Ticks, input, results, records and saves do not depend on it, and other profiles never create it.

| Moment | What happens |
|---|---|
| Any time | Spectators stand behind the far glass: 10 in the municipal hall, 17, 22 and 27 in the next clubs. Their heads follow the ball |
| Hit over 24 m/s | Wide trail, sparks, a short knock of the picture |
| Hit over 27 m/s | Also its real speed in km/h and an 85 ms pause (the same ticks, later) |
| Bounce, glass, hard stop | Turf sand, a ring on the glass, sand under the shoes |
| Before a point that decides | The camera leans in to the server and is back when the ball is served |
| End of a point | The camera goes to the pair that won, winners jump, spectators clap: polite, warm or big (`crowdReaction`) |
| Game or match won | Confetti. The match card waits 0.7 s and stands below the winners in portrait |

- Pace above 1x and reduced motion: no camera, jump, pause, sparks or confetti.
- Applause is synthesized in `src/adapters/audio/crowdSound.ts`, on the court's own volume and mute, with one voice of its own.
- Cost: one frame of a rally 6.3 to 6.6 ms, of a match celebration 6.5 to 7.8 ms (Chromium, software drawing, 390 x 760 at 1.5).
- Tried and changed: coarse spectators (did not match the players' drawing); the match card over the winners.
- Not proven here: how applause sounds on a phone speaker, and whether people find a match more exciting.
