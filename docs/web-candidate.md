# Padel web candidate

The player entry is `/`, which redirects to `?sportfirst=bplus-sport-hybrid-art` (see docs/CURRENT_STATE.md). `/delta` still opens the older Delta career with its own save key. Delta and canonical saves use separate browser storage. Start a fresh browser profile to test a new career. The lab offers disposable return, defeat, carbon workshop and Arena scenarios.

## Run this checkout

Use Bun 1.4.5, the version pinned in CI. The game requires no backend, API key or account.

```sh
bun install --frozen-lockfile
bun run build
bun run preview --host 127.0.0.1 --port 3000 --strictPort
```

Open `http://127.0.0.1:3000/`. The `/delta?lang=ru` route covers the main navigation, first sporting objective, first match result and entry-level purchases in Russian. Rival scouting, some match analysis, advanced controls and story narration still contain English. A static web host must serve `index.html` on direct `/delta` navigation and serve save sessions on the same HTTPS origin.

## Asset distribution

| Asset group | Source and distribution decision |
|---|---|
| Furniture and parcels | Eleven original pixel PNGs drawn by `scripts/build-club-furniture.py`, with the room renderer's existing dimensions and anchors. No source image inputs. |
| Athlete, portraits, venue plates and rackets | W08 and W11 original athlete art, local court and workshop illustrations authored by the W13 generator, and original code-authored racket shapes. The runtime manifest links their sources. |
| Backgrounds | Documented W07, W08 and W09 local original-generation exports. W09 room plates replace the unverified W17 plates. The owner should confirm the project's commercial use terms for generated art before a commercial release. |
| Inherited donor sprites and reference images | The old manifest declares project ownership but does not establish individual rights. Donor-era sprites, superseded W17 plates and reference attachments remain in repository history and are removed from `dist`. No runtime code points to those paths. |
| Audio | Original procedural Web Audio in `src/adapters/audio/soundFx.ts`. No recorded tracks, samples, audio services or runtime asset downloads. |
| Fonts | CSS resolves to installed system fonts unless the named faces already exist on the device. No font binary or remote font stylesheet is distributed. |
| Dependencies | Vite generates `dist/third-party-licenses.md` from the modules in the built bundle. CI verifies the notice and the artwork exclusions. |

## Web readiness

Gameplay and error diagnostics are local. The player browser smoke exercises gameplay without third-party requests. The host can separately process connection and authentication data. Choose the actual release host and intended audience before finalizing the privacy notice and any consent or age requirements. The working title remains provisional until a clearance check covers the chosen territories. There are no accounts, ads, paid advantages or billing.

On the private preview, the owner can play without support. For independent testing, verify a separate authorized tester can open the exact build. The local launch commands allow the tester to run that build without a preview account if they have repository access.

## Owner observation

- At five minutes, note whether the athlete, goal, first action and result are clear without hints.
- At fifteen minutes, look for a voluntary second set, purchase or free XP investment. Note the first hesitation and whether the player responds to a defeat.
- At thirty minutes, look for a deliberate build or tactic choice and the first title opportunity. If a tester returns the next day, record the actual return separately from a simulated offline return.

Bring the actual observations and one of GO, ITERATE or HOLD for the web candidate. Atlas owns the acceptance criteria and their status.

On the unified candidate branch, `/` opens Premium Career. Use `/?premium=0` to compare the original presentation against the same B+ save, and `/delta` to open the separate legacy career.
