import { taskPPForSet } from '../careerWorld/taskPPTest';
import { pilotRewardForSet } from '../economyPilot/rewards';
import { archivePrice, archivePurchaseAllowed, archiveTier } from '../bplus/archive';
import type { VerifiedLivePpBlock } from '../liveSettlement/candidateSave';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { CourtSide } from '../../core/types';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { developmentMatchMode } from './developmentMatchReturn';
import { developmentPreparationTarget } from './rematchPreparation';
import type { DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { setOutcome } from './economyCopy';
import { earnedCaseForLastSet,matchIntent,type NextMatch } from './waveX2Model';

/** Read-only case offer from the current exact ordinary receipt. No purchase,
 * reservation or reward claim. The previous balance is reconstructible only
 * if no later purchase was committed in this match sequence. */
export function resultCaseOpportunity(state:DeltaState,reward:WaveXRewardInfo,proof:{
  record?:LiveMatchRecord; resultPP?:number; block?:VerifiedLivePpBlock;
}) {
  const a=state.archive;
  if(!a||a.mode!=='sport-stable'||state.draft||state.tour?.active||state.trialPartner||!state.matchSeq||
    reward.champion||reward.arenaEvent||a.cases.some(c=>c.kind!=='earned'&&c.kind!=='daily'&&c.seq>=state.matchSeq))return;
  const earned=earnedCaseForLastSet(state);
  if(!earned&&a.cases.some(c=>c.kind==='earned'&&c.seq===state.matchSeq))return;
  const pilotReward=a.economyPilotV1===1?pilotRewardForSet(state,state.matchSeq):undefined;
  const pilotHalf=2*((pilotReward?.latePP??0)+(pilotReward?.elitePP??0));
  let gainHalf:number;
  if(reward.source==='live'){
    const r=proof.record,score=r?.outcome.finalScore;
    if(!r||!score||r.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}`||r.setup.seq!==state.matchSeq||
      r.setup.frontierIndex!==state.cleared||r.setup.rivalName!==reward.rival||r.setup.champion||r.setup.bo3Leg||
      r.outcome.winner!==(reward.won?'near':'far')||reward.scoreLabel!==`${score.gamesPlayer}–${score.gamesOpponent}`)return;
    const block=proof.block;
    const blockPP=block&&block.matchId===r.matchId&&block.seq===state.matchSeq&&block.rival===reward.rival&&
      block.scoreLabel===reward.scoreLabel&&block.casePpHalf===(earned?.ppHalf??0)?block.blockPP:0;
    // The fresh transient delta is populated by the existing committed before/after write.
    // On reload use only the verified block plus exact earned case.
    gainHalf=proof.resultPP===undefined?(earned?.ppHalf??0)+blockPP*2+pilotHalf+2*taskPPForSet(state,state.matchSeq):proof.resultPP*2;
  }else{
    const last=state.last,score=last?.match.finalScore;
    if(!last||!score||last.champion||last.arenaEvent||last.arenaElite||last.cashCents!==reward.cashCents||
      last.match.opponentName!==reward.rival||last.match.winner!==(reward.won?'player_pair':'opponent_pair')||
      reward.scoreLabel!==`${score.gamesPlayer}–${score.gamesOpponent}`)return;
    const outcome=setOutcome(state);
    gainHalf=(earned?.ppHalf??0)+(outcome?.kind==='counted'?outcome.awarded*2:0)+pilotHalf;
    if(proof.resultPP!==undefined&&proof.resultPP*2!==gainHalf)return;
  }
  const tier=archiveTier(state.cleared),price=archivePrice(tier,{kind:'sport'},a);
  const before=a.ppHalf-gainHalf;
  if(!Number.isSafeInteger(gainHalf)||gainHalf<=0||before<0||before>=price*2||
    !archivePurchaseAllowed(state,tier,{kind:'sport'},a.revision))return;
  return {tier,price,gainPP:gainHalf/2,beforePP:before/2,availablePP:a.ppHalf/2};
}

/** A canonical ordinary receipt can be followed by the actual mode the next
 * club admits, even if the completed set was Quick. No title or Arena fallback. */
export function resultCaseCanonicalPreparation(state:DeltaState,reward:WaveXRewardInfo,current:NextMatch|null|undefined,
  plan:MatchPlan,side: CourtSide|undefined,postCrownLive=false){
  if(reward.source!=='canonical'||!resultCaseOpportunity(state,reward,{}))return;
  const target=reward.won?current:matchIntent(state,{kind:'ordinary',name:reward.rival},postCrownLive);
  if(!target||target.champion||target.arenaEvent||target.elite||target.ordinaryName!==target.rivalName)return;
  const mode=developmentMatchMode(state,target,{clubhouseV2:true,recovery:false});
  if(mode)return developmentPreparationTarget(state,target,mode,plan,side,postCrownLive);
}
