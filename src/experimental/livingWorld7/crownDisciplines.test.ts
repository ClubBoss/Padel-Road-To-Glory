import { expect, it } from 'vitest';
import { legalDisciplinePoint } from './crownDisciplines';
import type { PracticeEvent } from '../livePractice/simulation';

const angle: PracticeEvent = {
  kind:'stroke',actor:'alex',action:'volley_fh',tick:90,x:1,y:2,z:2,reach:.6,offGlass:false,speed:11,stretch:.2,
  incoming:9,softAngle:{fromDepth:3.6,toDepth:2.1},
};
const rush: PracticeEvent = {...angle,tendency:'net_attacker',softAngle:undefined};
const legalFloor: PracticeEvent = {kind:'surface',tick:108,team:'far',surface:'floor',x:2,y:0,z:-2};
const terminal: PracticeEvent = {
  kind:'point',tick:125,reason:'net',winner:'near',terminal:{kind:'unforced_error',actor:'mia',team:'far',action:'volley_bh'},
};
const point = (...events:PracticeEvent[]) => ({events,result:{winner:'near' as const,reason:'net' as const}});

it('requires an applied Alex technique and playable opposition contact, not just equip, serve or win', () => {
  expect(legalDisciplinePoint([point(angle,legalFloor,terminal)],'angle')).toBe(1);
  expect(legalDisciplinePoint([point(rush,{...angle,actor:'leo',tick:112},terminal)],'rush')).toBe(1);
  expect(legalDisciplinePoint([point(angle,legalFloor,terminal)],'rush')).toBeUndefined();
  expect(legalDisciplinePoint([point({...angle,actor:'mateo'},legalFloor,terminal)],'angle')).toBeUndefined();
  expect(legalDisciplinePoint([point(angle,{...legalFloor,surface:'glass'},terminal)],'angle')).toBeUndefined();
  expect(legalDisciplinePoint([point(angle,{...legalFloor,team:'near'},terminal)],'angle')).toBeUndefined();
  expect(legalDisciplinePoint([point(angle,terminal)],'angle')).toBeUndefined();
});
