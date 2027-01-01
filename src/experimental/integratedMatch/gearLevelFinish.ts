import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import type { EquipmentLoadout,EquipmentChannel } from './contract';
import type { ProcessedSprite } from './spriteAtlas';
import { equippedVisualLevel,type ArtLevel } from '../waveX2/gearLevelArtTest';
import { copyVisibleFabric } from './discomanFabric';
import { wornMaskRect } from './wornEquipment';

type Rgb=readonly [number,number,number];
const tierFinish=(id:string|undefined,level:ArtLevel):Rgb=>id?.includes(':ultra:')?(level===5?[239,193,117]:level===4?[216,214,178]:[190,133,77]):(level===5?[234,222,196]:level===4?[226,206,157]:[222,77,61]);
export function finishRacketPixels(data:Uint8ClampedArray,w:number,h:number,anchor:{width:number;height:number;anchorX:number;anchorY:number;sweetSpotOffsetX:number;sweetSpotOffsetY:number},level:ArtLevel,wrap:ArtLevel,racketId:string|undefined,gripId:string|undefined){
 const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY,d2=dx*dx+dy*dy;
 if(d2<=0||level===1&&wrap===1)return data;
 const out=new Uint8ClampedArray(data);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const i=(y*w+x)*4;if(data[i+3]!<180)continue;
  const px=(x+.5)*anchor.width/w-anchor.anchorX,py=(y+.5)*anchor.height/h-anchor.anchorY;
  const q=(px*dx+py*dy)/d2,u=(-px*dy+py*dx)/d2;
  let rgb:Rgb|undefined;
  if(level>1&&q>.72&&Math.abs(u)<.48){
   const edge=x>0&&x<w-1&&y>0&&y<h-1&&[i-4,i+4,i-w*4,i+w*4].some(p=>data[p+3]===0);
   if(level>=3&&edge)rgb=tierFinish(racketId,level);
   if(Math.abs(q-.88-u*.55)<.035&&Math.abs(u)<.24)rgb=tierFinish(racketId,level);
   if(level>=4&&Math.abs(q-1.08+u*.45)<.028&&Math.abs(u)<.22)rgb=[221,218,200];
   if(level===5&&Math.abs(q-1.19)+Math.abs(u+.13)<.07)rgb=racketId?.includes(':ultra:')?[255,226,154]:[237,223,192];
  }
  if(wrap>1&&q>=-.075&&q<.27&&Math.abs(u)<.125){
   if(Math.floor((q+.08)*(wrap>=4?37:23))%3===0)rgb=tierFinish(gripId,wrap);
   if(wrap===5&&q<.02)rgb=[222,210,182];
  }
  if(rgb)out.set(rgb,i);
 }
 return out;
}
type Levels=Readonly<Partial<Record<'jersey'|'shorts'|'shoes',ArtLevel>>>;
export function wardrobeFinishLevels(kit?:Partial<EquipmentLoadout>):Levels{
 const result:Partial<Record<'jersey'|'shorts'|'shoes',ArtLevel>>={};
 for(const slot of ['jersey','shorts','shoes'] as const){const level=equippedVisualLevel(kit,slot);if(level>1)result[slot]=level;}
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
  const level=levels[slot];if(!level||level===1)continue;
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(slotAt((y*w+x)*4)===slot){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  const width=Math.max(1,right-left),height=Math.max(1,bottom-top);
  for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
   const i=(y*w+x)*4;if(slotAt(i)!==slot)continue;
   const rx=(x-left)/width,ry=(y-top)/height,trim=tierFinish(kit.rawNative?.[slot as EquipmentChannel],level);
   const mark=slot==='jersey'?(Math.abs(ry-(.36-.30*rx))<.025||level>=3&&(ry<.14&&Math.abs(rx-.5)>.22)||level>=4&&ry>.94||level===5&&Math.abs(rx-.33)+Math.abs(ry-.28)<.075)
    :slot==='shorts'?(Math.abs(rx-.15)<.025||Math.abs(rx-.85)<.025||level>=3&&ry>.91||level>=4&&ry<.08||level===5&&Math.abs(rx-.70)+Math.abs(ry-.30)<.06)
    :ry>.78&&level>=3||Math.abs(ry-(.4+.2*rx))<.065||level>=4&&Math.abs(rx-.65)<.06&&ry<.5||level===5&&ry<.22&&Math.abs(rx-.3)<.12;
   if(mark){for(let c=0;c<3;c++)out[i+c]=Math.round(trim[c]!*0.8+painted[i+c]!*0.2);}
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
