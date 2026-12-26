/** Living Home trial: at which set each club title comes when a person does everything, or leaves one direction out.
 * node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/economy-pilot/living.ts [sets] [careers] */
import { gearStrength } from '../../src/experimental/livingHome/demands';
import { livingLevel, LIVING_AXES } from '../../src/experimental/livingHome/rules';
import { playCareer } from './playable';
import { BASE_SEED } from './trace';

const sets = Number(process.argv[2] ?? 60), careers = Number(process.argv[3] ?? 5);
const WAYS = { 'everything': {}, 'no training': { train: false }, 'no gear': { gear: false }, 'matches only': { train: false, gear: false } } as const;
async function main() {
  for (const [name, living] of Object.entries(WAYS)) {
    const titles: number[][] = [[], [], [], []]; let end = '';
    for (let i = 0; i < careers; i++) {
      let known = 0;
      await playCareer(BASE_SEED + i, 'returning', 'rpg3', sets, 'mixed', (save, n) => {
        for (; known < save.delta.cleared; known++) titles[known]!.push(n);
        end = `${LIVING_AXES.map(a => livingLevel(save.delta, a)).join('/')}, gear ${gearStrength(save.delta)}`;
      }, Array.from({ length: sets }, (_, k) => k + 1), .9, 'collector', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, living });
    }
    console.log(`${name.padEnd(13)}${titles.map(t => { const all = [...t, ...Array<number>(careers - t.length).fill(Infinity)].sort((a, b) => a - b), mid = all[careers >> 1]!; return `${mid === Infinity ? `after ${sets}` : mid} (${t.length}/${careers})`.padEnd(18); }).join('')} last career: ${end}`);
  }
}
void main();
