// Run with npx --no-install tsx scripts/wave2-balance.ts > wave2-balance.json
// The benchmark never writes a career save. The report includes seed definitions and raw aggregates.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import type { PracticeMatch } from '../src/core/match/practiceMatch';
import type { MatchPlan } from '../src/core/match/rallyTrace';
import type { PrimaryAxes } from '../src/core/types';
import {
  ARCHIVE_MODELS, ARCHIVE_SLOTS, archiveModel, archivePurchaseAllowed, archiveTier, buyArchiveCase,
  equipArchiveModel, type ArchiveLoadout,
} from '../src/experimental/bplus/archive';
import { sportingSetupFromCareer, HERO_SHARE, type ScaleId, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { LIMITS, LiveMatchRecorder, rewardInput, verifyLiveRecord, type LiveMatchRecord } from '../src/experimental/liveSettlement/record';
import { startHomeProgram } from '../src/experimental/v10c/development';
import { createArchiveCareer } from '../src/experimental/v10g/sportFirst';
import { toggleMinor } from '../src/experimental/v10i/rpg';
import { FRONTIERS } from '../src/experimental/w181/idleBattlerEngine';
import {
  advanceDelta, canPlayChampion, chooseDeltaPerk, collectDelta, deltaFrontier, improveDeltaAxis,
  lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch, type DeltaState,
} from '../src/experimental/w19/deltaEngine';

const axes = ['power', 'agility', 'control'] as const;
const axisTotal = (value: PrimaryAxes) => axes.reduce((total, axis) => total + value[axis], 0);
const baseSeed = 1796800400000;
const discoveryCount = 16;
const holdoutCount = 40;
const progressionCount = 16;
const progressionLimit = 48;
const progressCuts = [12, 24, 48];
const sha = (value: unknown) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const sportCase = { kind: 'sport' } as const;

type Gear = 'none' | 'balanced' | 'mobility' | 'racket' | 'top';
type Policy = 'canonical' | 'live' | 'assisted' | 'contextual';
type Profile = 'ordinary' | 'low-engagement';
type Result = {
  won: boolean;
  gamesFor: number;
  gamesAgainst: number;
  pointsFor: number;
  pointsAgainst: number;
  cash: number;
  xp: number;
  earnedCases: number;
  ppHalf: number;
  eligible: boolean;
};
type Cell = {
  id: string;
  stage: number;
  rival: 0 | 1 | 'champion';
  permanent: PrimaryAxes;
  gear: Gear;
  tier?: ReturnType<typeof archiveTier>;
  plan: MatchPlan;
  partner: string;
  talent?: 'power' | 'agility' | 'control';
  side?: 'left' | 'right';
  assisted?: boolean;
};

const add = (a: number, h = a, c = a): PrimaryAxes => ({ power: a, agility: h, control: c });
const cells: Cell[] = FRONTIERS.flatMap(({ index: stage }) => ([0, 1, 'champion'] as const).map(rival => ({
  id: 's' + (stage + 1) + '-' + rival,
  stage, rival,
  permanent: add([5, 8, 12, 16][stage]!),
  gear: stage === 0 ? 'none' : 'balanced',
  plan: 'balanced', partner: 'partner_mateo',
  assisted: rival === 0 && (stage === 0 || stage === 2),
})));
const probe = cells.find(cell => cell.id === 's2-champion')!;
const probeVariants: Array<Pick<Cell, 'id'> & Partial<Cell>> = [
  { id: 'weak', permanent: add(4) },
  { id: 'strong', permanent: add(13) },
  { id: 'power', permanent: add(12, 6, 6) },
  { id: 'agility', permanent: add(6, 12, 6) },
  { id: 'control', permanent: add(6, 6, 12) },
  { id: 'bare', gear: 'none' },
  { id: 'tier1', gear: 'balanced', tier: 1 },
  { id: 'mobility', gear: 'mobility' },
  { id: 'racket', gear: 'racket' },
  { id: 'sofia-defense', partner: 'partner_sofia', plan: 'patient_defense', assisted: true },
  { id: 'sofia-balanced', partner: 'partner_sofia' },
  { id: 'mateo-defense', plan: 'patient_defense' },
  { id: 'mateo-pressure', plan: 'net_pressure' },
  { id: 'control-talent', talent: 'control' },
];
for (const variant of probeVariants) cells.push({ ...probe, ...variant });
const coastal = cells.find(cell => cell.id === 's3-champion')!;
cells.push(
  { ...coastal, id: 'lucas-pressure', partner: 'partner_lucas', plan: 'net_pressure' },
  { ...coastal, id: 'lucas-balanced', partner: 'partner_lucas' },
  { ...coastal, id: 'coastal-mateo-pressure', plan: 'net_pressure' },
);
cells.push({ ...cells.find(cell => cell.id === 's4-champion')!, id: 's4-top-gear', gear: 'top' });

function controlledCareer(cell: Cell, identity: number) {
  const fresh = createArchiveCareer(identity, 'sport-stable');
  const tier = cell.tier ?? archiveTier(cell.stage);
  const stageState: DeltaState = { ...fresh, cleared: cell.stage, titles: cell.stage, localWins: cell.rival === 'champion' ? 2 : 0,
    athlete: { ...fresh.athlete, axes: cell.permanent, selectedPartnerId: cell.partner, ...(cell.side ? { preferredSide: cell.side } : {}) } };
  const slots = cell.gear === 'none' ? [] : cell.gear === 'mobility' ? ['shoes', 'shorts'] : cell.gear === 'racket' ? ['racket', 'overgrip'] : ARCHIVE_SLOTS;
  const equipped: ArchiveLoadout = {};
  for (const model of ARCHIVE_MODELS) {
    if (model.tier === tier && model.grade === (cell.gear === 'top' ? 'legendary' : 'rare') && slots.includes(model.slot)) {
      equipped[model.slot] = model.id;
    }
  }
  const state = { ...stageState, archive: { ...stageState.archive!, owned: Object.values(equipped), equipped } };
  return cell.talent ? toggleMinor(chooseDeltaPerk({ ...state, xp: 100 }, cell.talent), cell.talent) : state;
}

function prepare(state: DeltaState, plan: MatchPlan, champion: boolean, ordinaryName?: string) {
  const prepared = lockDeltaTactic(prepareDeltaMatch(state, champion, plan, undefined, false, ordinaryName), plan);
  const setup = sportingSetupFromCareer(prepared);
  if (!prepared.draft || !setup || prepared.draft.selected !== plan) throw new Error('Missing locked preparation');
  return { prepared, setup, match: prepared.draft.choices[plan] };
}

type Noncompletion = {
  reason: 'attempt-limit' | 'set-limit';
  setup: SportingSetup;
  assisted: boolean;
  before: ReturnType<LiveMatchRecorder['checkpoint']>;
  stuck?: {
    spec: ReturnType<LiveMatchRecorder['next']>['spec'];
    seed: number;
    ticks: number;
    hits: number;
    ball: object;
    eventsEnd: object[];
    inputs: readonly unknown[];
  };
};
class UnfinishedLiveSet extends Error {
  constructor(readonly detail: Noncompletion) {
    super(detail.reason);
  }
}
function live(setup: SportingSetup, assisted: boolean, scale: ScaleId = 'pair-relative') {
  const recorder = new LiveMatchRecorder(setup, scale);
  while (!recorder.finished && recorder.attempts.length < LIMITS.maxAttempts) {
    const point = recorder.newPoint();
    for (let tick = 0; recorder.withinBudget(point) && !point.result; tick++) {
      // Fixed sparse movement/aim policy from Wave I assist-2, selected before evaluating seeds.
      const phase = tick % 240;
      const move = assisted && phase < 20 ? { x: point.ball.x > point.athletes[0]!.x ? 0.6 : -0.6, z: 0 } : null;
      const aim = assisted && phase >= 100 && phase < 160 ? { x: -0.35, y: 0.7 } : null;
      point.step(move, aim);
    }
    if (!point.result) {
      throw new UnfinishedLiveSet({
        reason: 'attempt-limit', setup, assisted, before: recorder.checkpoint(),
        stuck: { spec: recorder.next().spec, seed: point.seed, ticks: point.tick, hits: point.hits,
          ball: { ...point.ball }, eventsEnd: point.events.slice(-12), inputs: point.inputs },
      });
    }
    recorder.complete(point);
  }
  if (!recorder.finished) throw new UnfinishedLiveSet({ reason: 'set-limit', setup, assisted, before: recorder.checkpoint() });
  const record = recorder.build();
  return { record, pointWinners: recorder.set.history.map(point => point.winner === 'near') };
}

function settleLiveForMeasurement(prepared: DeltaState, plan: MatchPlan, record: LiveMatchRecord): DeltaState {
  const draft = prepared.draft!;
  if (draft.arenaEvent || prepared.cleared >= FRONTIERS.length || !prepared.development || prepared.tour?.active) {
    throw new Error('Only ordinary/champion B+ reward inputs are valid for this benchmark');
  }
  // Wave I's in-memory, score-only reward proof: existing B+ calculation, no fabricated
  // rally events, no schema bypass, and no writes. Discard the transient result receipt.
  const match = { ...draft.choices[plan], ...rewardInput(record.outcome), events: [] };
  const settled = settleDeltaMatch({ ...prepared, draft: { ...draft, choices: { ...draft.choices, [plan]: match } } }, plan);
  if (settled.matchSeq !== draft.seq) throw new Error('Live benchmark settlement did not consume its slot');
  return settled;
}

function reward(prepared: DeltaState, after: DeltaState, pointWinners: boolean[]): Result {
  const receipt = after.last!;
  if (!receipt || after.matchSeq !== prepared.matchSeq + 1) throw new Error('Benchmark settlement did not advance');
  const archive = after.archive!;
  const oldArchive = prepared.archive!;
  return {
    won: receipt.match.winner === 'player_pair', gamesFor: receipt.match.finalScore.gamesPlayer,
    gamesAgainst: receipt.match.finalScore.gamesOpponent, pointsFor: pointWinners.filter(Boolean).length,
    pointsAgainst: pointWinners.filter(won => !won).length, cash: receipt.cashCents, xp: receipt.xp,
    earnedCases: archive.cases.length - oldArchive.cases.length, ppHalf: archive.ppHalf - oldArchive.ppHalf,
    eligible: receipt.archiveReward === 'career',
  };
}

const histogram = <T>(rows: readonly T[], cell: (row: T) => string) => rows.reduce<Record<string, number>>((acc, row) => {
  const key = cell(row);
  acc[key] = (acc[key] ?? 0) + 1;
  return acc;
}, {});
const sum = <T>(rows: readonly T[], get: (row: T) => number | boolean) => rows.reduce((acc, row) => acc + Number(get(row)), 0);
function summarize(rows: readonly Result[]) {
  const n = rows.length;
  const pointsFor = sum(rows, row => row.pointsFor);
  const pointsAgainst = sum(rows, row => row.pointsAgainst);
  const gamesFor = sum(rows, row => row.gamesFor);
  const gamesAgainst = sum(rows, row => row.gamesAgainst);
  const wins = sum(rows, row => row.won);
  return { n, wins, pointsFor, pointsAgainst, gamesFor, gamesAgainst,
    pointRate: pointsFor / (pointsFor + pointsAgainst), gameRate: gamesFor / (gamesFor + gamesAgainst), setRate: wins / n,
    cashPerSet: sum(rows, row => row.cash) / n, xpPerSet: sum(rows, row => row.xp) / n,
    earnedPerSet: sum(rows, row => row.earnedCases) / n, ppPerSet: sum(rows, row => row.ppHalf) / n / 2,
    eligibilityRate: sum(rows, row => row.eligible) / n, scores: histogram(rows, row => row.gamesFor + '-' + row.gamesAgainst) };
}

type Pair = { identity: number; canonical: Result; live?: Result; assisted?: Result };
type Trace = {
  id: string;
  setup: SportingSetup;
  canonical: { points: ReturnType<typeof compactCanonical> };
  live: { record: LiveMatchRecord; pointWinners: boolean[] };
  assisted?: { record: LiveMatchRecord; pointWinners: boolean[] };
};
function compactCanonical(match: PracticeMatch) {
  return match.events.map(event => ({ winner: event.winningPair, score: event.scoreAfter, shotType: event.shotType }));
}
function traceLive(played: ReturnType<typeof live>, id: string) {
  const checked = verifyLiveRecord(played.record);
  if (!checked.ok) throw new Error(id + ': ' + checked.reason);
  const pointWinners = checked.points.map(point => point.result.winner === 'near');
  if (sha(pointWinners) !== sha(played.pointWinners)) throw new Error(id + ': replay points diverged');
  return { record: played.record, pointWinners };
}

type Failure = { cohort: string; fixture: string; identity: number; detail: Noncompletion };
const failures: Failure[] = [];
function observeLive(setup: SportingSetup, assisted: boolean, cohort: string, fixture: string, scale: ScaleId = 'pair-relative') {
  try {
    return live(setup, assisted, scale);
  } catch (error) {
    if (!(error instanceof UnfinishedLiveSet)) throw error;
    failures.push({ cohort, fixture, identity: Number(setup.seed.split(':')[0]), detail: error.detail });
    console.error('Unfinished live set', cohort, fixture, setup.seed, assisted, error.detail.reason,
      error.detail.stuck?.seed, error.detail.stuck?.hits);
  }
}

function matrixCell(cell: Cell, start: number, n: number, keepTrace: boolean, traces: Trace[]) {
  const rows: Pair[] = [];
  let gap = 0;
  for (let index = 0; index < n; index++) {
    // Rotate no opponent implicitly: each fixture locks the named rival, every engine gets the same slot seed.
    const identity = baseSeed + start + index * 1009;
    const state = controlledCareer(cell, identity);
    const opponent = cell.rival === 'champion' ? undefined : deltaFrontier(state).ordinaryRivals[cell.rival]!.name;
    const { prepared, setup, match } = prepare(state, cell.plan, cell.rival === 'champion', opponent);
    const [hero, partner, rival] = setup.athletes;
    gap = (axisTotal(hero.effective) * HERO_SHARE + axisTotal(partner.effective) * (1 - HERO_SHARE) - axisTotal(rival.effective)) / 3;
    const canonical = reward(prepared, settleDeltaMatch(prepared, cell.plan), match.events.map(event => event.winningPair === 'player_pair'));
    const cohort = keepTrace ? 'holdout' : 'discovery';
    const played = observeLive(setup, false, cohort, cell.id);
    const liveRow = played && reward(prepared, settleLiveForMeasurement(prepared, cell.plan, played.record), played.pointWinners);
    const assisted = cell.assisted ? observeLive(setup, true, cohort, cell.id) : undefined;
    const assistedRow = assisted && reward(prepared, settleLiveForMeasurement(prepared, cell.plan, assisted.record), assisted.pointWinners);
    rows.push({ identity, canonical, ...(liveRow ? { live: liveRow } : {}), ...(assistedRow ? { assisted: assistedRow } : {}) });
    if (keepTrace && played && !traces.some(trace => trace.id === cell.id)) {
      traces.push({ id: cell.id, setup,
        canonical: { points: compactCanonical(match) },
        live: traceLive(played, cell.id),
        ...(assisted ? { assisted: traceLive(assisted, cell.id + '-assisted') } : {}),
      });
    }
  }
  const paired = rows.filter((row): row is Pair & { live: Result } => row.live !== undefined);
  const assistedRows = rows.flatMap(row => row.assisted ?? []);
  const canonical = summarize(paired.map(row => row.canonical));
  const liveAuto = summarize(paired.map(row => row.live));
  const canonicalOnly = sum(paired, row => row.canonical.won && !row.live.won);
  const liveOnly = sum(paired, row => row.live.won && !row.canonical.won);
  return { cell, gap, canonical, live: liveAuto, liveIncomplete: n - paired.length,
    ...(cell.assisted ? { assisted: summarize(assistedRows), assistedIncomplete: n - assistedRows.length } : {}),
    pairedSetDelta: (liveOnly - canonicalOnly) / paired.length, canonicalOnly, liveOnly, rows };
}

function prepareProgress(s: DeltaState, profile: Profile, turn: number) {
  if (profile === 'low-engagement' && turn % 3 !== 0) return s;
  const axis = [...axes].sort((a, b) => s.athlete.axes[a] - s.athlete.axes[b])[0]!;
  const elapsed = profile === 'low-engagement' ? 8 * 60 * 60 * 1000 : 15 * 60 * 1000;
  let next = collectDelta(advanceDelta(startHomeProgram(s, axis), s.clockMs + elapsed));
  const tier = archiveTier(next.cleared);
  if (archivePurchaseAllowed(next, tier, sportCase, next.archive!.revision)) {
    next = buyArchiveCase(next, tier, sportCase, next.archive!.revision);
  }
  for (const id of next.archive!.owned) {
    const model = archiveModel(id);
    const equipped = next.archive!.equipped[model.slot];
    if (!equipped || axisTotal(model.bonus) > axisTotal(archiveModel(equipped).bonus)) {
      next = equipArchiveModel(next, id, next.archive!.revision);
    }
  }
  return improveDeltaAxis(next, axis);
}

function progression(identity: number, profile: Profile, engine: Exclude<Policy, 'assisted'>) {
  let state = createArchiveCareer(identity, 'sport-stable');
  const milestones: Record<string, number> = {};
  const checkpoints = [];
  const matchRows: Result[] = [];
  let censoredAt: number | null = null;
  const mark = (key: string, value: boolean) => {
    if (value && milestones[key] === undefined) milestones[key] = state.matchSeq;
  };
  for (let turn = 0; turn < progressionLimit; turn++) {
    state = prepareProgress(state, profile, turn);
    const champion = state.cleared < FRONTIERS.length && canPlayChampion(state);
    const { prepared, setup, match } = prepare(state, 'balanced', champion);
    if (engine === 'canonical' || state.cleared === FRONTIERS.length) {
      state = settleDeltaMatch(prepared, 'balanced');
      matchRows.push(reward(prepared, state, match.events.map(event => event.winningPair === 'player_pair')));
    } else {
      const played = observeLive(setup, false, 'progression', profile + (engine === 'contextual' ? '-contextual' : ''), engine === 'contextual' ? 'pair-contextual-v1' : 'pair-relative');
      if (!played) {
        censoredAt = state.matchSeq + 1;
        break;
      }
      const settled = settleLiveForMeasurement(prepared, 'balanced', played.record);
      matchRows.push(reward(prepared, settled, played.pointWinners));
      // The B+ progression loop consumes only the receipt fields settled by the existing calculation.
      state = { ...settled, last: null };
    }
    mark('firstWin', state.wins > 0);
    mark('qualification', canPlayChampion(state));
    for (const number of [1, 2, 3, 4]) mark('title' + number, state.cleared >= number);
    mark('earnedCase', state.archive!.cases.some(item => item.kind === 'earned'));
    mark('sportCase', state.archive!.cases.some(item => item.kind === 'sport'));
    mark('threeOwned', state.archive!.owned.length >= 3);
    mark('sixEquipped', Object.keys(state.archive!.equipped).length >= 6);
    mark('tier2Owned', state.archive!.owned.some(id => archiveModel(id).tier >= 2));
    if (progressCuts.includes(state.matchSeq)) checkpoints.push({
      sets: state.matchSeq, stage: state.cleared, wins: state.wins,
      matchCash: sum(matchRows, row => row.cash), matchXp: sum(matchRows, row => row.xp),
      totalEarnedCash: state.athlete.economy.lifetimeEarnedCents,
      eligibleSets: state.archive!.eligibleSets, ppUnspent: state.archive!.ppHalf / 2,
      ppSpent: sum(state.archive!.cases.filter(item => item.kind === 'sport'), item => item.tier * 12),
      earnedCases: state.archive!.cases.filter(item => item.kind === 'earned').length,
      sportCases: state.archive!.cases.filter(item => item.kind === 'sport').length,
      uniqueOwned: state.archive!.owned.length, axes: state.athlete.axes,
    });
  }
  return { identity, profile, engine, milestones, checkpoints, censoredAt };
}

// The closeout comparison is opt-in and does not change the default career or previous benchmark.
function contextMatrix(cell: Cell, offset: number, n: number, cohort: string) {
  const rows = [];
  let traceVerified = false;
  let contextualCounts: Record<string, number> = {};
  for (let i = 0; i < n; i++) {
    const identity = baseSeed + offset + i * 1009;
    const state = controlledCareer(cell, identity);
    const opponent = cell.rival === 'champion' ? undefined : deltaFrontier(state).ordinaryRivals[cell.rival]!.name;
    const { prepared, setup, match } = prepare(state, cell.plan, cell.rival === 'champion', opponent);
    const baseline = observeLive(setup, false, cohort, cell.id + '-baseline');
    const challenger = observeLive(setup, false, cohort, cell.id + '-contextual', 'pair-contextual-v1');
    const canonical = reward(prepared, settleDeltaMatch(prepared, cell.plan), match.events.map(event => event.winningPair === 'player_pair'));
    if (baseline && challenger && !traceVerified && cohort === 'holdout') {
      traceLive(baseline, cell.id + '-baseline');
      const checked = verifyLiveRecord(challenger.record);
      if (!checked.ok) throw new Error(cell.id + ': ' + checked.reason);
      const traceWinners = checked.points.map(p => p.result.winner === 'near');
      if (sha(traceWinners) !== sha(challenger.pointWinners)) throw new Error('context replay diverged');
      contextualCounts = checked.points.flatMap(p => p.events).reduce<Record<string,number>>((acc,e) => {
        if (e.kind !== 'stroke' || !e.contextual) return acc;
        const keys = [e.contextual.sideFit, ...(e.contextual.minor ? ['minor:' + e.contextual.minor.axis] : []),
          ...(e.contextual.signature ? ['signature:' + e.contextual.signature.id] : [])];
        for(const k of keys) acc[k]=(acc[k]??0)+1;
        return acc;
      }, {});
      traceVerified = true;
    }
    const result = (played: ReturnType<typeof live> | undefined) => played && reward(prepared, settleLiveForMeasurement(prepared, cell.plan, played.record), played.pointWinners);
    rows.push({ identity, canonical, baseline: result(baseline), challenger: result(challenger),
      baselineId: baseline?.record.matchId, challengerId: challenger?.record.matchId });
  }
  const matched = rows.filter(row => row.baseline && row.challenger);
  return { cell, matched: matched.length, traceVerified, contextualCounts,
    canonical: summarize(matched.map(row => row.canonical)), baseline: summarize(matched.map(row => row.baseline!)),
    challenger: summarize(matched.map(row => row.challenger!)), rows };
}
function contextCloseout() {
  const discovery = { offset: 70_000_111, n: 6 };
  const holdout = { offset: 80_000_123, n: 20 };
  const longitudinal = { offset: 90_000_137, n: 3 };
  const sideCells: Cell[] = [{ ...probe, id: 'mateo-side-left', side: 'left' }, { ...probe, id: 'mateo-side-right', side: 'right' }];
  const ids = ['s1-0','s1-champion','s2-champion','s3-champion','s4-champion','weak','strong',
    'power','agility','control','bare','racket','sofia-balanced','mateo-defense','mateo-pressure','control-talent'];
  const chosen: Cell[] = [...cells.filter(c => ids.includes(c.id)), ...sideCells,
    { ...probe, id: 'power-talent', talent: 'power' },
    { ...probe, id: 'agility-talent', talent: 'agility' }];
  const report = { version: 1, scale: 'pair-contextual-v1', checkout: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
    node: process.version, methodology: { baseSeed, discovery, holdout, longitudinal, limit: progressionLimit },
    discovery: chosen.map(cell => contextMatrix(cell, discovery.offset, discovery.n, 'discovery')),
    holdout: chosen.map(cell => contextMatrix(cell, holdout.offset, holdout.n, 'holdout')),
    progression: (['ordinary', 'low-engagement'] as const).flatMap(profile =>
      Array.from({ length: longitudinal.n }, (_, i) => baseSeed + longitudinal.offset + i * 1009)
        .flatMap(identity => (['live', 'contextual'] as const).map(engine => progression(identity, profile, engine)))),
    failures };
  process.stdout.write(JSON.stringify(report) + '\n');
}
if (process.argv.includes('--contextual-challenger')) {
  contextCloseout();
  process.exit(0);
}

const quick = process.argv.includes('--quick');
const chosen = quick ? cells.slice(0, 3) : cells;
const traces: Trace[] = [];
const report = {
  version: 1,
  checkout: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(),
  node: process.version,
  quick,
  methodology: {
    identityFormula: '1796800400000 + cohortOffset + index * 1009',
    discovery: { offset: 0, n: quick ? 2 : discoveryCount },
    holdout: { offset: 10_000_019, n: quick ? 2 : holdoutCount },
    progression: { offset: 20_000_033, n: quick ? 2 : progressionCount, limit: progressionLimit },
  },
  discovery: chosen.map(cell => matrixCell(cell, 0, quick ? 2 : discoveryCount, false, traces)),
  holdout: chosen.map(cell => matrixCell(cell, 10_000_019, quick ? 2 : holdoutCount, true, traces)),
  progression: (['ordinary', 'low-engagement'] as const).flatMap(profile =>
    Array.from({ length: quick ? 2 : progressionCount }, (_, index) => baseSeed + 20_000_033 + index * 1009)
      .flatMap(identity => (['canonical', 'live'] as const).map(engine => progression(identity, profile, engine)))),
  traces,
  failures,
};
process.stdout.write(JSON.stringify(report) + '\n');
