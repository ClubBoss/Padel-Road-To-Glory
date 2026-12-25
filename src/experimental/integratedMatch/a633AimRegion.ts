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
