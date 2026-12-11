# Dynamic Assisted Control

This experiment adds an unrewarded, four-athlete practice at `/practice/live` in the existing Padel app. It was built from the PR78 working baseline `d67ece5b4ad3dbcc5b4819627827e6b8fbbb3336` under Atlas §47.173.

## Play

From the `experiment/dynamic-assisted-control` checkout, install from the existing lockfile and run the Vite dev server.

```sh
bun install --frozen-lockfile
bun run dev
```

Open [live practice](http://localhost:3000/practice/live). EN and RU are available on the screen. To open RU directly, use [the Russian practice URL](http://localhost:3000/practice/live?lang=ru).

- **Reach vs Miss.** Watch the first point in Auto. On the next attempt try moving left toward the incoming ball, then try dragging right until after the first bounce. Same starting state, different contact opportunity.
- **Glass Recovery.** Auto waits for the deep ball to bounce and returns it after the rear glass. Drag left early and hold to take Alex too far from the playable return.
- **Partner Coverage.** Drag left as the point starts and release after the first bounce. Mateo can take the return while Alex's AI steers from his actual position and velocity.

Click or touch anywhere on the court to arm the floating stick. Drag past the dead zone to take Alex's movement, then release to return to Auto. A held, recentered stick brakes movement. Strokes are automatic throughout. Pause preserves the rally and releases the pointer. Practice points and scores are in memory for this page session.

## Implementation

- The accepted C+ renderer, calibrated projection, raster pack, and action/equipment bindings render live practice positions. Native career trajectories and presentation frames retain their existing contracts.
- The verified AI Studio R7 archive (SHA-256 `62981039d621c4030b17a7f6d841dcb59f2df475ffee9926af192e169d2268cb`) supplied the glass and turf rebound coefficients, wall-contact approach, flight probe, and chase/cover and deep-glass patterns. Its arena coordinator bundles render timing, controls and serving/match logic. This practice reuses the relevant logic in a 60 Hz simulation with time-of-impact ordering and practice-only scoring. It uses the C+ 32.8 mm ball radius and the crystal enclosure variant. [FIP Rules of Padel](https://www.padelfip.com/wp-content/uploads/2025/12/FIP_Rules-of-Padel-1.pdf)
- The adapter uses one native Pointer Events capture and a scoped touch zone. NippleJS offers a floating dynamic stick, force and angle, plus multitouch configuration. The small adapter gives direct control of dead zone, pointer release and next-tick authority without a dependency. Yuka's arrival steering and Lumixed Tennis's separation of input and rally state were references. [Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) · [NippleJS](https://yoannmoi.net/nipplejs/options/) · [Yuka](https://mugen87.github.io/yuka/docs/ArriveBehavior.html) · [Lumixed Tennis](https://github.com/lumixed/tennis)

## Reproduce the evidence

```sh
bun run typecheck
bun run lint
bun run test
bun run balance:sim
bun run build
bun run preview --host 127.0.0.1 --port 4173
```

In a separate terminal, install the same isolated Playwright tooling used by the repository's browser smoke.

```sh
padel_browser_dir="$(mktemp -d /tmp/padel-browser.XXXXXX)"
npm install --prefix "$padel_browser_dir" --no-save --no-package-lock playwright@1.51.1 axe-core@4.10.3
node "$padel_browser_dir/node_modules/playwright/cli.js" install chromium
PADEL_BROWSER_ROOT="$padel_browser_dir" SMOKE_URL=http://127.0.0.1:4173 \
  PADEL_CAPTURE_VIDEO=1 node --import tsx scripts/smoke-live-practice.mjs
```

The smoke drives live gameplay in Chromium with browser-generated touch, checks the default career and its C+ court, and writes PNGs, WebM, and point journals under `output/playwright/live-practice`. Set `SMOKE_EVIDENCE_DIR` to place them elsewhere. The opt-in `?proof=1` output exposes the versioned scenario, seed, tick-indexed inputs, sporting events, and final ball and athlete state. Chrome replays the log to exact serialized equality for all five completed browser points. The journal is also reproduced from the recorded input in Node. Bitwise state parity across different JavaScript engines is outside this contract.

## Limits

The proof starts in legal, already-live rallies and uses a fixed seed for repeatable practice. Contact is modeled through a timed reach envelope, with the C+ sprites depicting the stroke. Surface restitution, net clearance, and aiming scatter are simplified. The practice does not model full service rotation, player and equipment collisions, spin, or out-of-court recovery. As an exploratory Auto check across seeds 1–100 per scenario, 290 of 300 points ended inside 60 simulated seconds. Rally pacing, enjoyment, real-device latency, and physical-device acceptance are open.
