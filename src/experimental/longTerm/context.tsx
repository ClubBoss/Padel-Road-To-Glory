import { createContext, useContext, useMemo } from 'react';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { worldEvidence } from './worldLedger';
export { worldEvidence } from './worldLedger';
import { teamRating } from './playerRating';
import { recordWorld, simulateWorld, WEEK_SETS, type WorldJournal, type WorldState } from './worldAscent';

export type LongTermView = Readonly<{ active: true; durableWorld?:true; rankedCompetition?:true; world?: WorldState; worldUnavailable?: true; rating: number; crowned: boolean; weekSets: number; effort?: Readonly<Record<string, number>> }>;
const Ctx = createContext<LongTermView | undefined>(undefined);
export const LongTermProvider = Ctx.Provider;
export const useLongTerm = () => useContext(Ctx);

/** Marker3 uses only its authoritative versioned journal. Marker1/2 retain their existing
 * isolated local projection cache; it is never read or adopted by marker3. */
export function useLongTermWorld(enabled: boolean, db: string, save: CandidateSave | undefined): LongTermView | undefined {
  const d = save?.delta, rpg = save?.rpg, inc = (save as { inc?: { bonusEffort?: Record<string, number> } } | undefined)?.inc;
  const rating = d ? teamRating(d, rpg, inc?.bonusEffort, (save?.visionLongTermV1===3||save?.visionLongTermV1===4||(save?.visionLongTermV1===5||save?.visionLongTermV1===6))?3:save?.visionLongTermV1===2?2:true) : 0;
  const crowned=!!d&&d.cleared>=FRONTIERS.length;
  const durable=save?.visionLongTermV1===3||save?.visionLongTermV1===4||(save?.visionLongTermV1===5||save?.visionLongTermV1===6);
  const legacy=useMemo(():WorldJournal|undefined=>{
    if(!enabled||!save||!crowned||durable)return;
    const e=worldEvidence(save);if(!e)return;
    try {const key=db+':world-journal',raw=localStorage.getItem(key),before=raw===null?null:JSON.parse(raw)??undefined;
      const next=recordWorld(before,e,rating);if(!next)return;
      if(next!==before)localStorage.setItem(key,JSON.stringify(next));return next;
    }catch{return;}
  },[enabled,db,save,crowned,rating,durable]);
  const journal=enabled&&durable?save?.worldJournalV1:legacy;
  const world=useMemo(()=>journal&&journal.weeks.length?simulateWorld(journal):undefined,[journal]);
  const weekSets=durable?(save?.worldJournalV1?.ordinary.length??0)%WEEK_SETS:legacy&&d?(d.matchSeq-legacy.startSeq)%WEEK_SETS:0;
  return enabled?{active:true,...((save?.visionLongTermV1===5||save?.visionLongTermV1===6)?{rankedCompetition:true as const}:{}),...(durable?{durableWorld:true as const}:{}),rating,...(inc?.bonusEffort?{effort:inc.bonusEffort}:{}),crowned,
    ...(crowned&&!journal?{worldUnavailable:true as const}:{}),weekSets,...(world?{world}:{})}:undefined;
}
