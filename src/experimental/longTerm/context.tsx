import { createContext, useContext, useMemo } from 'react';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { worldEvidence } from './worldLedger';
export { worldEvidence } from './worldLedger';
import {premiumSport4Enabled} from './flag';
import {kitView,type KitView} from './kitView';
import { teamRating } from './playerRating';
import {actualWorldRanking,worldStart,type ActualWorldRanking} from './actualWorldRanking';
import { recordWorld, simulateWorld, WEEK_SETS, type WorldJournal, type WorldState } from './worldAscent';

export type LongTermView = Readonly<{ active: true; durableWorld?:true; rankedCompetition?:true; actualCompetitionWorld?:true; actualRank?:ActualWorldRanking;/** The world list before the first event of a crowned player. */startRank?:Pick<ActualWorldRanking,'ranking'>; kit?:KitView; world?: WorldState; worldUnavailable?: true; rating: number; crowned: boolean; weekSets: number; effort?: Readonly<Record<string, number>> }>;
const Ctx = createContext<LongTermView | undefined>(undefined);
export const LongTermProvider = Ctx.Provider;
export const useLongTerm = () => useContext(Ctx);

/** Marker3 uses only its authoritative versioned journal. Marker1/2 retain their existing
 * isolated local projection cache; it is never read or adopted by marker3. */
export function useLongTermWorld(enabled: boolean, db: string, save: CandidateSave | undefined): LongTermView | undefined {
  const d = save?.delta, rpg = save?.rpg, inc = (save as { inc?: { bonusEffort?: Record<string, number> } } | undefined)?.inc;
  const rating = d ? teamRating(d, rpg, inc?.bonusEffort, (save?.visionLongTermV1===3||save?.visionLongTermV1===4||(save?.visionLongTermV1===5||save?.visionLongTermV1===6||save?.visionLongTermV1===7))?3:save?.visionLongTermV1===2?2:true) : 0;
  const crowned=!!d&&d.cleared>=FRONTIERS.length;
  const durable=save?.visionLongTermV1===3||save?.visionLongTermV1===4||(save?.visionLongTermV1===5||save?.visionLongTermV1===6||save?.visionLongTermV1===7);
  const legacy=useMemo(():WorldJournal|undefined=>{
    if(!enabled||!save||!crowned||durable)return;
    const e=worldEvidence(save);if(!e)return;
    try {const key=db+':world-journal',raw=localStorage.getItem(key),before=raw===null?null:JSON.parse(raw)??undefined;
      const next=recordWorld(before,e,rating);if(!next)return;
      if(next!==before)localStorage.setItem(key,JSON.stringify(next));return next;
    }catch{return;}
  },[enabled,db,save,crowned,rating,durable]);
  const journal=enabled&&durable?save?.worldJournalV1:legacy;
  const actualCompetitionWorld=save?.visionLongTermV1===6||save?.visionLongTermV1===7;
  const world=useMemo(()=>!actualCompetitionWorld&&journal&&journal.weeks.length?simulateWorld(journal):undefined,[journal,actualCompetitionWorld]);
  // Completed signed receipts are immutable. Minute Home ticks and opening a bracket do not rerun the 96-pair simulation.
  const mini=save?.rankedWorldV1,cup=save?.rankedCupV1,id=save?.identity;
  const miniCount=mini?.completed.length??0,cupCount=cup?.completed.length??0;
  const miniLast=mini?.completed.at(-1)?.legs.at(-1)?.matchId,cupLast=cup?.completed.at(-1)?.legs.at(-1)?.matchId;
  const actualRank=useMemo(()=>actualCompetitionWorld&&id?actualWorldRanking(mini,cup,id):undefined,[actualCompetitionWorld,id,miniCount,cupCount,miniLast,cupLast]);
  const entering=actualCompetitionWorld&&crowned&&!actualRank;
  const startRank=useMemo(()=>entering&&id?worldStart(id):undefined,[entering,id]);
  const weekSets=durable?(save?.worldJournalV1?.ordinary.length??0)%WEEK_SETS:legacy&&d?(d.matchSeq-legacy.startSeq)%WEEK_SETS:0;
  const premium4=typeof location!=='undefined'&&premiumSport4Enabled(new URLSearchParams(location.search));
  const kit=useMemo(()=>premium4&&save?.visionLongTermV1===7&&crowned?kitView(d?.archive):undefined,[premium4,save?.visionLongTermV1,crowned,d?.archive]);
  return enabled?{active:true,...(kit?{kit}:{}),...((save?.visionLongTermV1===5||save?.visionLongTermV1===6||save?.visionLongTermV1===7)?{rankedCompetition:true as const}:{}),...(durable?{durableWorld:true as const}:{}),...(actualCompetitionWorld?{actualCompetitionWorld:true as const,...(actualRank?{actualRank}:startRank?{startRank}:{})}:{}),rating,...(inc?.bonusEffort?{effort:inc.bonusEffort}:{}),crowned,
    ...(!actualCompetitionWorld&&crowned&&!journal?{worldUnavailable:true as const}:{}),weekSets,...(world?{world}:{})}:undefined;
}
