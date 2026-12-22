import { createContext, useContext, useMemo } from 'react';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { FRONTIERS } from '../w181/idleBattlerEngine';
export { worldEvidence } from './worldLedger';
import { teamRating } from './playerRating';
import { simulateWorld, WEEK_SETS, type WorldState } from './worldAscent';

export type LongTermView = Readonly<{ active: true; world?: WorldState; worldUnavailable?: true; rating: number; crowned: boolean; weekSets: number; effort?: Readonly<Record<string, number>> }>;
const Ctx = createContext<LongTermView | undefined>(undefined);
export const LongTermProvider = Ctx.Provider;
export const useLongTerm = () => useContext(Ctx);

/** A versioned save observation; historical localStorage journals are never read, mutated or adopted. */
export function useLongTermWorld(enabled: boolean, _db: string, save: CandidateSave | undefined): LongTermView | undefined {
  const d = save?.delta, rpg = save?.rpg, inc = (save as { inc?: { bonusEffort?: Record<string, number> } } | undefined)?.inc;
  const rating = d ? teamRating(d, rpg, inc?.bonusEffort, save?.visionLongTermV1===3?3:save?.visionLongTermV1===2?2:true) : 0;
  const crowned=!!d&&d.cleared>=FRONTIERS.length;
  const journal=enabled&&save?.visionLongTermV1?save.worldJournalV1:undefined;
  const world = useMemo(() => journal && journal.weeks.length ? simulateWorld(journal) : undefined, [journal?.identity, journal?.weeks.length]);
  return enabled ? { active: true, rating, ...(inc?.bonusEffort ? { effort: inc.bonusEffort } : {}), crowned,
    ...(crowned&&!journal?{worldUnavailable:true as const}:{}),
    weekSets: journal && d ? journal.ordinary.length % WEEK_SETS : 0, ...(world ? { world } : {}) } : undefined;
}
