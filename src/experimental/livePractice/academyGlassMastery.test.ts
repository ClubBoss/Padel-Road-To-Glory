import { expect, it } from 'vitest';
import { shotDrillSetup } from './shotDrillSetup';
import { PracticePoint, RACKET_COORDINATION_V1 } from './simulation';
import { advanceGlassMastery } from './academyGlassMastery';

const play=(aim?:{x:number;y:number},seed?:number)=>{
  const {setup,builds}=shotDrillSetup();
  const point=new PracticePoint('glass',seed,setup.styles,builds,'near',undefined,RACKET_COORDINATION_V1);
  while(!point.result && point.tick<1800) point.step(null,aim,aim?{held:true}:undefined);
  expect(point.result).toBeDefined();
  return point;
};
it('awards one session star for the fixed actual legal explicit recovery, regardless of point winner',()=>{
  const point=play({x:0,y:.7});
  expect(advanceGlassMastery(0,point)).toBe(1);
  expect(advanceGlassMastery(1,point)).toBe(1);
  expect(advanceGlassMastery(1,play({x:0,y:.7}))).toBe(1);
});
it('does not award Auto, wrong command, partner-only, missing terminal or different seed',()=>{
  const point=play({x:0,y:.7});
  expect(advanceGlassMastery(0,play())).toBe(0);
  expect(advanceGlassMastery(0,play({x:0,y:-.7}))).toBe(0);
  expect(advanceGlassMastery(0,play({x:0,y:.7},17))).toBe(0);
  const invalid=(events:typeof point.events)=>advanceGlassMastery(0,{...point,events});
  // Negative evidence fixtures intentionally remove/replace observed events, not actual successful plays.
  expect(invalid(point.events.map(e=>e.kind==='stroke' && e.actor==='alex'?{...e,actor:'mateo'}:e))).toBe(0);
  expect(invalid(point.events.filter(e=>e.kind!=='point'))).toBe(0);
  expect(invalid(point.events.filter(e=>e.kind!=='surface'||e.wall!=='rear_near'))).toBe(0);
});
