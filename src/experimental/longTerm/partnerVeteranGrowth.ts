import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { pairRecord } from '../../core/world/pairHistory';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { PrimaryAxes } from '../../core/types';
import type { DeltaState } from '../w19/deltaEngine';
import { MATE_STEP, MATE_VETERAN } from '../livePractice/kitLaw';
import { canonicalJson } from '../liveSettlement/digest';
import { FRONTIERS } from '../w181/idleBattlerEngine';

/** Bounded opt-in post-Crown Live TEST. Existing W18 growth remains unchanged.
 * Growth uses only the exact existing pair record after W18 rank 4, never hero level/equipment/rating.
 * An additional 18 total axis points is the asymptotic cap (8/6/4 by distinct existing archetype).
 * Match and win experience each contribute half, with diminishing returns, in visible half point increments. */
export const PARTNER_VETERAN_CAP=18;
const specialties:Record<string,readonly [keyof PrimaryAxes,keyof PrimaryAxes,keyof PrimaryAxes]>={
  partner_mateo:['power','control','agility'],partner_sofia:['agility','control','power'],partner_lucas:['control','agility','power'],
};
export type PartnerGrowthV1=Readonly<{
  v:1;partnerId:string;played:number;wins:number;chemistry:number;baseAxes:Readonly<PrimaryAxes>;axes:Readonly<PrimaryAxes>;
}>;
const int=(x:unknown,min=0):x is number=>typeof x==='number'&&Number.isSafeInteger(x)&&x>=min;
const half=(n:number)=>Math.floor(n*2)/2;
function project(id:string,played:number,wins:number,chemistry:number):PartnerGrowthV1|undefined{
  const partner=PARTNERS_CATALOG[id],specialty=specialties[id];
  if(!partner||!specialty||!int(played,15)||!int(wins,9)||wins>played||!int(chemistry,94)||chemistry>100)return;
  const [primary,secondary,tertiary]=specialty;
  const baseAxes={...partner.axes};
  baseAxes[primary]+=2;baseAxes[secondary]+=2;baseAxes[tertiary]+=1; // Exact W18 rank4 contract.
  const n=played-15,w=wins-9,progress=.5*n/(n+40)+.5*w/(w+15);
  const axes={...baseAxes};
  axes[primary]+=half(8*progress);axes[secondary]+=half(6*progress);axes[tertiary]+=half(4*progress);
  if(canonicalJson(axes)===canonicalJson(baseAxes))return;
  return {v:1,partnerId:id,played,wins,chemistry,baseAxes,axes};
}
export function veteranPartnerGrowth(s:DeltaState,partnerId:string):PartnerGrowthV1|undefined{
  if(s.cleared!==FRONTIERS.length||s.titles<FRONTIERS.length||partnerId!==s.athlete.selectedPartnerId)return;
  const old=getPartnerGrowth(s.athlete,partnerId);
  if(old.rank!==4)return;
  const profile=project(partnerId,old.played,old.wins,old.chemistry);
  return profile&&canonicalJson(profile.baseAxes)===canonicalJson(old.effectiveAxes)?profile:undefined;
}
/** Rating points between a partner and the athlete: the rank of the pair, then the shared years after the Crown. */
export function mateStep(s: DeltaState, partnerId: string): number {
  const years = veteranPartnerGrowth(s, partnerId), sum = (x: PrimaryAxes) => x.power + x.agility + x.control;
  return MATE_STEP[getPartnerGrowth(s.athlete, partnerId).rank] + (years ? Math.round(MATE_VETERAN * (sum(years.axes) - sum(years.baseAxes)) / PARTNER_VETERAN_CAP) : 0);
}
export function hasPartnerGrowthMark(value:unknown):boolean{
  return !!value&&typeof value==='object'&&Object.hasOwn(value,'partnerGrowthV1');
}
/** Self-contained frozen replay provenance, no invented history allowed at settlement (also bound below to actual save). */
export function validPartnerGrowthProfile(raw:unknown):raw is PartnerGrowthV1{
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||Object.keys(raw).length!==7)return false;
  const p=raw as Partial<PartnerGrowthV1>;
  if(p.v!==1||typeof p.partnerId!=='string'||!int(p.played)||!int(p.wins)||!int(p.chemistry)||
    !p.baseAxes||typeof p.baseAxes!=='object'||Object.keys(p.baseAxes).length!==3||
    !p.axes||typeof p.axes!=='object'||Object.keys(p.axes).length!==3)return false;
  const expected=project(p.partnerId,p.played,p.wins,p.chemistry);
  return !!expected&&canonicalJson(raw)===canonicalJson(expected);
}
/** Validate exact pre-match shared history. Never reconstructed from later outcome or a mutable player stat. */
export function validEarnedPartnerGrowth(s:DeltaState,raw:unknown,partnerId:string):boolean{
  if(!validPartnerGrowthProfile(raw)||raw.partnerId!==partnerId)return false;
  const expected=veteranPartnerGrowth(s,partnerId);
  return !!expected&&canonicalJson(raw)===canonicalJson(expected);
}
/** Only generated/ordinary/veteran final-club Live, never Quick/early/protected/trial modes. */
export function eligiblePartnerGrowthDraft(s:DeltaState):boolean{
  const d=s.draft;
  return !!d&&s.cleared===FRONTIERS.length&&s.titles>=FRONTIERS.length&&d.frontierIndex===FRONTIERS.length-1&&
    d.champion===false&&!d.arenaEvent&&!d.arenaElite&&(!s.tour?.active||d.lateLiveV1===1)&&!s.trialPartner&&d.partnerId===s.athlete.selectedPartnerId&&
    d.premiumJourneyV1===3&&d.primeSportV1===3&&d.staminaCareerV1===1&&d.a633CareerV1===2&&!d.primeQuickV1;
}

/** Experience changes only with one genuine credited match. Sessions are a separate existing development field. */
export function validPartnerMatchHistoryAdvance(before:DeltaState,next:DeltaState):boolean{
  const increase=next.matchSeq-before.matchSeq,win=next.wins-before.wins;
  if(increase!==0&&increase!==1||win!==0&&win!==1||win>increase)return false;
  const partner=increase===1?before.draft?.partnerId:undefined;
  if(increase===1&&!partner)return false;
  return Object.keys(PARTNERS_CATALOG).every(id=>{
    const old=pairRecord(before.athlete,id),now=pairRecord(next.athlete,id),played=Number(partner===id);
    return now.played===old.played+played&&now.wins===old.wins+played*win;
  });
}
