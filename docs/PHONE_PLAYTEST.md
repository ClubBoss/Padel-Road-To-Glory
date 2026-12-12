# Private phone playtest of the unified candidate (LAN only, nothing deployed)

Scope: exact-head private playtest of `experiment/unified-premium-playable`. No deploy, no public URL, no analytics, no spending, no real migration. Emulation is not a phone: everything below marked "phone" is unverified until a person runs it.

## Launch (computer on the same Wi-Fi as the phone)
1. `git fetch origin && git checkout <exact SHA>` in a fresh clone, so the tree is clean.
2. `scripts/phone-launch.sh` runs install, typecheck, lint, tests and build, writes the SHA to `dist/BUILD_SHA.txt`, prints the phone URLs and serves `dist` on `0.0.0.0:4173`.
3. Phone: open the printed URL in a private tab (fresh storage). Plain HTTP on a LAN address is not a secure context: the app falls back from `navigator.locks` to the IndexedDB authority. Ctrl+C stops the server.
4. Confirm `<url>/BUILD_SHA.txt` shows the SHA you meant to test before handing the phone to anyone.

## Checklist (record pass/fail, device, browser, OS)
- [ ] SHA matches; fresh private tab; no browser extensions.
- [ ] Widths 320 / 393 / 430 (portrait): no horizontal scroll, court fully visible, controls reachable by thumb, text not clipped (also at large-text OS setting).
- [ ] Career journey: setup, exhibition set, result screen, back to career without a blank screen. One result shown once; reload after the result keeps it once.
- [ ] Auto only for a whole set, then Auto plus joystick/aim: both finish, no stuck serve, no freeze.
- [ ] Rematch: finish a set, press New set. The first rallies must differ from the set just played (rematch), while Restart inside a set replays the same set (replay). Note both.
- [ ] Visuals at normal speed: no foot jump on ordinary strokes; ball, body and racket never swap order or ghost.
- [ ] Interrupts: lock screen, switch app, rotate, incoming call. The point pauses; resume continues once.
- [ ] RU and EN, reduced motion on and off.
- [ ] Feel (subjective, not a gate): first 5 min, 15 min, 30 min; would you press New set again?
- [ ] Not covered: battery, thermal, real frame rate, iOS Safari floating point; note observed frame rate by feel only.

## Rematch versus replay
A replay of the same slot is deterministic by design (same seeds, same Auto outcomes). A rematch is a new run: `pointSeed(i, n)` for unsettled practice sets and `rematchSetup(setup, n)` for the career exhibition, whose slot (`<seed>:rematch:n`) is never the career's pending slot, so a rematch cannot settle a career match. The first run keeps the historical seeds.
