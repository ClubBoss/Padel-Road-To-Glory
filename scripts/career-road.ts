/**
 * How long the road after the Crown is: npm run -s career:road -- [first career] [careers] [sets at most]
 * Auto plays every set on court, answers every call for the Crown and enters the next event of the road the moment it opens, so this is
 * the shortest way a career of this strength has. A person also tours, trains and loses time in menus.
 * With `--tours` it also plays Arena tours while nothing on the road is open.
 * With `--new` the career is a new ordinary one (club rating, three pairs, daily cases at 12 sets a day); `--home` adds the home rules to it.
 * With `--keep=<folder>` the career is saved at the Crown, and the next run goes on from there.
 */
import { courtClock, playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { cupTitles } from '../src/experimental/careerReputation/model';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { encodeCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { STEP } from '../src/experimental/livePractice/simulation';

const [from = 0, careers = 1, sets = 300] = process.argv.slice(2).filter(a => /^\d+$/.test(a)).map(Number);
const keep = process.argv.find(a => a.startsWith('--keep='))?.slice(7);
async function career(i: number) {
  const reached = new Map<string, string>(), tries = new Map<string, number[]>(); let last: IncSave | undefined;
  const first = { ...courtClock }, file = keep && `${keep}/${i}.json`, kept = file && existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) as { payload: string; steps: number } : undefined;
  if (kept) first.steps -= kept.steps;
  let begun = -1;
  const note = (s: IncSave, n: number) => {
    const at = (id: string) => { if (!reached.has(id)) { reached.set(id, `${n} (${((courtClock.steps - first.steps) * STEP / 3600).toFixed(1)} h of rallies)`); console.log(`career ${i}: ${id} at set ${reached.get(id)}`); } };
    if (begun < 0) begun = n - 1;
    if (s.delta.cleared === 4) at('Crown');
    if (file && !kept && s.delta.cleared === 4 && last?.delta.cleared !== 4) { mkdirSync(keep!, { recursive: true }); writeFileSync(file, JSON.stringify({ payload: encodeCandidate(s), steps: courtClock.steps - first.steps })); }
    if ((s.delta.arenaMedals?.length ?? 0) >= 3) at('three medals');
    for (const tier of Object.keys(cupTitles(s.rankedCupV1))) at(`cup ${tier}`);
    if (s.rankedWorldV1) at('first League set');
    for (const t of s.inc!.world!.titles) if (/league/.test(t[0])) at(t[0]);
    const kind = last?.rankedCupV1?.completed.length !== s.rankedCupV1?.completed.length || s.rankedCupV1?.active ? `cup ${(s.rankedCupV1!.active ?? s.rankedCupV1!.completed.at(-1)!).tier ?? 'open'}`
      : s.rankedWorldV1 && JSON.stringify(last?.rankedWorldV1) !== JSON.stringify(s.rankedWorldV1) ? 'league' : (s.inc!.world!.crown?.n ?? 0) > (last?.inc!.world!.crown?.n ?? 0) ? 'call' : 'other';
    const row = tries.get(kind) ?? [0, 0, 0, 0], won = s.delta.wins > (last?.delta.wins ?? 0); row[0]! += Number(won); row[1]!++; row[2] = won ? 0 : row[2]! + 1; row[3] = Math.max(row[3]!, row[2]!); tries.set(kind, row); last = s;
  };
  await playCareer(BASE_SEED + i, 'returning', 'rpg3', sets, 'mixed', note, Array.from({ length: sets }, (_, k) => k + 1), .9, 'collector', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, crown: true, road: true, tours: process.argv.includes('--tours'), start: kept?.payload,
      ...(process.argv.includes('--new') ? { season: 12 } : {}), ...(process.argv.includes('--home') ? { living: {}, main: true } : {}) });
  const points = courtClock.points - first.points, met = last!.inc!.world!.crown;
  console.log(`career ${i}: won/played ${[...tries].map(([k, [w, t, , lost]]) => `${k} ${w}/${t} (longest run of defeats ${lost})`).join(', ')} | ${(points / (sets - begun)).toFixed(1)} points a set, ${((courtClock.steps - first.steps) * STEP / points).toFixed(1)} s a point | calls won ${Object.values(met?.met ?? {}).reduce((a, m) => a + m[0], 0)}`);
}
async function main() { for (let i = from; i < from + careers; i++) await career(i); }
void main();
