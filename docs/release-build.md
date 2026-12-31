# Release build

`bun run build:release` writes `dist-release/`: the game as a player gets it. It is the Career World profile from
`scripts/career-world-profile.mjs` behind one short address, `/`. Nothing here publishes it.

- **Why a separate build.** Career World is a set of about 60 address flags that the code accepts only on localhost.
  `scripts/release-page.mjs` gives the bundle that address as its own page object at build time, so the public address
  stays `/` and works on any host. No flag gate in `src` is loosened: the ordinary build behaves as before.
- **Language.** `/?lang=ru` or `/?lang=en`; otherwise the last choice, then English. The choice is in Settings.
- **Words.** `plainWords.ts` swaps working names (TEST, Live, Merge, Quick-type) for player words in Career World.
- **First picture.** The page draws the icon and name before any code; React replaces them with the career. If a screen's file cannot
  load, `release.tsx` offers "Try again" instead of an empty page. Icons and the share picture: `scripts/release-art.py`. The home-screen
  manifest is written at build time. `og:image` is a root path; some networks want the full address, so set it once the host is known.
- **Without a connection.** `scripts/release-offline.mjs` lists the files of the build and writes `sw.js` (source: `release-worker.js`). Five seconds
  after opening, the phone starts keeping the page, all code and the ordinary court; twenty seconds after opening, the remaining art (skipped when the phone saves data).
  Pictures already on screen are kept as soon as the copy starts, also with data saving. Large spare art is left out. A new build is fetched beside the old one, only changed files, and starts at the next opening unless another
  tab still plays the old one. Saves are not part of this copy. To switch it off, publish an `sw.js` that calls `registration.unregister()`.
- **Left out of the package.** Art that only the older screens draw (`UNSHOWN` in `release-page.mjs`) and the double-size item
  pictures of those screens. The build stops if a reachable screen starts naming one of those folders.
- **First load.** The page asks for the first screen's code and styles at once instead of step by step (`preloadTags`).
- **Host.** Any static host over HTTPS with `index.html` at the root. No server, account or key.
  `_headers` (Cloudflare Pages, Netlify) lets browsers keep content-named files and sets the security headers;
  elsewhere set the same rules by hand.

## Security headers
`scripts/release-headers.mjs` writes them into `_headers` at build time.

- **Content-Security-Policy.** Everything comes from the game's own address. The one inline script of the page is named
  by its hash, computed from the built page; inline styles are allowed (first picture, mantel animation). No `eval`,
  no other sites, no plugins, no framing.
- **Also:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, camera, microphone, location, payment
  and USB switched off. Vibration, screen wake, sharing and the clipboard stay.
- **One `/*` block.** Cloudflare Pages keeps only the last block of a repeated path, so a second `/*` would drop every
  security header. Add new lines to the existing block.
- **Kept copy.** The page's mark in `sw.js` includes these headers, so a phone replaces its kept page when only they change.
- **Not set:** `Cross-Origin-Opener-Policy`. With it, the signed-career check in Playwright's Firefox lost page loads in
  six CI runs of six, and without it in none of six. The game opens no other window for it to protect.
- **Not set:** `Strict-Transport-Security`. A browser remembers it for months, so turn it on only once the final address
  is chosen.
- **Host features that add code** (Cloudflare Web Analytics, Rocket Loader, email obfuscation) are blocked by the
  policy. Leave them off, or change the policy deliberately.
- **If the game is ever embedded** in another site's frame (a games portal), relax `frame-ancestors` and
  `X-Frame-Options` for that build.

## Check
`bun run build:release && node scripts/smoke-release.mjs` opens the build on a made-up public host under those headers,
visits all four tabs, plays the first match, takes the result once and reloads. Then the host goes away: the kept copy
opens, plays a set, saves the career to a file and restores it. Anything the policy blocks fails the run. CI runs it on
every pull request (`release-headers` in `root-browser-smoke.yml`), and the signed-career check serves the same headers
to Chromium, Firefox and WebKit. `LANG_CODE=en SIZE=320x568 OUT=/tmp/shots` changes the run.

## Not covered
- The career lives in one browser. Clearing site data loses it, and a home-screen install keeps its own copy.
- Saves of the current public game are not read or moved. That needs the owner's decision.
- Real phones, sound on a device, and whether people understand and enjoy it: check on people.
