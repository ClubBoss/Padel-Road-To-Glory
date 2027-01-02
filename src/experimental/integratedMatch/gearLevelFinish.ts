import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import type { EquipmentLoadout,EquipmentChannel } from './contract';
import type { ProcessedSprite } from './spriteAtlas';
import { equippedVisualLevel,levelArtFamily,upperQualityArtActive,type LevelArtFamily,type ArtLevel } from '../waveX2/gearLevelArtTest';
import { copyVisibleFabric } from './discomanFabric';
import { wornMaskRect } from './wornEquipment';
import { LOWER_MID_TRIM,isLowerMidFamily,lowerMidFaceFinish,lowerMidGarmentColor } from './lowerMidLevelFinish';

import {UPPER_TRIM,isUpperLevelFamily,upperRacketFinish,upperGripOffset,upperGarmentFinish} from './gearLevelUpperFinish';

import {upperQualityApplies,qualityRacketFinish,qualityGripFinish,qualityGarmentFinish} from './gearLevelUpperQualityFinish';

type Rgb=readonly [number,number,number];
const tierFinish=(id:string|undefined,level:ArtLevel):Rgb=>id?.includes(':ultra:')?(level===5?[239,193,117]:level===4?[216,214,178]:[190,133,77]):(level===5?[234,222,196]:level===4?[226,206,157]:[222,77,61]);
// Distinct family material signatures; the already accepted Street and Iron
// fallback colours and geometry above remain exactly as before.
const FAMILY_TRIM:Readonly<Record<LevelArtFamily,readonly [Rgb,Rgb,Rgb]>>={
 metro:[[236,108,46],[235,236,224],[249,180,91]],
 protector:[[67,143,208],[193,212,229],[126,186,237]],
 glacier:[[112,169,223],[220,249,255],[184,156,239]],
 'pizza-maestro':[[164,101,52],[244,223,179],[196,119,57]],
 ...LOWER_MID_TRIM,
 ...UPPER_TRIM,
};
const familyTrim=(family:LevelArtFamily,level:ArtLevel)=>FAMILY_TRIM[family][level===5?2:level===4?1:0];
function faceFinish(family:LevelArtFamily,q:number,u:number,level:ArtLevel,edge:boolean):Rgb|undefined{
 if(isUpperLevelFamily(family))return upperRacketFinish(family,q,u,level,edge);
 if(isLowerMidFamily(family))return lowerMidFaceFinish(family,q,u,level,edge);
 const trim=FAMILY_TRIM[family][0];
 const a=Math.abs(u);
 if(family==='metro'){
  if(level===5&&Math.abs(q-1.12+a*.30)<.045&&a<.18)return FAMILY_TRIM[family][2];
  if(level>=4&&edge)return FAMILY_TRIM[family][1];
  if(Math.abs(q-.88-u*.55)<.030&&a<.30||level>=3&&Math.abs(q-.98-u*.55)<.030&&a<.27)return trim;
 }else if(family==='protector'){
  if(level>=3&&edge)return trim;
  if(Math.abs(q-.88-a*.25)<.03&&a<.32)return trim;
  if(level>=3&&q>1.02&&q<1.23&&a<.25&&(Math.abs((u+.30)% .15)<.03||Math.abs((q+.1)%.13)<.03))return trim;
  if(level>=4&&Math.abs(q-1.15+a*.25)<.03&&a>.20)return FAMILY_TRIM[family][1];
  if(level===5&&Math.abs(q-1.09)+Math.abs(u)<.085)return FAMILY_TRIM[family][2];
 }else if(family==='glacier'){
  if(Math.abs(q-.92-a*.68)<.035&&a<.34||level>=3&&Math.abs(q-1.19+a*.9)<.035&&a<.3)return trim;
  if(level>=4&&edge)return FAMILY_TRIM[family][1];
  if(level===5&&Math.abs(q-1.08)+a*.7<.09)return FAMILY_TRIM[family][2];
 }else{
  // A real wooden peel: rim binding and grain engraving, not a perforated paddle.
  if(level>=3&&edge)return trim;
  if(Math.abs(q-.90-u*.42)<.025&&a<.27)return trim;
  if(level>=4&&Math.abs(q-1.11+u*.4)<.025&&a>.20)return FAMILY_TRIM[family][1];
  if(level===5&&q>.97&&q<1.19&&(a<.027||Math.abs(a-.06)<.026&&Math.floor(q*30)%2===0))return FAMILY_TRIM[family][2];
 }
}
function familyGarmentColor(family:LevelArtFamily,slot:'jersey'|'shorts'|'shoes',rx:number,ry:number,level:ArtLevel):Rgb|undefined{
 if(isUpperLevelFamily(family))return upperGarmentFinish(family,slot,rx,ry,level);
 if(isLowerMidFamily(family))return lowerMidGarmentColor(family,slot,rx,ry,level);
 const side=Math.abs(rx-.5),hem=ry>.92,main=FAMILY_TRIM[family][0];
 // Each stage keeps the preceding material and adds its own trim, matching
 // the card treatment rather than repainting all earlier details gold.
 const extra=level>=4&&(slot==='shoes'?ry>.86:hem);
 let signature=false,construction=false,detail=false;
 if(family==='metro'){
  detail=Math.abs(ry-(.52-.36*rx))<.028;construction=Math.abs(ry-(.62-.36*rx))<.025;
  signature=Math.abs(ry-.32+side*.5)<.032&&side<.17;
 }else if(family==='protector'){
  detail=side>.32&&ry<.70&&Math.abs(ry-.34)<.05;
  construction=side>.24&&ry>.20&&ry<.64&&(Math.abs((ry+rx*.25)%.16)<.035||Math.abs((rx+.1)%.19)<.025);
  signature=Math.abs(ry-.28)+side<.085;
 }else if(family==='glacier'){
  detail=Math.abs(ry-.38-side*.8)<.035;construction=Math.abs(ry-.66+side*.7)<.035;
  signature=Math.abs(ry-.44)+side*.8<.085;
 }else{
  detail=slot==='jersey'?side>.30&&Math.abs(ry-.22)<.05:Math.abs(ry-.55)<.035;
  construction=slot==='jersey'?side>.35&&ry>.25&&ry<.72:ry>.74&&ry<.79;
  signature=side<.055&&ry>.25&&ry<.43;
 }
 if(level===5&&signature)return FAMILY_TRIM[family][2];
 if(extra)return FAMILY_TRIM[family][1];
 if(detail||level>=3&&construction)return main;
}
export function finishRacketPixels(data:Uint8ClampedArray,w:number,h:number,anchor:{width:number;height:number;anchorX:number;anchorY:number;sweetSpotOffsetX:number;sweetSpotOffsetY:number},level:ArtLevel,wrap:ArtLevel,racketId:string|undefined,gripId:string|undefined){
 const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY,d2=dx*dx+dy*dy;
 const improve=upperQualityArtActive(),qualityRacket=improve&&upperQualityApplies(racketId,level),qualityGrip=improve&&upperQualityApplies(gripId,wrap);
 if(d2<=0||level===1&&wrap===1&&!qualityGrip)return data;
 const out=new Uint8ClampedArray(data);
 const racketFamily=levelArtFamily(racketId),gripFamily=levelArtFamily(gripId);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(data[i+3]!<180)continue;
  const px=(x+.5)*anchor.width/w-anchor.anchorX,py=(y+.5)*anchor.height/h-anchor.anchorY;
  const q=(px*dx+py*dy)/d2,u=(-px*dy+py*dx)/d2;
  let rgb:Rgb|undefined;
  if(level>1&&q>.72&&Math.abs(u)<.48){
   const edge=x>0&&x<w-1&&y>0&&y<h-1&&[i-4,i+4,i-w*4,i+w*4].some(p=>data[p+3]===0);
   if(qualityRacket)rgb=qualityRacketFinish(q,u,level,edge);
   else if(racketFamily)rgb=faceFinish(racketFamily,q,u,level,edge);
   else {
   if(level>=3&&edge)rgb=tierFinish(racketId,level);
   if(Math.abs(q-.88-u*.55)<.035&&Math.abs(u)<.24)rgb=tierFinish(racketId,level);
   if(level>=4&&Math.abs(q-1.08+u*.45)<.028&&Math.abs(u)<.22)rgb=[221,218,200];
   if(level===5&&Math.abs(q-1.19)+Math.abs(u+.13)<.07)rgb=racketId?.includes(':ultra:')?[255,226,154]:[237,223,192];
   }
  }
  if((wrap>1||qualityGrip)&&q>=-.075&&q<.27&&Math.abs(u)<.125){
   if(qualityGrip&&gripId)rgb=qualityGripFinish(gripId,q,u,wrap);
   else if(gripFamily){
    const offset=isUpperLevelFamily(gripFamily)?upperGripOffset(gripFamily,u):gripFamily==='metro'?u*.22:gripFamily==='glacier'?Math.abs(u)*.19:0;
    if(Math.floor((q+.08+offset)*(wrap>=4?37:23))%3===0)rgb=familyTrim(gripFamily,wrap);
    if(wrap===5&&q<.02)rgb=FAMILY_TRIM[gripFamily][1];
   }else{
   if(Math.floor((q+.08)*(wrap>=4?37:23))%3===0)rgb=tierFinish(gripId,wrap);
   if(wrap===5&&q<.02)rgb=[222,210,182];
   }
  }
  if(rgb)out.set(rgb,i);
 }
 return out;
}
type Levels=Readonly<Partial<Record<'jersey'|'shorts'|'shoes',ArtLevel>>>;
export function wardrobeFinishLevels(kit?:Partial<EquipmentLoadout>):Levels{
 const result:Partial<Record<'jersey'|'shorts'|'shoes',ArtLevel>>={};
 for(const slot of ['jersey','shorts','shoes'] as const){const level=equippedVisualLevel(kit,slot);if(level>1||upperQualityArtActive()&&upperQualityApplies(kit?.rawNative?.[slot],level))result[slot]=level;}
 return result;
}
export function finishWardrobePixels(painted:Uint8ClampedArray,source:Uint8ClampedArray,mask:Uint8ClampedArray,w:number,h:number,kit:Partial<EquipmentLoadout>,levels:Levels){
 const out=new Uint8ClampedArray(painted);
 const shirt=(i:number)=>{const r=source[i]!,g=source[i+1]!,b=source[i+2]!;return g>r+6&&b>r+4&&g>35;};
 const slotAt=(i:number):'jersey'|'shorts'|'shoes'|undefined=>{
  if(source[i+3]!<180)return;
  if(mask[i+3]===255){if(mask[i]===255)return 'shorts';if(mask[i+1]===255||mask[i+2]===255)return 'shoes';}
  if(shirt(i)&&Math.floor(i/4/w)>h*.12&&Math.floor(i/4/w)<h*.72)return 'jersey';
 };
 for(const slot of ['jersey','shorts','shoes'] as const){
  const level=levels[slot];if(!level)continue;
  const id=kit.rawNative?.[slot],family=levelArtFamily(id);
  const quality=upperQualityArtActive()&&upperQualityApplies(id,level);
  if(level===1&&!quality)continue;
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(slotAt((y*w+x)*4)===slot){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  const width=Math.max(1,right-left),height=Math.max(1,bottom-top);
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=(y*w+x)*4;if(slotAt(i)!==slot)continue;
   const rx=(x-left)/width,ry=(y-top)/height,trim=family?familyTrim(family,level):tierFinish(kit.rawNative?.[slot as EquipmentChannel],level);
   const familyColor=quality&&id?qualityGarmentFinish(id,rx,ry,level):family?familyGarmentColor(family,slot,rx,ry,level):undefined;
   const mark=quality||family?Boolean(familyColor):slot==='jersey'?(Math.abs(ry-(.36-.30*rx))<.025||level>=3&&(ry<.14&&Math.abs(rx-.5)>.22)||level>=4&&ry>.94||level===5&&Math.abs(rx-.33)+Math.abs(ry-.28)<.075)
    :slot==='shorts'?(Math.abs(rx-.15)<.025||Math.abs(rx-.85)<.025||level>=3&&ry>.91||level>=4&&ry<.08||level===5&&Math.abs(rx-.70)+Math.abs(ry-.30)<.06)
    :ry>.78&&level>=3||Math.abs(ry-(.4+.2*rx))<.065||level>=4&&Math.abs(rx-.65)<.06&&ry<.5||level===5&&ry<.22&&Math.abs(rx-.3)<.12;
   if(mark){
    // Disco's source-shadow hierarchy is part of the material, not a spare
    // accent surface. Keep the level trim restrained and off dark seams.
    if(family==='disco-set'&&.299*painted[i]!+.587*painted[i+1]!+.114*painted[i+2]!<55)continue;
    const rgb=familyColor??trim,strength=family==='disco-set'?.48:quality?.76:family?.68:.8;
    for(let c=0;c<3;c++)out[i+c]=Math.round(rgb[c]!*strength+painted[i+c]!*(1-strength));
   }
  }
 }
 return out;
}
export function finishWardrobeSprite(sprite:ProcessedSprite,id:string,atlas:HTMLImageElement,original:ProcessedSprite,kit:Partial<EquipmentLoadout>,levels:Levels):ProcessedSprite{
 const rect=wornMaskRect(id);if(!rect)return sprite;
 const [x,y,w,h]=rect;if(w!==sprite.canvas.width||h!==sprite.canvas.height||w!==original.canvas.width||h!==original.canvas.height)return sprite;
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
 ctx.drawImage(atlas,x!,y!,w,h,0,0,w,h);const mask=ctx.getImageData(0,0,w,h);
 ctx.clearRect(0,0,w,h);ctx.drawImage(original.canvas,0,0);const source=ctx.getImageData(0,0,w,h);
 ctx.clearRect(0,0,w,h);ctx.drawImage(sprite.canvas,0,0);const painted=ctx.getImageData(0,0,w,h);
 painted.data.set(finishWardrobePixels(painted.data,source.data,mask.data,w,h,kit,levels));ctx.putImageData(painted,0,0);
 if(ART_TEST_BUILD)copyVisibleFabric(sprite.canvas,canvas);
 return {...sprite,canvas};
}
