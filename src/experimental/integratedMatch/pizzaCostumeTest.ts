import type { HeadwearRecipe } from '../heroLook/headwearTest';
import type { PadelSpritePack, ProcessedSprite } from './spriteAtlas';
import { loadWornMaskAtlas, wornMaskRect } from './wornEquipment';
import { pizzaCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import type { EquipmentLoadout } from './contract';

/** Visual-only Pizza costume recipe matching the reviewed Pizza Maestro
 * reference: white short-sleeved chef coat, red neckerchief, waist apron,
 * dark kitchen shoes and toque. No item identity or sporting changes. */
export const PIZZA_TOQUE_PROTOTYPE:HeadwearRecipe={
  id:'diagnostic:pizza-toque',kind:'toque',art:'',body:[247,239,221],accent:[182,49,39],
};
export function pizzaCostumePrototypeEnabled(){
  return Boolean(import.meta.env.DEV&&typeof location!=='undefined'&&['localhost','127.0.0.1','[::1]'].includes(location.hostname));
}
type View='front'|'rear'|'side';
const front=new Set(['s0','s25']);
const rear=new Set(['s1','s2','s6','s14','s16','s19','s24']);
export const pizzaBaseView=(id:string):View=>front.has(id)?'front':rear.has(id)?'rear':'side';
type Bounds={left:number;right:number;top:number;bottom:number};
type Rgb=readonly [number,number,number];
const shade=(value:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,value));
const luminance=(data:Uint8ClampedArray,i:number)=>.299*data[i]!+.587*data[i+1]!+.114*data[i+2]!;
function bounds(w:number,h:number,predicate:(i:number)=>boolean):Bounds|undefined{
  let left=w,top=h,right=-1,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    if(!predicate((y*w+x)*4))continue;
    left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
  }
  return right<left?undefined:{left,right,top,bottom};
}
function paint(data:Uint8ClampedArray,i:number,rgb:Rgb,gain=1,alpha?:number){
  for(let c=0;c<3;c++)data[i+c]=Math.round(shade(rgb[c]!*gain,0,255));
  if(alpha!==undefined)data[i+3]=alpha;
}
/** Geometry from the real registered shorts/shoe masks and the untinted original
 * cloth. Coat detail stays inside the cloth; apron may bridge the existing
 * inner-thigh opening, but never covers existing skin, wrist, foot, or hair.
 * Pure CPU once per unique pose, not per animation frame. */
export type PizzaGarmentSlots=Readonly<{jersey?:boolean;shorts?:boolean;shoes?:boolean}>;
const allGarments={jersey:true,shorts:true,shoes:true};
export function pizzaGarmentSlots(kit?:Pick<EquipmentLoadout,'rawNative'>):PizzaGarmentSlots {
  const raw=kit?.rawNative;
  return {
    jersey:raw?.jersey==='r:jersey:legendary:versatile'&&Boolean(pizzaCatalogArtTestEntry(raw.jersey)),
    shorts:raw?.shorts==='r:shorts:legendary:stride'&&Boolean(pizzaCatalogArtTestEntry(raw.shorts)),
    shoes:raw?.shoes==='r:shoes:legendary:tempo'&&Boolean(pizzaCatalogArtTestEntry(raw.shoes)),
  };
}
export function pizzaCostumePixels(source:Uint8ClampedArray,mask:Uint8ClampedArray,w:number,h:number,view:View,slots:PizzaGarmentSlots=allGarments,painted=source){
  if(source.length!==w*h*4||mask.length!==source.length||painted.length!==source.length)throw Error('Pizza costume mask dimensions mismatch');
  const out=new Uint8ClampedArray(painted);
  const isShort=(i:number)=>mask[i]===255&&mask[i+3]===255&&source[i+3]!>=180;
  const isShoe=(i:number)=>mask[i+3]===255&&(mask[i+1]===255||mask[i+2]===255)&&source[i+3]!>=180;
  const shorts=bounds(w,h,isShort);
  if(!shorts)return {pixels:out,coat:0,apron:0,addedFabric:0,shoes:0};
  const legH=shorts.bottom-shorts.top+1,hemLimit=shorts.top+legH*.12;
  const isCoat=(i:number)=>{
    const y=Math.floor(i/4/w),r=source[i]!,g=source[i+1]!,b=source[i+2]!;
    return y>=h*.12&&y<=hemLimit&&!isShort(i)&&source[i+3]!>=180&&g>r+6&&b>r+4&&g>35;
  };
  const cloth=bounds(w,h,isCoat);
  if(!cloth)return {pixels:out,coat:0,apron:0,addedFabric:0,shoes:0};
  // Top shorts band is the waistband, invariant under arm extension.
  const waist=bounds(w,h,i=>isShort(i)&&Math.floor(i/4/w)<=shorts.top+legH*.22)!;
  const waistW=Math.max(1,waist.right-waist.left+1), waistX=(waist.left+waist.right)/2;
  // Top half of torso: choose the central cloth relative to waist; exclude arms.
  const collar=bounds(w,h,i=>isCoat(i)&&Math.floor(i/4/w)<=cloth.top+(shorts.top-cloth.top)*.22&&Math.abs((i/4)%w-waistX)<waistW*.72);
  const collarX=collar?(collar.left+collar.right)/2:waistX;
  const chestH=Math.max(1,shorts.top-cloth.top), frontX=(y:number)=>collarX+(waistX-collarX)*shade((y-cloth.top)/chestH,0,1);
  const apronBottom=shorts.top+legH*.67, apronTop=shorts.top+legH*.02;
  let coat=0,apron=0,addedFabric=0,shoes=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(slots.jersey&&isCoat(i)){
      coat++;
      const yRel=(y-cloth.top)/chestH,xRel=(x-frontX(y))/waistW;
      const gain=shade(.72+luminance(source,i)/420,.75,1.05);
      paint(out,i,[246,239,222],gain);
      // Cream double breasted coat seam, contrasting dark buttons at front.
      // Side views only show their own narrow cuff and seam, rear no front buttons.
      if(view==='front'&&yRel>.23&&yRel<.92){
        if(Math.abs(xRel-.12)<.026)paint(out,i,[157,151,139]);
        for(const row of [.31,.49,.67,.85])for(const col of [-.12,.23]){
          if(Math.hypot((xRel-col)*waistW,(yRel-row)*chestH)<Math.max(1.15,waistW*.038))paint(out,i,[62,53,46]);
        }
      } else if(Math.abs(xRel)<.024&&yRel>.20&&yRel<.92)paint(out,i,[203,196,182],gain);
      // Existing short sleeve hem is the rim of the connected coat pixels near
      // the outer shoulders; add cuff piping only on cloth, not skin.
      if(Math.abs(xRel)>.42&&yRel<.64&&y<h-2&&(!isCoat(i+w*4)||!isCoat(i+w*8)))paint(out,i,[181,169,151],gain);
      if(yRel<.15&&Math.abs(xRel)<.29)paint(out,i,[164,48,42],gain);
      if(view==='front'&&yRel>=.12&&yRel<.31&&Math.abs(xRel+(yRel-.13)*.6)<.06)paint(out,i,[192,56,43],gain);
    }
    if(slots.shorts&&isShort(i))paint(out,i,[48,45,45],shade(.64+luminance(source,i)/230,.70,1.05));
    if(slots.shoes&&isShoe(i)){
      shoes++;
      paint(out,i,[51,49,46],shade(.50+luminance(source,i)/230,.64,1.26));
      if(mask[i+2]===255&&y>h*.84)paint(out,i,[72,68,62],shade(.6+luminance(source,i)/255,.6,1.2));
    }
    if(!slots.shorts||y<apronTop||y>apronBottom)continue;
    const progress=(y-apronTop)/Math.max(1,apronBottom-apronTop);
    // Apron folds follow waist with a small flare, wrapping at the sides in
    // rear views. New alpha is permitted only inside the real shorts span.
    const half=waistW*(.43+progress*.12);
    const center=waistX+(view==='side'?(shorts.left+shorts.right-2*waistX)*.17*progress:0);
    const rel=(x-center)/half;
    if(Math.abs(rel)>1||x<shorts.left||x>shorts.right)continue;
    const isBelt=progress<.16;
    const rearWrap=view==='rear'&&!isBelt&&Math.abs(rel)<.58;
    if(rearWrap) {
      // Waist tie is visible in rear-facing play, not fake front apron.
      if(isShort(i)&&progress<.52&&Math.abs(rel-(progress<.36?-.16:.20))<.14)paint(out,i,[237,220,186]);
      continue;
    }
    // Never overwrite arms/skin or any other painted layer; opaque fabric may
    // bridge a transparent thigh gap in actual front/side silhouette only.
    if(!isShort(i)&&source[i+3]!==0)continue;
    if(!isShort(i)&&view==='rear')continue;
    if(!isShort(i))addedFabric++;
    apron++;
    const tone=isBelt||progress>.90?[171,62,48] as const:Math.abs(rel)<.07?[200,188,165] as const:[237,224,197] as const;
    paint(out,i,tone,1,source[i+3]===0?255:undefined);
  }
  return {pixels:out,coat,apron,addedFabric,shoes};
}

/** Compose only selected Pizza slots on top of the already painted ordinary kit.
 * Source core identifies fabric/anchors, painted kit preserves unrelated slots. */
export function dressedPizzaPose(sprite:ProcessedSprite,id:string,atlas:HTMLImageElement,slots:PizzaGarmentSlots=allGarments,original=sprite,baseId=id):ProcessedSprite {
  const rect=wornMaskRect(id);if(!rect)return sprite;
  const [x,y,w,h]=rect;if(w!==sprite.canvas.width||h!==sprite.canvas.height)throw Error('Pizza pose mask mismatch '+id);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(atlas,x!,y!,w,h,0,0,w,h);const mask=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);ctx.drawImage(original.canvas,0,0);const source=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);ctx.drawImage(sprite.canvas,0,0);const painted=ctx.getImageData(0,0,w,h);
  const result=pizzaCostumePixels(source.data,mask.data,w,h,pizzaBaseView(baseId),slots,painted.data);
  if(slots.jersey&&!result.coat||slots.shorts&&!result.apron||slots.shoes&&!result.shoes)throw Error('Missing Pizza layer '+id);
  painted.data.set(result.pixels);ctx.putImageData(painted,0,0);
  return {...sprite,canvas};
}
/** One explicit DEV diagnostic pack only. No actual equipment ID or gameplay
 * route is assigned. The registered starter bank's authored source remains
 * unchanged for all ordinary actors, and its existing mirrored runtime paths
 * reuse the same painted canvases. */
export async function pizzaCostumePrototypePack(pack:PadelSpritePack):Promise<PadelSpritePack>{
  if(!pizzaCostumePrototypeEnabled()||!pack.prebaked)return pack;
  const atlas=await loadWornMaskAtlas(),source=pack.prebaked;
  const cache=new Map<string,ProcessedSprite>();
  const dress=(sprite:ProcessedSprite,id:string)=>{
    if(cache.has(id))return cache.get(id)!;
    const result=dressedPizzaPose(sprite,id,atlas);cache.set(id,result);return result;
  };
  const bank=source.bank(source.manifest.layout.alexByJersey.starter!.navy!,dress);
  return {...pack,alexFrontHero:dress(source.sprite(source.manifest.layout.alexFrontHero),source.manifest.layout.alexFrontHero),
    alexByJersey:{...pack.alexByJersey,starter:{...pack.alexByJersey.starter,navy:bank}}};
}
