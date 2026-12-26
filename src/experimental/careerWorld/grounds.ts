import type { Ground } from '../livePractice/ground';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';

/**
 * Where the next set is played once the Crown is won. A career used to stay in one hall for good; now it goes back to the clubs it came from.
 * - a pair that comes for the Crown plays it at the club it chose, the same one whenever it comes;
 * - an evening with a pair of an earlier club is played at that club;
 * - the two Arena pairs move together through the four clubs, two sets at each, and are never at the same one;
 * - an Arena tour has three stages at three clubs, and every new tour starts one club further;
 * - the three first medals and the World League stay in the Arena; each cup on the way to the World Cup has its own home.
 */
export type NextSet = Readonly<{ event?: DeltaArenaEvent; rival?: string; revisit?: number; /** Id of a pair that came for the Crown. */ call?: string; ranked?: 'league' | 'open' | 'regional' | 'national' | 'world' }>;
export const CUP_HOME = { league: 3, open: 0, regional: 1, national: 2, world: 3 } as const satisfies Record<string, Ground>;
const turn = (n: number): Ground => ((n % 4) + 4) % 4 as Ground;

export function groundOf(d: Pick<DeltaState, 'cleared' | 'matchSeq' | 'tour' | 'arenaMedals'>, next: NextSet): Ground | undefined {
  if (d.cleared < FRONTIERS.length) return undefined;
  if (next.ranked) return CUP_HOME[next.ranked];
  if (next.call) return turn(Number(next.call.slice(1)));
  if (next.revisit !== undefined) return turn(next.revisit);
  if (next.event) {
    if (!deltaTourUnlocked(d as DeltaState)) return 3;
    const sum = (x?: Readonly<Record<string, number>>) => Object.values(x ?? {}).reduce((a, b) => a + b, 0);
    return turn(sum(d.tour?.completed) + sum(d.tour?.eliteCompleted) + DELTA_ARENA_EVENTS.indexOf(next.event));
  }
  const pair = FRONTIERS.at(-1)!.ordinaryRivals.findIndex(r => r.name === next.rival);
  return pair < 0 ? undefined : turn(Math.floor(d.matchSeq / 2) + 2 * pair);
}

type Draft = NonNullable<DeltaState['draft']>;
/** The same for a set that has just been prepared, from what the set itself says. */
export function groundOfDraft(d: DeltaState, draft: Draft): Ground | undefined {
  const cup = draft.rankedCupEventV1?.format;
  return groundOf(d, { rival: draft.rivalName, ...(draft.callV1 ? { call: draft.callV1.id } : {}), ...(draft.arenaEvent ? { event: draft.arenaEvent } : {}), ...(draft.clubRevisitV1 ? { revisit: draft.clubRevisitV1.club } : {}),
    ...(draft.rankedEventV1 ? { ranked: 'league' as const } : cup ? { ranked: cup === 'cup-world-v1' ? 'world' as const : cup === 'cup-national-v1' ? 'national' as const : cup === 'cup-regional-v1' ? 'regional' as const : 'open' as const } : {}) });
}
