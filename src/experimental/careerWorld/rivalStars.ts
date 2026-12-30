import { pairsOf } from '../liveSettlement/threePairRoster';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_ARENA_RIVALS, type DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { rivalStep } from './ambition';
import type { RivalMemory, SetFact, WorldBlock } from './model';

/**
 * Four stars for every pair: a win with each of the three plans, and a win without losing a game. After the Crown a career met only
 * five of its fifteen pairs again, because nothing asked for the others. The stars are read from the memory every set already
 * writes, so a career of any age has the ones it earned. They pay nothing and unlock nothing.
 */
export type StarId = MatchPlan | 'clean';
export const STARS: readonly StarId[] = ['balanced', 'net_pressure', 'patient_defense', 'clean'];
export function starsOf(memory: RivalMemory | undefined): readonly StarId[] {
  return memory ? STARS.filter(s => s === 'clean' ? memory.best?.[3] === 0 : (memory.plans[s]?.[0] ?? 0) > 0) : [];
}
const memoryOf = (world: WorldBlock, name: string) => Object.hasOwn(world.rivals, name) ? world.rivals[name] : undefined;

export type BookPair = Readonly<{ name: string; met: boolean; stars: readonly StarId[]; /** The way to a set with them, when one can be arranged now. */ go?: Pick<HorizonGoal, 'route' | 'choice' | 'veteran'> }>;
/** Every pair that can still be met. A club champion is played for the title once, so only the last one, who comes back for title defences, is here. */
export function rivalBook(state: DeltaState, world: WorldBlock): readonly BookPair[] {
  const last = FRONTIERS.length - 1, crowned = state.cleared > last, busy = Boolean(state.draft || state.tour?.active);
  const names = FRONTIERS.slice(0, state.cleared + 1).flatMap(f => [...pairsOf(state, f.index).map(r => ({ name: r.name, past: f.index < Math.min(state.cleared, last) })), ...(f.index === last ? [{ name: f.champion.name, past: false }] : [])]);
  const cups = crowned ? DELTA_ARENA_EVENTS.map(e => ({ name: DELTA_ARENA_RIVALS[e].name, past: false })) : [];
  return [...names, ...cups].flatMap(({ name, past }) => {
    const memory = memoryOf(world, name), met = Boolean(memory) || Boolean(state.world?.rivals && Object.hasOwn(state.world.rivals, name));
    // A pair of an earlier club that was never met cannot be invited later.
    if (past && !met) return [];
    const go = busy ? undefined : rivalStep(state, name);
    return [{ name, met, stars: starsOf(memory), ...(go && (go.choice || go.veteran) ? { go } : {}) }];
  });
}
export const starTally = (book: readonly BookPair[]) => ({ have: book.reduce((n, p) => n + p.stars.length, 0), total: book.length * STARS.length });

/** The stars that this very set has brought. */
export function freshStars(world: WorldBlock, fact: SetFact | undefined): readonly StarId[] {
  const memory = fact?.won ? memoryOf(world, fact.key ?? fact.rival) : undefined;
  if (!fact || !memory || memory.last[0] !== fact.seq) return [];
  return [...(fact.plan && memory.plans[fact.plan]?.[0] === 1 ? [fact.plan] : []), ...(fact.gamesAgainst === 0 && memory.best?.[0] === fact.seq ? ['clean' as const] : [])];
}
