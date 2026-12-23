import {expect,it,vi} from 'vitest';
import {renderSettledCourtGlyph} from './settledCourtGlyph';
import {projectCourtToStage} from './courtProjection';
import type {SettledCourtMark} from '../livePractice/settledCourtMark';

const mark:SettledCourtMark={x:-3,y:1.04,z:-9.9672,outcome:'fault',surface:'glass',age:80};
function paint(m:SettledCourtMark,width:number,overlap:boolean){
  const stage={x:0,y:0,width,height:width*1.16};
  const p=projectCourtToStage(m.x,m.y,m.z,stage,'Cplus');
  const styles:string[]=[];
  const ctx={save:vi.fn(),restore:vi.fn(),beginPath:vi.fn(),rect:vi.fn(),clip:vi.fn(),ellipse:vi.fn(),
    translate:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),strokeStyle:'',stroke(){styles.push(this.strokeStyle)}};
  renderSettledCourtGlyph(ctx as unknown as CanvasRenderingContext2D,m,stage,'Cplus',overlap?{x:p.x,y:p.y,rx:6,ry:6}:undefined);
  return {ctx,p,styles};
}
it('anchors contrasting open fault arms to the exact impact at 320 and 375px, without drawing over the ball',()=>{
  for(const width of [320,375]){
    const {ctx,p,styles}=paint(mark,width,true);
    expect(ctx.translate).toHaveBeenCalledWith(p.x,p.y);
    expect(ctx.clip).toHaveBeenCalledWith('evenodd');
    expect(ctx.ellipse).toHaveBeenCalledWith(p.x,p.y,6,6,0,0,Math.PI*2);
    expect(ctx.moveTo).toHaveBeenCalledTimes(4);
    expect(ctx.lineTo).toHaveBeenCalledTimes(4);
    expect(styles).toEqual(['#14222e','#ffc088']);
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  }
});
it('uses a distinct shape and palette for a winning terminal surface and no animation',()=>{
  const winning={...mark,surface:'floor' as const,y:0,z:-7.5,outcome:'winner' as const};
  const early=paint({...winning,age:0},320,false),late=paint({...winning,age:132},320,false);
  expect(early.ctx.moveTo).toHaveBeenCalledTimes(2);
  expect(early.ctx.lineTo).toHaveBeenCalledTimes(6);
  expect(early.styles).toEqual(['#14222e','#baf2b9']);
  expect(early.ctx.moveTo.mock.calls).toEqual(late.ctx.moveTo.mock.calls);
  expect(early.ctx.lineTo.mock.calls).toEqual(late.ctx.lineTo.mock.calls);
  expect(early.ctx.ellipse).not.toHaveBeenCalled();
});
