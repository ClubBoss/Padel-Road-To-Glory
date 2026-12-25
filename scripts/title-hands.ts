/**
 * Title matches by an imitated hand against Auto. Each career is played by Auto up to a title; the very first title set of every club
 * is then replayed with each kind of hand. A hand decides once per own stroke: after a delay, with an error in what it sees and in
 * where the thumb goes, and sometimes not at all. It says whether playing by hand is a way to win a title. It says nothing about
 * comfort, joy or how fast a real person learns.
 *
 *   node --import tsx --import ./scripts/collection-mastery/ignore-assets.mjs scripts/title-hands.ts [--from=0] [--careers=2] [--sets=40] [--club=2]
 */
import { newGame } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { archiveModel } from '../src/experimental/bplus/archive';
import { configOf } from '../src/experimental/incrementalV02/state';
import { TRACKS, globalOrdinal, movePrice, price, tierCap } from '../src/experimental/incrementalV02/economy';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import { passingRoom } from '../src/experimental/livePractice/placeLaw';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import type { CandidateAction } from '../src/experimental/liveSettlement/candidateCareer';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { FRONTIERS } from '../src/experimental/w181/idleBattlerEngine';
import { canPlayChampion, improveDeltaAxis } from '../src/experimental/w19/deltaEngine';
import { availableSp } from '../src/lib/legacies/progression';

const arg = (name: string, fallback: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3) ?? fallback;
const AXES = ['power', 'agility', 'control'] as const, MINUTE = 60_000;

/** `late`: ticks from the rivals' stroke to the thumb. `sees`: metres of error in where the rivals stand. `aims`: error of the thumb, 1 is a full drag. `uses`: share of own strokes aimed at all. */
type Hand = Readonly<{ late: number; sees: number; aims: number; uses: number; /** Looks for the open side; otherwise the side is a guess. */ looks: boolean }>;
const CLUB = Number(arg('club', '0'));
const HANDS: Readonly<Record<string, Hand | undefined>> = {
  Auto: undefined,
  'first evening': { late: 33, sees: 1.2, aims: .35, uses: .5, looks: false },
  'usual player': { late: 24, sees: .8, aims: .25, uses: .75, looks: true },
  'practised player': { late: 18, sees: .4, aims: .12, uses: .95, looks: true },
};
/** Same numbers on every run. */
function dice(seed: string) {
  let a = [...seed].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);
  const next = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  return { next, bell: () => Math.sqrt(-2 * Math.log(1 - next())) * Math.cos(2 * Math.PI * next()) };
}
type Sum = { points: number; won: number; sets: number; wins: number; own: number; aimed: number };
function play(setup: SportingSetup, hand: Hand | undefined, sum?: Sum) {
  const recorder = new LiveMatchRecorder(setup, CONVERGENCE_SCALE), { next, bell } = dice(setup.seed);
  while (!recorder.finished) {
    const point = recorder.newPoint();
    let last = 0, aim: { x: number; y: number } | null | undefined;
    while (!point.result && recorder.withinBudget(point)) {
      const [me, mate, a, b] = point.athletes as unknown as Array<(typeof point.athletes)[number]>, from = point.events.length;
      const mine = point.ball.hitter === 'far' && point.hits > 0 && !me!.stroke && Math.abs(me!.x - point.ball.x) <= Math.abs(mate!.x - point.ball.x);
      if (point.ball.hitter !== 'far') aim = undefined;
      else if (hand && mine && aim === undefined && point.tick - last >= hand.late) {
        if (next() > hand.uses) aim = null;
        else {
          const seen = [a!, b!].map(r => ({ x: r.x + hand.sees * bell(), z: r.z })), room = (x: number) => passingRoom(me!, { x: x * 4.1, z: -7.5 }, seen);
          const x = hand.looks ? [-.8, -.4, 0, .4, .8].reduce((best, side) => room(side) > room(best) ? side : best) : next() * 1.6 - .8;
          aim = { x: Math.max(-1, Math.min(1, x + hand.aims * bell())), y: Math.max(-1, Math.min(-.35, -.85 + hand.aims * bell())) };
        }
      }
      if (hand && aim && !me!.stroke) point.step(null, aim, { held: true }); else point.step(null, null);
      for (const e of point.events.slice(from)) if (e.kind === 'stroke') {
        last = e.tick;
        if (sum && e.actor === 'alex' && e.incoming) { sum.own++; if (e.resolved === 'pressure') sum.aimed++; }
      }
    }
    if (sum) { sum.points++; sum.won += Number(point.result?.winner === 'near'); }
    recorder.complete(point);
  }
  if (sum) { sum.sets++; sum.wins += Number(recorder.set.winner === 'near'); }
  return recorder;
}
function compareHands(seed: number, setup: SportingSetup, sets: number) {
  for (const [name, hand] of Object.entries(HANDS)) {
    const sum: Sum = { points: 0, won: 0, sets: 0, wins: 0, own: 0, aimed: 0 };
    for (let k = 0; k < sets; k++) play({ ...setup, seed: `${setup.seed}h${k}` }, hand, sum);
    console.log(JSON.stringify({ career: seed - BASE_SEED, club: setup.frontierIndex + 1, rival: setup.rivalName, hand: name, ...sum }));
  }
}

async function career(seed: number, sets: number) {
  const met = new Set<number>();
  const authority = new MemoryAuthority(), game = () => newGame(authority, 'rpg3', false, false, 2, true, true, true, true), g = game();
  let s = await game().open(seed);
  const save = () => s.save as IncSave;
  const act = async (action: CandidateAction, must = false) => {
    const result = await g.write(s, action);
    if (result !== 'applied' && must) throw new Error(`${result}: ${JSON.stringify(action)}`);
    if (result === 'applied') s = await game().open(seed);
    return result === 'applied';
  };
  for (let n = 1; n <= 90 && save().delta.cleared < FRONTIERS.length; n++) {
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
    await act({ type: 'prepare', args: [title, 'balanced'], courtSideV1: 'right' } as CandidateAction, true);
    const setup = preparedLiveSetup(save().delta, save().rpg!)!, reservation = save().reservation!;
    if (title && !met.has(club) && (!CLUB || CLUB === club + 1)) { met.add(club); compareHands(seed, setup, sets); if (CLUB) return; }
    const recorder = play(setup, undefined);
    const record = recorder.build();
    await act({ type: 'checkpoint', checkpoint: recorder.checkpoint(), finished: record }, true);
    const settled = (await g.settle(record, reservation)).status;
    if (settled !== 'applied') throw new Error(`settle ${settled}`);
    s = await game().open(seed);
  }
}
async function main() {
  const from = Number(arg('from', '0'));
  for (let i = from; i < from + Number(arg('careers', '2')); i++) await career(BASE_SEED + i, Number(arg('sets', '40')));
}
void main();
