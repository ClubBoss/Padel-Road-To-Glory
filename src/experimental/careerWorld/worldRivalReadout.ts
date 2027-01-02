import type { CallPairV1 } from '../longTerm/callPair';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { NextMatch } from '../waveX2/waveX2Model';
import type { NpcStyle } from '../longTerm/npcWorld';
import { THREE_PAIR_CARDS } from '../liveSettlement/threePairRoster';
import type { DeltaState } from '../w19/deltaEngine';
import type { ListRow } from './ladder';
import type { WorldBlock } from './model';
import { WORLD_PLAN } from './planNames';
import { rivalKey } from './rivalIdentity';

const STYLE: Readonly<Record<NpcStyle,string>> = { power: 'Power', agility: 'Retrieval', control: 'Control' };
export const worldStyle = (style: NpcStyle): string => STYLE[style];
/** The world's existing profile, not a claim about a newly invented personality or sporting law. */
export const worldOrigin = (home: string, style: NpcStyle): string => [home, worldStyle(style)].filter(Boolean).join(' · ');
/** Old namesakes may share history; never reinterpret it as uniquely earned against the generated pair. */
export function worldMeeting(state:DeltaState,world:WorldBlock,pair:CallPairV1):string {
  const memory=world.rivals[rivalKey(state,pair.name,pair.id)];
  if(!memory)return 'First meeting';
  if(state.rivalIdentityV1!==1 && THREE_PAIR_CARDS.some(card=>card.name===pair.name))return 'Shared earlier record';
  const [,won,a,b]=memory.last;
  return `Last set: ${won?'won':'lost'} ${a}:${b}`;
}
/** A mastery step is already part of the list's law; no new goal, reward or selection authority. */
export function worldMastery(row:ListRow):string|undefined {
  if(row.beaten)return undefined;
  if(row.round===1)return 'First win';
  const plans=(['balanced','net_pressure','patient_defense'] as const).filter(p=>!row.won.includes(p));
  return plans.length?`Win with ${plans.map(p=>WORLD_PLAN[p][0]).join(' or ')}`:undefined;
}


export type ListPlanReadout=Readonly<{eligible:boolean;text:string}>;
/** Only an actual, unprepared later-round list set in the isolated Alpha gets this
 * conditional consequence; never retarget a match or change the selected plan. */
export function listPlanReadout(state:DeltaState,row:ListRow|undefined,intent:NextMatch|null|undefined,plan:MatchPlan,alpha:boolean):ListPlanReadout|undefined {
  if(!alpha||!state.roadV1?.field||state.draft||state.tour?.active||state.trialPartner||
    !row||row.round<2||row.beaten||!intent?.postCrownOrdinaryLive||intent.champion||intent.arenaEvent||
    intent.list!==row.no||intent.call?.id!==row.pair.id||intent.call.style!==row.pair.style||intent.rivalName!==row.pair.name)return;
  const remaining=(['balanced','net_pressure','patient_defense'] as const).filter(p=>!row.won.includes(p));
  if(!remaining.length)return;
  const name=WORLD_PLAN[plan][0],eligible=remaining.includes(plan);
  return {eligible,text:eligible?`Mastery: win with ${name} and keep this plan for the set.`
    :`A ${name} win won't advance mastery. Win with ${remaining.map(p=>WORLD_PLAN[p][0]).join(' or ')} for the whole set.`};
}
