import type {SettledCourtMark} from '../livePractice/settledCourtMark';
import {projectCourtToStage,type CourtFramingMode,type StageRect} from './courtProjection';

/** A fixed point-ending receipt: open, shape-coded arms keep the ball/impact
 * center visible. The gold-mint double underline means a won flight; the
 * copper broken cross means an invalid one. This never animates a forecast.
 */
export function renderSettledCourtGlyph(ctx:CanvasRenderingContext2D,mark:SettledCourtMark,stage:StageRect,framing:CourtFramingMode,ball?:{x:number;y:number;rx:number;ry:number}):void {
  const p=projectCourtToStage(mark.x,mark.y,mark.z,stage,framing);
  const r=Math.min(13,Math.max(10,p.scale*12));
  if(!Number.isFinite(p.x)||!Number.isFinite(p.y))return;
  // Respect the stage boundary and genuinely rendered ball. Do not move the
  // marker toward the center just to make an edge impact more conspicuous.
  ctx.save();
  ctx.beginPath();
  ctx.rect(stage.x,stage.y,stage.width,stage.height);
  ctx.clip();
  if(ball&&Math.hypot(ball.x-p.x,ball.y-p.y)<r+Math.max(ball.rx,ball.ry)+3){
    ctx.beginPath();
    ctx.rect(stage.x-r*2,stage.y-r*2,stage.width+r*4,stage.height+r*4);
    ctx.ellipse(ball.x,ball.y,ball.rx,ball.ry,0,0,Math.PI*2);
    ctx.clip('evenodd');
  }
  ctx.translate(p.x,p.y);
  ctx.lineJoin='round';
  ctx.lineCap='round';
  ctx.globalAlpha=.94;
  ctx.beginPath();
  if(mark.outcome==='fault'){
    for(const x of [-1,1])for(const y of [-1,1]){
      ctx.moveTo(x*r,y*r);
      ctx.lineTo(x*r*.58,y*r*.58);
    }
  }else{
    // Two open underlines at the finishing spot, with no extra ring or dot
    // that could resemble the live ball or its predicted landing.
    for(const y of [r*.68,r]){
      ctx.moveTo(-r,y-2);
      ctx.lineTo(-r*.72,y);
      ctx.lineTo(r*.72,y);
      ctx.lineTo(r,y-2);
    }
  }
  ctx.strokeStyle='#14222e';
  ctx.lineWidth=4;
  ctx.stroke();
  ctx.strokeStyle=mark.outcome==='fault'?'#ffc088':'#baf2b9';
  ctx.lineWidth=2;
  ctx.stroke();
  ctx.restore();
}
