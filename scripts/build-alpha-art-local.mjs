import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const cwd=fileURLToPath(new URL('..',import.meta.url));
const vite=fileURLToPath(new URL('../node_modules/vite/bin/vite.js',import.meta.url));
// Dedicated config only; standard build ignores this environment flag.
const r=spawnSync(process.execPath,[vite,'build','--mode','release','--config','vite.alpha-art-local.config.ts','--outDir','dist-alpha-art-local'],{cwd,env:{...process.env,PADEL_ALPHA_ART_LOCAL:'1'},stdio:'inherit'});
if(r.error)throw r.error;
process.exitCode=r.status??1;
