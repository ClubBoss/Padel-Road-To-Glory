/**
 * What should lifting the thumb before the ball mean? Whole sets of a simulated thumb that holds a drive and lifts it early:
 * `drop` forgets the aim (before), `keep` holds aim and strength until the stroke (now), `fill` lets the strength fill on without the
 * thumb, `swing` swings at the moment of lifting, `hold` never lifts. Also a thumb that keeps from the first possible moment.
 *
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/kept-aim.ts [--sets=300] [--way=drop|keep|fill|swing|hold] [--late]
 */
import { newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const SETS = Number(arg('sets', '300')), LATE = process.argv.includes('--late') ? 8 : 0;
type Way = 'drop' | 'keep' | 'fill' | 'swing' | 'hold';

function play(setup: SportingSetup, way: Way, down: number, sum: { points: number; won: number; aimed: number; strokes: number; charge: number; whiffs: number }): void {
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!recorder.finished) {
    const point = recorder.newPoint();
    let held = 0;
    while (!point.result && recorder.withinBudget(point)) {
      const alex = point.athletes[0]!, from = point.events.length, last = point.events.filter(e => e.kind === 'stroke').at(-1)?.tick ?? 0;
      const mine = Math.abs(alex.x - point.ball.x) <= Math.abs(point.athletes[1]!.x - point.ball.x);
      const wants = point.ball.hitter === 'far' && point.hits > 0 && !alex.stroke && (held > 0 || mine && point.tick - last >= 18);
      held = wants ? held + 1 : 0;
      const lifted = held > down && way !== 'hold', on = held > 0 && (!lifted || way === 'keep' || way === 'fill');
      const aim = { x: point.athletes[2]!.x + point.athletes[3]!.x > 0 ? -.8 : .8, y: -1 };
      point.step(null, on ? aim : null, { held: on, ...(on && lifted && way === 'keep' ? { kept: true as const } : {}), ...(way === 'swing' && held === down + 1 ? { swing: null } : {}) });
      for (const e of point.events.slice(from)) {
        if (e.kind === 'whiff') sum.whiffs++;
        if (e.kind !== 'stroke' || e.actor !== 'alex' || !e.incoming) continue;
        sum.strokes++;
        if (e.resolved === 'pressure') { sum.aimed++; sum.charge += e.preparation ?? 0; }
      }
    }
    sum.points++; sum.won += Number(point.result?.winner === 'near');
    recorder.complete(point);
  }
}

async function main() {
  const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true);
  let state = await game().open(BASE_SEED);
  await game().write(state, { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'right' } as Parameters<ReturnType<typeof game>['write']>[1]);
  state = await game().open(BASE_SEED);
  const { kitLawV1: _kit, ...first } = preparedLiveSetup(state.save.delta, state.save.rpg!)!;
  const base = { ...first, chargeLawV1: 1 as const, athletes: first.athletes.map(a => ({ ...a, effective: { power: a.effective.power + LATE, agility: a.effective.agility + LATE, control: a.effective.control + LATE } })) } as unknown as SportingSetup;
  const ways: Way[] = ['drop', 'keep', 'fill', 'swing', 'hold'];
  for (const way of ways.filter(w => arg('way', w) === w)) for (const down of way === 'hold' ? [0] : [8, 20, 32]) {
    const sum = { points: 0, won: 0, aimed: 0, strokes: 0, charge: 0, whiffs: 0 };
    for (let k = 0; k < SETS; k++) play({ ...base, seed: `${base.seed}k${k}` }, way, down, sum);
    console.log(way, way === 'hold' ? '' : `lifted after ${(down / 60).toFixed(2)} s`, `points ${(100 * sum.won / sum.points).toFixed(1)}% of ${sum.points}, aimed ${(100 * sum.aimed / Math.max(1, sum.strokes)).toFixed(0)}% of ${sum.strokes} own strokes, charge ${(sum.charge / Math.max(1, sum.aimed)).toFixed(2)}, missed swings ${sum.whiffs}`);
  }
}
void main();
