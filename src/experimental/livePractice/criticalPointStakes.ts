import type {MatchFormat} from './courtLaw';
import type {liveSetStatus} from './goldenPoint';
import type {Team} from './ball';
type Status=Omit<ReturnType<typeof liveSetStatus>, 'golden'>&{golden?:boolean;format?:MatchFormat};
type T=(en:string,ru:string)=>string;
export type CriticalStake=Readonly<{kind:'set'|'break'|'golden';side:Team;/** The whole match hangs on it: a match shortened by court law 1. */match?:true}>;
export type CriticalBeat=Readonly<{stake:CriticalStake;winner:Team;converted:boolean}>;
/** Display-only: classify existing authoritative score, not a separate scorer. */
export function criticalPointStake(s:Status|undefined):CriticalStake|undefined {
 if(!s||s.winner)return;
 if(s.setPoint)return {kind:'set',side:s.setPoint,...(s.format?{match:true as const}:{})};
 if(s.tieBreak)return;
 const receiver:Team=s.server==='alex'||s.server==='mateo'?'far':'near';
 if(s.golden)return {kind:'golden',side:receiver};
 if(s.points[receiver==='near'?0:1]==='40')return {kind:'break',side:receiver};
}
/** A first fault changes the serve attempt, not the score. Never announce a save or break from it. */
export function criticalPointBeat(previous:Status|undefined,next:Status,winner:Team):CriticalBeat|undefined {
 if(next.fault==='fault')return;
 const stake=criticalPointStake(previous);if(!stake)return;
 const converted=winner===stake.side;
 if(converted&&(stake.kind==='break'||stake.kind==='golden')){
  const i=winner==='near'?0:1;if(next.games[i]!==previous!.games[i]+1)return;
 }
 if(converted&&stake.kind==='set'&&next.winner!==winner)return;
 return {stake,winner,converted};
}
export function criticalPointLabel(stake:CriticalStake,t:T):string {
 if(stake.kind==='golden')return stake.side==='near'?t('Golden · break chance','Золотое · шанс брейка'):t('Golden · hold serve','Золотое · удержать подачу');
 if(stake.kind==='break')return stake.side==='near'?t('Break point','Брейк-пойнт'):t('Rival break point','Брейк-пойнт соперников');
 if(stake.match)return stake.side==='near'?t('Match point','Матчбол'):t('Rival match point','Матчбол соперников');
 return stake.side==='near'?t('Set point','Сетбол'):t('Rival set point','Сетбол соперников');
}
export function criticalBeatLabel(beat:CriticalBeat,t:T):string {
 if(beat.stake.match)return beat.converted?t('Match point converted','Матчбол реализован'):t('Match point saved','Матчбол отыгран');
 if(beat.stake.kind==='set')return beat.converted?t('Set point converted','Сетбол реализован'):t('Set point saved','Сетбол отыгран');
 if(beat.converted)return beat.winner==='near'?t('Break secured','Брейк взят'):t('Rivals break serve','Соперники взяли брейк');
 if(beat.stake.kind==='golden')return beat.winner==='near'?t('Serve held on golden point','Подача удержана на золотом'):t('Rivals hold on golden point','Соперники удержали подачу');
 return beat.winner==='near'?t('Break point saved','Брейк-пойнт отыгран'):t('Rivals save break point','Соперники отыграли брейк-пойнт');
}
