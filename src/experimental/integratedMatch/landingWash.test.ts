import { describe, expect, it, vi } from 'vitest';
import { projectCourtToStage, type StageRect } from './courtProjection';
import { landingBallRadius, ballFootprintQuad, landingWashQuad, paintLandingWash } from './landingWash';

const stage: StageRect = { x: 3, y: 40, width:320,height:440 };
describe('soft aim paint', () => {
  it('uses the full projected lateral/depth extent even beyond the legal floor, without inventing a center dot', () => {
    const points=landingWashQuad({x:4.9,z:-9.4},{x:.6,z:1.2},stage,'Cplus')!;
    const project=(x:number,z:number)=>projectCourtToStage(x,0,z,stage,'Cplus');
    expect(points).toEqual([project(4.9-.6,-9.4-1.2),project(4.9+.6,-9.4-1.2),project(4.9+.6,-9.4+1.2),project(4.9-.6,-9.4+1.2)]);
    expect(landingWashQuad({x:0,z:-5},{x:.6,z:0},stage,'Cplus')).toBeUndefined();
    expect(landingWashQuad({x:NaN,z:-5},{x:.6,z:1},stage,'Cplus')).toBeUndefined();
  });
  it('draws a bounded feather texture, with no stroked paths, without leaking alpha or clipping state', () => {
    const ctx={save:vi.fn(),restore:vi.fn(),beginPath:vi.fn(),moveTo:vi.fn(),lineTo:vi.fn(),closePath:vi.fn(),clip:vi.fn(),drawImage:vi.fn(),stroke:vi.fn(),globalAlpha:1};
    const tile={width:64,height:64} as HTMLCanvasElement;
    const points=landingWashQuad({x:1,z:-6},{x:.9,z:1.3},stage,'Cplus')!;
    paintLandingWash(ctx as unknown as CanvasRenderingContext2D,points,tile,.21);
    expect(ctx.clip).toHaveBeenCalledTimes(1);
    expect(ctx.drawImage.mock.calls.length).toBeGreaterThan(0);
    expect(ctx.globalAlpha).toBe(.21);
    expect(ctx.stroke).not.toHaveBeenCalled();
    expect(ctx.restore).toHaveBeenCalledTimes(1);
  });
});

it('sizes a round relative-accuracy cue from the full two-axis area, not a new landing law',()=>{
  const t={x:2,z:-6};
  const a=landingBallRadius({x:.5,z:1.5}),b=landingBallRadius({x:1,z:3});
  expect(b).toBeCloseTo(a!*2);
  expect(landingBallRadius({x:0,z:3})).toBeUndefined();
  const r=landingBallRadius({x:1,z:3})!;
  const q=ballFootprintQuad(t,{x:1,z:3},stage,'Cplus');
  expect(q).toEqual(landingWashQuad(t,{x:r,z:r},stage,'Cplus'));
  expect(Math.PI*r*r).toBeCloseTo(4*1*3);
});
