/**
 * Whole sets with a player who holds the drive or the lob, under the earlier preparation and under charge law 1: is a held stroke
 * still worth the same, and does the ball get faster with the charge? The pair moves by Auto; a person will differ.
 *
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/charge-law.ts [--sets=600] [--law=old|new] [--late]
 */
import { newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import type { PracticePoint } from '../src/experimental/livePractice/simulation';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const SETS = Number(arg('sets', '600')), QUARTERS = [0, 1, 2, 3];
type Sum = { points: number; won: number; sets: number; strokes: number; charge: number; speed: number[]; count: number[] };

/** `hold`: ticks after the rival's stroke when the player starts to hold; Infinity plays by Auto. `up`: -1 drive, 1 lob. */
function play(setup: SportingSetup, hold: number, up: number, sum: Sum): void {
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
  while (!recorder.finished) {
    const point: PracticePoint = recorder.newPoint();
    while (!point.result && recorder.withinBudget(point)) {
      const alex = point.athletes[0]!, last = point.events.filter(e => e.kind === 'stroke').at(-1), from = point.events.length;
      const mine = Math.hypot(alex.x - point.ball.x, 0) <= Math.hypot(point.athletes[1]!.x - point.ball.x, 0);
      const holding = Boolean(alex.stroke?.explicit) || point.ball.hitter === 'far' && point.hits > 0 && mine && !alex.stroke && point.tick - (last?.tick ?? 0) >= hold;
      const open = point.athletes[2]!.x + point.athletes[3]!.x > 0 ? -.8 : .8;
      point.step(null, holding ? { x: open, y: up } : null, hold === Infinity ? undefined : { held: holding });
      for (const e of point.events.slice(from)) if (e.kind === 'stroke' && e.actor === 'alex' && alex.stroke?.explicit) {
        const charge = e.preparation ?? 0, quarter = Math.min(3, Math.floor(charge * 4));
        sum.strokes++; sum.charge += charge; sum.count[quarter]!++; sum.speed[quarter]! += Math.hypot(point.ball.vx, point.ball.vy, point.ball.vz);
      }
    }
    sum.points++; sum.won += Number(point.result?.winner === 'near');
    recorder.complete(point);
  }
  sum.sets += Number(recorder.set.winner === 'near');
}

async function main() {
  const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true);
  let state = await game().open(BASE_SEED);
  await game().write(state, { type: 'prepare', args: [false, 'balanced'], courtSideV1: 'right' } as Parameters<ReturnType<typeof game>['write']>[1]);
  state = await game().open(BASE_SEED);
  const { chargeLawV1: _mark, ...first } = preparedLiveSetup(state.save.delta, state.save.rpg!)!;
  // `--late`: everybody eight attribute points further, as after a few clubs.
  const late = process.argv.includes('--late') ? 8 : 0;
  const { kitLawV1: _kit, ...bare } = first;
  const base = late ? { ...bare, athletes: first.athletes.map(a => ({ ...a, effective: { power: a.effective.power + late, agility: a.effective.agility + late, control: a.effective.control + late } })) } as unknown as SportingSetup : first as SportingSetup;
  for (const law of ['old', 'new'].filter(l => arg('law', l) === l)) for (const [hold, up] of [[Infinity, -1], [0, -1], [18, -1], [30, -1], [0, 1], [18, 1]] as const) {
    const sum: Sum = { points: 0, won: 0, sets: 0, strokes: 0, charge: 0, speed: [0, 0, 0, 0], count: [0, 0, 0, 0] };
    const setup = law === 'new' ? { ...base, chargeLawV1: 1 as const } : base;
    for (let k = 0; k < SETS; k++) play({ ...setup, seed: `${base.seed}c${k}` }, hold, up, sum);
    console.log(law, hold === Infinity ? 'auto' : `${up < 0 ? 'drive' : 'lob'} held from ${hold}`, `points ${(100 * sum.won / sum.points).toFixed(1)}% of ${sum.points}, sets ${sum.sets}/${SETS}`,
      sum.strokes ? `charge ${(sum.charge / sum.strokes).toFixed(2)}, ball m/s by quarter of the charge: ${QUARTERS.map(q => sum.count[q] ? `${(sum.speed[q]! / sum.count[q]!).toFixed(1)} (${sum.count[q]})` : '-').join(' ')}` : '');
  }
}
void main();
