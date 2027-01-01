import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {isWholeCourt} from '../livePractice/wholeCourt';
import {D23_SPORTING_CHOICE_CAREER_KERNEL,SKILL_WEB_CAREER_KERNEL,ATHLETE_INTEGRATION_KERNEL,D23_VISION_PRIME_ENDURANCE_KERNEL,D23_VISION_RANKED_REGIONAL_KERNEL,type LiveMatchRecord} from '../liveSettlement/record';
import {admittedClubOrdinaryPair} from '../road8/clubRevisit';
import type {DeltaState} from '../w19/deltaEngine';
import {rankedCupFollowup} from './rankedCupFollowup';
import type {RankedCupView,RankedCupAccess} from './RankedCupCard';
import {worldChallenges,type WorldChallenge} from './worldChallenge';

type Input=Readonly<{state:DeltaState;record?:LiveMatchRecord;credit?:string;access?:RankedCupAccess;last?:RankedCupView['last'];blocked:boolean}>;
type Return=Readonly<{choice:WorldChallenge;record:LiveMatchRecord;type:'regional-exit'|'exhibition'}>;
/** A preparation link, not admission or a result. Never consumes the next Regional draw.
 * Only the rotating TEST can connect its latest actual exit to an existing fixed veteran.
 * A subsequent ordinary exhibition may be scouted again, never credited as a cup leg. */
export function fixedVeteranReturn({state,record,credit,access,last,blocked}:Input):Return|undefined{
 if(blocked||!access?.ready||access.rotatingDraw!==1||state.last||!record||!credit||record.matchId!==credit||
    record.scale!==CONVERGENCE_SCALE||record.setup.seq!==state.matchSeq||record.slot!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}`||
    record.setup.seed!==record.slot||record.setup.primeSportV1!==3||record.setup.premiumJourneyV1!==3||record.setup.a633CareerV1!==2||
    record.setup.unifiedAlphaV1!==1||record.setup.staminaCareerV1!==1||!record.setup.clubRevisitV1||
    !admittedClubOrdinaryPair(record.setup)||record.setup.rankedEventV1||record.setup.worldCourtV1||record.setup.manualServiceCareerV1&&!isWholeCourt(record.setup))return;
 const choice=worldChallenges(state).find(c=>c.role==='veteran-exhibition'&&c.club===record.setup.clubRevisitV1!.club&&c.rival===record.setup.rivalName);
 if(!choice)return;
 const whole=isWholeCourt(record.setup)&&(record.kernelVersion===D23_SPORTING_CHOICE_CAREER_KERNEL||(record.kernelVersion===SKILL_WEB_CAREER_KERNEL||record.kernelVersion===ATHLETE_INTEGRATION_KERNEL)&&record.setup.skillWebV1!==undefined);
 if((whole||record.kernelVersion===D23_VISION_PRIME_ENDURANCE_KERNEL)&&!record.setup.rankedCupEventV1)return {choice,record,type:'exhibition'};
 if(!(whole&&record.setup.rankedCupEventV1?.format==='cup-regional-v1')&&record.kernelVersion!==D23_VISION_RANKED_REGIONAL_KERNEL||record.outcome.winner!=='far'||last?.tier!=='regional'||
    record.setup.rankedCupEventV1?.rivalId!==choice.pairId)return;
 const next=rankedCupFollowup({last,blocked:false,record,credit,career:state.athlete.createdAtMs,seq:state.matchSeq,
   accesses:{regional:access},available:tier=>tier==='regional'});
 return next?.tier==='regional'?{choice,record,type:'regional-exit'}:undefined;
}
