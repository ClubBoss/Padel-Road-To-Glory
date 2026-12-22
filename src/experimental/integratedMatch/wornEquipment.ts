import { archiveModel, type ModelId } from '../bplus/archive';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import type { EquipmentLoadout } from './contract';
import masks from '../../assets/integrated-match/worn-equipment/manifest.json';
import atlasUrl from '../../assets/integrated-match/worn-equipment/alex-masks.webp';
import type { ProcessedSprite } from './spriteAtlas';

export type WornTier = 't1'|'t2'|'t3'|'t4';
export type WornSlot = 'shorts'|'shoes';
export type WornTiers = Partial<Record<WornSlot,WornTier>>;
export const wornEquipmentProfileEnabled = () => typeof location !== 'undefined' &&
  unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(location.search));

/** Only actual known native item IDs in their correct slot; tier art is shared
 * (not a claim of unique model/rarity art). Unowned/starter stays original. */
export function wornEquipmentTier(id: string|undefined,slot:WornSlot):WornTier|undefined {
  const model=id ? archiveModel(id as ModelId) : undefined;
  return model?.slot===slot && [1,2,3,4].includes(model.tier) ? `t${model.tier}` as WornTier : undefined;
}
export function wornTiers(kit?: Pick<EquipmentLoadout,'shorts'|'shoes'|'rawNative'>, enabled=wornEquipmentProfileEnabled()):WornTiers {
  return enabled ? {shorts:wornEquipmentTier(kit?.rawNative?.shorts??kit?.shorts,'shorts'),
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
export function applyWornPixels(data:Uint8ClampedArray, mask:Uint8ClampedArray, tiers:WornTiers):void {
  if(data.length!==mask.length) throw new Error('Wearable mask pixel dimensions mismatch');
  const palette=masks.palettes;
  const channels = [
    {channel:0, rgb:tiers.shorts?palette[tiers.shorts].shortsRgb:undefined,strength:.92},
    {channel:1, rgb:tiers.shoes?palette[tiers.shoes].shoesBodyRgb:undefined,strength:.55},
    {channel:2, rgb:tiers.shoes?palette[tiers.shoes].shoesAccentRgb:undefined,strength:.92},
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

/** Called during bank construction, never per RAF. Copy metadata exactly:
 * anchor, hand socket, frame dimensions, racket and stroke timing unchanged. */
export function wornSprite(sprite:ProcessedSprite,id:string,atlas:HTMLImageElement,tiers:WornTiers):ProcessedSprite {
  const rect=wornMaskRect(id);
  if(!rect)return sprite;
  const [x,y,w,h]=rect;
  if(w!==sprite.canvas.width||h!==sprite.canvas.height)throw new Error('Wearable frame mismatch '+id);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(atlas,x!,y!,w,h,0,0,w,h);
  const mask=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);ctx.drawImage(sprite.canvas,0,0);
  const image=ctx.getImageData(0,0,w,h);
  applyWornPixels(image.data,mask.data,tiers);
  ctx.putImageData(image,0,0);
  return {...sprite,canvas};
}
