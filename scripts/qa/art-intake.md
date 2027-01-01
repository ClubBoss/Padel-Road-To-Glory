# Read-only morning art intake

Use the original owner-approved NANOBANANA-GEAR-MANIFEST-108.csv (87 new files;
21 lower-rarity primary models may retain existing art). Run from a checkout
with installed project dependencies, against a separate candidate delivery:

    npx tsx scripts/qa/art-intake.ts /path/to/candidate /path/to/NANOBANANA-GEAR-MANIFEST-108.csv > art-intake-report.json

The original 11-column CSV and the indexed 12-column export are supported;
raw row positions supply only the derived index, never model or path identity.

The script derives the expected 87 model IDs, paths and sheet/cell assignments
from the actual 108-model catalogue; it also checks the two pending Home strips
and their registered-parts filenames (4 files). It never changes assets, creates
a registry, changes the game, downloads or generates images.

The report includes the CSV SHA-256, each readable file's SHA-256 and byte
count, still-WebP container header dimensions/alpha metadata, missing and invalid
files, exact duplicate bytes and unexpected entries under the new rarity-gear
namespace. Alpha metadata is not evidence of visible transparency. Masks are
checked for format/dimensions but not alpha metadata, semantic labels or pixel
alignment. Symlinks and invalid paths are rejected. No image decoding takes
place; a correct synthetic header can still describe a broken image. Missing
files are normal while sheets arrive; exit 1 means an invalid manifest, bad
present file or unexpected namespace entry, not simply an incomplete wave.

Next: independently compare each delivered raw sheet/crop and provenance with
the approved prompt and contact sheet; decode pixels, inspect transparent edges
and mask-to-frame alignment, approve role/rarity recognizability at 68–110 px,
then register only the accepted hashes in a separate runtime wiring change
with old fallback preserved and native 320/390 card, reward and Home checks.
Do not count the header pass as artistic approval, animation integration or
screen improvement. The existing cutter and registered mask workflow remain
the authority for cutting images; this tool is only the preflight intake gate.
