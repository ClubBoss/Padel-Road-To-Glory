import {describe,it,expect} from 'vitest';
import {careerVariant} from '../../v8c/variant';
import {spectacleMode} from '../../bplus/spectacle';
import {hybridCourtMode,hybridIdentity,hybridFrameKey,hybridRacketKey,hybridRacketPlacement} from './HybridCourtAthlete';
import {hybridFrames,hybridRackets} from './hybridArtData';
describe('source-derived hybrid court art',()=>{
 it('inherits PR76 with isolated storage and H',()=>{
  const {key:oldKey,languageHref:oldHref,...old}=careerVariant('?sportfirst=bplus-sport-athlete-identity');
  const {key,languageHref,...candidate}=careerVariant('?sportfirst=bplus-sport-hybrid-art&court=C');
  expect(candidate).toEqual(old);expect(key).not.toBe(oldKey);
  expect(oldHref(true)).toContain('bplus-sport-athlete-identity');
  expect(languageHref(false)).toContain('court=C');
  expect(hybridCourtMode('?sportfirst=bplus-sport-athlete-identity&court=C')).toBeUndefined();
  expect(spectacleMode('?sportfirst=bplus-sport-hybrid-art&vfx=D')).toBe('H');
 });
 it('uses only supported identities and exact racket IDs, preserving other equipped slots',()=>{
  expect(hybridIdentity('Mateo Vega',false,false)).toBe('mateo-rear');
  expect(hybridIdentity('Nora',false,true)).toBeUndefined();
  expect(hybridIdentity('Mia',false,true)).toBe('mia-front');
  expect(hybridRacketKey({})).toBe('starter');
  expect(hybridRacketKey({racket:'1:racket:common'})).toBe('backyard');
  expect(hybridRacketKey({racket:'2:racket:common'})).toBe('northglass');
  expect(hybridRacketKey({racket:'1:racket:epic'})).toBeUndefined();
  expect(hybridRacketKey({racket:'1:racket:common',overgrip:'1:overgrip:common'})).toBeUndefined();
  expect(hybridRacketKey({jersey:'1:jersey:common'})).toBeUndefined();
 });
 it('does not mirror, invent missing pose coverage or accept unreachable contact',()=>{
  expect(hybridFrameKey('alex-rear','overhead')).toBeUndefined();
  expect(hybridFrameKey('mia-front','swing','backhand')).toBeUndefined();
  expect(hybridFrameKey('alex-rear','step',undefined,-3)).toBeUndefined();
  const f=hybridFrames['alex-rear-forehand'],r=hybridRackets.starter;
  expect(hybridRacketPlacement(f,r,{x:200,y:-20})).toBeUndefined();
  const hx=f.hand[0]-f.foot[0],hy=f.hand[1]-f.foot[1];
  const dx=r.face[0]-r.grip[0],dy=r.face[1]-r.grip[1];
  expect(hybridRacketPlacement(f,r,{x:hx+dx,y:hy+dy})?.stretch).toBeCloseTo(1);
 });
});
