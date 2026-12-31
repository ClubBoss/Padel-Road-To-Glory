import type { DeltaState } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { SetFact, WorldBlock } from './model';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { rematchScoutingRecord } from '../waveX2/RematchScouting';

export type ResultRecognition = Readonly<{
  kind:'three-pairs'|'two-partners'|'three-plans'|'turnaround'|'record-run'|'clean-play'|'best-score'|'clean-win';
  title:string; detail:string;
}>;

const PLANS:readonly MatchPlan[]=['balanced','net_pressure','patient_defense'];
/** A short acknowledgement of a fact already earned, never a new task or award.
 * The current signed result must agree with the durable rival memory. No historic
 * achievement is assigned an invented date and no recognition requires a loss. */
export function resultRecognition(state:DeltaState, world:WorldBlock, fact:SetFact|undefined):ResultRecognition|undefined {
  if(!fact?.won||fact.seq!==state.matchSeq||world.seq!==fact.seq||fact.champion||fact.event||fact.ranked||fact.veteran||state.tour?.active||state.wins<=1)return;
  const key=fact.key??fact.rival, memory=Object.hasOwn(world.rivals,key)?world.rivals[key]:undefined;
  if(!memory||memory.last[0]!==fact.seq||memory.last[1]!==1||memory.last[2]!==fact.gamesFor||memory.last[3]!==fact.gamesAgainst)return;
  const rivals=state.world?.rivals??{}, rival=Object.hasOwn(rivals,key)?rivals[key]:Object.hasOwn(rivals,fact.rival)?rivals[fact.rival]:undefined;
  const score=`${fact.gamesFor}–${fact.gamesAgainst}`;
  // The existing Three different pairs beaten award has no historical date. This
  // transition is known only while the actual third first win is the current set.
  if(rival?.won===1&&Object.values(rivals).filter(r=>r.won>0).length===3&&memory.best?.[0]===fact.seq)
    return {kind:'three-pairs',title:'Three pairs beaten',detail:`${fact.rival} · ${score}`};
  const partners=state.athlete.story.pairHistory??{},partner=fact.partner&&Object.hasOwn(partners,fact.partner)?partners[fact.partner]:undefined;
  if(partner?.wins===1&&Object.values(partners).filter(r=>r.wins>0).length===2)
    return {kind:'two-partners',title:'Wins with two partners',detail:'A different teammate, another win'};
  const planWins=(plan:MatchPlan)=>Object.values(world.rivals).reduce((sum,r)=>sum+(r.plans[plan]?.[0]??0),0);
  if(fact.plan&&planWins(fact.plan)===1&&PLANS.every(p=>planWins(p)>0))
    return {kind:'three-plans',title:'Three winning tactics',detail:'Attack, defence and balance'};
  const moments=(world.moments??[]).filter(m=>m[1]===fact.seq).map(m=>m[0]);
  // A turnaround is celebrated retrospectively; there is no target to lose first.
  if(memory.broke?.[0]===fact.seq||moments.some(id=>id.startsWith('gap-')))
    return {kind:'turnaround',title:'What a turnaround',detail:`${fact.rival} · ${score}`};
  const run=moments.find(id=>/^run-(5|10|15)$/.test(id));
  if(run)return {kind:'record-run',title:`${run.slice(4)} wins in a row`,detail:'Personal best winning streak'};
  if(fact.live&&moments.includes('skill-clean'))
    return {kind:'clean-play',title:'A set without an error',detail:'Your own shots stayed clean'};
  if(memory.best?.[0]===fact.seq&&fact.gamesAgainst===0)
    return {kind:'clean-win',title:'Clean win',detail:`${fact.rival} · ${score}`};
  if(memory.best?.[0]===fact.seq&&rival&&rival.won>1)
    return {kind:'best-score',title:'Best win against this pair',detail:`${fact.rival} · ${score}`};
  return undefined;
}

/** Factual acknowledgment of input in the already validated, credited first Live set.
 * No assertion it landed, decided the point or produced the win; no replay or new settlement. */
export function firstSetContribution(state:DeltaState, rival:string, record:LiveMatchRecord|undefined, credit:string|undefined):string|undefined {
  if(state.matchSeq!==1 || !rematchScoutingRecord(state,rival,record,credit) || !record)return;
  const moved=record.attempts.some(a=>a.inputs.some(i=>i.move && (i.move.x!==0 || i.move.z!==0)));
  const aimed=record.attempts.some(a=>a.inputs.some(i=>[i.aim,i.racket?.swing].some(aim=>aim && (aim.x!==0 || aim.y!==0))));
  const manualShot=record.attempts.some(a=>a.inputs.some(i=>i.racket?.held));
  return aimed ? 'You tried your own aim.' : manualShot ? 'You tried manual racket control.' : moved ? 'You took over movement.' : undefined;
}
