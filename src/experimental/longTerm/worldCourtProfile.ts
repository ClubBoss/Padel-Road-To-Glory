import { npcPopulation, npcRating, hash, mulberry, type NpcPair, type NpcStyle } from './npcWorld';
import { canonicalJson } from '../liveSettlement/digest';
import type { OpponentPolicyV1, OpponentProfileId } from '../livePractice/opponentPolicyV1';

/** Owner-approved isolated TEST calibration, reusing only Claude 4a47b264's pure rating-to-court mapping.
 * No dependence on mutable athlete stats, upgrades, player results or rank. No changes to authored rivals. */
export const COURT_BASE=16.5,COURT_PER_RATING=0.533;
export const COURT_PROFILE_VERSION=1 as const;
export type WorldCompetitionLevel='amateur'|'professional'|'national'|'international'|'elite';
export type WorldCourtPhase='rising'|'peak'|'fading';
export type GeneratedWorldTier='national'|'world';
export type GeneratedWorldRosterPolicy=1|2|3;
export type WorldCourtProfileV1=Readonly<{
  v:typeof COURT_PROFILE_VERSION;identity:string;pairId:string;name:string;style:NpcStyle;home:string;authored:false;
  week:number;rating:number;level:WorldCompetitionLevel;phase:WorldCourtPhase;potential:number;developmentRate:number;
  axes:Readonly<{power:number;agility:number;control:number}>;
}>;
const shares:Record<NpcStyle,Record<NpcStyle,number>>={
  power:{power:.38,agility:.31,control:.31},agility:{power:.31,agility:.38,control:.31},control:{power:.31,agility:.31,control:.38},
};
const policies:Record<NpcStyle,readonly [OpponentProfileId,OpponentProfileId]>={
  power:['power_finisher','net_attacker'],agility:['defensive_retriever','all_rounder'],control:['control_player','lob_specialist'],
};
const validWeek=(week:unknown):week is number=>typeof week==='number'&&Number.isSafeInteger(week)&&week>=0;
const level=(r:number):WorldCompetitionLevel=>r>=116?'elite':r>=108?'international':r>=96?'national':r>=82?'professional':'amateur';
const phase=(p:NpcPair,week:number):WorldCourtPhase=>week<p.peakWeek-20?'rising':week<=p.peakWeek+60?'peak':'fading';
export const courtSum=(rating:number)=>Math.round(COURT_BASE+COURT_PER_RATING*rating);
export function courtAxes(rating:number,style:NpcStyle){
  const sum=courtSum(rating),share=shares[style],power=Math.round(sum*share.power),agility=Math.round(sum*share.agility);
  return {power,agility,control:sum-power-agility};
}
function project(identity:string,p:NpcPair,week:number):WorldCourtProfileV1{
  const rating=Math.round(npcRating(p,week)*10)/10;
  return {v:1,identity,pairId:p.id,name:p.name,style:p.style,home:p.home,authored:false,week,rating,level:level(rating),
    phase:phase(p,week),potential:Math.round(p.potential*10)/10,developmentRate:Math.round(p.rate),axes:courtAxes(rating,p.style)};
}
/** Exact generated identity lookup only. Authored club, Crown and Arena records never use this admission path. */
export function worldCourtProfile(identity:string,pairId:string,week:number):WorldCourtProfileV1|undefined{
  if(!identity||typeof pairId!=='string'||!validWeek(week))return;
  const pair=npcPopulation(identity).find(p=>p.id===pairId&&!p.authored);
  return pair?project(identity,pair,week):undefined;
}
export function validWorldCourtProfile(raw:unknown,identity:string,week?:number):raw is WorldCourtProfileV1{
  if(!raw||typeof raw!=='object'||Array.isArray(raw))return false;
  const value=raw as Partial<WorldCourtProfileV1>;
  if(value.identity!==identity||typeof value.pairId!=='string'||!validWeek(value.week)||(week!==undefined&&value.week!==week))return false;
  const expected=worldCourtProfile(identity,value.pairId,value.week);
  // A full canonical comparison rejects unknown or altered values and nested axes, while allowing serialization order.
  return !!expected&&Object.keys(raw).length===Object.keys(expected).length&&
    !!value.axes&&typeof value.axes==='object'&&Object.keys(value.axes).length===3&&canonicalJson(raw)===canonicalJson(expected);
}
export function worldCourtPolicy(profile:Pick<WorldCourtProfileV1,'style'>):OpponentPolicyV1 {
  return {version:1,far:policies[profile.style]};
}
/** Fixed independent strength bands. Selection is not rerolled after withdrawal because world week only advances
 * when an actual ranked competition completes. No weaker fallback if a band lacks three eligible pairs. */
export function generatedWorldRoster(identity:string,week:number,tier:GeneratedWorldTier,policy:GeneratedWorldRosterPolicy=1):readonly [WorldCourtProfileV1,WorldCourtProfileV1,WorldCourtProfileV1]|undefined {
  if(!identity||!validWeek(week)||(tier!=='national'&&tier!=='world')||(policy!==1&&policy!==2&&policy!==3))return;
  const profiles=npcPopulation(identity).filter(p=>!p.authored).map(p=>project(identity,p,week))
    .filter(p=>tier==='national'?p.rating>=96&&p.rating<108:p.rating>=108)
    .sort((a,b)=>b.rating-a.rating||(a.pairId<b.pairId?-1:a.pairId>b.pairId?1:0));
  if(profiles.length<3)return;
  if(policy===1)return [profiles[0]!,profiles[1]!,profiles[2]!];
  // Versioned challenger: strongest eligible pair in each available style, then strongest unused.
  // No new strength band, player metric, reroll or changed individual axes. Preserve seed order.
  const selected:WorldCourtProfileV1[]=[],styles=new Set<NpcStyle>();
  for(const profile of profiles){
    if(!styles.has(profile.style)){styles.add(profile.style);selected.push(profile);}
    if(selected.length===3)break;
  }
  for(const profile of profiles){
    if(selected.length===3)break;
    if(!selected.some(p=>p.pairId===profile.pairId))selected.push(profile);
  }
  selected.sort((a,b)=>b.rating-a.rating||(a.pairId<b.pairId?-1:a.pairId>b.pairId?1:0));
  if(policy===3){
    // Deterministic unbiased Fisher–Yates draw of the same admitted roster.
    // Include the tier and edition week, not ordinal, matchSeq or player stats:
    // cancelling the edition or reloading cannot draw a new opponent.
    const random=mulberry(hash('ranked-world-bracket-v1',identity,week,tier));
    for(let i=selected.length-1;i>0;i--){
      const range=i+1,limit=2**32-(2**32%range);
      let word:number;
      do { word=Math.floor(random()*2**32); } while(word>=limit);
      const j=word%range;
      [selected[i],selected[j]]=[selected[j]!,selected[i]!];
    }
  }
  return [selected[0]!,selected[1]!,selected[2]!];
}
