/**
 * Unified Alpha TEST (docs/unified-alpha-journey.md): one career from the first set past the Crown, every set on court by Auto,
 * with the saved rows of chosen moments for the browser checks and a line per set after the Arena.
 * Use a fresh output folder. The rolling <strategy>-<career>-pre-arena-checkpoint.json
 * includes the signed payload, exact source/policy/cursor and log prefix. Copy
 * this single file to durable private storage periodically. Resume with
 * RESUME=<checkpoint file> and the same strategy/career on the same clean source.
 * PRE_ARENA_CAP=<set number> optionally stops a short QA proof; default unchanged.
 * FROM=<normal-crown.json> SETS=<transition seq> remains the original Arena-to-world
 * continuation only. Arbitrary mid-world/tour checkpoints are NOT supported:
 * the QA tour-selection policy has in-memory counters not in the career save.
 * Run: node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs --import ./scripts/qa/replay-once.mjs scripts/qa/alpha-journey.ts <out folder> <normal|none> [career 0-2] [sets after the Crown, or sets in all for none]
 */
import { appendFileSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { newGame, playCareer, type PreCrownPlay } from '../economy-pilot/playable';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../../src/experimental/liveSettlement/candidateSave';
import { ROAD_TITLE_AT } from '../../src/experimental/longTerm/preCrownRoad';
import { ROAD_MARKS } from './pre-crown-strength';
import { LIVING_AXES, livingLevel } from '../../src/experimental/livingHome/rules';
import { availableSp, type RpgState } from '../../src/lib/legacies/progression';
import { buySkillRank } from '../../src/experimental/skillWeb/careerPlan';
import { NODES } from '../../src/experimental/skillWeb/manifest';
import { ALPHA_RATING_PROFILE } from '../../src/experimental/liveSettlement/ratingLedger';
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
// A checkpoint is QA-only. The signed payload remains the ordinary candidate
// envelope; metadata identifies exactly the deterministic pre-Arena policy.
const checkpointPath = join(out, `${strategy}-${which}-pre-arena-checkpoint.json`);
const logPath = join(out, `${strategy}-${which}.jsonl`);
const source = () => {
  const run = (...args: string[]) => execFileSync('git', args, { cwd: new URL('../..', import.meta.url), encoding: 'utf8' }).trim();
  run('diff', '--quiet', 'HEAD', '--');
  return { commit: run('rev-parse', 'HEAD'), tree: run('rev-parse', 'HEAD^{tree}') };
};
const sha = (value: string) => createHash('sha256').update(value).digest('hex');
type PreArenaCheckpoint = Readonly<{ version: 1; phase: 'pre-arena'; source: ReturnType<typeof source>; strategy: string; which: string;
  born: number; seq: number; clockMs: number; policy: 'alpha-journey-v1'; payload: string; payloadSha: string; rows: readonly (object & { n: number })[]; rowsSha: string }>;
const atomicWrite = (file: string, data: string) => {
  writeFileSync(file + '.tmp', data);
  renameSync(file + '.tmp', file);
};
const rows: (object & { n: number })[] = [];
function checkpoint(save: IncSave, pin: ReturnType<typeof source>) {
  const payload = encodeCandidate(save);
  const record: PreArenaCheckpoint = { version: 1, phase: 'pre-arena', source: pin, strategy, which, born, seq: save.delta.matchSeq,
    clockMs: save.delta.clockMs, policy: 'alpha-journey-v1', payload, payloadSha: sha(payload), rows, rowsSha: sha(JSON.stringify(rows)) };
  atomicWrite(checkpointPath, JSON.stringify(record));
}
async function resume(pin: ReturnType<typeof source>): Promise<IncSave | undefined> {
  if (!process.env.RESUME) return;
  const c = JSON.parse(readFileSync(process.env.RESUME, 'utf8')) as PreArenaCheckpoint;
  assert(c.version === 1 && c.phase === 'pre-arena' && c.policy === 'alpha-journey-v1', 'Only a pre-Arena checkpoint from this QA runner is resumable');
  assert.deepEqual(c.source, pin, 'Checkpoint source differs');
  assert(c.strategy === strategy && c.which === which && c.born === born, 'Checkpoint career/policy differs');
  assert.equal(sha(c.payload), c.payloadSha, 'Signed payload hash differs');
  assert.equal(sha(JSON.stringify(c.rows)), c.rowsSha, 'Checkpoint log hash differs');
  assert(Number.isSafeInteger(c.seq) && c.seq > 0 && c.rows.length === c.seq && c.rows.every((row, index) => row.n === index + 1), 'Checkpoint sequence differs');
  const authority = new MemoryAuthority();
  await authority.adopt(CANDIDATE_SLOT, c.payload);
  // Same profile/authority as playCareer, not a separate permissive decoder.
  const game = newGame(authority, 'rpg3', false, false, 2, true, true, true, true, false, true, false, false, true, true, marks);
  const opened = await game.open(born), save = opened.save as IncSave;
  assert.equal(opened.row.payload, c.payload, 'Opened payload differs');
  assert(save.delta.athlete.createdAtMs === born && save.delta.matchSeq === c.seq && save.delta.clockMs === c.clockMs &&
    save.rpg?.sets === c.seq && save.ratingV1?.profile === ALPHA_RATING_PROFILE && save.ratingV1.log.length === c.seq &&
    save.result?.source === 'live' && save.result.receipt.seq === c.seq &&
    !save.delta.draft && save.reservation === null && !save.interrupted && !save.delta.tour?.active && save.delta.cleared <= 4 &&
    !save.rankedCupV1 && !save.rankedWorldV1, 'Not a settled pre-Arena Alpha cursor');
  rows.push(...c.rows);
  // The checkpoint contains the exact log prefix; a crash after appending a
  // line but before the atomic checkpoint cannot duplicate a row on resume.
  atomicWrite(logPath, rows.map(row => JSON.stringify(row) + '\n').join(''));
  return save;
}

async function main() {
  assert(!process.env.REVIEW_PAGE_OPTIONS, 'Pre-Arena checkpoint policy requires the normal QA environment');
  const pin = source();
  if (!process.env.RESUME) assert(!existsSync(checkpointPath) && !existsSync(logPath), 'Choose a new output folder or RESUME the existing pre-Arena checkpoint');
  const cap = Number(process.env.PRE_ARENA_CAP ?? (strategy === 'none' ? more : 400));
  assert(Number.isSafeInteger(cap) && cap >= 1, 'PRE_ARENA_CAP must be a positive set number');
  let last = await resume(pin), crownAt = last?.delta.cleared === 4 ? last.delta.matchSeq : 0;
  assert(!last || last.delta.matchSeq <= cap, 'Checkpoint cursor exceeds cap');
  const preCrown: PreCrownPlay = {
    marks, perks,
    enter: save => save.ratingV1!.rating >= ROAD_TITLE_AT[save.delta.cleared]! ? 'title' : 'open',
    note({ n, won, save, mark, setup }) {
      last = save;
      const row = { n, won, kind: mark?.kind, champion: setup.champion, rival: setup.rivalName, rise: setup.depthLawV1?.rise, ...state(save) };
      rows.push(row);
      log(row);
      checkpoint(save, pin);
      if (KEEP.has(n)) kept.push(keep(`set${n}`, save));
      if (save.delta.cleared === 4) crownAt = n;
    },
  };
  if (!crownAt && (last?.delta.matchSeq ?? 0) < cap)
    await playCareer(born, 'returning', 'rpg3', cap, 'mixed', undefined, [], share, 'collector', undefined, false, 2, true, false,
      { ...life, preCrown, start: last ? encodeCandidate(last) : undefined });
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
assert(!(process.env.FROM && process.env.RESUME), 'Use FROM only at the Arena transition, or RESUME for the pre-Arena checkpoint');
const from = process.env.FROM ? (JSON.parse(readFileSync(process.env.FROM, 'utf8')) as { payload: string }).payload : undefined;
void (from ? afterCrown(from, Number(process.env.SETS)) : main());
