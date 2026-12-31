import { writeFileSync } from 'node:fs';
import { expect,it } from 'vitest';
import { PracticePoint,RACKET_SPORTING_CHOICE_CAREER_V1,type Build } from './simulation';
import { fullStamina,advanceStamina } from './unifiedStamina';
import { gearEnduranceCostFactorV6,smoothGearUnitsV6 } from '../bplus/integerRarityPoolV6';
const build=(rank:number,gear:number):Build=>({power:5,agility:5,control:5,progression:{endurance:rank,angle:false},gearEnduranceV2:gear,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[]}});
it('smooth whole kit points retain increasing but diminishing actual stamina effect',()=>{
 for(let p=0;p<88;p++){expect(smoothGearUnitsV6(p+1)).toBeGreaterThan(smoothGearUnitsV6(p));expect(smoothGearUnitsV6(p+2)-smoothGearUnitsV6(p+1)).toBeLessThan(smoothGearUnitsV6(p+1)-smoothGearUnitsV6(p));}
 const rank=4,raw=88,cost=.35;
 expect((1-advanceStamina(1,rank,cost*gearEnduranceCostFactorV6(raw)))/(1-advanceStamina(1,rank,cost))).toBeCloseTo(gearEnduranceCostFactorV6(raw));
});
it('same legitimate fresh serve and same completed rally with greater endurance reserve, not extra shot power',()=>{
 const run=(gear:number)=>{
  const p=new PracticePoint('serve',16,undefined,{alex:build(0,gear)},'near',{server:'alex',deuce:true,attempt:1},RACKET_SPORTING_CHOICE_CAREER_V1,undefined,{version:1,far:['all_rounder','defensive_retriever']},{...fullStamina(),alex:.55});
  for(let i=0;i<4000&&!p.result;i++)p.step(null,null);
  return {reserve:p.athletes.find(a=>a.id==='alex')!.staminaV1!,hits:p.hits,ticks:p.tick,result:p.result,serve:p.events.find(e=>e.kind==='serve')};
 };
 const a=run(0),b=run(2),c=run(88);
 for(const x of [b,c]){expect([x.hits,x.result]).toEqual([a.hits,a.result]);expect(Math.abs(x.ticks-a.ticks)).toBeLessThanOrEqual(2);expect(x.serve).toEqual(a.serve);}
 expect(a.reserve).toBeCloseTo(.2691004883);expect(b.reserve).toBeGreaterThan(a.reserve);expect(c.reserve).toBeGreaterThan(b.reserve);
 if(process.env.RARITY_V6_KERNEL)writeFileSync(process.env.RARITY_V6_KERNEL,JSON.stringify({a,b,c},null,2));
});
