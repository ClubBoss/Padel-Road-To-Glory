import {racketP1ArtPath} from '../waveX2/racketP1Art';
import {finishP1Racket} from './racketP1Finish';
import { upperQualityApplies } from './gearLevelUpperQualityFinish';
import { upperQualityArtActive } from '../waveX2/gearLevelArtTest';
import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { finishRacketPixels } from './gearLevelFinish';
import type { ArtLevel } from '../waveX2/gearLevelArtTest';
import { itemAppearance, type ArtRgb } from './equipmentAppearance';
import { rarityPoolModel, type PoolRarity } from '../bplus/rarityPool';
import type { ModelId } from '../bplus/archive';
import { ROLE_FACE, courtRole, type RacketShapeRole } from './racketRoleShape';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import type { EquipmentLoadout, OvergripVisualId } from './contract';
import type { ProcessedRacketSet, ProcessedSprite } from './spriteAtlas';
import { literalPropColor, type LiteralPropConcept } from './literalRacketPropTest';
import { literalCatalogArtTestEntry } from '../waveX2/catalogArtTest';

/** Original two-model visual-only TEST. Model reference: existing approved
 * visual-world/catalog/4-racket-{common,epic}.webp. No portrait resampling,
 * branding or changes to any sporting model. */
type RoleProp = Extract<ModelId,`${string}:${RacketShapeRole}`> | `r:racket:${PoolRarity}:${RacketShapeRole}`;
export type CourtArtModel = '4:racket:common'|'4:racket:epic'|RoleProp;
export const MODEL_RACKET_ART_FLAG='realModelRacketArt1';
export function modelRacketArtEnabled(path:string,host:string,query:URLSearchParams) {
  return query.getAll(MODEL_RACKET_ART_FLAG).length===1 && query.get(MODEL_RACKET_ART_FLAG)==='1' &&
    unifiedAlphaEnabled(path,host,query);
}
export function ownedCourtArtModel(kit?:Partial<EquipmentLoadout>, enabled=typeof location!=='undefined' &&
  modelRacketArtEnabled(location.pathname,location.hostname,new URLSearchParams(location.search))):CourtArtModel|undefined {
  const id=kit?.rawNative?.racket;
  // Only the tagged TEST authority can originate these exact frozen loadout IDs.
  // Legacy art flags cannot turn a family ID into one of the new roles.
  if (id && kit?.racket==='graphite_pro' && courtRole(id)) return id as RoleProp;
  return enabled && kit?.racket==='graphite_pro' && (id==='4:racket:common'||id==='4:racket:epic') ? id:undefined;
}
type Point=readonly [number,number];
type RGB=readonly [number,number,number];
type Anchor=Pick<ProcessedSprite,'width'|'height'|'anchorX'|'anchorY'|'sweetSpotOffsetX'|'sweetSpotOffsetY'>;
const COMMON:readonly Point[]=[[-.18,1.39],[.18,1.39],[.32,1.26],[.37,1.10],[.36,.91],[.25,.73],[.11,.62],[-.11,.62],[-.25,.73],[-.36,.91],[-.37,1.10],[-.32,1.26]];
const EPIC:readonly Point[]=[[-.21,1.41],[.21,1.41],[.36,1.32],[.43,1.17],[.42,.94],[.31,.76],[.12,.60],[-.12,.60],[-.31,.76],[-.42,.94],[-.43,1.17],[-.36,1.32]];
const SHAFT:readonly Point[]=[[-.09,-.09],[.09,-.09],[.067,.42],[.17,.65],[-.17,.65],[-.067,.42]];
const COLORS={
  '4:racket:common':{border:[34,28,56],rim:[92,82,150],edge:[156,144,209],face:[37,35,63],accent:[200,153,57]},
  '4:racket:epic':{border:[47,26,76],rim:[174,88,235],edge:[232,167,255],face:[42,31,79],accent:[223,171,74]},
} as const;
const GRIP:Record<OvergripVisualId,RGB>={cream:[223,213,180],coral:[230,120,98],teal:[68,176,167]};

/** u is perpendicular to grip→sweet-spot, q runs along it. The existing
 * authored hand pivot is exactly q=0; the existing sweet spot q=1. */
function faceWidthProjection(anchor:Anchor) {
  // Existing angled prop is foreshortened. Keep the original pivot and
  // sweet-spot distance; only narrow the face in that registered view.
  return Math.abs(anchor.sweetSpotOffsetX)>Math.abs(anchor.sweetSpotOffsetY)*.35?.83:1;
}
export function racketArtPoint(anchor:Anchor,[u,q]:Point):Point {
  const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY;
  const side=u*faceWidthProjection(anchor);
  return [anchor.anchorX+q*dx-side*dy,anchor.anchorY+q*dy+side*dx];
}
export function racketArtOutline(model:CourtArtModel) {const role=courtRole(model); return role ? ROLE_FACE[role] : model==='4:racket:common'?COMMON:EPIC;}
function inner(poly:readonly Point[],k:number):Point[]{return poly.map(([u,q])=>[u*k,1+(q-1)*k]);}
function inside(x:number,y:number,poly:readonly Point[]) {
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [xi,yi]=poly[i]!,[xj,yj]=poly[j]!;
    if((yi>y)!==(yj>y)&&x<(xj-xi)*(y-yi)/(yj-yi)+xi)hit=!hit;
  }
  return hit;
}

/** Small deterministic pixel raster, authored from polygons instead of
 * copying any reference image. The transparent prop retains the exact
 * registered width, height, hand pivot and sweet-spot projection. */
export function racketArtPixels(model:CourtArtModel, anchor:Anchor, grip:OvergripVisualId, w=48,h=80,gripRgb?:ArtRgb) {
  const role=courtRole(model);
  const art=itemAppearance(model,'racket'),grade=rarityPoolModel(model)?.rarity;
  const data=new Uint8ClampedArray(w*h*4),colors=art?{border:[22,32,38] as RGB,rim:art.accent,edge:[220,222,214] as RGB,face:art.body,accent:art.accent}:role==='drive'
    ? {border:[28,31,39],rim:[231,146,100],edge:[255,224,163],face:[97,53,66],accent:[255,222,161]} as const
    : role==='precision' ? {border:[20,35,42],rim:[105,196,181],edge:[207,249,216],face:[33,72,84],accent:[208,241,204]} as const
    : COLORS[model==='4:racket:common'?'4:racket:common':'4:racket:epic'];
  const outer=racketArtOutline(model), rim=inner(outer,.94), face=inner(outer,model==='4:racket:common'?.80:.75);
  const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY,d2=dx*dx+dy*dy;
  if(d2<=0) return data;
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const x=(col+.5)*anchor.width/w-anchor.anchorX,y=(row+.5)*anchor.height/h-anchor.anchorY;
    const q=(x*dx+y*dy)/d2,u=(-x*dy+y*dx)/d2/faceWidthProjection(anchor);
    let color:RGB|undefined;
    if(inside(u,q,SHAFT)) {
      color=colors.border;
      if(q<.27&&q>-.075&&Math.abs(u)<.065)color=Math.floor(q*43)%2===0?(gripRgb??GRIP[grip]):colors.border;
      if(q>=.27&&q<.65&&Math.abs(u)<.04)color=colors.rim;
    }
    if(inside(u,q,outer))color=colors.border;
    if(inside(u,q,rim))color=(u<-.15&&q>1.03)?colors.edge:colors.rim;
    if(inside(u,q,face)){
      color=colors.face;
      // Solid perforated padel face, not a string-bed tennis racket.
      const a=Math.round(u/.12),b=Math.round((q-1)/.12);
      if(Math.abs(a)<=2&&Math.abs(b)<=2&&Math.hypot(u-a*.12,q-1-b*.12)<.025)color=[15,16,26];
      // Distinct small golden unbranded center inlay; the Epic carries twin diagonals.
      if(art&&grade){
        const richer=grade==='epic'||grade==='mythic'||grade==='legendary'||grade==='ultra';
        if(role==='drive'&&Math.abs(q-1-u*.65)<.055||role==='precision'&&Math.abs(Math.hypot(u,q-1)-.18)<.03||role==='allround'&&Math.abs(q-1+u*.58)<.05)color=colors.accent;
        if(richer&&Math.abs(q-1+u*.7)<.03&&Math.abs(u)<.25)color=colors.accent;
      }
      if(model==='4:racket:common'&&Math.abs(u)+Math.abs(q-1)<.085)color=colors.accent;
      if(model==='4:racket:epic'&&Math.abs(q-1-u*.65)<.035&&Math.abs(u)<.16)color=colors.accent;
    }
    if(color){const i=(row*w+col)*4;data.set([color[0],color[1],color[2],255],i);}
  }
  return data;
}
function authoredPropPixels(base:ProcessedSprite,data:Uint8ClampedArray):ProcessedSprite {
  const small=document.createElement('canvas');
  small.width=48;small.height=80;
  const smallCtx=small.getContext('2d')!;
  const pixels=smallCtx.createImageData(48,80);
  pixels.data.set(data);
  smallCtx.putImageData(pixels,0,0);
  const canvas=document.createElement('canvas');
  canvas.width=base.canvas.width;canvas.height=base.canvas.height;
  const ctx=canvas.getContext('2d')!;ctx.imageSmoothingEnabled=false;
  ctx.drawImage(small,0,0,canvas.width,canvas.height);
  return {...base,canvas};
}
export function authoredModelRacket(base:ProcessedRacketSet,model:CourtArtModel,grip:OvergripVisualId,gripRgb?:ArtRgb,level:ArtLevel=1,wrap:ArtLevel=1,gripId?:string):ProcessedRacketSet {
  const variant=ART_TEST_BUILD?literalCatalogArtTestEntry(model):undefined;
  const concepts:Record<string,LiteralPropConcept>={'Pizza Maestro':'pizza-peel','Table Ace':'table-paddle','Street Stop':'stop-sign','Iron Survivor':'skillet','Court Chord':'ukulele','Disco Set':'glass'};
  const concept=ART_TEST_BUILD&&variant?concepts[variant.family]:undefined,role=courtRole(model);
  const pixels=(anchor:Anchor)=>{const data=concept&&role?literalRacketPrototypePixels(concept,role,anchor,grip,48,80,gripRgb):racketArtPixels(model,anchor,grip,48,80,gripRgb);const p1=ART_TEST_BUILD&&racketP1ArtPath(model,level),qualityGrip=ART_TEST_BUILD&&upperQualityArtActive()&&upperQualityApplies(gripId,wrap);if(p1){const face=finishP1Racket(data,48,80,anchor,model,level);return wrap>1||qualityGrip?finishRacketPixels(face,48,80,anchor,1,wrap,model,gripId):face;}return ART_TEST_BUILD&&(level>1||wrap>1||qualityGrip)?finishRacketPixels(data,48,80,anchor,level,wrap,model,gripId):data;};
  return {upright:authoredPropPixels(base.upright,pixels(base.upright)),angled:authoredPropPixels(base.angled,pixels(base.angled))};
}

/** Diagnostic only: no auto mapping to real inventory or app route. It uses
 * the identical existing registration and raster path. Release cannot invoke
 * the prototype; ordinary authoredModelRacket remains unchanged. */
export function literalRacketPrototypePixels(kind:LiteralPropConcept,role:RacketShapeRole,anchor:Anchor,grip:OvergripVisualId,w=48,h=80,gripRgb?:ArtRgb) {
  const data=new Uint8ClampedArray(w*h*4);
  const dx=anchor.sweetSpotOffsetX,dy=anchor.sweetSpotOffsetY,d2=dx*dx+dy*dy;
  if(d2<=0)return data;
  for(let row=0;row<h;row++)for(let col=0;col<w;col++){
    const x=(col+.5)*anchor.width/w-anchor.anchorX,y=(row+.5)*anchor.height/h-anchor.anchorY;
    const q=(x*dx+y*dy)/d2,u=(-x*dy+y*dx)/d2/faceWidthProjection(anchor);
    const color=literalPropColor(kind,role,u,q,gripRgb??GRIP[grip]);
    if(color)data.set(color,(row*w+col)*4);
  }
  return data;
}
export function authoredLiteralRacketPrototype(base:ProcessedRacketSet,kind:LiteralPropConcept,role:RacketShapeRole,grip:OvergripVisualId,gripRgb?:ArtRgb):ProcessedRacketSet {
  if(!import.meta.env.DEV || typeof location==='undefined' || !['localhost','127.0.0.1','[::1]'].includes(location.hostname))
    return base;
  return {
    upright:authoredPropPixels(base.upright,literalRacketPrototypePixels(kind,role,base.upright,grip,48,80,gripRgb)),
    angled:authoredPropPixels(base.angled,literalRacketPrototypePixels(kind,role,base.angled,grip,48,80,gripRgb)),
  };
}

/** Recolour only original wrapped handle pixels for an independently equipped
 * literal grip on a base (non-model) racket. No alpha or metadata change. */
export function literalGripRacketSet(base:ProcessedRacketSet,rgb:ArtRgb,level:ArtLevel=1,id?:string):ProcessedRacketSet{
  const tint=(sprite:ProcessedSprite):ProcessedSprite=>{
    const canvas=document.createElement('canvas');canvas.width=sprite.canvas.width;canvas.height=sprite.canvas.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true})!;ctx.drawImage(sprite.canvas,0,0);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height);
    const dx=sprite.sweetSpotOffsetX,dy=sprite.sweetSpotOffsetY,d2=dx*dx+dy*dy;
    if(d2<=0)return sprite;
    for(let row=0;row<canvas.height;row++)for(let col=0;col<canvas.width;col++){
      const i=(row*canvas.width+col)*4;if(data.data[i+3]!<180)continue;
      const x=(col+.5)*sprite.width/canvas.width-sprite.anchorX,y=(row+.5)*sprite.height/canvas.height-sprite.anchorY;
      const q=(x*dx+y*dy)/d2,u=(-x*dy+y*dx)/d2/faceWidthProjection(sprite);
      if(q<-.09||q>.29||Math.abs(u)>.115)continue;
      const gain=Math.max(.27,Math.min(1.15,(data.data[i]!*.299+data.data[i+1]!*.587+data.data[i+2]!*.114)/177));
      for(let channel=0;channel<3;channel++)data.data[i+channel]=Math.round(Math.min(255,rgb[channel]!*gain));
    }
    if(ART_TEST_BUILD&&level>1)data.data.set(finishRacketPixels(data.data,canvas.width,canvas.height,sprite,1,level,undefined,id));
    ctx.putImageData(data,0,0);return {...sprite,canvas};
  };
  return {upright:tint(base.upright),angled:tint(base.angled)};
}
