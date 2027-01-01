import { archiveModel, type ModelId } from '../bplus/archive';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { careerWorldPage } from '../careerWorld/flag';
import type { EquipmentAppearance, ArtRgb } from './equipmentAppearance';
import type { EquipmentLoadout } from './contract';
import masks from '../../assets/integrated-match/worn-equipment/manifest.json';
import atlasUrl from '../../assets/integrated-match/worn-equipment/alex-masks.webp';
import type { ProcessedSprite } from './spriteAtlas';

export type WornTier = 't1'|'t2'|'t3'|'t4';
export type WornSlot = 'shorts'|'shoes';
/** A shirt has a series colour in Career World only, the same one as its picture (scripts/career-art-gear.py). */
export type WornTiers = Partial<Record<WornSlot|'jersey',WornTier>>;
export const JERSEY_RGB: Readonly<Record<WornTier,readonly [number,number,number]>> = { t1:[88,146,74], t2:[56,130,190], t3:[190,82,52], t4:[206,158,56] };
export const wornEquipmentProfileEnabled = () => typeof location !== 'undefined' &&
  unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(location.search));

/** Only actual known native item IDs in their correct slot; tier art is shared
 * (not a claim of unique model/rarity art). Unowned/starter stays original. */
export function wornEquipmentTier(id: string|undefined,slot:WornSlot|'jersey'):WornTier|undefined {
  const model=id ? archiveModel(id as ModelId) : undefined;
  return model?.slot===slot && [1,2,3,4].includes(model.tier) ? `t${model.tier}` as WornTier : undefined;
}
export function wornTiers(kit?: Pick<EquipmentLoadout,'shorts'|'shoes'|'rawNative'>, enabled=wornEquipmentProfileEnabled()):WornTiers {
  const jersey=enabled&&careerWorldPage()?wornEquipmentTier(kit?.rawNative?.jersey,'jersey'):undefined;
  return enabled ? {...(jersey?{jersey}:{}),shorts:wornEquipmentTier(kit?.rawNative?.shorts??kit?.shorts,'shorts'),
    shoes:wornEquipmentTier(kit?.rawNative?.shoes??kit?.shoes,'shoes')} : {};
}
export function wornLayerUrls(pose:'home'|'showcase',tiers:WornTiers):string[] {
  return (['shorts','shoes'] as const).flatMap(slot=>tiers[slot]?[ `/assets/worn-equipment/alex-${pose}-${slot}-${tiers[slot]}.webp` ]:[]);
}
export function wornMaskRect(id:string):readonly number[]|undefined {
  const aliases=masks.frameToMask as Record<string,string>;
  const f=(masks.frames as Record<string,{maskRect:number[]}>)[aliases[id]??''];
  return f?.maskRect;
}

let atlasPromise:Promise<HTMLImageElement>|undefined;
export function loadWornMaskAtlas():Promise<HTMLImageElement> {
  return atlasPromise??=new Promise<HTMLImageElement>((resolve,reject)=>{
    const img=new Image();img.decoding='async';
    img.onload=()=>img.naturalWidth===masks.maskAtlasSize[0]&&img.naturalHeight===masks.maskAtlasSize[1]
      ? resolve(img):reject(new Error('Invalid authored wearable atlas dimensions'));
    img.onerror=()=>reject(new Error('Missing authored wearable atlas'));img.src=atlasUrl;
  }).catch(error=>{atlasPromise=undefined;throw error;});
}

function luma(data:Uint8ClampedArray,i:number){return .299*data[i]!+.587*data[i+1]!+.114*data[i+2]!;}
/** Same luminance/strength transform as the authored static overlays. Pixels
 * outside the declared channel remain byte-identical; no recolor of source bank. */
export function applyWornPixels(data:Uint8ClampedArray, mask:Uint8ClampedArray, tiers:WornTiers,appearance:EquipmentAppearance={}):void {
  if(data.length!==mask.length) throw new Error('Wearable mask pixel dimensions mismatch');
  const palette=masks.palettes;
  const channels = [
    {channel:0, rgb:tiers.shorts?(appearance.shorts?.body??palette[tiers.shorts].shortsRgb):undefined,strength:.92},
    {channel:1, rgb:tiers.shoes?(appearance.shoes?.body??palette[tiers.shoes].shoesBodyRgb):undefined,strength:.55},
    {channel:2, rgb:tiers.shoes?(appearance.shoes?.accent??palette[tiers.shoes].shoesAccentRgb):undefined,strength:.92},
  ];
  for(const {channel,rgb,strength} of channels){
    if(!rgb)continue;
    const indices:number[]=[];
    for(let i=0;i<data.length;i+=4)if(mask[i+channel]===255&&mask[i+3]===255&&data[i+3]!>=200)indices.push(i);
    if(!indices.length)continue;
    const values=indices.map(i=>luma(data,i)).sort((a,b)=>a-b);
    const f=(values.length-1)*.72,lo=Math.floor(f),hi=Math.ceil(f);
    const ref=Math.max(24,values[lo]!+(values[hi]!-values[lo]!)*(f-lo));
    for(const i of indices){
      const gain=Math.max(.30,Math.min(1.38,luma(data,i)/ref));
      for(let c=0;c<3;c++) data[i+c]=Math.floor(data[i+c]!*(1-strength)+Math.min(255,rgb[c]!*gain)*strength);
    }
  }
}

/** The shirt's own cloth, found on the untinted teal frame of the same pose, so skin, trim and outline stay as painted. */
export function applyJerseyPixels(data:Uint8ClampedArray,teal:Uint8ClampedArray,height:number,tier:WornTier,rgbOverride?:ArtRgb):void {
  if(data.length!==teal.length) throw new Error('Jersey frame pixel dimensions mismatch');
  const row=data.length/height,rgb=rgbOverride??JERSEY_RGB[tier];
  for(let i=0;i<data.length;i+=4){
    const r=teal[i]!,g=teal[i+1]!,b=teal[i+2]!,y=Math.floor(i/row)/height;
    if(g<=r+14||b<=r+12||g<=52||r>=145||y<=.14||y>=.62||teal[i+3]!<200)continue;
    const gain=Math.max(.22,Math.min(1.25,luma(teal,i)/112));
    for(let c=0;c<3;c++)data[i+c]=Math.min(255,Math.round(rgb[c]!*gain));
  }
}
/** Palette only on the original dark navy wrist pixels adjacent to the hand socket. */
export function applyWristPixels(data:Uint8ClampedArray,base:Uint8ClampedArray,w:number,h:number,handX:number,handY:number,rgb:ArtRgb){
  if(data.length!==base.length)return;
  for(let i=0;i<base.length;i+=4){
    const x=(i/4)%w,y=Math.floor(i/4/w),r=base[i]!,g=base[i+1]!,b=base[i+2]!;
    if(base[i+3]!<200||Math.hypot((x-handX)/w,(y-handY)/h)>.11||b<=r+8||b<=48||r>=72||g>=86)continue;
    const gain=Math.max(.45,Math.min(1.3,(r+g+b)/192));
    for(let c=0;c<3;c++)data[i+c]=Math.round(Math.min(255,rgb[c]!*gain));
  }
}
/** The untinted core frame that shares this frame's pose. */
export const wornBaseFrame=(id:string):string|undefined=>(masks.frameToMask as Record<string,string>)[id];

/** Called during bank construction, never per RAF. Copy metadata exactly:
 * anchor, hand socket, frame dimensions, racket and stroke timing unchanged. */
export function wornSprite(sprite:ProcessedSprite,id:string,atlas:HTMLImageElement,tiers:WornTiers,teal?:ProcessedSprite,appearance:EquipmentAppearance={}):ProcessedSprite {
  const rect=wornMaskRect(id);
  if(!rect)return sprite;
  const [x,y,w,h]=rect;
  if(w!==sprite.canvas.width||h!==sprite.canvas.height)throw new Error('Wearable frame mismatch '+id);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(atlas,x!,y!,w,h,0,0,w,h);
  const mask=ctx.getImageData(0,0,w,h);
  let shirt:ImageData|undefined;
  if((tiers.jersey||appearance.wristband)&&teal&&teal.canvas.width===w&&teal.canvas.height===h){
    ctx.clearRect(0,0,w,h);ctx.drawImage(teal.canvas,0,0);shirt=ctx.getImageData(0,0,w,h);
  }
  ctx.clearRect(0,0,w,h);ctx.drawImage(sprite.canvas,0,0);
  const image=ctx.getImageData(0,0,w,h);
  applyWornPixels(image.data,mask.data,tiers,appearance);
  if(shirt&&tiers.jersey)applyJerseyPixels(image.data,shirt.data,h,tiers.jersey,appearance.jersey?.body);
  if(shirt&&appearance.wristband)applyWristPixels(image.data,shirt.data,w,h,sprite.handX,sprite.handY,appearance.wristband.body);
  ctx.putImageData(image,0,0);
  return {...sprite,canvas};
}
