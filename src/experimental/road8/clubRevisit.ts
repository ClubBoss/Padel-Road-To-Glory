import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { PrimaryAxes } from '../../core/types';

export type ClubRevisitV1 = Readonly<{version:1;club:number}>;
export const CLUB_REVISIT_FLAG='clubRevisit1';
export const CLUB_REVISIT_DB_SUFFIX='_club_revisit_test_v1';
const final=FRONTIERS.length-1;
const axes=['power','agility','control'] as const;
export function hasClubRevisitMark(value:unknown):boolean {
  return Boolean(value && typeof value==='object' && Object.hasOwn(value,'clubRevisitV1'));
}
export function readClubRevisitMark(value:unknown):ClubRevisitV1|undefined {
  if(!value||typeof value!=='object'||Array.isArray(value))return;
  const m=value as ClubRevisitV1;
  if(Object.keys(m).length!==2||m.version!==1||!Number.isSafeInteger(m.club)||m.club<0||m.club>=final)return;
  return {version:1,club:m.club};
}
/** Same identity and relative style tilt as the earlier pair, never weaker on
 * any axis than either Arena peer. No dependence on a mutable progression level. */
export function veteranRevisitRival(club:number,rival:string){
  const m=readClubRevisitMark({version:1,club});
  const pair=m&&FRONTIERS[m.club]?.ordinaryRivals.find(p=>p.name===rival);
  if(!pair)return;
  const shift=Math.max(...axes.map(a=>Math.max(...FRONTIERS[final]!.ordinaryRivals.map(r=>r.axes[a]))-pair.axes[a]));
  return {...pair,axes:Object.fromEntries(axes.map(a=>[a,pair.axes[a]+shift])) as unknown as PrimaryAxes};
}
export function eligibleClubRevisitPairs(s:DeltaState) {
  if(s.cleared!==FRONTIERS.length||s.titles<FRONTIERS.length||!s.world?.functional||
    s.archive?.mode!=='sport-stable'||!s.development||s.athlete.economy.ledgerVersion!==2||
    s.draft||s.tour?.active||s.trialPartner||s.sportResearch)return [];
  return FRONTIERS.slice(0,final).flatMap(club=>club.ordinaryRivals.flatMap(pair=>{
    const history=s.world!.rivals[pair.name];
    return history&&history.played>0&&history.played<=s.matchSeq-s.world!.importedSets?
      [{club:club.index,venue:club.name,rival:pair.name}]:[];
  }));
}
export function canPrepareClubRevisit(s:DeltaState,club:number,rival:string|undefined) {
  return eligibleClubRevisitPairs(s).some(p=>p.club===club&&p.rival===rival);
}
/** Never broadens the legacy identity helper. A separate frozen marker is mandatory. */
export function admittedClubOrdinaryPair(value:{frontierIndex:number;rivalName:string;clubRevisitV1?:ClubRevisitV1;champion?:boolean;bo3Leg?:unknown}) {
  if(!hasClubRevisitMark(value))return Number.isInteger(value.frontierIndex)&&
    Boolean(FRONTIERS[value.frontierIndex]?.ordinaryRivals.some(p=>p.name===value.rivalName));
  const mark=readClubRevisitMark(value.clubRevisitV1);
  return Boolean(mark&&value.frontierIndex===final&&value.champion===false&&value.bo3Leg===undefined&&
    veteranRevisitRival(mark.club,value.rivalName));
}
export function validClubRevisitAxes(value:{frontierIndex:number;rivalName:string;clubRevisitV1?:ClubRevisitV1;champion?:boolean;bo3Leg?:unknown},a:PrimaryAxes) {
  if(!hasClubRevisitMark(value))return true;
  const m=readClubRevisitMark(value.clubRevisitV1);
  const expected=m&&veteranRevisitRival(m.club,value.rivalName);
  return Boolean(admittedClubOrdinaryPair(value)&&expected&&axes.every(key=>a[key]===expected.axes[key]));
}
