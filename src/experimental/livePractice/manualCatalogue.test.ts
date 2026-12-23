import { expect,it } from 'vitest';
import { type TechniqueIdV1,type TechniqueTierV1 } from '../athleteMastery9/techniqueRegistryV1';
import { RACKET_MANUAL_CATALOGUE_CAREER_V1 as V5,RACKET_MANUAL_GLASS_CAREER_V1 as V4 } from './simulation';
import { playAuthoredContact as play, glassCounterContact as glass,flatDriveContact as ground,type AuthoredContact } from './ordinaryTechniqueContactFixture';
const build=(id?:TechniqueIdV1,tier:TechniqueTierV1=2)=>({progression:{endurance:0,angle:id==='soft_angle',...(id==='net_rush'?{tendency:'net_attacker' as const,mastery:tier>1?{rush:tier as 2|3}:undefined}:id==='soft_angle'?{mastery:tier>1?{angle:tier as 2|3}:undefined}:{})},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active:id?[{id,tier}]:[]}});
const pressure={explicit:true as const,aim:{x:.82,y:-.82}}, high={explicit:true as const,aim:{x:.82,y:.82}};
const deep={...ground,places:[{x:-2,z:7.67},ground.places[1],ground.places[2],ground.places[3]] as const,ball:{...ground.ball,z:7.5}};
const overhead:AuthoredContact={seed:16,action:'bandeja',ball:{x:-.76,y:1.89,z:3.45,vx:-.8,vy:-1.25,vz:9,hitter:'far',bounced:false,offGlass:false},places:[{x:-.85,z:3.76},{x:2.3,z:4.7},{x:-2.8,z:-5},{x:-.95,z:-5.2}]};
const volley:AuthoredContact={...overhead,action:'volley_fh',ball:{...overhead.ball,y:1.2,vz:15}};
for(const [id,fixture] of [['flat_drive',deep],['overhead_finish',overhead]] as const){
 it(id+' changes the legal execution, not the direction; no-gear, lob, Auto and wrong-contact controls remain exact',()=>{
  const old=play(fixture,V4,build(id),pressure), off=play(fixture,V5,build(),pressure), on=play(fixture,V5,build(id),pressure);
  expect(off).toEqual(old);expect(on.own).toMatchObject({technique:id,requested:'pressure',resolved:'pressure',target:off.own.target,x:off.own.x,z:off.own.z,tick:off.own.tick});
  expect(on.own.speed).toBeGreaterThan(off.own.speed);
  if(id==='overhead_finish')expect([off.own.action,on.own.action]).toEqual(['bandeja','smash']);
  for(const contact of [high,{explicit:true as const},undefined])expect(play(fixture,V5,build(id),contact)).toEqual(play(fixture,V4,build(id),contact));
  expect(play(glass,V5,build(id),pressure)).toEqual(play(glass,V4,build(id),pressure));
 });
}
it('does not disguise target-changing Auto alternatives as chosen Manual shots',()=>{
 for(const id of ['net_rush','soft_angle'] as const)for(const input of [pressure,high,undefined])expect(play(volley,V5,build(id),input)).toEqual(play(volley,V4,build(id),input));
 expect(play(glass,V5,build('glass_counter'),pressure)).toEqual(play(glass,V4,build('glass_counter'),pressure));
});

it('leaves already feasible ordinary drives alone, and never moves pressure out of an occupied lane',()=>{
 const occupied:AuthoredContact={...deep,places:[deep.places[0],deep.places[1],{x:3.35,z:-7.12},deep.places[3]]};
 for(const fixture of [occupied, {...ground,places:[{x:-2,z:6.9},ground.places[1],ground.places[2],ground.places[3]] as const,ball:{...ground.ball,z:6.85}}]){
  expect(play(fixture,V5,build('flat_drive'),pressure)).toEqual(play(fixture,V4,build('flat_drive'),pressure));
 }
});
