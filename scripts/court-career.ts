/**
 * Whole careers played on court by Auto, from the first set to the Crown: is any part a wall, and does one plan carry a career?
 *
 *   npm run -s career:court -- --from=0 --careers=2 [--plan=balanced|net_pressure|patient_defense|rotate] [--cap=60]
 *   npm run -s career:court -- --plans [--from=0] [--careers=1] [--sets=20]
 *
 * `--plans` takes every pair at the moment a career first meets it and plays that very set with each plan.
 * One line per career: sets and wins per club, longest losing run, home, cash. Auto is not a person: it shows walls and skews only.
 */
import { newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import type { MatchPlan } from '../src/core/match/rallyTrace';
import { archiveModel } from '../src/experimental/bplus/archive';
import { configOf } from '../src/experimental/incrementalV02/state';
import { TRACKS, globalOrdinal, movePrice, price, tierCap } from '../src/experimental/incrementalV02/economy';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import type { CandidateAction } from '../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { FRONTIERS } from '../src/experimental/w181/idleBattlerEngine';
import { canPlayChampion, improveDeltaAxis } from '../src/experimental/w19/deltaEngine';
import { availableSp } from '../src/lib/legacies/progression';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const PLANS = ['balanced', 'net_pressure', 'patient_defense'] as const, AXES = ['power', 'agility', 'control'] as const;
const MINUTE = 60_000;

const STYLE = { balanced: 'balanced', net_pressure: 'attacking', patient_defense: 'defensive' } as const;
function play(setup: SportingSetup) {
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE); let points = 0, won = 0;
  while (!recorder.finished) {
    const point = recorder.newPoint();
    while (!point.result && recorder.withinBudget(point)) point.step(null, null);
    points++; won += Number(point.result?.winner === 'near');
    recorder.complete(point);
  }
  return { recorder, points, won };
}
/** The same first meeting with each plan: share of points and sets. */
function comparePlans(setup: SportingSetup, sets: number) {
  const row = PLANS.map(plan => {
    let points = 0, won = 0, wins = 0;
    for (let k = 0; k < sets; k++) {
      const set = play({ ...setup, seed: `${setup.seed}p${k}`, styles: { ...setup.styles, near: STYLE[plan] } });
      points += set.points; won += set.won; wins += Number(set.recorder.set.winner === 'near');
    }
    return `${plan} ${(100 * won / points).toFixed(1)}% points ${wins}/${sets}`;
  });
  console.log(`club ${setup.frontierIndex + 1}${setup.champion ? ' title' : ''} ${setup.rivalName} (${setup.styles.far}): ${row.join(' | ')}`);
}

async function career(seed: number, plan: string, cap: number, compare = 0) {
  const met = new Set<string>();
  const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true), g = game();
  let s = await game().open(seed);
  const save = () => s.save as IncSave;
  const act = async (action: CandidateAction, must = false) => {
    const result = await g.write(s, action);
    if (result !== 'applied' && must) throw new Error(`${result}: ${JSON.stringify(action)}`);
    if (result === 'applied') s = await game().open(seed);
    return result === 'applied';
  };
  const clubs = FRONTIERS.map(() => ({ sets: 0, wins: 0, titleSets: 0 })), history: string[] = [];
  let lost = 0, longest = 0;
  for (let n = 1; n <= cap && save().delta.cleared < FRONTIERS.length; n++) {
    await act({ type: 'advance', now: save().delta.clockMs + 5 * MINUTE + (n % 12 === 0 ? 480 * MINUTE : 0) });
    await act({ type: 'ext', op: { op: 'collect' } });
    await act({ type: 'ext', op: { op: 'content' } });
    if (n % 6 === 0) await act({ type: 'train', axis: AXES[(n / 6) % 3]! });
    // Home first, with six tenths of the Cash at hand; the rest goes to attributes.
    let budget = save().delta.athlete.economy.cashCents * .6;
    for (;;) {
      const inc = save().inc!, cfg = configOf(inc);
      const track = TRACKS.filter(k => inc.local[k] < tierCap(cfg, inc.tier)).sort((a, b) => inc.local[a] - inc.local[b])[0];
      const cost = track ? price(cfg, globalOrdinal(cfg, inc.tier, inc.local[track])) : movePrice(cfg, inc.tier);
      if (cost === null || cost > budget || !await act({ type: 'ext', op: track ? { op: 'buy', track, count: 1 } : { op: 'move' } })) break;
      budget -= cost;
    }
    for (const axis of AXES) {
      if (improveDeltaAxis(save().delta, axis) !== save().delta) await act({ type: 'develop', change: state => improveDeltaAxis(state, axis) });
    }
    if (availableSp(save().rpg!) > 0) await act({ type: 'allocate', axis: AXES[n % 3]! });
    while (await act({ type: 'buy' }));
    for (const id of save().delta.archive?.owned ?? []) {
      const worth = (model: typeof id) => Object.values(archiveModel(model).bonus).reduce((a, b) => a + b, 0);
      const worn = save().delta.archive!.equipped[archiveModel(id).slot];
      if (!worn || worth(id) > worth(worn)) await act({ type: 'equip', model: id });
    }
    const before = save().delta, title = canPlayChampion(before), club = before.cleared;
    await act({ type: 'prepare', args: [title, (plan === 'rotate' ? PLANS[n % 3]! : plan) as MatchPlan], courtSideV1: 'right' } as CandidateAction, true);
    const setup = preparedLiveSetup(save().delta, save().rpg!)!, reservation = save().reservation!;
    if (compare && !met.has(setup.rivalName)) { met.add(setup.rivalName); comparePlans(setup, compare); }
    const { recorder } = play(setup);
    const record = recorder.build();
    await act({ type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record }, true);
    const settled = (await g.settle(record, reservation)).status;
    if (settled !== 'applied') throw new Error(`settle ${settled}`);
    s = await game().open(seed);
    const won = save().delta.wins > before.wins;
    lost = won ? 0 : lost + 1; longest = Math.max(longest, lost);
    clubs[club]!.sets++; clubs[club]!.wins += Number(won); clubs[club]!.titleSets += Number(title);
    history.push((title ? 'T' : '') + (won ? 'w' : 'l'));
  }
  const end = save();
  console.log(JSON.stringify({ seed: seed - BASE_SEED, plan, crown: end.delta.cleared === FRONTIERS.length, sets: end.delta.matchSeq, wins: end.delta.wins, longest,
    clubs: clubs.map(c => `${c.wins}/${c.sets} (title sets ${c.titleSets})`), home: end.inc!.tier + 1, cash: Math.round(end.delta.athlete.economy.cashCents / 100), items: end.delta.archive?.owned.length, history: history.join(' ') }));
}
async function main() {
  const from = Number(arg('from', '0')), plan = arg('plan', 'balanced');
  if (plan !== 'rotate' && !PLANS.includes(plan as MatchPlan)) throw new Error(`--plan=${PLANS.join('|')}|rotate`);
  for (let i = from; i < from + Number(arg('careers', '2')); i++) await career(BASE_SEED + i, plan, Number(arg('cap', '60')), process.argv.includes('--plans') ? Number(arg('sets', '20')) : 0);
}
void main();
