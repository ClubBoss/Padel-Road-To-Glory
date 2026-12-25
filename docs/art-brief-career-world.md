# Art brief: faces and gear for Career World TEST

Owner decision: draw the objects first, then put them into the frames. The game side is ready; an artist adds files and
one line per file in `src/experimental/careerWorld/careerArt.ts`. No layout or rule code changes. Until then today's art stays.

Style reference: Alex and Mia & Leo (`public/assets/wave-x3/busts/bust-mia-leo-a.webp`). Painted, clean dark outline,
soft light from the upper left, transparent background, no text, no logos, original characters only.

**Status 25 Dec: filled.** `scripts/career-art-gear.py` and `scripts/career-art-faces.py` draw all 28 items (seven kinds in four
series) and all 28 rivals from the project's own painted sources. Series colours: 1 green, 2 blue, 3 clay, 4 gold; Alex wears the
same shirt colour on every screen and on court. Four painted heads stand behind the 28 faces, so an artist's own drawing of
a rival is still welcome: replace the file, nothing else changes.

## 1. Faces (most visible)
WebP 512×512, transparent, head and shoulders, same head size and eye line as Mia. Must read at 44 px.
Path `public/assets/career-art/faces/<name>.webp`. A pair switches when both files are listed in `FACE_ART`.

Order: Nora, Sam · Inez, Dani · Lina, Hugo · Rafa, Bea · Camila, Diego · Marcos, Elena · Nadia, Victor · Valeria, Tomas ·
Jules, Ren · Yara, Noa · Bruno, Alba · Santi, Clara · Helena, Marco · Aya, Emil.
Keep each person's hair, headband, beard and shirt colour from the current pixel portrait, so nobody turns into someone else.

## 2. Gear
WebP 256×256, transparent, the object only: no frame, plate, glow, stars or label. The game adds the frame, series mark and gems.
Path `public/assets/career-art/gear/<file>.webp`, key in `GEAR_ART`. Must read at 38 px.

| Need | Keys | Files |
|---|---|---|
| Rackets, 4 series × 2 shapes: diamond `drive`, round `precision` | `1:racket:drive` … `4:racket:precision` | 8 |
| Shirts of series 3 and 4 (now equal to series 2) | `3:jersey`, `4:jersey` | 2 |
| Overgrips of series 3 and 4 (same reason) | `3:overgrip`, `4:overgrip` | 2 |
| Wristbands of series 3 and 4 (same reason) | `3:wristband`, `4:wristband` | 2 |

14 files cover every ambiguity. A key without rarity serves all rarities; a full id such as `4:racket:legendary:drive`
overrides it. Rackets are the priority: 28 models share two drawings today.
Series marks to repeat in the pattern: 1 band, 2 sash, 3 chevron, 4 double chevron.

## 3. Check
`npx vitest run src/experimental/careerWorld/careerArt.test.ts` (keys and files), then Athlete → Collection and Matchday at 390 px.
The corner mark and gems in `CollectionItemIdentity.tsx` (`ItemMark`) are placeholders; restyle or remove them if the art makes them redundant.

## 4. Owner decision, 25 Dec
New art will be made in Antigravity; today's drawings are placeholders until then. The order with one prompt per file (28 faces,
homes 5-8, 40 world-table faces) is `release/antigravity/zadanie-risunki.md` in the project's shared files. Hair and shirt colours
come from `src/experimental/careerWorld/people.json`; the court paints rivals from the same file, so new art must keep them.
