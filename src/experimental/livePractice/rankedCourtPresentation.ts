import type {CourtVenueSpec} from '../integratedMatch/venueAtmosphere';
import {validRankedCupShape} from '../longTerm/rankedCupMark';
import {validRankedMatchShape} from '../longTerm/rankedEventMark';
import {admittedWorldCourtPair} from '../longTerm/worldCourtAdmission';
import {admittedClubOrdinaryPair} from '../road8/clubRevisit';
import type {SportingSetup} from './sportingSetup';

type T=(en:string,ru:string)=>string;
export type RankedCourtPresentation=Readonly<{
 tier:'league'|'open'|'regional'|'national'|'world';ordinal:number;leg:0|1;final:boolean;
 generated:boolean;venue:CourtVenueSpec;
}>;
/** Display only, from the frozen real court setup. Neither admission nor input
 * behavior is broadened here. Same physical venue, distinct competition lights. */
export function rankedCourtPresentation(enabled:boolean,setup:SportingSetup|undefined,localCeremony=false):RankedCourtPresentation|undefined {
 if(!enabled||!setup||setup.unifiedAlphaV1!==1||setup.champion||setup.bo3Leg)return;
 const cup=setup.rankedCupEventV1,mini=setup.rankedEventV1;
 if(Boolean(cup)===Boolean(mini))return;
 if(cup){
  if(!validRankedCupShape(setup))return;
  const tier=cup.format==='cup-world-v1'?'world':cup.format==='cup-national-v1'?'national':cup.format==='cup-regional-v1'?'regional':'open';
  const generated=tier==='national'||tier==='world';
  if(generated?!admittedWorldCourtPair(setup):!admittedClubOrdinaryPair(setup))return;
  return {tier,ordinal:cup.ordinal,leg:cup.leg,final:cup.leg===1,generated,
    venue:{frontierIndex:setup.groundV1??setup.clubRevisitV1?.club??setup.frontierIndex,...(generated||localCeremony?{rankedStage:tier}:{})}};
 }
 if(!mini||!validRankedMatchShape(setup)||!admittedClubOrdinaryPair(setup))return;
 return {tier:'league',ordinal:mini.ordinal,leg:mini.leg,final:false,generated:false,venue:{frontierIndex:setup.groundV1??setup.frontierIndex,...(localCeremony?{rankedStage:'league' as const}:{})}};
}

export function rankedCourtLabel(court:RankedCourtPresentation,t:T){
 const name=court.tier==='league'?t('World League','Мировая лига'):court.tier==='open'?t('Open Cup','Открытый кубок'):
  court.tier==='regional'?t('Regional Cup','Региональный кубок'):court.tier==='national'?t('National Cup','Национальный кубок'):t('World Cup','Мировой чемпионат');
 return `${name} · ${court.tier==='league'?t(`Set ${court.leg+1}/2`,`Сет ${court.leg+1}/2`):court.final?t('Final','Финал'):t('Semifinal','Полуфинал')}`;
}
export function rankedChampionshipPoint(court:RankedCourtPresentation|undefined,side:'near'|'far'|undefined,t:T){
 if(!court?.final||!side)return;
 return side==='near'?t('Championship point','Чемпионский мяч'):t('Rival championship point','Чемпионский мяч соперников');
}
