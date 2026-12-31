import type { LivePoint } from '../livePractice/liveObjectives';
import type { PracticeEvent } from '../livePractice/simulation';
import type { ShotDrill } from '../livePractice/ShotDrillResult';
import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { DeltaState } from '../w19/deltaEngine';

type Stroke=Extract<PracticeEvent,{kind:'stroke'}>;
export type PracticeUse={drill:ShotDrill;kph:number;flight:'bounce'|'reply';pointWon:boolean};
export type PracticeTransfer=PracticeUse & {afterPractice:boolean};
export type PracticeTransferReview={rival:string;uses:PracticeTransfer[]};
/** A manual command actually resolved as the shot. Auto, partner strokes and
 * an aim which was downgraded by the sporting engine cannot count. */
function kind(s:Stroke):ShotDrill|undefined {
  if(s.actor!=='alex'||s.incoming<=0||!s.requested||s.requested!==s.resolved)return;
  if(s.offGlass)return s.action==='glass_recover_fh'||s.action==='glass_recover_bh'?'glass':undefined;
  if(s.action==='lob'&&s.requested==='finesse')return 'lob';
  if(s.action==='smash'&&s.requested==='pressure')return 'smash';
  if((s.action==='volley_fh'||s.action==='volley_bh')&&s.requested==='pressure')return 'volley';
}
/** Read a directly observed far-side landing or legal far return after contact.
 * Do not infer a landed shot from a later point victory or another racket. */
export function observePracticeUse(points:readonly LivePoint[],drills:readonly ShotDrill[]):PracticeUse[]{
  const shown=new Map<ShotDrill,PracticeUse>();
  for(const point of points){
    if(point.events.at(-1)?.kind!=='point') continue;
    for(let i=0;i<point.events.length;i++){
      const e=point.events[i];
      if(e?.kind!=='stroke')continue;
      const drill=kind(e);
      if(!drill||!drills.includes(drill)||shown.has(drill))continue;
      for(const next of point.events.slice(i+1)){
        if(next.kind==='point'||next.kind==='serve')break;
        if(next.kind==='stroke'){
          if((next.actor==='mia'||next.actor==='leo')&&next.incoming>0&&next.z<0)
            shown.set(drill,{drill,kph:Math.round(e.speed*3.6),flight:'reply',pointWon:point.result.winner==='near'});
          break;
        }
        if(next.kind==='surface'){
          if(next.surface==='floor'&&next.team==='far')
            shown.set(drill,{drill,kph:Math.round(e.speed*3.6),flight:'bounce',pointWon:point.result.winner==='near'});
          // A direct glass/wall/net before a legal bounce is not a proven good shot.
          break;
        }
      }
    }
  }
  return drills.flatMap(d=>{const x=shown.get(d);return x?[x]:[];});
}
/** Only the exact latest credited ordinary Live set can be replayed on demand.
 * The local note is presentation chronology, never sporting authority. */
export function reviewPracticeTransfer(state:DeltaState,stars:readonly ShotDrill[],after:Partial<Record<ShotDrill,number>>,record?:LiveMatchRecord,credit?:string):PracticeTransferReview|undefined {
  if(!stars.length||!record||!credit||record.matchId!==credit||state.draft||state.tour?.active||!state.matchSeq||
    record.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}`||record.setup.seed!==record.slot||record.setup.seq!==state.matchSeq||
    record.scale!==CONVERGENCE_SCALE||record.setup.unifiedAlphaV1!==1||record.setup.champion||record.setup.bo3Leg||
    record.setup.rankedCupEventV1||record.setup.rankedEventV1)return;
  const verified=verifyLiveRecord(record);
  if(!verified.ok)return;
  const uses=observePracticeUse(verified.points,stars).map(use=>({...use,afterPractice:typeof after[use.drill]==='number'&&after[use.drill]!<record.setup.seq}));
  return {rival:record.setup.rivalName||'the last pair',uses};
}
