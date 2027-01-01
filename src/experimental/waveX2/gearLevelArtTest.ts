import {racketP1ArtPath} from './racketP1Art';
import { ART_TEST_BUILD, ALPHA_ART_LOCAL_BUILD, localAlphaArtRoute } from './alphaArtBuild';
import { catalogArtTestEnabled } from './catalogArtTest';
import raw from './gearLevelArtTestData.json';
import qualityRaw from './gearLevelUpperQualityData.json';
import {isUpperLevelFamily,type UpperLevelFamily} from '../integratedMatch/gearLevelUpperFinish';
import type { EquipmentChannel,EquipmentLoadout } from '../integratedMatch/contract';
import { rarityPoolModel } from '../bplus/rarityPool';
// Keep the same compile flag literal at the registry boundary: ordinary release
// must dead-code-eliminate the registry even when exported helpers stay referenced.
declare const __PADEL_ALPHA_ART_LOCAL__: boolean;
export type ArtLevel=1|2|3|4|5;
export type LowerMidArtFamily='first-serve'|'rally'|'harbor'|'dune'|'vortex'|'pulse';
export type LevelArtFamily='metro'|'protector'|'glacier'|'pizza-maestro'|LowerMidArtFamily|UpperLevelFamily;
type VisualEntry={family?:string;base:string;sha256:string;levels:Readonly<Record<string,{path:string;sha256:string}>>};
type QualityEntry={sourceBase:string;sourceSha256:string;levels:Readonly<Record<string,{path:string;sha256:string}>>};
const quality:Readonly<Record<string,QualityEntry>>=qualityRaw;
function overlayQuality(entries:Readonly<Record<string,VisualEntry>>,overrides:Readonly<Record<string,QualityEntry>>):Readonly<Record<string,VisualEntry>>{
 const result={...entries};
 for(const [id,entry] of Object.entries(overrides)){
  const original=entries[id];if(!original||original.base!==entry.sourceBase||original.sha256!==entry.sourceSha256)continue;
  const {['1']:one,...levels}=entry.levels;
  result[id]={...original,base:one?.path??original.base,sha256:one?.sha256??original.sha256,levels:{...original.levels,...levels}};
 }
 return result;
}
export const LEVEL_ART_PROOF:Readonly<Record<string,VisualEntry>>=/* @__PURE__ */ overlayQuality(raw,quality);
export function levelArtTestEnabled(href:unknown,dev:boolean,alphaBuild=ALPHA_ART_LOCAL_BUILD):boolean{
 if(localAlphaArtRoute(href,alphaBuild))return true;
 if(!dev||!catalogArtTestEnabled(href,dev)||typeof href!=='string')return false;
 const q=new URL(href).searchParams;
 return q.getAll('headwearTest').length===1&&q.get('headwearTest')==='1'&&q.getAll('levelArtTest').length===1&&q.get('levelArtTest')==='1';
}
export function levelArtActive():boolean{return Boolean(ART_TEST_BUILD&&typeof location!=='undefined'&&levelArtTestEnabled(location.href,import.meta.env.DEV));}
const isLevel=(level:unknown):level is ArtLevel=>typeof level==='number'&&Number.isInteger(level)&&level>=1&&level<=5;
// New material passes are limited to the combined, loopback Alpha; older DEV
// diagnostics retain their original art, and ordinary release never activates.
export function upperQualityArtActive():boolean{
 return typeof location!=='undefined'&&localAlphaArtRoute(location.href);
}
export function upperQualityArtPath(id:string|undefined,level:unknown,href:unknown,compiled=ALPHA_ART_LOCAL_BUILD):string|undefined{
 if(!localAlphaArtRoute(href,compiled)||!id||!isLevel(level))return;
 const asset=quality[id]?.levels[String(level)],entry=LEVEL_ART_PROOF[id];
 if(!asset||!entry)return;
 return level===1?(asset.path===entry.base?asset.path:undefined):(asset.path===entry.levels[String(level)]?.path?asset.path:undefined);
}

export function levelArtPath(id:string|undefined,level:unknown):string|undefined{
 if(!import.meta.env.DEV&&!(typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true))return;
 if(!levelArtActive()||!id||!isLevel(level))return;
 const p1=racketP1ArtPath(id,level);if(p1)return p1;
 const revised=upperQualityArtPath(id,level,location.href);if(revised)return revised;
 if(level===1)return;
 return (raw as Readonly<Record<string,VisualEntry>>)[id]?.levels[String(level)]?.path;
}
export type FrozenArtPiece=Readonly<{id:string;level:number}>;
export function frozenVisualLevels(rawIds:Readonly<Partial<Record<EquipmentChannel,string>>>,pieces?:readonly FrozenArtPiece[]):EquipmentLoadout['visualLevels']{
 if(!import.meta.env.DEV&&!(typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true))return;
 if(!levelArtActive()||!pieces)return;
 const result:Partial<Record<EquipmentChannel,ArtLevel>>={};
 for(const [slot,id] of Object.entries(rawIds)){
  if(!id||!LEVEL_ART_PROOF[id]||rarityPoolModel(id)?.slot!==slot)continue;
  const matches=pieces.filter(p=>p.id===id);
  const level=matches.length===1?matches[0]?.level:undefined;
  if(isLevel(level))result[slot as EquipmentChannel]=level;
 }
 return Object.keys(result).length?result:undefined;
}
export function equippedVisualLevel(kit:Partial<EquipmentLoadout>|undefined,slot:EquipmentChannel):ArtLevel{
 if(!import.meta.env.DEV&&!(typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true))return 1;
 if(!levelArtActive())return 1;
 const id=kit?.rawNative?.[slot],level=kit?.visualLevels?.[slot];
 return id&&LEVEL_ART_PROOF[id]&&rarityPoolModel(id)?.slot===slot&&isLevel(level)?level:1;
}

/** Exact registered model, not a rarity-wide cosmetic selection. The direct
 * existing build literal erases every registry reference from ordinary JS. */
export function levelArtFamily(id:string|undefined):LevelArtFamily|undefined{
 if(!import.meta.env.DEV&&!(typeof __PADEL_ALPHA_ART_LOCAL__!=='undefined'&&__PADEL_ALPHA_ART_LOCAL__===true))return;
 if(!levelArtActive()||!id)return;
 const family=LEVEL_ART_PROOF[id]?.family;
 return isUpperLevelFamily(family)||family==='metro'||family==='protector'||family==='glacier'||family==='pizza-maestro'||family==='first-serve'||family==='rally'||family==='harbor'||family==='dune'||family==='vortex'||family==='pulse'?family:undefined;
}
