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

/** A relative circular mark whose area follows both authoritative half-spans.
 * The outline is deliberately absent: the kernel's scatter remains rectangular,
 * and High Contrast can show those full, independent bounds. */
export function landingBallRadius(spread:Extent):number|undefined {
  const area=4*spread.x*spread.z;
  return spread.x>0&&spread.z>0&&Number.isFinite(area)?Math.sqrt(area/Math.PI):undefined;
}
export function ballFootprintQuad(target:Extent,spread:Extent,stage:StageRect,framing:CourtFramingMode):Quad|undefined {
  const radius=landingBallRadius(spread);
  if(radius!==undefined)return landingWashQuad(target,{x:radius,z:radius},stage,framing);
}

// Cached 96 px ball light/soft seams; no asset or per-frame shadow blur.
const tiles=new Map<string,HTMLCanvasElement>();
export function landingWashTile(color:string):HTMLCanvasElement|undefined {
  const prior=tiles.get(color);
  if(prior)return prior;
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas'),n=96;
  canvas.width=canvas.height=n;
  const c=canvas.getContext('2d');
  if(!c)return;
  const halo=c.createRadialGradient(n/2,n/2,0,n/2,n/2,n/2);
  for(const [stop,alpha] of [[0,.94],[.5,.92],[.7,.75],[.88,.27],[1,0]])
    halo.addColorStop(stop!,`rgba(255,255,255,${alpha})`);
  c.fillStyle=halo;c.fillRect(0,0,n,n);
  c.globalCompositeOperation='source-in';c.fillStyle=color;c.fillRect(0,0,n,n);
  // A very soft directional shade, held inside the existing feathered alpha.
  // It lends the footprint a ball-like form without adding a perimeter.
  c.globalCompositeOperation='source-atop';
  const shade=c.createLinearGradient(n*.22,n*.18,n*.75,n*.96);
  shade.addColorStop(0,'rgba(10,29,35,0)');
  shade.addColorStop(.53,'rgba(10,29,35,0)');
  shade.addColorStop(1,'rgba(10,29,35,.29)');
  c.fillStyle=shade;c.fillRect(0,0,n,n);
  c.globalCompositeOperation='source-over';
  // Two quiet curved seams, not an aiming reticle or a sharp boundary.
  const thread=c.createLinearGradient(0,n*.12,0,n*.88);
  for(const [stop,alpha] of [[0,0],[.14,.62],[.5,.92],[.86,.62],[1,0]])
    thread.addColorStop(stop!,`rgba(255,251,225,${alpha})`);
  c.lineCap='round';
  c.beginPath();
  c.moveTo(n*.25,n*.13);c.bezierCurveTo(n*.47,n*.32,n*.47,n*.68,n*.25,n*.87);
  c.moveTo(n*.75,n*.13);c.bezierCurveTo(n*.53,n*.32,n*.53,n*.68,n*.75,n*.87);
  const inset=c.createLinearGradient(0,n*.12,0,n*.88);
  for(const [stop,alpha] of [[0,0],[.18,.26],[.5,.39],[.82,.26],[1,0]])
    inset.addColorStop(stop!,`rgba(30,49,48,${alpha})`);
  c.strokeStyle=inset;c.lineWidth=n*.067;c.stroke();
  c.strokeStyle=thread;c.lineWidth=n*.035;c.stroke();
  if(tiles.size<12)tiles.set(color,canvas);
  return canvas;
}

/** Small bands of the cached feather mask follow the projected taper.
 * Clip only to the painted cue's support, not to the court lines. Out-risk remains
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
