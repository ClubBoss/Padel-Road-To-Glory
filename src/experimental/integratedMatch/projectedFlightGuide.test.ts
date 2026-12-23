import { expect, it, vi } from 'vitest';
import { PadelMatchRenderer, type MatchRenderFrame } from './PadelMatchRenderer';

const start={x:20,y:35,scale:1,depthT:.7};
const end={x:29,y:29,scale:1,depthT:.65};

function paint(projectedFlightGuide?: true, distance = 0) {
  const trace: unknown[] = [];
  const ctx = {
    save:vi.fn(), restore:vi.fn(), beginPath:vi.fn(), moveTo:vi.fn(), lineTo:vi.fn(), setLineDash:vi.fn(),
    lineCap:'',lineDashOffset:0,strokeStyle:'',
    stroke(){trace.push([this.strokeStyle,this.lineCap,this.lineDashOffset]);},
  };
  const frame={visualMode:'premium-v1',projectedFlightGuide,ball:{trailColor:'#a1ead6'}} as MatchRenderFrame;
  new PadelMatchRenderer()['renderTrailStroke'](ctx as unknown as CanvasRenderingContext2D,frame,start,end,1,1,distance);
  return { trace, ctx };
}

it('makes only the true projected guide dashed, retaining every point and the ordinary trail',()=>{
  const projected=paint(true,11);
  const observed=paint();
  expect(projected.ctx.setLineDash).toHaveBeenCalledWith([4,5]);
  expect(projected.trace.at(-1)).toEqual(['#a1ead6','butt',-2]);
  expect(observed.ctx.setLineDash).not.toHaveBeenCalled();
  expect(observed.trace.at(-1)).toEqual(['#a1ead6','round',0]);
  expect(projected.ctx.moveTo.mock.calls).toEqual(observed.ctx.moveTo.mock.calls);
  expect(projected.ctx.lineTo.mock.calls).toEqual(observed.ctx.lineTo.mock.calls);
  expect(projected.ctx.restore).toHaveBeenCalledTimes(1);
});
