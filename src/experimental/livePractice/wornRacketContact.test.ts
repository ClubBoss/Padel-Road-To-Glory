import {expect,it} from 'vitest';
import type { PracticeEvent } from './simulation';
import {wornRacketContact} from './wornRacketContact';

const shot = (patch:Partial<Extract<PracticeEvent,{kind:'stroke'}>>={}):PracticeEvent=>({
  kind:'stroke',actor:'alex',action:'smash',tick:42,x:0,y:1,z:-1,reach:0.5,offGlass:false,
  speed:20,stretch:0.4,incoming:14,target:{x:1,z:4},...patch,
});
const bounce = (x:number,z:number):PracticeEvent=>({kind:'surface',surface:'floor',team:'far',x,y:0,z,tick:68});

it('reports the actual outgoing smash pace and never invents a pace for an unmatched feed',()=>{
  expect(wornRacketContact('power',[shot()])).toEqual({kind:'smash',pace:20});
  expect(wornRacketContact('power',[shot({actor:'mateo'}),shot({action:'bandeja'})])).toEqual({kind:'no-contact'});
  expect(wornRacketContact(undefined,[shot()])).toBeUndefined();
});

it('uses the actual untouched first landing after glass, never a later volley or after the point',()=>{
  const glass=shot({offGlass:true,action:'backhand'});
  expect(wornRacketContact('control',[glass,bounce(1,4.5)])).toEqual({kind:'glass',landingError:0.5});
  expect(wornRacketContact('control',[glass,shot({actor:'mia',tick:50}),bounce(1,4.5)])).toEqual({kind:'glass'});
  expect(wornRacketContact('control',[shot(),bounce(1,4.5)])).toEqual({kind:'no-contact'});
});
