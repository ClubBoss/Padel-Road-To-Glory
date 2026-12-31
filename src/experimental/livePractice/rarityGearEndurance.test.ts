import { expect,it } from 'vitest';
import { PracticePoint,RACKET_SPORTING_CHOICE_CAREER_V1,type Build } from './simulation';
import { advanceStamina,fullStamina,recoverStamina,staminaFatigueV2 } from './unifiedStamina';
import { gearEnduranceCostFactor } from '../bplus/integerRarityPoolV5';
const build=(rank:number,gear:number):Build=>({power:5,agility:5,control:5,progression:{endurance:rank,angle:false},gearEnduranceV1:gear,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}});
it('applies gear only to exertion, even at the existing body rank ceiling, not recovery',()=>{
 const cost=.35,points=[0,1,2,12,36];
 const result=[0,4,20].map(rank=>({rank,spent:points.map(gear=>1-advanceStamina(1,rank,cost*gearEnduranceCostFactor(gear)))}));
 for(const x of result){expect(x.spent[0]!).toBeGreaterThan(x.spent[1]!);expect(x.spent[1]!).toBeGreaterThan(x.spent[2]!);expect(x.spent[2]!).toBeGreaterThan(x.spent[4]!);expect(x.spent[4]!/x.spent[0]!).toBeCloseTo(.712);}
 expect(result[1]!.spent).toEqual(result[2]!.spent);expect(recoverStamina(.4,10)).toBeCloseTo(.592);
 expect(staminaFatigueV2(1)).toBe(0);
});
it('same legitimate fresh serve and lower actual measured expenditure for gear endurance',()=>{
 const run=(rank:number,gear:number)=>{
  const p=new PracticePoint('serve',16,undefined,{alex:build(rank,gear)},'near',{server:'alex',deuce:true,attempt:1},RACKET_SPORTING_CHOICE_CAREER_V1,undefined,{version:1,far:['all_rounder','defensive_retriever']},fullStamina());
  let serve;for(let i=0;i<1000&&!p.result&&!serve;i++){p.step(null,null);serve=p.events.find(e=>e.kind==='serve');}
  expect(serve).toBeDefined();
  return {serve,reserve:p.athletes.find(a=>a.id==='alex')!.staminaV1!};
 };
 for(const rank of [0,4]){
  const a=run(rank,0),b=run(rank,2),c=run(rank,36);
  expect(a.serve).toEqual(b.serve);expect(a.serve).toEqual(c.serve);
  expect(b.reserve).toBeGreaterThan(a.reserve);expect(c.reserve).toBeGreaterThan(b.reserve);expect(c.reserve).toBeLessThan(1);
 }
});
it('preserves more stamina through the same completed nine-hit rally, not an automatic win',()=>{
 const run=(gear:number)=>{
  const p=new PracticePoint('serve',16,undefined,{alex:build(0,gear)},'near',{server:'alex',deuce:true,attempt:1},RACKET_SPORTING_CHOICE_CAREER_V1,undefined,{version:1,far:['all_rounder','defensive_retriever']},{...fullStamina(),alex:.55});
  for(let i=0;i<4000&&!p.result;i++)p.step(null,null);
  return {reserve:p.athletes.find(a=>a.id==='alex')!.staminaV1!,hits:p.hits,ticks:p.tick,result:p.result};
 };
 const low=run(0),two=run(2),max=run(36);
 expect(low.hits).toBe(9);expect(low.ticks).toBe(644);
 for(const v of [two,max])expect([v.hits,v.ticks,v.result]).toEqual([low.hits,low.ticks,low.result]);
 expect(low.reserve).toBeCloseTo(.2691004883);expect(two.reserve).toBeCloseTo(.2741360922);expect(max.reserve).toBeCloseTo(.3603789781);
});
