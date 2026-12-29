/** Real simulated careers written as save rows for phone-audit.mjs: tsx phone-careers.ts <folder> [sets, comma separated]. LIVING=1 plays the Living Home trial, SEASON=12 a new career with daily cases and the club rating (12 sets a day), COURT=1 settles every set on court. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { CANDIDATE_SLOT } from '../../src/experimental/liveSettlement/candidateSave';
import { playCareer } from '../economy-pilot/playable';
import { BASE_SEED } from '../economy-pilot/trace';

const out = process.argv[2] ?? 'phone-careers', marks = (process.argv[3] ?? '1,4,30,110,320').split(',').map(Number);
async function main() {
  mkdirSync(out, { recursive: true });
  await playCareer(BASE_SEED, 'returning', 'rpg3', Math.max(...marks), 'mixed', async (save, n, authority) => {
    if (!marks.includes(n)) return;
    writeFileSync(join(out, `${n}.json`), JSON.stringify(await authority.read(CANDIDATE_SLOT)));
    console.log(`${n} sets: ${save.delta.cleared} clubs, home ${save.inc!.tier + 1}, tour ${save.delta.tour?.active ? 'open' : 'none'}`);
  }, marks, .9, 'collector', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, ...(process.env.LIVING === '1' ? { living: {} } : {}),
    ...(Number(process.env.SEASON) ? { season: Number(process.env.SEASON) } : {}), ...(process.env.COURT === '1' ? { court: true } : {}), ...(process.env.HOARD === '1' ? { hoard: true } : {}) });
}
void main();
