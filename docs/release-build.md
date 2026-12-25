# Release build

`bun run build:release` writes `dist-release/`: the game as a player gets it. It is the Career World profile from
`scripts/career-world-profile.mjs` behind one short address, `/`. Nothing here publishes it.

- **Why a separate build.** Career World is a set of about 60 address flags that the code accepts only on localhost.
  `scripts/release-page.mjs` gives the bundle that address as its own page object at build time, so the public address
  stays `/` and works on any host. No flag gate in `src` is loosened: the ordinary build behaves as before.
- **Language.** `/?lang=ru` or `/?lang=en`; otherwise the last choice, then the phone's language.
- **Words.** `plainWords.ts` swaps working names (TEST, Live, Merge, Quick-type) for player words in Career World.
- **Host.** Any static host over HTTPS with `index.html` at the root. No server, account or key.

## Check
`bun run build:release && node scripts/smoke-release.mjs` opens the build on a made-up public host, visits all four tabs,
plays the first match, takes the result once and reloads. `LANG_CODE=en SIZE=320x568 OUT=/tmp/shots` changes the run.

## Not covered
- The career lives in one browser. Clearing site data loses it, and a home-screen install keeps its own copy.
- Saves of the current public game are not read or moved. That needs the owner's decision.
- Real phones, sound on a device, and whether people understand and enjoy it: check on people.
