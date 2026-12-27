import { projectCourtToStage, type CourtFramingMode, type ProjectedPoint, type StageRect } from './courtProjection';

type Extent = Readonly<{ x:number; z:number }>;
type Quad = readonly [ProjectedPoint,ProjectedPoint,ProjectedPoint,ProjectedPoint];

/** Preserve the authoritative rectangular extent; no change to the target or
 * its legal boundaries. This wash is a visual cue, not a probability contour. */
export function landingWashQuad(target:Extent,spread:Extent,stage:StageRect,framing:CourtFramingMode):Quad|undefined {
  const {x,z}=target,{x:rx,z:rz}=spread;
  if (!(rx>0 && rz>0 && [x,z,rx,rz].every(Number.isFinite))) return;
  const p=(x:number,z:number)=>projectCourtToStage(x,0,z,stage,framing);
  return [p(x-rx,z-rz),p(x+rx,z-rz),p(x+rx,z+rz),p(x-rx,z+rz)];
}

// Small, read-only paint masks reused by hue. No artwork, shadowBlur or
// per-tick image allocation. Center stays a broad flat wash, never a pip.
const tiles=new Map<string,HTMLCanvasElement>();
export function landingWashTile(color:string):HTMLCanvasElement|undefined {
  const prior=tiles.get(color);
  if(prior)return prior;
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas'),n=64;
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d');
  if(!c)return;
  const gradient=(vertical:boolean)=>{
    const g=c.createLinearGradient(0,0,vertical?0:n,vertical?n:0);
    for(const [stop,alpha] of [[0,0],[.10,.075],[.22,.38],[.38,.88],[.48,1],[.52,1],[.62,.88],[.78,.38],[.90,.075],[1,0]])
      g.addColorStop(stop!,`rgba(255,255,255,${alpha})`);
    return g;
  };
  c.fillStyle=gradient(false);c.fillRect(0,0,n,n);
  c.globalCompositeOperation='destination-in';
  c.fillStyle=gradient(true);c.fillRect(0,0,n,n);
  c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,n,n);
  if(tiles.size<12)tiles.set(color,canvas);
  return canvas;
}

/** Small bands of the cached feather mask follow the projected taper.
 * Clip only to the physical extent, not to the court lines. Out-risk remains
 * visible. The transparent edges hide band joins; no outline or exact dot. */
export function paintLandingWash(ctx:CanvasRenderingContext2D,quad:Quad,tile:HTMLCanvasElement,alpha:number) {
  const [farL,farR,nearR,nearL]=quad;
  const h=nearL.y-farL.y;
  if(!(h>0&&Number.isFinite(h)&&alpha>0))return;
  ctx.save();
  ctx.beginPath();ctx.moveTo(farL.x,farL.y);
  for(const p of [farR,nearR,nearL])ctx.lineTo(p.x,p.y);
  ctx.closePath();ctx.clip();ctx.globalAlpha=alpha;
  ctx.imageSmoothingEnabled=true;
  const bands=8,band=h/bands,srcH=tile.height/bands;
  for(let i=0;i<bands;i++){
    const t=(i+.5)/bands,l=farL.x+(nearL.x-farL.x)*t,r=farR.x+(nearR.x-farR.x)*t;
    if(r>l)ctx.drawImage(tile,0,i*srcH,tile.width,srcH,l,farL.y+i*band,r-l,band);
  }
  ctx.restore();
}
