# Live court sound comparison

Open `/practice/live?audio=compare` on the private candidate. For an exhibition entered through the career, append `&audio=compare` to its address. The Menu exposes Original synth and Court impacts. Select a profile and Restart to compare the same point. Sound begins after a user gesture. The comparison offers a volume slider, mute and optional own-racket haptics when the browser exposes vibration. Vibration stays off by default in the comparison. The default exhibition keeps its existing synth and feedback toggle.

The Court profile plays racket impact on real kernel strokes, with softer and harder variants. It adds turf, glass and net cues only for corresponding kernel surface events. A serve contributes one stroke and one racket sound. The pre-strike drop currently emits no surface event. Footstep sound follows Alex's actual court displacement and speed. It is a presentation cue rather than a recorded foot-plant event. Both profiles keep the same point tones. The comparison adds no audio downloads, persistence, analytics or sporting-rule changes. The gain bus stops on pause, visibility loss, page exit or mute. The sample pool is bounded to seven transient impulses and at most five concurrently playing sampled voices.

The implementation uses the existing project Web Audio adapter. The wave's material responses are original procedural code in `src/adapters/audio/courtImpacts.ts`. It uses damped resonances and deterministic filtered noise, with no imported recordings, external libraries or new asset licenses.

## Evidence

Production-pass code was built at `88876480516d4baeab27458a57ca6a8cf11dafa7`. Run `scripts/qa/wave2-audio.mjs` against the private Vite preview with `BASE_URL`, `PADEL_BROWSER_ROOT` pointing at the Playwright install and optionally `PADEL_BROWSER_CHANNEL=chrome`.

| Matched run, Chrome 158, 390 px, warm offline replay | Original synth | Court impacts | Court muted |
| --- | ---: | ---: | ---: |
| Samples begun | 0 | 33 | 0 |
| Oscillator notes begun | 19 | 2 | 0 |
| Retained PCM in AudioBuffers | 0 | 62,688 B | 62,688 B already prepared before mute |
| Maximum simultaneous sample voices | 0 | 4 | 0 |
| Observed rAF p95 | 16.8 ms | 16.8 ms | 16.8 ms |

All three browser replays settled `far / second_bounce` and produced the same replay SHA-256 `9f4efe709705a0953214b04f58f8bbd80c4a931feb906228141bf03a4a6b9c34`. Buffers allocated in 0.5 ms on the audible Court run. This measures buffer allocation and sampled PCM payload only. The two audible runs requested the existing portrait asset while offline and both completed with working audio. There were no audio asset requests. All six 320/390/430 px EN/RU checks confirmed the localized own-score tag, a 44 px range control and keyboard adjustment.

The local project evidence folder `Wave II Evidence/Audio/` contains the six menu captures, three matched screenshots and two WebM recordings. Its `SHA256SUMS` covers each artifact. Raw `proof.json` SHA-256 is `f8ce5b9f8559d7121d5767f584c6239b779a5ad65cd03e3fc16ed2783ba7565e`. Output waveform peaks were –22.5 dBFS for synth and –20.4 dBFS for Court on the archived samples. The recordings have different activity and silence, so those figures do not establish perceived loudness equivalence.

Audio output timing and choice were verified in desktop Chrome with an emulated touch viewport. Human preference, field audio latency, physical haptics and full-device memory remain OPEN. Keep the comparison opt-in until those checks.
