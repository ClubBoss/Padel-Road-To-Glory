/**
 * The common tool for players (Career World TEST): stats from a name, a rating and a type, and a check that the formula holds.
 *
 *   npm run -s players:table                                   every pair of the game with its rating and type
 *   npm run -s players:table -- --make="Ana Ruiz:wall:1300,Leo Paz:hammer:1300"
 *   npm run -s players:table -- --random=100 --rating=900-1800          a hundred players, only names of seats
 *   npm run -s players:table -- --check [--sets=10] [--from=0]  plays real sets: equal ratings must be equally hard, and a gap must win as often as Elo says
 */
import { newGame, playCareer } from './economy-pilot/playable';
import { BASE_SEED } from './economy-pilot/trace';
import { MemoryAuthority } from '../src/experimental/liveSettlement/authority';
import { CANDIDATE_SLOT, encodeCandidate } from '../src/experimental/liveSettlement/candidateSave';
import { preparedLiveSetup } from '../src/experimental/liveSettlement/deltaAdapter';
import { LiveMatchRecorder } from '../src/experimental/liveSettlement/record';
import { CONVERGENCE_SCALE, type SportingSetup } from '../src/experimental/livePractice/sportingSetup';
import type { IncSave } from '../src/experimental/incrementalV02/extension';
import type { Style } from '../src/experimental/livePractice/simulation';
import { FRONTIERS } from '../src/experimental/w181/idleBattlerEngine';
import { LEAGUE, leaguePair } from '../src/experimental/livePractice/league';
import { makePlayer, rivalFor, TYPES, winChance, type Player, type PlayerType } from '../src/experimental/livePractice/playerFormula';

const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
const kinds = Object.keys(TYPES) as PlayerType[];
const show = (p: Player) => console.log(`${p.name.padEnd(20)} ${String(p.rating).padStart(4)}  ${p.type.padEnd(9)} P${p.axes.power.toFixed(1).padStart(5)} A${p.axes.agility.toFixed(1).padStart(5)} C${p.axes.control.toFixed(1).padStart(5)}  ${p.style.padEnd(9)} better at: ${Object.keys(p.perk).join(', ') || '-'}`);

/** The match only admits real pairs, so each type is played under the name of a pair of that type. */
const STAND_IN: Readonly<Record<PlayerType, string>> = { allround: 'Marcos & Elena', hammer: 'Bruno & Alba', wall: 'Nadia & Victor', maestro: 'Santi & Clara', hands: 'Lina & Hugo' };
async function base(): Promise<SportingSetup> {
  let save: IncSave | undefined;
  await playCareer(BASE_SEED, 'returning', 'rpg3', 14, 'mixed', s => { save = s; }, [14], .6, 'top', undefined, false, 2, true, false, { reputation: true, projects: true, world: true, unified: true });
  const a = new MemoryAuthority(); await a.adopt(CANDIDATE_SLOT, encodeCandidate(save!));
  const c = newGame(a, 'rpg3', false, false, 2, true, true, true, true), r = await c.writeSnapshot(await c.open(BASE_SEED), { type: 'prepare', args: [false, 'balanced', undefined, false, undefined] });
  if (r.status !== 'applied') throw new Error(r.status);
  return preparedLiveSetup(r.snapshot.save.delta, r.snapshot.save.rpg)!;
}
async function check() {
  const sets = Number(arg('sets') ?? 10), from = Number(arg('from') ?? 0), setup = await base();
  const run = (own: number, rival: number, type: PlayerType, plans: readonly Style[] = ['attacking', 'balanced', 'defensive']) => {
    const hero = makePlayer({ name: 'You', rating: own, type: 'allround' }), foe = makePlayer({ name: 'Rival', rating: rival, type }); let points = 0, won = 0, wins = 0, n = 0;
    for (const near of plans) for (let k = from; k < from + sets; k++) {
      const match = new LiveMatchRecorder({ ...setup, seed: `${setup.seed}p${k}`, rivalName: STAND_IN[type], frontierIndex: Math.max(0, FRONTIERS.findIndex(f => f.ordinaryRivals.some(r => r.name === STAND_IN[type]))), styles: { near, far: foe.style }, athletes: setup.athletes.map((x, i) => ({ ...x, effective: i < 2 ? hero.axes : foe.axes })) as unknown as SportingSetup['athletes'] }, CONVERGENCE_SCALE);
      while (!match.finished) { const p = match.newPoint(); while (!p.result && match.withinBudget(p)) p.step(null); if (!p.result) break; points++; won += Number(p.result.winner === 'near'); match.complete(p); }
      n++; wins += Number(match.set.winner === 'near');
    }
    return { points, won, wins, n };
  };
  if (process.argv.includes('--plans')) { for (const x of [1050, 1300, 1600]) for (const type of ['hammer', 'allround', 'wall'] as const) for (const near of ['attacking', 'balanced', 'defensive'] as const) { const r = run(x, x, type, [near]); console.log('EQ', `${type}<-${near}`, x, r.won, r.points, r.wins, r.n); } return; }
  if (!process.argv.includes('--gaps')) for (const x of [950, 1200, 1450, 1700]) for (const type of kinds) { const r = run(x, x, type); console.log('EQ', x, type, r.won, r.points, r.wins, r.n); }
  if (!process.argv.includes('--types')) for (const x of [1050, 1250, 1450]) for (const gap of [-300, -200, -100, 0, 100, 200]) { const r = run(x, x - gap, 'allround'); console.log('GAP', x, gap, r.won, r.points, r.wins, r.n); }
}
async function main() {
  if (process.argv.includes('--check')) return check();
  const make = arg('make'), random = Number(arg('random') ?? 0);
  if (make) return make.split(',').forEach(one => { const [name, type, rating] = one.split(':'); if (!name || !kinds.includes(type as PlayerType) || !Number.isFinite(Number(rating))) throw new Error(`Use name:type:rating with one of ${kinds.join(', ')}`); show(makePlayer({ name, type: type as PlayerType, rating: Number(rating) })); });
  if (random) { const [low, high] = (arg('rating') ?? '900-1800').split('-').map(Number) as [number, number]; for (let i = 0; i < random; i++) show(makePlayer({ name: `Player ${i + 1}`, type: kinds[i % kinds.length]!, rating: Math.round(low + (high - low) * i / Math.max(1, random - 1)) })); return; }
  for (const name of Object.keys(LEAGUE)) show(leaguePair(name)!);
  console.log('\nyour rating   rival for a 75% / 60% / 45% set'); for (const r of [800, 1000, 1200, 1400, 1600, 1800]) console.log(String(r).padStart(11), '  ', [.75, .6, .45].map(c => String(rivalFor(r, c)).padStart(5)).join(' '));
  console.log('\nrating gap    chance to win a set'); for (const g of [-300, -200, -100, 0, 100, 200, 300]) console.log(String(g).padStart(10), '  ', `${(100 * winChance(1300 + g, 1300)).toFixed(0)}%`);
}
void main();
