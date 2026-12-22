import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { authoredRivalPair, frozenRivalIdentities } from '../livePractice/npcSportingIdentity';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { canPrepareClubRevisit, eligibleClubRevisitPairs } from '../road8/clubRevisit';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';

/** Real playable subset of the world. The other seeded pairs and title/Arena identities remain simulated
 * or under their existing separate sporting authorities. A projected world rank is never an admission token. */
export type WorldChallenge = Readonly<{
  pairId: string; rival: string; club: number;
  role: 'world-eligible' | 'veteran-exhibition';
  career: number; seq: number;
}>;
export function worldChallenges(s:DeltaState): readonly WorldChallenge[] {
  if(s.cleared!==FRONTIERS.length||s.titles<FRONTIERS.length||s.draft||s.tour?.active||s.trialPartner||s.sportResearch||
    !s.world?.functional||s.archive?.mode!=='sport-stable'||!s.development||s.athlete.economy.ledgerVersion!==2)return [];
  const final=FRONTIERS.length-1;
  const target=(club:number,rival:string,role:WorldChallenge['role']):WorldChallenge|undefined=>{
    const pair=authoredRivalPair(rival);
    if(!pair||pair[0].role!=='ordinary'||pair[0].clubId!==FRONTIERS[club]?.id)return;
    return { pairId:pair[0].pairId,rival,club,role,career:s.athlete.createdAtMs,seq:s.matchSeq };
  };
  return [
    ...FRONTIERS[final]!.ordinaryRivals.filter(p=>postCrownOrdinaryLivePair(s,p.name)).map(p=>target(final,p.name,'world-eligible')),
    ...eligibleClubRevisitPairs(s).map(p=>target(p.club,p.rival,'veteran-exhibition')),
  ].filter((v):v is WorldChallenge=>!!v);
}
export function resolveWorldChallenge(s:DeltaState,pick:WorldChallenge):WorldChallenge|undefined {
  return worldChallenges(s).find(p=>p.pairId===pick.pairId&&p.rival===pick.rival&&p.club===pick.club&&
    p.role===pick.role&&p.career===pick.career&&p.seq===pick.seq);
}

/** This adapter consumes only existing Career prepare authority; it does not grant ranking, rewards, or match access.
 * The exact same plan, partner, kit and technique setup remains authoritative. */
export function worldChallengePreparation(s:DeltaState,pick:WorldChallenge,plan:MatchPlan,side?:'left'|'right'):Extract<CandidateAction,{type:'prepare'}>|undefined{
  const p=resolveWorldChallenge(s,pick);
  if(!p||!DELTA_PLANS.includes(plan)||side!==undefined&&side!=='left'&&side!=='right')return;
  if(p.role==='veteran-exhibition'&&!canPrepareClubRevisit(s,p.club,p.rival))return;
  return {type:'prepare',args:[false,plan,undefined,false,p.rival],postCrownLive:true,
    ...(side?{courtSideV1:side}:{}),...(p.role==='veteran-exhibition'?{revisitClub:p.club}:{})};
}

/** Read-only frozen-seat witness. Never used to re-admit historically invalid matches, or turn simulation
 * placements into real tournament results. The signed record and settled save remain the result authority. */
export function frozenWorldChallenge(p:WorldChallenge,setup:SportingSetup){
  if(setup.premiumJourneyV1!==3||setup.a633CareerV1!==2||setup.champion!==false||setup.bo3Leg!==undefined||
    setup.seq!==p.seq+1||setup.rivalName!==p.rival||setup.frontierIndex!==FRONTIERS.length-1||
    (p.role==='veteran-exhibition'?setup.clubRevisitV1?.club!==p.club:
      p.club!==FRONTIERS.length-1||Object.hasOwn(setup,'clubRevisitV1')))return;
  const frozen=frozenRivalIdentities(setup);
  if(!frozen||frozen[0].authored.pairId!==p.pairId||frozen[1].authored.pairId!==p.pairId||
    frozen.some(x=>!x.activePolicy))return;
  return frozen;
}
