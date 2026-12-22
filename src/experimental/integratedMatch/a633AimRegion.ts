import type { RehearsalAimRisk } from '../livePractice/simulation';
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
