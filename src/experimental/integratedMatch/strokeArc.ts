import type { A633ReachVisual } from '../livePractice/a633Presentation';
import { projectCourtToStage, type CourtFramingMode, type StageRect } from './courtProjection';

const STEPS = 40, FORWARD = .8;

/**
 * How strong the held stroke has become. The outer arc spans what the player reaches; a second one grows from the feet towards it.
 * Where they meet is the strongest stroke, and the slowest player.
 */
export function drawStrokeArc(ctx: CanvasRenderingContext2D, at: { readonly x: number; readonly z: number }, reach: A633ReachVisual, stage: StageRect, framing: CourtFramingMode): void {
  const charge = Math.max(0, Math.min(1, reach.preparation)), radius = reach.groundReach * 1.12;
  /** A point of the arc at a share of the way from the feet to the reach. */
  const point = (k: number, grown: number) => {
    const a = Math.PI * (1 - k);
    return projectCourtToStage(at.x + Math.cos(a) * radius * (.35 + .65 * grown), 0, at.z - (FORWARD + Math.sin(a) * radius * 1.25) * grown, stage, framing);
  };
  const line = (grown: number, back = false) => {
    for (let i = 0; i <= STEPS; i += 1) { const p = point((back ? STEPS - i : i) / STEPS, grown); if (i || back) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
  };
  const { scale } = point(.5, 0), full = charge > .99;
  const colour = reach.phase === 'committed' ? '#fff7d6' : reach.intent === 'pressure' ? '#ff9a5a' : reach.intent === 'lob' ? '#7dd3fc' : '#ffe08a';
  const stroke = (style: string, width: number, grown: number) => { ctx.strokeStyle = style; ctx.lineWidth = width * scale; ctx.beginPath(); line(grown); ctx.stroke(); };
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  stroke('rgba(10, 22, 34, 0.5)', full ? 9 : 5.5, 1);
  stroke('rgba(232, 244, 250, 0.6)', 2, 1);
  if (charge > .02) {
    ctx.globalAlpha = .16 + .14 * charge; ctx.fillStyle = colour;
    ctx.beginPath(); line(charge); line(0, true); ctx.fill();
    ctx.globalAlpha = 1;
    stroke(colour, 2.8 + 2.4 * charge + (full ? 1.4 : 0), charge);
  }
  ctx.restore();
}
