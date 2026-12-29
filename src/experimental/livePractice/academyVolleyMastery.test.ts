import { expect, it } from 'vitest';
import { shotDrillSetup } from './shotDrillSetup';
import { PracticePoint, RACKET_COORDINATION_V1 } from './simulation';
import { advanceVolleyMastery } from './academyVolleyMastery';

const play=(aim?:{x:number;y:number},seed?:number)=>{
  const {setup,builds}=shotDrillSetup();
  const point=new PracticePoint('prep_volley',seed,setup.styles,builds,'near',undefined,RACKET_COORDINATION_V1);
  while(!point.result&&point.tick<1800){
    if(aim&&point.tick<120)point.step(null,aim,{held:true});else point.step(null);
  }
  expect(point.result).toBeDefined();return point;
};
it('admits only a real pressure volley before the bounce and a legal far reply, at most one session star',()=>{
  const p=play({x:.38,y:-.68});
  expect(advanceVolleyMastery(0,p)).toBe(1);
  expect(advanceVolleyMastery(1,p)).toBe(1);
  // Point outcome is not a mastery requirement.
  expect(advanceVolleyMastery(0,{...p,result:{winner:'far',reason:'net'}})).toBe(1);
});
it('rejects Auto even when it wins, wrong feed, absent terminal, partner, bounced feed, cancelled aim or unproven legal return',()=>{
  const p=play({x:.38,y:-.68}),auto=play();
  expect(auto.result?.winner).toBe('near');
  expect(advanceVolleyMastery(0,auto)).toBe(0);
  expect(advanceVolleyMastery(0,{...p,seed:17})).toBe(0);
  expect(advanceVolleyMastery(0,{...p,scenario:'glass'})).toBe(0);
  const e=p.events, evaluate=(events:typeof e)=>advanceVolleyMastery(0,{...p,events});
  const i=e.findIndex(v=>v.kind==='stroke'&&v.actor==='alex'),strike=e[i]!;
  expect(evaluate(e.filter(v=>v.kind!=='point'))).toBe(0);
  expect(evaluate(e.map((v,j)=>j===i&&v.kind==='stroke'?{...v,actor:'mateo'}:v))).toBe(0);
  expect(evaluate(e.map((v,j)=>j===i&&v.kind==='stroke'?{...v,resolved:'auto'}:v))).toBe(0);
  expect(evaluate([...e.slice(0,i),{kind:'surface',tick:strike.tick-1,x:0,y:0,z:2,surface:'floor',team:'near'},...e.slice(i)])).toBe(0);
  expect(evaluate([...e.slice(0,i+1),e.at(-1)!])).toBe(0);
});
