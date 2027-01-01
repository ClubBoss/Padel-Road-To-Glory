/** Writes docs/skill-web/nodes.json from the TEST manifest. Run: bun scripts/skill-web/export-manifest.ts */
import { writeFileSync } from 'node:fs';
import { manifestJson } from '../../src/experimental/skillWeb/export';

writeFileSync(new URL('../../docs/skill-web/nodes.json', import.meta.url), manifestJson());
