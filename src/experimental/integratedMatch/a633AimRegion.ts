import { ballFootprintQuad, landingWashTile, paintLandingWash } from './landingWash';
import type { RehearsalAimRisk } from '../livePractice/simulation';
import { RISKY } from '../careerWorld/aimForecast';
import type { MatchRenderFrame } from './PadelMatchRenderer';
import { COURT_WORLD, projectCourtToStage, type CourtFramingMode, type StageRect } from './courtProjection';

/** The extent is a box because the authoritative lateral/depth draws have
 * independent bounds. Keep true projected corners; clip only in paint so a
 * spread crossing the wall has an open outline, not a false legal boundary. */
export function projectA633AimRegion(risk:RehearsalAimRisk,stage:StageRect,framing:CourtFramingMode) {
  const {aim,lateralHalfSpan:x,depthHalfSpan:z}=risk;
  if(![aim.x,aim.z,x,z].every(Number.isFinite)||x<=0||z<=0||Math.abs(aim.x)>COURT_WORLD.HALF_W || aim.z>0 || aim.z<-COURT_WORLD.HALF_L)return;
  const project=(x:number,z:number)=>projectCourtToStage(x,0,z,stage,framing);
  return {corners:[project(aim.x-x,aim.z-z),project(aim.x+x,aim.z-z),project(aim.x+x,aim.z+z),project(aim.x-x,aim.z+z)],
    floor:[project(-COURT_WORLD.HALF_W,-COURT_WORLD.HALF_L),project(COURT_WORLD.HALF_W,-COURT_WORLD.HALF_L),project(COURT_WORLD.HALF_W,0),project(-COURT_WORLD.HALF_W,0)]};
}

/** Turf only and deliberately incomplete at an out-of-bounds edge. No centre
 * reticle or ball look-alike; the ball/net/athletes are painted above this. */
export function renderA633AimRegion(ctx:CanvasRenderingContext2D,risk:RehearsalAimRisk,stage:StageRect,framing:CourtFramingMode,highContrast:boolean) {
  const region=projectA633AimRegion(risk,stage,framing);
  if(!region)return;
  const path=(points:typeof region.corners)=>{
    ctx.beginPath();ctx.moveTo(points[0]!.x,points[0]!.y);
    for(const p of points.slice(1))ctx.lineTo(p.x,p.y);
    ctx.closePath();
  };
  ctx.save();
  path(region.floor);ctx.clip();
  path(region.corners);
  ctx.fillStyle=highContrast?'rgba(255,246,213,0.07)':'rgba(255,246,213,0.09)';
  ctx.fill();
  ctx.setLineDash([3,3]);ctx.lineWidth=highContrast?3:2;
  ctx.strokeStyle='rgba(7,20,31,0.72)';ctx.stroke();
  ctx.lineWidth=highContrast?1.8:1.2;
  ctx.strokeStyle=highContrast?'#fff5c9':'rgba(255,245,207,0.82)';ctx.stroke();
  ctx.restore();
}

/** The same area before the stroke, while the thumb still holds the aim: it narrows with skill, a good position and a full charge.
 * A risky aim is red with longer gaps and says the chance to stay in play. A drive past both rivals is green with a second line inside,
 * one towards a body is pale. Colour is never the only sign. */
export function renderAimSpread(ctx: CanvasRenderingContext2D, aim: Readonly<{ target: Readonly<{ x: number; z: number }>; color: string }>,
  spread: NonNullable<NonNullable<MatchRenderFrame['aimPreview']>['spread']>, stage: StageRect, framing: CourtFramingMode, highContrast: boolean) {
  const { x, z } = aim.target, { HALF_W, HALF_L } = COURT_WORLD, risky = spread.chance < RISKY, color = risky ? '#ff5d4d' : spread.open === undefined ? aim.color : spread.open ? '#5dffa8' : '#c9d3df';
  const quad = (left: number, right: number, far: number, near: number) => [[left, far], [right, far], [right, near], [left, near]].map(([px, pz]) => projectCourtToStage(px!, 0, pz!, stage, framing));
  const path = (points: ReturnType<typeof quad>) => { ctx.beginPath(); points.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); };
  const area = quad(x - spread.x, x + spread.x, z - spread.z, z + spread.z);
  ctx.save();
  path(quad(-HALF_W, HALF_W, -HALF_L, 0)); ctx.clip();
  path(area);
  ctx.fillStyle = color; ctx.globalAlpha = highContrast ? .34 : .24; ctx.fill();
  if (risky) ctx.setLineDash([5, 4]);
  ctx.globalAlpha = .7; ctx.lineWidth = 3.4; ctx.strokeStyle = '#0c1622'; ctx.stroke();
  ctx.globalAlpha = 1; ctx.lineWidth = 1.8; ctx.strokeStyle = color; ctx.stroke();
  if (spread.open) { path(quad(x - spread.x * .6, x + spread.x * .6, z - spread.z * .6, z + spread.z * .6)); ctx.lineWidth = 1.4; ctx.stroke(); }
  ctx.restore();
  if (!risky) return;
  const top = Math.min(...area.map(p => p.y)), middle = (area[0]!.x + area[1]!.x) / 2;
  ctx.save();
  ctx.font = '800 14px system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
  const at = Math.min(stage.x + stage.width - 26, Math.max(stage.x + 26, middle)), text = `${Math.round(spread.chance * 100)}%`;
  ctx.lineWidth = 4; ctx.strokeStyle = '#1a1420'; ctx.strokeText(text, at, top - 5);
  ctx.fillStyle = '#ffd9d4'; ctx.fillText(text, at, top - 5);
  ctx.restore();
}

type AimPreview = NonNullable<MatchRenderFrame['aimPreview']>;
/** Uncertainty is rectangular in the actual contact law. The wash is an
 * orientation cue, not a new probability contour: four brackets keep the full
 * lateral/depth bounds visible, including the portion outside the court. */
function renderLandingZoneOutline(ctx: CanvasRenderingContext2D, aim: AimPreview,
  spread: NonNullable<AimPreview['spread']>, stage: StageRect, framing: CourtFramingMode, highContrast: boolean) {
  const {x,z}=aim.target, {x:rx,z:rz}=spread, fade=aim.rangeOpacity ?? 1;
  if (!(rx>0 && rz>0 && [x,z,rx,rz].every(Number.isFinite))) return;
  const risky=spread.chance<RISKY, color=risky?'#ff7762':spread.open===true?'#80f6b2':spread.open===false?'#d6e1eb':aim.color;
  const project=(x:number,z:number)=>projectCourtToStage(x,0,z,stage,framing);
  const q=(u:number,v:number)=>project(x+rx*u,z+rz*v);
  const path=(factor:number)=>{
    ctx.beginPath();
    for(let k=0;k<32;k++){const a=k*Math.PI/16,p=q(factor*Math.cos(a),factor*Math.sin(a));if(k)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);}
    ctx.closePath();
  };
  ctx.save();
  path(1); ctx.fillStyle=color; ctx.globalAlpha=fade*(highContrast ? .25 : .14); ctx.fill();
  ctx.globalAlpha=fade*.9; ctx.strokeStyle='#152330'; ctx.lineWidth=highContrast?3.3:2.7;ctx.stroke();
  ctx.strokeStyle=color;ctx.lineWidth=highContrast?1.9:1.4;
  if (risky) ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
  if(spread.open){path(.82);ctx.globalAlpha=fade*.65;ctx.lineWidth=.85;ctx.stroke();}
  ctx.globalAlpha=fade*.72;ctx.lineWidth=1;
  ctx.beginPath();
  for(const sx of [-1,1])for(const sz of [-1,1]){
    const corner=q(sx,sz),l=q(sx*.78,sz),r=q(sx,sz*.78);
    ctx.moveTo(l.x,l.y);ctx.lineTo(corner.x,corner.y);ctx.lineTo(r.x,r.y);
  }
  ctx.stroke();
  if(risky && fade>.95){
    const edge=q(0,-1), at=Math.min(stage.x+stage.width-24,Math.max(stage.x+24,edge.x));
    const text=Math.round(100*spread.chance)+'%';
    ctx.globalAlpha=fade;ctx.font='800 14px system-ui, sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.lineWidth=3;ctx.strokeStyle='#241923';ctx.strokeText(text,at,edge.y-5);ctx.fillStyle='#ffe2dc';ctx.fillText(text,at,edge.y-5);
  }
  ctx.restore();
}

/** A soft ball-shaped floor light for the ordinary aim. Calm motion uses the same static
 * wash, while explicit High Contrast keeps the earlier full boundary treatment. */
export function renderLandingZone(ctx:CanvasRenderingContext2D,aim:AimPreview,spread:NonNullable<AimPreview['spread']>,
  stage:StageRect,framing:CourtFramingMode,highContrast:boolean) {
  if(highContrast)return renderLandingZoneOutline(ctx,aim,spread,stage,framing,true);
  const quad=ballFootprintQuad(aim.target,spread,stage,framing);
  if(!quad)return;
  const fade=aim.rangeOpacity??1,risky=spread.chance<RISKY;
  const color=risky?'#ff8f78':spread.open===true?'#88f6c0':spread.open===false?'#d9e6f0':aim.color;
  const tile=landingWashTile(color);
  if(tile)paintLandingWash(ctx,quad,tile,fade*.52);
  // Readable without relying on colour alone; uses the existing chance.
  if(risky&&fade>.95){
    const edge=projectCourtToStage(aim.target.x,0,aim.target.z-spread.z,stage,framing);
    const at=Math.min(stage.x+stage.width-24,Math.max(stage.x+24,edge.x));
    const text=Math.round(100*spread.chance)+'%';
    ctx.save();ctx.globalAlpha=fade;ctx.font='800 14px system-ui, sans-serif';ctx.textAlign='center';ctx.lineJoin='round';
    ctx.lineWidth=3;ctx.strokeStyle='#241923';ctx.strokeText(text,at,edge.y-5);ctx.fillStyle='#ffe2dc';ctx.fillText(text,at,edge.y-5);
    ctx.restore();
  }
}

/** A broken direction cue, not a path to a guaranteed point. Its end stays
 * well short of the target. Still responds while no legal scatter is known. */
export function renderAimDirection(ctx:CanvasRenderingContext2D, aim:AimPreview, stage:StageRect, framing:CourtFramingMode) {
  const fade=aim.rangeOpacity ?? 1;
  if (fade<1) return; // the held direction leaves immediately at contact
  ctx.save();ctx.strokeStyle=aim.color;ctx.lineCap='round';ctx.setLineDash([3,5]);
  ctx.globalAlpha=.55;ctx.lineWidth=1.4;
  ctx.beginPath();
  const end=aim.spread ? .55 : .32;
  for(let j=0;j<=6;j++){
    const t=.12+(end-.12)*j/6;
    const y=aim.origin.y*(1-t)+4*t*(1-t)*Math.max(.4,aim.apexY-aim.origin.y*.5);
    const p=projectCourtToStage(aim.origin.x+(aim.target.x-aim.origin.x)*t,y,aim.origin.z+(aim.target.z-aim.origin.z)*t,stage,framing);
    if(j)ctx.lineTo(p.x,p.y);else ctx.moveTo(p.x,p.y);
  }
  ctx.stroke();ctx.restore();
}
