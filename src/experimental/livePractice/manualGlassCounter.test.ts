import {expect,it} from 'vitest';
import type {TechniqueLoadoutV1} from '../athleteMastery9/techniqueRegistryV1';
import {RACKET_SERVICE_RULES_CAREER_V3,RACKET_MANUAL_GLASS_CAREER_V1} from './simulation';
import {playAuthoredContact,flatDriveContact,glassCounterContact as glass,type AuthoredContact} from './ordinaryTechniqueContactFixture';

const version=RACKET_MANUAL_GLASS_CAREER_V1;
const build=(active:TechniqueLoadoutV1['active'])=>({progression:{endurance:0,angle:false},techniqueLoadoutV1:{profile:'ordinary-techniques-v1' as const,active}});
const equipped=build([{id:'glass_counter',tier:1}]);
const ordinary=build([]);
const manual={explicit:true as const,aim:{x:.35,y:-.75}};
it('permits only the learned, selected, legal Manual glass counter while keeping exactly the player directed target',()=>{
 const old=playAuthoredContact(glass,RACKET_SERVICE_RULES_CAREER_V3,equipped,manual);
 const off=playAuthoredContact(glass,version,ordinary,manual);
 const on=playAuthoredContact(glass,version,equipped,manual);
 expect(off).toEqual(old);
 expect(old.own).toMatchObject({requested:'pressure',resolved:'placed',offGlass:true});
 expect(on.own).toMatchObject({requested:'pressure',resolved:'pressure',technique:'glass_counter',target:off.own.target,offGlass:true});
 expect(on.own.speed).toBeGreaterThan(off.own.speed);
 expect(off.reply).toMatchObject({action:'smash'});
 expect(on.reply).toMatchObject({action:'volley_bh'});
});
it('leaves automatic and ordinary Manual contacts intact, including the high return gesture',()=>{
 const finesse={explicit:true as const,aim:{x:.35,y:.75}};
 for(const [fixture,commitment] of [[glass,undefined],[glass,finesse],[flatDriveContact,manual],[glass,{explicit:true}]] as const){
  expect(playAuthoredContact(fixture,version,equipped,commitment)).toEqual(playAuthoredContact(fixture,RACKET_SERVICE_RULES_CAREER_V3,equipped,commitment));
 }
});
it('retains the same positional/opponent eligibility as automatic Glass Counter I',()=>{
 const opponentsBack:AuthoredContact={...glass,places:[glass.places[0],glass.places[1],{x:-2.1,z:-7},{x:1.9,z:-7}]};
 expect(playAuthoredContact(opponentsBack,version,equipped,manual)).toEqual(playAuthoredContact(opponentsBack,RACKET_SERVICE_RULES_CAREER_V3,equipped,manual));
});
