# Private phone playtest — exact candidate

Private, local Wi-Fi only. The Mac serves one exact build to phones on the same network. This is never a public deployment: do not port-forward, tunnel, or upload `dist/`.

Nothing in this file is evidence by itself. Results count as human or physical-device evidence only after a session has actually been run and recorded as described in section 4. Running this procedure does not close G5, T06.03 or human acceptance; Atlas and the Manager own those.

## 0. Candidate under test

Fill this in before the first session and copy it into every note.

| Field | Value |
| --- | --- |
| Candidate SHA (40 chars, from the Manager) | |
| Entry bundle (`entry=` line from `candidate.txt`, step 1.3) | |
| Mac LAN IP | |
| Ports used (one per player) | |
| Date, observer | |

## 1. Build and launch

Needs: macOS with `git` and Bun 1.4.5 (the CI pin), repository access, Mac and phone on the same Wi-Fi. A guest network or office Wi-Fi with "client isolation" can block phone-to-Mac traffic; use a home network or a phone hotspot that the Mac joins.

### 1.1 Build the exact SHA in a fresh temporary folder

Open Terminal and paste, replacing the SHA:

```sh
SHA=PUT_THE_FULL_40_CHARACTER_SHA_HERE
WORK=$(mktemp -d /tmp/padel-playtest.XXXXXX); echo "$WORK"
git clone https://github.com/ClubBoss/Padel-Road-To-Glory.git "$WORK/repo"
cd "$WORK/repo"
git fetch origin "$SHA" 2>/dev/null || true      # only needed if the SHA is not on a branch
git checkout --detach "$SHA"
[ "$(git rev-parse HEAD)" = "$SHA" ] && echo "SHA OK" || echo "WRONG SHA - STOP"
git status --short                                # must print nothing
bun --version                                     # expect 1.4.5
export BUN_INSTALL_CACHE_DIR="$WORK/bun-cache"    # private cache, nothing shared with other checkouts
bun install --frozen-lockfile
bun run build
```

Stop if you see `WRONG SHA`, any output from `git status --short`, or a failed install/build. Do not "fix" anything in this folder; report the error instead.

### 1.2 Do not use `bun run dev`

`bun run dev` serves source files, not the built candidate, and listens on all interfaces (package.json `dev` script). Use only the built `dist/` with `preview` as below.

### 1.3 Stamp the build so the phone can confirm it

The game shows no version or SHA anywhere. Write a small text file next to the build (outside the game code; it changes nothing the game loads):

```sh
ENTRY=$(grep -o 'assets/index-[A-Za-z0-9_-]*\.js' dist/index.html | head -1)
printf 'sha=%s\nentry=%s\nbuilt=%s\n' "$SHA" "$ENTRY" "$(date -u +%Y-%m-%dT%H:%M:%SZ)" > dist/candidate.txt
cat dist/candidate.txt
```

`entry=` is the content-hashed main bundle that `dist/index.html` loads. Copy it into section 0. Rebuilding the same SHA with the same lockfile should give the same name; if a rebuild gives a different one, note it rather than assume.

### 1.4 Serve on a dedicated LAN port

Pick a port per player (4321, 4322, 4323, …; see section 2 for why).

```sh
PORT=4321
bun run preview --host 0.0.0.0 --port "$PORT" --strictPort
```

Vite prints a `Local:` and a `Network:` address. The `Network:` one (for example `http://192.168.1.20:4321/`) is what the phone opens. If it does not print one, find the Mac's Wi-Fi address in a second Terminal window:

```sh
ipconfig getifaddr en0 || ipconfig getifaddr en1
```

macOS may ask whether `node` (or `bun`) may "accept incoming network connections". Click **Allow**. If you clicked Deny earlier: System Settings → Network → Firewall → Options, set it to allow, and make sure "Block all incoming connections" is off.

Use the numeric IP, not `yourmac.local`: Vite's preview server rejects unknown host names by default.

Check from the Mac first (second Terminal window):

```sh
curl -s "http://$(ipconfig getifaddr en0):$PORT/candidate.txt"
```

### 1.5 Open on the phone and confirm the SHA

1. On the phone, open `http://<IP>:<PORT>/candidate.txt` in Safari (iPhone) or Chrome (Android). It must show the same `sha=` and `entry=` as section 0. Take a screenshot; it is the device-side SHA evidence. If you see the game instead of text, you are on a server without the stamp: stop and recheck the port.
2. Open `http://<IP>:<PORT>/` for English or `http://<IP>:<PORT>/?lang=ru` for Russian. The address changes by itself to `/?sportfirst=bplus-sport-hybrid-art&premium=1` (plus `&lang=ru`). That is the player entry; do not open `/delta` or `/legacy`, which are different careers with different saves.
3. Use a normal tab (not Private), one tab only, and do not "Add to Home Screen" (that gives it a separate storage area).

### 1.6 Stop afterwards

In the Terminal running preview press `Ctrl+C`. Confirm nothing is still listening:

```sh
lsof -nP -iTCP:"$PORT" -sTCP:LISTEN     # must print nothing
```

Keep `$WORK` until notes and any save backups are copied out. Then remove only that folder:

```sh
echo "$WORK"          # must start with /tmp/padel-playtest.
rm -rf "$WORK"
```

## 2. Save isolation and recovery

### 2.1 What the player entry stores in the browser

| Storage | Name | Written by `/` (player entry) | Contents |
| --- | --- | --- | --- |
| localStorage | `padel_road_to_glory_experiment_bplus_hybrid_art_v1` | Yes | The whole career: one JSON envelope `{payload, checksum}`; checksum and structure are verified on load |
| localStorage | `padel_road_to_glory_ui_prefs_v1` | Only if match playback speed is changed | Playback speed / match mode |
| IndexedDB | `padel-career-write-locks` (store `career-keys`) | Yes on plain-http LAN (see 3.4) | Empty; used only to serialise save writes |

The live exhibition (`/practice/live`, reached from the "Play a live exhibition" button) reads the career save and writes nothing. Not used by the player entry: the older canonical save (`padel_road_to_glory_save_v1`, `_backup_v1`, `_writer_lease_v1`, IndexedDB `padel_road_to_glory_db`, used by `/legacy`), the diagnostics key, the older `/delta` key, and the live-settlement keys (`padel_road_to_glory_live_settlement_v1_*`, IndexedDB `padel_career_authority_v1`), which exist in code but are not connected to any screen on this candidate.

### 2.2 Clean save per player: use a new port

Browser storage belongs to an origin: scheme + IP + port. `http://192.168.1.20:4321` and `http://192.168.1.20:4322` have completely separate saves, and neither touches anything else on the phone. So:

- Start each player on a new port (stop preview, run 1.4 again with the next port). The player starts from a fresh career; the previous player's save stays untouched on the old port for later inspection.
- Re-use a port only for the same player continuing.
- If the Mac's IP changes (router reassigns it), the address changes and the save "disappears". It is still on the phone under the old address; do not panic, note it.

### 2.3 Reset one playtest save without touching anything else

There is no "new career" or "delete save" button in normal play on this candidate. The game only offers "Discard save and restart" after a save fails verification. Preferred reset: move to a new port (2.2). To actually delete playtest data:

- **iPhone (Safari):** Settings → Apps → Safari (older iOS: Settings → Safari) → Advanced → Website Data → find the Mac's IP → swipe left → Delete. Never use "Remove All Website Data" or "Clear History and Website Data": those wipe every site. The list may group all ports of one IP together; that removes all playtest saves from this Mac, which is fine after the sessions.
- **Android (Chrome):** with the game open, tap the icon left of the address → Cookies and site data (or Site settings) → delete/clear for this site. Or Chrome ⋮ → Settings → Site settings → All sites → the Mac's IP → Delete / Clear & reset. Never use "Delete browsing data", which clears everything. Labels vary by Chrome version.

### 2.4 Back up or inspect a save (optional, needs a cable)

The player entry has no export or import. The only way to copy a save out is the browser's developer tools from the Mac:

- **iPhone:** on the phone, Settings → Apps → Safari → Advanced → Web Inspector on. On the Mac, Safari → Settings → Advanced → "Show features for web developers". Connect the cable, then Safari menu Develop → your iPhone → the game page → Console.
- **Android:** enable Developer options and USB debugging on the phone; on the Mac, open Chrome at `chrome://inspect`, choose the game page → inspect → Console.

In that Console:

```js
copy(localStorage.getItem('padel_road_to_glory_experiment_bplus_hybrid_art_v1'))
```

Paste into a text file named `P<n>-<port>-save.json` and keep it with the notes. To restore it later on the same address, close other game tabs, paste the file's whole text in place of `PASTE` below (no quotes needed: the file is a JSON object), and reload the page immediately:

```js
localStorage.setItem('padel_road_to_glory_experiment_bplus_hybrid_art_v1', JSON.stringify(PASTE))
```

An edited or truncated save fails the checksum and the game refuses to load it instead of guessing.

### 2.5 Recovery quick reference

| Symptom | Do this |
| --- | --- |
| "Career changed in another tab. Reopen to refresh." | Close every other tab with the game, reload |
| "Career data could not be accessed or verified" | Do not press Discard. Back up (2.4) if it matters, then move the player to a new port |
| Page does not load on the phone | Same Wi-Fi? Preview still running? Same IP? Firewall allowed? Numeric IP, not `.local`? |
| Wrong or old game appears | Check `/candidate.txt` on that exact address; you may be on an old port |

## 3. Known limitations of this candidate

Baseline for this list: branch `experiment/unified-premium-playable` after Wave I (base `d2aff92`). Items fixed in Wave I are listed as fixed so observers do not log them again.

### 3.1 Sporting visuals
- Fixed in Wave I: the backhand foot jump (largest per-frame foot jump 13 px to 4 px), the unmasked ghost ball (it now shows only through the racket face, never over the body), and most ball-in-front-of-body errors near contact (152 to 28 of about 1,600 frames in the headless probe).
- Fixed in Wave I for your player and partner (near side): low forehands and lobs use the athlete's own low racket pose, so contact is about 5 px from the ball instead of 15–19 px.
- Still open: Mia, Leo and Sam have no low-racket art, so their low forehands and lobs are still drawn 20–30 px above the ball.
- Rear backhands are approximate (they reuse the rear glass-watch frame).
- The authored smash sequence covers the starter teal/navy kit; other kits use runtime palettes and older compatible poses. Court art uses representative equipment and portraits where coverage is incomplete.

### 3.2 Load and performance (emulation only, no real phone measured)
- First match loads about 6.9 MB of images over the network and about 49 MB once decoded.
- Phone emulation: tap-to-ready about 9 s on the runtime sprite path; the prebaked path (the default) about 1.6 s cold. Wave I did not change these (measured against `d2aff92`).
- Real-phone load time, frame rate and memory behaviour are unknown. Older phones may stutter or reload the tab.

### 3.3 Career and live play
- The live exhibition is unrewarded by design (rewards disabled in code). The rewarded career match is the Home Play button.
- Live play is not connected to career rewards or progression; persistent live rewards and real save migration are on HOLD.
- Russian on the player entry has not been checked on a device; note any English text seen in Russian sessions.

### 3.4 Platform
- Served over plain http on the LAN, the page is not a "secure context", so the browser's Web Locks API is missing and the game serialises saves through the IndexedDB fallback. Automated checks run on `127.0.0.1`, where Web Locks exist, so this fallback is not exercised by the current root smoke.
- Safari may delete a site's data after about 7 days without use; private tabs lose it on close. Fine for one session, not for multi-day return tests.

### 3.5 Acceptance status
- No physical-device review and no human playtest has been recorded for this candidate.
- Commercial-use confirmation for generated art is still pending.

## 4. Uncoached human playtest (15–20 minutes per player)

Purpose: see whether a new player, without help, finds and understands the core loop: start career → first match → result → equipment → second match. 3–5 players, one at a time, each on a fresh port.

### 4.1 Setup (before each player)
1. New port (1.4), confirm `/candidate.txt` on the phone, screenshot it.
2. Phone charged, brightness up, sound on, notifications silenced, one tab.
3. Open `http://<IP>:<PORT>/` (or `?lang=ru`) and start a stopwatch at the tap; record seconds until the first screen is usable ("cold load").
4. Hand over the phone on that first screen. Start the session timer at hand-over.

### 4.2 The only thing the observer says
> "This is an early version of a padel career game. Please play it however you like for about fifteen minutes and, if you can, think out loud. I can't help while you play."

RU: «Это ранняя версия игры о карьере в паделе. Играйте как хотите минут пятнадцать и, если можете, говорите вслух, что думаете. Помогать во время игры я не буду.»

If asked anything during play, answer only: "What would you do if I weren't here?" Do not point, nod or name screens. Stop at 20 minutes, or earlier if the player gives up (record that as a finding).

### 4.3 What a complete path looks like (observer only; never read aloud)
Start the career → play the first match → read the result → equip or change gear → play a second match. Whether and when each happens on its own is the data.

### 4.4 What to observe and time
- Time from hand-over to the first match tap, and from that tap to the match being on screen.
- Hesitations: any pause of 5 s or more without input (screen and what they said).
- Control misses: taps on things that are not buttons, repeated taps, missed buttons, accidental back/scroll; count and where.
- Result: did they look at the result screen, and did they react to win/loss?
- Equipment: did they find gear, equip something, and notice it on the athlete or court?
- Second match: started voluntarily? After how long?
- Anything they comment on in the match visuals; any freeze, reload, error message or English text in a Russian session.

### 4.5 Five questions after play (ask in this order, do not explain)
1. In your own words, what happened in your last match and why did it end that way?
2. What is your player trying to achieve next, and how would you get there?
3. Did you change anything about your player or their gear? What did it change?
4. Was there a moment you did not know what to do or where to tap? Where?
5. Would you play another match right now? Why or why not?

### 4.6 One line per player

```
P# | date | sha(first 12) | entry | port | device model | OS version | browser + version | lang | cold load s | to first match s | tap-to-ready s | result understood Y/Partly/N | equipped Y/N, noticed Y/N | 2nd match Y/N at mm:ss | main hesitation (screen, s) | control misses (n, where) | visual issue seen | crash/reload/error | best quote | Q5 answer
```

Where to read device data: iPhone Settings → General → About (Model Name, iOS Version; Safari's version follows iOS). Android Settings → About phone (model, Android version) and Chrome ⋮ → Settings → About Chrome.

### 4.7 Hand-back to the lead
Return the filled section 0, every player line, the `candidate.txt` screenshots and any save backups. Report observations as observations; do not convert them into PASS verdicts, retention or enjoyment percentages. With fewer than 3 players, say so. These results are human/device evidence only for the SHA, devices and browsers actually recorded, and they do not close G5, T06.03 or human acceptance.
