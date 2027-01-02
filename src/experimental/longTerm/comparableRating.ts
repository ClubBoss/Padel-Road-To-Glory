/** Isolated comparable-rating TEST model. No player-adaptive opponent strength.
 * The runtime must positively admit this profile and bind its frozen identity before using it. */
import type {PrimaryAxes} from '../../core/types';
import {npcPopulation,npcRating,type NpcStyle} from './npcWorld';
import {ordinaryRoster} from '../liveSettlement/threePairRoster';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {courtLawAxis,ELO_BASE,ELO_PER_X,LAW_LOW,LAW_SPAN,WEIGHT} from '../livePractice/playerFormula';

export const COMPARABLE_RATING_LIMIT=100;
export const COMPARABLE_RATING_GOAL=4500;
export const COMPARABLE_RATING_BUFFER=4600;
export const COMPARABLE_TITLE_GATES=[200,850,1700,2200] as const;
export const COMPARABLE_WORLD_GATES={open:2750,regional:3300,national:3900,world:4500} as const;
/** Fixed earned peak, not current rating; ordinary combat losses alone receive protection. */
export function newcomerLossCap(peak:number,freeUntil=200):number {
  return peak<freeUntil?0:peak<freeUntil+200?2:peak<freeUntil+400?4:peak<freeUntil+600?6:10;
}
/** Exactly matches rounded K16/400 within ±100. Integer boundaries avoid floating ledger variance. */
export function comparableStakes(own:number,rival:number,peak:number,freeUntil=200) {
  const d=rival-own;
  if(rival<0||Math.abs(d)>COMPARABLE_RATING_LIMIT)return {win:0,loss:0};
  const magnitude=Math.abs(d),shift=magnitude>=66?2:magnitude>=22?1:0;
  return {win:8+Math.sign(d)*shift,loss:Math.min(8-Math.sign(d)*shift,newcomerLossCap(peak,freeUntil))};
}
export function comparableStep(own:number,reference:number,peak:number,result:'won'|'lost'|'forfeit',freeUntil=200) {
  const stakes=comparableStakes(own,reference,peak,freeUntil);
  const rated=reference>=0&&Math.abs(reference-own)<=COMPARABLE_RATING_LIMIT;
  const loss=result==='forfeit'&&rated?Math.max(2,stakes.loss):stakes.loss;
  const rating=result==='won'?own+stakes.win:Math.max(0,own-loss);
  return {rating,change:rating-own};
}
/** Monotone anchors inherited from authored championship nominal physical targets.
 * Nonlinear public career rating intentionally prioritizes early progression; it is not a calibrated probability estimator. */
const ANCHORS=[[0,650],[200,1208],[850,1498],[1700,1840],[2200,1906],[3300,2000],[4500,2160]] as const;
function physicalAt(reference:number):number {
  const at=ANCHORS.findIndex(([r])=>r>=reference),i=at<0?ANCHORS.length-1:Math.max(1,at);
  const [a,p]=ANCHORS[i-1]!,[b,q]=ANCHORS[i]!;
  return p+(q-p)*(reference-a)/(b-a);
}
/** Endpoint density is important: three actual peers on either side of the ±100 window. */
function seededReference(index:number,count:number):number {
  if(index<3)return index*30;
  if(index>=count-3)return COMPARABLE_RATING_BUFFER-(count-1-index)*30;
  return Math.round(60+(COMPARABLE_RATING_BUFFER-120)*(index-2)/(count-5));
}
const AXES=['power','agility','control'] as const;
export const comparableReference=(physical:number):number=>{
  const at=ANCHORS.findIndex(([,p])=>p>=physical),i=at<0?ANCHORS.length-1:Math.max(1,at);
  const [a,p]=ANCHORS[i-1]!,[b,q]=ANCHORS[i]!;
  return Math.max(0,Math.round(a+(b-a)*(physical-p)/(q-p)));
};
const courtAt=(physicalTarget:number,raw:Readonly<PrimaryAxes>):PrimaryAxes=>{
  const mean=LAW_LOW+(physicalTarget-ELO_BASE)/ELO_PER_X*LAW_SPAN/100;
  const courtRaw=Object.fromEntries(AXES.map(a=>[a,courtLawAxis(raw[a])])) as unknown as PrimaryAxes;
  const weighted=AXES.reduce((sum,a)=>sum+WEIGHT[a]*courtRaw[a],0);
  return Object.fromEntries(AXES.map(a=>[a,mean+courtRaw[a]-weighted])) as unknown as PrimaryAxes;
};
export type ComparablePair=Readonly<{id:string;name:string;style:NpcStyle;home:string;reference:number;physicalTarget:number;court:Readonly<PrimaryAxes>;}>;
/** Preserve intrinsic identity and style; spread independent fixed sporting targets over the whole career.
 * Explicitly a new sporting calibration, not old generated week20 card re-labeling. */
const CATALOG_CACHE=new Map<string,readonly ComparablePair[]>();
export function comparableCatalog(identity:string):readonly ComparablePair[] {
  const cached=CATALOG_CACHE.get(identity);if(cached)return cached;
  const authoredNames=new Set(FRONTIERS.flatMap((f,i)=>[f.champion.name,...ordinaryRoster(i,true).map(r=>r.name)]));
  const generated=npcPopulation(identity).filter(p=>!p.authored&&!authoredNames.has(p.name))
    .sort((a,b)=>npcRating(a,20)-npcRating(b,20)||a.id.localeCompare(b.id));
  const result=generated.map((p,i)=>{
    const reference=seededReference(i,generated.length),physicalTarget=physicalAt(reference);
    // Existing generated role: same weighted style profile independent of stage and the athlete.
    const strength=npcRating(p,20),total=Math.round(16.5+.533*strength),lead=Math.round(total*.38),other=Math.round(total*.31);
    const raw={power:other,agility:other,control:other,[p.style]:lead};
    const court=courtAt(physicalTarget,raw);
    return {id:p.id,name:p.name,style:p.style,home:p.home,reference,physicalTarget,court};
  });
  if(CATALOG_CACHE.size>=7)CATALOG_CACHE.clear();CATALOG_CACHE.set(identity,result);return result;
}
export const comparablePairs=(identity:string,rating:number)=>comparableCatalog(identity).filter(p=>Math.abs(p.reference-rating)<=COMPARABLE_RATING_LIMIT);

/** Native fixed authored anchors are from actual stage card/ease/rise analysis of the prior comparator.
 * Municipal uses the actual starter override, not the nominal card. Once chosen they never change by event. */
const LOCAL_PHYSICAL=[[655,769,726,1208],[1376,1391,1398,1498],[1665,1690,1681,1840],[1771,1787,1775,1906]] as const;
const STARTER_AXES=[{power:4,agility:4,control:4},{power:4,agility:7,control:5},{power:6,agility:4,control:4}] as const;
export function comparableAuthored():readonly ComparablePair[] {
 return FRONTIERS.flatMap((f,i)=>[...ordinaryRoster(i,true),f.champion].map((p,j)=>{
   const id='club:'+f.id+':pair:'+p.name.toLowerCase().replace(' & ','-');
   const raw=i===0&&j<3?STARTER_AXES[j]!:p.axes;
   const style=AXES.reduce((best,a)=>raw[a]>raw[best]?a:best,'power') as NpcStyle;
   const physicalTarget=LOCAL_PHYSICAL[i]![j]!,reference=comparableReference(physicalTarget);
   return {id,name:p.name,style,home:f.id,reference,physicalTarget,court:courtAt(physicalTarget,raw)};
 }));
}
export function comparableByIdentity(identity:string,id:string):ComparablePair|undefined {
 return id.startsWith('club:')?comparableAuthored().find(p=>p.id===id):comparableCatalog(identity).find(p=>p.id===id);
}
export function comparableByName(identity:string,name:string):ComparablePair|undefined {
 return comparableAuthored().find(p=>p.name===name)??comparableCatalog(identity).find(p=>p.name===name);
}

/** Explicit frozen new-kernel mark; exact identity is derived from admitted route fields, never player input. */
export type ComparableCourtMark=Readonly<{comparableRatingV1?:1;comparableRankedV1?:1;comparableEconomyV1?:1|2|3}>;
export type ComparableCourtContext=ComparableCourtMark&Readonly<{
 seed?:string;rivalName?:string;worldCourtV1?:{pairId:string};roadFoeV1?:{id:string};roadGameV1?:{foe?:{id:string}};
 callV1?:{id:string};staminaCareerV1?:number;a633CareerV1?:number;unifiedAlphaV1?:number;manualServiceCareerV1?:number;
 worldLadderSportV1?:unknown;depthLawV1?:1|{rise:number};arenaEvent?:unknown;rankedEventV1?:unknown;rankedCupEventV1?:unknown;
}>;
export function comparablePairOf(identity:string,context:ComparableCourtContext):ComparablePair|undefined {
 const id=context.worldCourtV1?.pairId??context.callV1?.id??context.roadFoeV1?.id??context.roadGameV1?.foe?.id;
 const p=id&&/^n\d+$/.test(id)?comparableByIdentity(identity,id):context.rivalName?comparableByName(identity,context.rivalName):undefined;
 return p?.name===context.rivalName?p:undefined;
}
export const comparableIdentityFromSeed=(seed:string|undefined)=>seed?.split(':delta:')[0];
export function fixedComparableCourt(context:ComparableCourtContext):ComparablePair|undefined {
 return context.comparableRatingV1===1?comparablePairOf(comparableIdentityFromSeed(context.seed)??'',context):undefined;
}
export function validComparableCourt(context:ComparableCourtContext,requireDepth=false):boolean {
 if(!Object.hasOwn(context,'comparableRatingV1'))return !Object.hasOwn(context,'comparableRankedV1')&&!Object.hasOwn(context,'comparableEconomyV1');
 if(Object.hasOwn(context,'comparableEconomyV1')&&context.comparableEconomyV1!==1&&context.comparableEconomyV1!==2&&context.comparableEconomyV1!==3)return false;
 if(Object.hasOwn(context,'comparableRankedV1')&&context.comparableRankedV1!==1)return false;
 if(context.comparableRatingV1!==1||context.worldLadderSportV1!==undefined||!comparableIdentityFromSeed(context.seed))return false;
 if(requireDepth&&(context.unifiedAlphaV1!==1||context.staminaCareerV1!==1||context.a633CareerV1!==2||context.manualServiceCareerV1!==6))return false;
 if(!requireDepth&&((context.unifiedAlphaV1!==undefined&&context.unifiedAlphaV1!==1)||(context.staminaCareerV1!==undefined&&context.staminaCareerV1!==1)||(context.a633CareerV1!==undefined&&context.a633CareerV1!==2)||(context.manualServiceCareerV1!==undefined&&context.manualServiceCareerV1!==6)))return false;
 const p=fixedComparableCourt(context);
 return p?(!requireDepth&&context.depthLawV1===undefined||typeof context.depthLawV1==='object'&&context.depthLawV1.rise===0):Boolean(context.arenaEvent||context.rankedEventV1||context.worldCourtV1&&context.rankedCupEventV1);
}
