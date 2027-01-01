import { catalogArtTestEnabled } from './catalogArtTest';
import raw from './gearLevelArtTestData.json';
import type { EquipmentChannel,EquipmentLoadout } from '../integratedMatch/contract';
import { rarityPoolModel } from '../bplus/rarityPool';
export type ArtLevel=1|2|3|4|5;
type VisualEntry={base:string;sha256:string;levels:Readonly<Record<string,{path:string;sha256:string}>>};
export const LEVEL_ART_PROOF:Readonly<Record<string,VisualEntry>>=raw;
export function levelArtTestEnabled(href:unknown,dev:boolean):boolean{
 if(!dev||!catalogArtTestEnabled(href,dev)||typeof href!=='string')return false;
 const q=new URL(href).searchParams;
 return q.getAll('headwearTest').length===1&&q.get('headwearTest')==='1'&&q.getAll('levelArtTest').length===1&&q.get('levelArtTest')==='1';
}
export function levelArtActive():boolean{return Boolean(import.meta.env.DEV&&typeof location!=='undefined'&&levelArtTestEnabled(location.href,true));}
const isLevel=(level:unknown):level is ArtLevel=>typeof level==='number'&&Number.isInteger(level)&&level>=1&&level<=5;
export function levelArtPath(id:string|undefined,level:unknown):string|undefined{
 if(!levelArtActive()||!id||!isLevel(level)||level===1)return;
 return LEVEL_ART_PROOF[id]?.levels[String(level)]?.path;
}
export type FrozenArtPiece=Readonly<{id:string;level:number}>;
export function frozenVisualLevels(rawIds:Readonly<Partial<Record<EquipmentChannel,string>>>,pieces?:readonly FrozenArtPiece[]):EquipmentLoadout['visualLevels']{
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
 if(!levelArtActive())return 1;
 const id=kit?.rawNative?.[slot],level=kit?.visualLevels?.[slot];
 return id&&LEVEL_ART_PROOF[id]&&rarityPoolModel(id)?.slot===slot&&isLevel(level)?level:1;
}
