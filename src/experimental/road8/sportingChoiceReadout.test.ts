import { describe, expect, it } from 'vitest';
import { ordinaryAppliedTechnique } from '../talentV03/ordinaryTechniqueContact';
import { sportingChoiceContactHint } from '../talentV03/ordinaryTechniqueCopy';
import { servedSportingWarmup } from '../livePractice/sportingWarmup';
import { isA633CareerFeedback } from '../livePractice/reachPrepFeedback';
const v6='racket-d23-rpg-stamina-a633-techniques-sporting-choice-1';
const load={profile:'ordinary-techniques-v1',active:[{id:'net_rush',tier:1},{id:'soft_angle',tier:1}]};
const frozen={a633CareerV1:2,manualServiceCareerV1:6,staminaCareerV1:1,unifiedAlphaV1:1,champion:false,techniqueLoadoutV1:load} as const;
describe('Sporting Choice feedback uses its real frozen court, not a career URL',()=>{
 it('admits the exact opted-in ordinary court and refuses protected and older identities',()=>{
  expect(isA633CareerFeedback({ordinary:true,execution:v6,frozen})).toBe(true);
  for(const bad of [{ordinary:false,execution:v6,frozen},{ordinary:true,execution:v6,frozen:{...frozen,manualServiceCareerV1:5}},
    {ordinary:true,execution:v6,frozen:{...frozen,champion:true}}])expect(isA633CareerFeedback(bad)).toBe(false);
 });
 it('never turns equipment, a gesture, fallback or a wrong actor into a technique',()=>{
  const hit={kind:'stroke',actor:'alex',incoming:9,action:'volley_fh',offGlass:false,requested:'pressure',resolved:'pressure'};
  for(const fake of [hit,{...hit,technique:'net_rush'},{...hit,resolved:'placed'},{...hit,actor:'mateo'}])expect(ordinaryAppliedTechnique(fake,frozen)).toBeUndefined();
 });
 it('names a Manual angle only for a matching V6 contact and active slot',()=>{
  const angle={kind:'stroke',actor:'alex',incoming:13,offGlass:false,technique:'soft_angle',requested:'pressure',resolved:'pressure',action:'volley_bh'};
  expect(ordinaryAppliedTechnique(angle,frozen)).toBe('soft_angle');
  for(const bad of [{...angle,offGlass:true},{...angle,action:'smash'},{...angle,actor:'mateo'},{...angle,requested:'finesse'},{...angle,resolved:'placed'}])
    expect(ordinaryAppliedTechnique(bad,frozen)).toBeUndefined();
  expect(ordinaryAppliedTechnique(angle,{...frozen,manualServiceCareerV1:5})).toBeUndefined();
  expect(ordinaryAppliedTechnique(angle,{...frozen,techniqueLoadoutV1:{...load,active:[{id:'net_rush',tier:1}]}})).toBeUndefined();
 });
 it('distinguishes the short manual volley and Auto-only Rush in both languages, and the gesture of the two later moves',()=>{
  for(const ru of [false,true]) {
    expect(sportingChoiceContactHint('soft_angle',ru)).toContain(ru?'по диагонали':'across court');
    expect(sportingChoiceContactHint('net_rush',ru)).toContain(ru?'Только Авто':'Auto only');
    for(const id of ['reset_lob','patient_bandeja'] as const) expect(sportingChoiceContactHint(id,ru)).toContain(ru?'стик':'hold');
  }
 });
 it('uses legal served rallies, never an injected feed, for the new version',()=>{
  expect(servedSportingWarmup(frozen)).toBe(true);
  expect(servedSportingWarmup({...frozen,manualServiceCareerV1:3})).toBe(false);
 });
});
