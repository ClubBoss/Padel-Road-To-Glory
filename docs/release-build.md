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
  `_headers` (Cloudflare Pages, Netlify) lets browsers keep content-named files; elsewhere set the same rule by hand.

## Check
`bun run build:release && node scripts/smoke-release.mjs` opens the build on a made-up public host, visits all four tabs,
plays the first match, takes the result once and reloads. `LANG_CODE=en SIZE=320x568 OUT=/tmp/shots` changes the run.

## Not covered
- The career lives in one browser. Clearing site data loses it, and a home-screen install keeps its own copy.
- Saves of the current public game are not read or moved. That needs the owner's decision.
- Real phones, sound on a device, and whether people understand and enjoy it: check on people.
