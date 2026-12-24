import {expect,it} from 'vitest';
import {showcaseRoleModel} from './WaveX3AthleteHero';
it('uses the actual equipped role only in the gear paper doll, never a family or a home pose',()=>{
  expect(showcaseRoleModel({racket:'2:racket:common:precision'},'showcase','wx-hero-athlete')).toBe('2:racket:common:precision');
  expect(showcaseRoleModel({racket:'2:racket:common:drive'},'showcase','wx-hero-athlete')).toBe('2:racket:common:drive');
  expect(showcaseRoleModel({racket:'2:racket:common'},'showcase','wx-hero-athlete')).toBeUndefined();
  expect(showcaseRoleModel({racket:'2:racket:common:drive'},'home','wx-room-athlete')).toBeUndefined();
  expect(showcaseRoleModel({racket:'2:racket:common:drive'},'showcase','wx-drill-athlete')).toBeUndefined();
  expect(showcaseRoleModel({},'showcase','wx-hero-athlete')).toBeUndefined();
});
