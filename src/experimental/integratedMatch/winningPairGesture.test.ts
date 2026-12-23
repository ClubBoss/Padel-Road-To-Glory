import {describe,expect,it} from 'vitest';
import {winningPairGesture, settledGameForCourt} from './winningPairGesture';

const authentic={eligible:true,held:true,pointWinner:'far' as const,gameWinner:'far' as const,serviceFault:false,age:22};
describe('dead-ball winning pair acknowledgement',()=>{
  it('accepts only an actually won game from this scored rally; not a point, service fault, preview, or stale winner',()=>{
    expect(settledGameForCourt(authentic)).toEqual({side:'far',age:22});
    for (const invalid of [{eligible:false},{held:false},{pointWinner:undefined},{gameWinner:undefined},
      {pointWinner:'near' as const},{serviceFault:true},{age:-1},{age:NaN}])
      expect(settledGameForCourt({...authentic,...invalid})).toBeUndefined();
  });
  it('raises the far pair’s lowered rackets around the existing grip, without moving their feet or playing a borrowed stroke',()=>{
    const r=-2.35, sample=(age:number,reduced=false)=>winningPairGesture(r,age,reduced);
    expect(sample(0)).toBe(r);expect(sample(8)).toBeGreaterThan(r);expect(sample(8)).toBeLessThan(sample(22));
    expect(sample(22)).toBeCloseTo(-.42);expect(sample(100)).toBe(sample(22));
    expect(sample(0,true)).toBe(sample(22,true));expect(sample(0,true)).toBe(sample(22));
    expect(winningPairGesture(.7,22,true)).toBeCloseTo(.42);
  });
});
