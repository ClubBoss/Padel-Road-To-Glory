import { projectCourtToStage, type CourtFramingMode, type StageRect } from './courtProjection';
import type { A633ReachVisual } from '../livePractice/a633Presentation';

const STEPS = 40, FROM = Math.PI * 1.06, SWEEP = Math.PI * 1.06;

/**
 * Where the racket gets to, and how strong the stroke has become: a quiet arc on the court in front of the player, and a bright
 * one that runs along it to the racket side while the stroke is being prepared.
 */
export function drawStrokeArc(ctx: CanvasRenderingContext2D, at: { readonly x: number; readonly z: number }, reach: A633ReachVisual, side: -1 | 1, stage: StageRect, framing: CourtFramingMode): void {
  const ready = Math.max(0, Math.min(1, reach.preparation)), committed = reach.phase === 'committed';
  const point = (k: number) => {
    const a = FROM - SWEEP * k;
    return projectCourtToStage(at.x + side * Math.cos(a) * reach.groundReach, 0, at.z - Math.sin(a) * reach.groundReach * .8, stage, framing);
  };
  const trace = (to: number) => {
    ctx.beginPath();
    for (let i = 0, n = Math.max(2, Math.ceil(STEPS * to)); i <= n; i += 1) { const p = point(to * i / n); if (i) ctx.lineTo(p.x, p.y); else ctx.moveTo(p.x, p.y); }
    ctx.stroke();
  };
  const scale = point(1).scale, colour = committed ? '#fff7d6' : reach.intent === 'pressure' ? '#ff9a5a' : reach.intent === 'lob' ? '#7dd3fc' : '#ffe08a';
  ctx.save();
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(10, 22, 34, 0.45)'; ctx.lineWidth = 5 * scale; trace(1);
  ctx.strokeStyle = 'rgba(232, 244, 250, 0.4)'; ctx.lineWidth = 1.6 * scale; trace(1);
  if (ready > .02) {
    ctx.strokeStyle = colour; ctx.lineWidth = (2.6 + 2.2 * ready) * scale; trace(ready);
    const tip = point(ready);
    ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(tip.x, tip.y, (2.2 + 1.8 * ready) * scale, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
