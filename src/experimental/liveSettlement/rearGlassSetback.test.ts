import { expect, it } from 'vitest';
import type { LivePoint } from '../livePractice/liveObjectives';
import type { PracticeEvent } from '../livePractice/simulation';
import { sawLostRearGlassReturn, sawAthleteGlassReturn } from './rearGlassSetback';
const floor = {kind:'surface',tick:1,surface:'floor',team:'near',x:2,y:0,z:9} as const;
const glass = {kind:'surface',tick:2,surface:'glass',wall:'rear_near',team:'near',x:2,y:.3,z:10} as const;
const point = {kind:'point', tick:4, winner:'far',reason:'second_bounce'} as const;
const witness: LivePoint={result:{winner:'far',reason:'second_bounce'},events:[floor,glass,point]};
it('identifies a narrowly observed unreturned own rear-glass rebound, never a lost-set cause',()=>{
  expect(sawLostRearGlassReturn([witness])).toBe(true);
  expect(sawLostRearGlassReturn([{...witness,events:[floor,{...glass,wall:'side_left'},point]}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,events:[floor,{...glass,wall:'rear_far',team:'far'},point]}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,events:[glass,point]}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,result:{winner:'near',reason:'second_bounce'}}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,result:{winner:'far',reason:'net'}}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,events:[floor,glass,{kind:'stroke',tick:3,actor:'mateo'} as PracticeEvent,point]}])).toBe(false);
  expect(sawLostRearGlassReturn([{...witness,events:[floor,glass]}])).toBe(false);
});

it('requires actual Alex recovery from glass, not a partner shot, serve, volley or unreturned bounce',()=>{
  const hit={kind:'stroke',tick:3,actor:'alex',action:'glass_recover_bh',incoming:7,offGlass:true} as const;
  const withHit=(stroke:object)=>[{...witness,events:[floor,glass,stroke as PracticeEvent,point]}];
  expect(sawAthleteGlassReturn(withHit(hit))).toBe(true);
  expect(sawAthleteGlassReturn(withHit({...hit,actor:'mateo'}))).toBe(false);
  expect(sawAthleteGlassReturn(withHit({...hit,incoming:0}))).toBe(false);
  expect(sawAthleteGlassReturn(withHit({...hit,offGlass:false}))).toBe(false);
  expect(sawAthleteGlassReturn(withHit({...hit,action:'volley_bh'}))).toBe(false);
  expect(sawAthleteGlassReturn([witness])).toBe(false);
});
