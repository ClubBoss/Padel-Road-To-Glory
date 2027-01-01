/**
 * Unified Alpha TEST (docs/unified-alpha-journey.md): one career from the first set past the Crown, every set on court by Auto,
 * with the saved rows of chosen moments for the browser checks and a line per set after the Crown.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs --import ./scripts/qa/replay-once.mjs scripts/qa/alpha-journey.ts <out folder> <normal|none> [career 0-2] [sets after the Crown, or sets in all for none]
 */
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { playCareer, type PreCrownPlay } from '../economy-pilot/playable';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { ROAD_TITLE_AT } from '../../src/experimental/longTerm/preCrownRoad';
import { ROAD_MARKS } from './pre-crown-strength';
import { LIVING_AXES, livingLevel } from '../../src/experimental/livingHome/rules';
import { availableSp, type RpgState } from '../../src/lib/legacies/progression';
import { buySkillRank } from '../../src/experimental/skillWeb/careerPlan';
import { NODES } from '../../src/experimental/skillWeb/manifest';
import type { IncSave } from '../../src/experimental/incrementalV02/extension';

const [out = '/tmp/alpha-journey', strategy = 'normal', which = '0', more = '200'] = process.argv.slice(2);
if (!['normal', 'none'].includes(strategy)) throw new Error('strategy: normal or none');
mkdirSync(out, { recursive: true });
const marks = { ...ROAD_MARKS, unifiedAlphaTestV1: 1, skillWeb: 2, rarityPoolV1: 7, equipmentBalanceV1: 1, ratingLaw: 'hybrid', roadField: 'ladder' } as const;
const born = Date.UTC(2026, 11, 28, 8) + Number(which) * 7_919_000;

function perks(rpg: RpgState, _n: number, save: IncSave): RpgState {
  if (strategy === 'none' || !rpg.skillWebV1) return rpg;
  const own = Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(save.delta, a)])) as Parameters<typeof buySkillRank>[2];
  let web = rpg.skillWebV1;
  for (let bought = true; bought;) {
    bought = false;
    for (const rank of [1, 2, 3, 4, 5]) for (const node of NODES) {
      if ((web.ranks[node.id] ?? 0) !== rank - 1) continue;
      const next = buySkillRank(web, rpg.xp, own, node.id, rank);
      if (next) { web = next; bought = true; }
    }
  }
  return web === rpg.skillWebV1 ? rpg : { ...rpg, skillWebV1: web };
}
const state = (save: IncSave) => ({
  attributes: Object.fromEntries(LIVING_AXES.map(a => [a, livingLevel(save.delta, a)])),
  rating: save.ratingV1?.rating, club: save.delta.cleared + 1, sp: save.rpg ? availableSp(save.rpg) : 0,
});
/** The career's stored row, as the browser keeps it. */
async function keep(name: string, save: IncSave) {
  const row = await new MemoryAuthority().adopt(CANDIDATE_SLOT, encodeCandidate(save));
  writeFileSync(join(out, `${strategy}-${name}.json`), JSON.stringify(row));
}
const log = (row: object) => appendFileSync(join(out, `${strategy}-${which}.jsonl`), JSON.stringify(row) + '\n');
const living = strategy === 'none' ? { train: false as const, gear: false as const } : {};
const life = { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, court: true, living, main: true, season: 12, v7: true };
const share = strategy === 'none' ? 0 : .6, KEEP = new Set(strategy === 'none' ? [20, 60, 110, 170] : [1, 4, 12, 30, 60]);
const kept: Promise<void>[] = [];

async function main() {
  let last: IncSave | undefined, crownAt = 0;
  const preCrown: PreCrownPlay = {
    marks, perks,
    enter: save => save.ratingV1!.rating >= ROAD_TITLE_AT[save.delta.cleared]! ? 'title' : 'open',
    note({ n, won, save, mark, setup }) {
      last = save;
      log({ n, won, kind: mark?.kind, champion: setup.champion, rival: setup.rivalName, rise: setup.depthLawV1?.rise, ...state(save) });
      if (KEEP.has(n)) kept.push(keep(`set${n}`, save));
      if (save.delta.cleared === 4) crownAt = n;
    },
  };
  await playCareer(born, 'returning', 'rpg3', strategy === 'none' ? Number(more) : 400, 'mixed', undefined, [], share, 'collector', undefined, false, 2, true, false, { ...life, preCrown });
  await Promise.all(kept);
  if (strategy === 'none' || !crownAt) { await keep('end', last!); return; }
  await keep('crown', last!);
  await afterCrown(encodeCandidate(last!), crownAt);
}
async function afterCrown(start: string, crownAt: number) {
  let end: IncSave | undefined;
  await playCareer(born, 'returning', 'rpg3', crownAt + Number(more), 'mixed', undefined, [], share, 'collector', undefined, false, 2, true, false,
    { ...life, crown: true, road: true, list: true, tours: true, callsFirst: true, start, testMarks: marks, perks,
      async after({ n, won, kind, event, setup, save }) {
        end = save;
        log({ n, won, kind, event, champion: setup.champion, rival: setup.rivalName, rise: setup.depthLawV1?.rise, ...state(save) });
        if ([1, 10, 30, 100, 200].includes(n - crownAt)) await keep(`crown${n - crownAt}`, save);
      } });
  await keep('end', end!);
}
/** FROM=<row of a career at the Crown> goes on from it without playing the road again. */
const from = process.env.FROM ? (JSON.parse(readFileSync(process.env.FROM, 'utf8')) as { payload: string }).payload : undefined;
void (from ? afterCrown(from, Number(process.env.SETS)) : main());
