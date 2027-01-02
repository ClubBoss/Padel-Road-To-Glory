import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import type { EquipmentLoadout } from './contract';
import type { ProcessedSprite } from './spriteAtlas';
import { literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';
import { rarityPoolModel } from '../bplus/rarityPool';
import { pizzaBaseView,pizzaCostumePixels } from './pizzaCostumeTest';
import { wornMaskRect } from './wornEquipment';
import { registeredFabric,rememberFabric } from './discomanFabric';

export type LiteralFamily='Pizza Maestro'|'Street Stop'|'Table Ace'|'Iron Survivor'|'Court Chord'|'Disco Set';
export type LiteralGarmentSlots=Readonly<Partial<Record<'jersey'|'shorts'|'shoes',LiteralFamily>>>;
type Rgb=readonly [number,number,number];
type Bounds={left:number;right:number;top:number;bottom:number};
const families=/* @__PURE__ */ new Set<string>(['Pizza Maestro','Street Stop','Table Ace','Iron Survivor','Court Chord','Disco Set']);
const garmentNames=['jersey','shorts','shoes'] as const;
export function literalGarmentSlots(kit?:Pick<EquipmentLoadout,'rawNative'>):LiteralGarmentSlots{
  if(!ART_TEST_BUILD)return {};
  const selected:Partial<Record<'jersey'|'shorts'|'shoes',LiteralFamily>>={};
  for(const slot of garmentNames){
    const id=kit?.rawNative?.[slot],entry=literalCatalogArtTestEntry(id);
    if(id&&entry&&rarityPoolModel(id)?.slot===slot&&families.has(entry.family))selected[slot]=entry.family as LiteralFamily;
  }
  return selected;
}
const clamp=(v:number,a:number,b:number)=>Math.max(a,Math.min(b,v));
function bounds(w:number,h:number,eligible:(i:number)=>boolean):Bounds|undefined{
  let left=w,right=-1,top=h,bottom=-1;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(eligible((y*w+x)*4)){left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);}
  return left<=right?{left,right,top,bottom}:undefined;
}
const luma=(d:Uint8ClampedArray,i:number)=>.299*d[i]!+.587*d[i+1]!+.114*d[i+2]!;
function colour(d:Uint8ClampedArray,i:number,rgb:Rgb,gain=1){
  for(let k=0;k<3;k++)d[i+k]=Math.round(clamp(rgb[k]!*gain,0,255));
}
/** Court-scale satin mirror fabric. Broad directional reflections read at
 * the existing downsampled pose size, while authored source shadows and seams
 * remain dark. No alpha, coverage or limb coordinates are changed. */
function mirrorTile(x:number,y:number,cell:number,sourceLight:number):Rgb{
  const ray=x/cell+y/cell*.47;
  const sheen=Math.cos(ray*1.12)*12+Math.cos(x/cell*.35-y/cell*.25)*7;
  const facet=Math.floor(ray)%3===0?11:0;
  // Preserve the original contour and garment folds; never brighten a
  // source shadow into a silver outline just because the mask covers it.
  const light=sourceLight<40?12+sourceLight*.72:32+sourceLight*.79+sheen+facet;
  return [Math.round(clamp(light-7,0,255)),Math.round(clamp(light+3,0,255)),Math.round(clamp(light+11,0,255))];
}
const palette={
  'Street Stop':{shirt:[43,61,74],vest:[233,110,25],shorts:[53,58,64],shoe:[148,92,49],trim:[221,226,213]},
  'Table Ace':{shirt:[236,216,179],vest:[202,48,43],shorts:[43,59,94],shoe:[226,206,174],trim:[195,48,40]},
  'Iron Survivor':{shirt:[220,180,123],vest:[64,69,56],shorts:[87,89,67],shoe:[117,79,49],trim:[126,117,89]},
  'Court Chord':{shirt:[37,141,137],vest:[245,157,66],shorts:[228,210,173],shoe:[157,90,44],trim:[117,94,57]},
  'Disco Set':{shirt:[151,170,184],vest:[218,234,243],shorts:[151,170,184],shoe:[147,171,190],trim:[222,237,245]},
} as const;
/** One compositing pass over the exact original registered masks. Four
 * genuinely different garment treatments (vest panels, retro piping,
 * utility pockets, or woven/floral details) share the same pose data. Pizza's
 * accepted garment compositor remains byte-identical when solely selected.
 * No skin/hand/foot or source alpha removal, and no unrelated slot writes. */
export function literalWardrobePixels(source:Uint8ClampedArray,mask:Uint8ClampedArray,w:number,h:number,baseId:string,slots:LiteralGarmentSlots,painted=source){
  if(source.length!==w*h*4||mask.length!==source.length||painted.length!==source.length)throw Error('Literal wardrobe dimensions mismatch');
  const pizza={jersey:slots.jersey==='Pizza Maestro',shorts:slots.shorts==='Pizza Maestro',shoes:slots.shoes==='Pizza Maestro'};
  const out=pizza.jersey||pizza.shorts||pizza.shoes?pizzaCostumePixels(source,mask,w,h,pizzaBaseView(baseId),pizza,painted).pixels:new Uint8ClampedArray(painted);
  const jersey=slots.jersey&&slots.jersey!=='Pizza Maestro'?slots.jersey:undefined;
  const shorts=slots.shorts&&slots.shorts!=='Pizza Maestro'?slots.shorts:undefined;
  const shoes=slots.shoes&&slots.shoes!=='Pizza Maestro'?slots.shoes:undefined;
  const count={jersey:0,shorts:0,shoes:0,ankle:0};
  const registered=jersey==='Disco Set'||shorts==='Disco Set'?registeredFabric(baseId,w,h):undefined;
  const applied=registered?new Uint8Array(w*h):undefined;
  if(!jersey&&!shorts&&!shoes)return {pixels:out,count,applied};
  const isShort=(i:number)=>mask[i]===255&&mask[i+3]===255&&source[i+3]!>=180;
  const isShoe=(i:number)=>mask[i+3]===255&&(mask[i+1]===255||mask[i+2]===255)&&source[i+3]!>=180;
  const lower=bounds(w,h,isShort);
  if(!lower)return {pixels:out,count,applied};
  const legH=lower.bottom-lower.top+1,hemLimit=lower.top+legH*.12;
  const isCoat=(i:number)=>{
    const y=Math.floor(i/4/w),r=source[i]!,g=source[i+1]!,b=source[i+2]!;
    return y>=h*.12&&y<=hemLimit&&!isShort(i)&&source[i+3]!>=180&&g>r+6&&b>r+4&&g>35;
  };
  const cloth=bounds(w,h,isCoat),waist=bounds(w,h,i=>isShort(i)&&Math.floor(i/4/w)<=lower.top+legH*.22);
  if(!cloth||!waist)return {pixels:out,count,applied};
  const waistW=Math.max(1,waist.right-waist.left+1),waistX=(waist.left+waist.right)/2,chestH=Math.max(1,lower.top-cloth.top);
  const collar=bounds(w,h,i=>isCoat(i)&&Math.floor(i/4/w)<=cloth.top+chestH*.22&&Math.abs((i/4)%w-waistX)<waistW*.72);
  const collarX=collar?(collar.left+collar.right)/2:waistX;
  const view=pizzaBaseView(baseId),centre=(y:number)=>collarX+(waistX-collarX)*clamp((y-cloth.top)/chestH,0,1);
  const boots=shoes==='Street Stop'||shoes==='Iron Survivor';
  const nearShoe=(x:number,y:number)=>{
    const reach=Math.max(2,Math.round(h*.055));
    for(let dy=1;dy<=reach&&y+dy<h;dy++)for(let dx=-2;dx<=2;dx++)if(x+dx>=0&&x+dx<w&&isShoe(((y+dy)*w+x+dx)*4))return true;
    return false;
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4;
    if(registered&&applied){
      const mark=registered[i/4];const fabric=mark===1?'jersey':mark===2?'shorts':undefined;
      if(fabric&&(fabric==='jersey'?jersey:shorts)==='Disco Set'&&source[i+3]!>=120){
        // Removable costume fabric layered over registered limb geometry.
        // Existing underlying original image stays unchanged.
        colour(out,i,mirrorTile(x,y,Math.max(6,Math.round(waistW*.18)),luma(source,i)));
        applied[i/4]=1;count[fabric]++;continue;
      }
    }
    if(jersey&&isCoat(i)){
      count.jersey++;
      const p=palette[jersey], yr=(y-cloth.top)/chestH, xr=(x-centre(y))/waistW, a=Math.abs(xr),gain=clamp(.69+luma(source,i)/220,.7,1.17);
      let rgb:Rgb=p.shirt;
      if(jersey==='Table Ace'){
        // Retro two-tone polo, side panel and collar; short-sleeve base retained.
        if(a>.28||yr<.19)rgb=p.vest;
        if(a>.27&&a<.32||yr>.23&&yr<.27&&a<.27)rgb=p.trim;
        if(view==='front'&&yr<.37&&a<.035)rgb=[105,54,39];
      } else if(jersey==='Street Stop'){
        // Orange reflective safety vest over navy sleeves, angular neckline.
        const open=yr<.33&&a<(.33-yr)*.48;
        if(a<.48&&!open){rgb=p.vest;if(yr>.52&&yr<.60||yr>.81&&yr<.89||a>.28&&a<.35&&yr<.55)rgb=p.trim;
          if(view!=='rear'&&a<.025)rgb=p.shirt;}
      } else if(jersey==='Iron Survivor'){
        // Layered olive utility vest, tan shirt/sleeves, front split + pockets.
        if(a<.48&&!(yr<.35&&a<(.35-yr)*.50)){
          rgb=p.vest;
          if(view!=='rear'&&(a<.045||a>.16&&a<.35&&(Math.abs(yr-.47)<.025||Math.abs(yr-.75)<.025)))rgb=p.trim;
          if(a>.43||yr>.91)rgb=[48,53,45];
        }
      } else if(jersey==='Disco Set'){
        rgb=mirrorTile(x,y,Math.max(6,Math.round(waistW*.18)),luma(source,i));
      } else {
        // Small Hawaiian blossom clusters on teal, not arbitrary static noise.
        const cell=Math.max(6,Math.floor(waistW*.31)), fx=(x+Math.floor(y/cell)*4)%cell-cell/2,fy=y%cell-cell/2;
        if(Math.abs(fx)+Math.abs(fy)<cell*.35&&Math.abs(fx)<cell*.30&&Math.abs(fy)<cell*.30)rgb=p.vest;
        if(Math.abs(fx)<1&&Math.abs(fy)<1)rgb=[245,211,114];
        if(view==='front'&&a<.025)rgb=p.trim;
        if(yr<.12&&a<.27)rgb=[225,178,111];
      }
      colour(out,i,rgb,jersey==='Disco Set'?1:gain);
    }
    if(shorts&&isShort(i)){
      count.shorts++;
      const p=palette[shorts],yr=(y-lower.top)/legH,a=Math.abs((x-waistX)/waistW),gain=clamp(.66+luma(source,i)/270,.70,1.10);let rgb:Rgb=p.shorts;
      if(shorts==='Table Ace'){
        if(a>.47||yr>.89)rgb=p.trim;
        if(a>.52||yr>.95)rgb=[230,221,191];
      }else if(shorts==='Street Stop'||shorts==='Iron Survivor'){
        if(yr>.30&&yr<.77&&a>.25&&a<.48)rgb=yr<.38||yr>.70?p.trim:[p.shorts[0]+10,p.shorts[1]+10,p.shorts[2]+8];
        if(yr<.11||yr>.94)rgb=p.trim;
      }else if(shorts==='Disco Set')rgb=mirrorTile(x,y,Math.max(6,Math.round(waistW*.18)),luma(source,i));
      else if(yr<.12||yr>.91||a>.47)rgb=p.trim;
      colour(out,i,rgb,shorts==='Disco Set'?1:gain);
    }
    if(shoes&&isShoe(i)){
      count.shoes++;
      const p=palette[shoes];let rgb:Rgb=p.shoe;
      if(shoes==='Table Ace'&&mask[i+2]===255)rgb=p.trim;
      else if(boots&&mask[i+2]===255)rgb=shoes==='Street Stop'?[74,56,40]:[67,55,41]; // boot sole is leather, not reflective vest trim
      else if(shoes==='Disco Set')rgb=mirrorTile(x,y,Math.max(6,Math.round(waistW*.18)),luma(source,i));
      else if(shoes==='Court Chord'&&((x+y)%5===0||(x-y)%5===0))rgb=[205,146,82];
      colour(out,i,rgb,shoes==='Disco Set'?1:clamp(.64+luma(source,i)/270,.66,1.12));
    } else if(boots&&source[i+3]!>=200&&y>h*.74&&source[i]!>145&&source[i+1]!>145&&source[i+2]!>135&&Math.max(source[i]!,source[i+1]!,source[i+2]!)-Math.min(source[i]!,source[i+1]!,source[i+2]!)<60&&nearShoe(x,y)){
      // Only original light sock next to a real shoe mask becomes boot upper.
      count.ankle++;colour(out,i,palette[shoes!].shoe,.92);
    }
  }
  return {pixels:out,count,applied};
}
export function dressLiteralWardrobe(sprite:ProcessedSprite,id:string,atlas:HTMLImageElement,slots:LiteralGarmentSlots,original:ProcessedSprite,baseId:string):ProcessedSprite{
  const rect=wornMaskRect(id);if(!rect)return sprite;const [x,y,w,h]=rect;
  if(w!==sprite.canvas.width||h!==sprite.canvas.height||original.canvas.width!==w||original.canvas.height!==h)throw Error('Literal wardrobe mask mismatch '+id);
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
  ctx.drawImage(atlas,x!,y!,w,h,0,0,w,h);const mask=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);ctx.drawImage(original.canvas,0,0);const source=ctx.getImageData(0,0,w,h);
  ctx.clearRect(0,0,w,h);ctx.drawImage(sprite.canvas,0,0);const painted=ctx.getImageData(0,0,w,h);
  const result=literalWardrobePixels(source.data,mask.data,w,h,baseId,slots,painted.data);
  for(const slot of garmentNames)if(slots[slot]&&slots[slot]!=='Pizza Maestro'&&!result.count[slot])throw Error('Missing literal garment '+id+' '+slot);
  painted.data.set(result.pixels);ctx.putImageData(painted,0,0);
  if(result.applied)rememberFabric(canvas,result.applied);
  return {...sprite,canvas};
}
