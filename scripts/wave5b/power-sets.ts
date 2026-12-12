// MODE=discovery|holdout N=96 SHOW=primary|axes: paired real stage setups and the Wave V.A set recorder.
import { mean, paired, playSet, ptShare, stageSetup, STAGE_IDS, type Axes, type SetMetrics } from '../wave5/lib';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE, PHYSICAL_PROGRESSION_SCALE, type ScaleId } from '../../src/experimental/livePractice/sportingSetup';
import type { PracticePoint } from '../../src/experimental/livePractice/simulation';

const mode = process.env.MODE === 'holdout' ? 'holdout' : 'discovery';
const n = Number(process.env.N ?? 96);
const axisOnly = process.env.SHOW === 'agility';
const axes = process.env.SHOW === 'axes' || axisOnly;
const stages = process.env.STAGE ? STAGE_IDS.filter(stage => stage === process.env.STAGE) : STAGE_IDS;
const key = process.env.SEED_TAG ?? 'corrected';
const scalePairs = [[PHYSICAL_COORDINATION_SCALE, PHYSICAL_POWER_V1_SCALE], [PHYSICAL_PROGRESSION_SCALE, PHYSICAL_POWER_V2_SCALE]] as const;
const shotMetrics = ['attacks', 'shortSmashes', 'shortPace', 'taken', 'winners', 'faults', 'returns', 'fastShort', 'overCap', 'coverage', 'othersAttacks'] as const;
type Shots = Record<(typeof shotMetrics)[number], number>;
type Result = SetMetrics & Shots;
function attempt(totals: Shots, point: PracticePoint) {
  let short = false;
  for (const event of point.events) {
    if (event.kind === 'coverage') totals.coverage++;
    if (event.kind === 'stroke') {
      if (short && event.actor !== 'alex' && event.actor !== 'mateo') totals.returns++;
      short = false;
      if (event.reach === 0) continue;
      if (event.action === 'smash' && event.speed > 34 + 1e-7 || event.action === 'bandeja' && event.speed > 22 + 1e-7) totals.overCap++;
      if (event.actor !== 'alex') {
        totals.othersAttacks += Number(Boolean(event.powerAttack));
        continue;
      }
      if (event.action !== 'smash') continue;
      totals.attacks++;
      if (!event.target || Math.abs(event.target.z) >= 6 || event.resolved === 'finesse') continue;
      short = true;
      totals.shortSmashes++;
      totals.shortPace += event.speed;
      totals.taken += Number(Boolean(event.powerAttack));
      totals.fastShort += Number(event.speed >= 24);
    }
    if (short && event.kind === 'point') {
      totals.winners += Number(event.terminal?.kind === 'winner' && event.terminal.actor === 'alex');
      totals.faults += Number(event.terminal?.actor === 'alex' && event.terminal.kind.endsWith('error'));
    }
  }
}
function play(setup: ReturnType<typeof stageSetup>['setup'], scale: ScaleId, seed: number): Result | null {
  const shots = Object.fromEntries(shotMetrics.map(key => [key, 0])) as Shots;
  const result = playSet(setup, scale, seed, 'idle', point => attempt(shots, point));
  if (!result) return null;
  shots.shortPace /= Math.max(1, shots.shortSmashes);
  return { ...result, ...shots };
}
const measures = ['win', 'gameMargin', 'scoredPointMargin', 'scoredPointShare', 'strokes', 'whiffs', 'recovery', 'rally', ...shotMetrics] as const;
for (const stage of stages) for (const scales of scalePairs) {
  if (axes && scales[0] !== PHYSICAL_COORDINATION_SCALE) continue;
  const base = stageSetup(stage).setup;
  const [hero, ...others] = base.athletes;
  const rows = Array.from({ length: n }, (_, i) => {
    const setup = { ...base, seed: base.seed + ':vb-' + key + ':' + mode + ':' + i };
    const gains = axes ? (axisOnly ? [{ agility: 5 }] : [{ agility: 5 }, { control: 5 }]) : [{ power: 1 }, { power: 5 }];
    const changes: Partial<Axes>[] = [{}, ...gains];
    return scales.map(scale => changes.map(gain => {
      const effective = { ...hero.effective };
      for (const [axis, value] of Object.entries(gain)) effective[axis as keyof typeof effective] += value!;
      return play({ ...setup, athletes: [{ ...hero, effective }, ...others] }, scale, i);
    }));
  });
  const completed = rows.filter(row => row.flat().every(Boolean)) as Result[][][];
  const report = scales.map((scale, side) => (axisOnly ? [0, 1] : [0, 1, 2]).map(change => {
    const results = completed.map(row => row[side]![change]!);
    const control = completed.map(row => row[0]![change]!);
    const get = (r: Result, key: typeof measures[number] | 'pointShare') => key === 'pointShare' ? ptShare(r) : r[key];
    return {
      scale, change, absolute: Object.fromEntries([...measures, 'pointShare' as const].map(key => [key, +mean(results.map(r => get(r, key))).toFixed(4)])),
      executionDelta: Object.fromEntries([...measures, 'pointShare' as const].map(key => [key, paired(results.map(r => get(r, key)), control.map(r => get(r, key)))])),
      marginalContrast: Object.fromEntries(['win', 'gameMargin', 'scoredPointMargin', 'scoredPointShare', 'pointShare', 'fastShort', 'shortPace'].map(key => {
        const read = (r: Result) => get(r, key as typeof measures[number] | 'pointShare');
        const marginal = (row: Result[][], version: number) => read(row[version]![change]!) - read(row[version]![0]!);
        return [key, paired(completed.map(row => marginal(row, side)), completed.map(row => marginal(row, 0)))];
      })),
      developmentDelta: Object.fromEntries(['win', 'gameMargin', 'scoredPointMargin', 'scoredPointShare', 'pointShare', 'fastShort', 'shortPace'].map(key => {
        const read = (r: Result) => get(r, key as typeof measures[number] | 'pointShare');
        return [key, paired(results.map(read), completed.map(row => read(row[side]![0]!)))];
      })),
    };
  }));
  console.log(JSON.stringify({ stage, mode, axes, n, completed: completed.length, hero, report }));
}
