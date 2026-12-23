import { expect, it } from 'vitest';
import { stageSetup } from '../livePractice/careerSetup';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE, type SportingSetup } from '../livePractice/sportingSetup';
import { RACKET_D23_STAMINA_A633_CAREER, RACKET_D23_STAMINA_CAREER, RACKET_D23_STAMINA_TECHNIQUES } from '../livePractice/simulation';
import { TECHNIQUE_ADMITTED_IDS_V1, type TechniqueIdV1 } from './techniqueRegistryV1';
import { techniqueCourtFeedbackForEvent } from './techniqueCourtFeedback';

function context(id: TechniqueIdV1) {
  const setup: SportingSetup = {...stageSetup('early').setup, staminaCareerV1:1, heroMasteryV1:INTEGRATED_RPG_V5,
    opponentPolicyV1:{version:1,far:['all_rounder','all_rounder']},
    progression:{endurance:0,angle:id==='soft_angle',...(id==='net_rush'?{tendency:'net_attacker'}:{})},
    techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[{id,tier:1}]}};
  return {setup,scale:CONVERGENCE_SCALE,ordinary:true,execution:RACKET_D23_STAMINA_TECHNIQUES};
}
const flat = {kind:'stroke',actor:'alex',technique:'flat_drive',incoming:13};

it('attributes all five admitted labels from the exact frozen active choice at a real contact',()=>{
  for(const id of TECHNIQUE_ADMITTED_IDS_V1) {
    const actual = id==='net_rush' ? {...flat,technique:undefined,action:'volley_bh',tendency:'net_attacker'}
      : id==='soft_angle' ? {...flat,technique:undefined,action:'volley_fh',softAngle:{fromDepth:3.8,toDepth:3.15}}
      : {...flat,technique:id};
    expect(techniqueCourtFeedbackForEvent(actual,context(id))).toMatchObject({id});
  }
});
it('requires the real final legacy contact marker, not that a technique was equipped',()=>{
  const on={...flat,technique:undefined,action:'volley_fh',softAngle:{fromDepth:3.8,toDepth:3.15}};
  expect(techniqueCourtFeedbackForEvent(on,context('soft_angle'))).toMatchObject({id:'soft_angle'});
  for (const event of [{...on,requested:'pressure'},{...on,action:'forehand'},
    {...on,softAngle:{fromDepth:3,toDepth:3}}, {...on,incoming:0}, {...on,actor:'mateo'},
    {...on,technique:'reset_lob'}, {...on,softAngle:undefined}]) {
    expect(techniqueCourtFeedbackForEvent(event,context('soft_angle'))).toBeUndefined();
  }
  expect(techniqueCourtFeedbackForEvent(on,context('flat_drive'))).toBeUndefined();
});

it('fails closed for unselected, planned, guessed, non-Alex and non-contact cues',()=>{
  for(const patch of [{kind:'courtIntent'}, {actor:'mateo'}, {actor:'mia'}, {incoming:0},
    {incoming:undefined}, {incoming:NaN}, {technique:undefined,requested:'pressure'},
    {technique:'overhead_finish'}, {technique:'soft_angle'}, {technique:'net_rush'}]) {
    expect(techniqueCourtFeedbackForEvent({...flat,...patch},context('flat_drive'))).toBeUndefined();
  }
  for(const id of ['patient_bandeja','reset_lob'] as const) {
    expect(techniqueCourtFeedbackForEvent({...flat,technique:id},context(id))).toBeUndefined();
  }
});
it('fails closed outside the signed ordinary technique execution or with mismatched frozen authority',()=>{
  const current=context('flat_drive');
  for(const patch of [{ordinary:false},{execution:RACKET_D23_STAMINA_CAREER},{execution:RACKET_D23_STAMINA_A633_CAREER},
    {setup:undefined},{setup:{...current.setup,champion:true}},
    {setup:{...current.setup,a633CareerV1:1}},{setup:{...current.setup,rivalName:'other'}},
    {setup:{...current.setup,progression:{endurance:0,angle:true}}}] as Partial<typeof current>[]) {
    expect(techniqueCourtFeedbackForEvent(flat,{...current,...patch})).toBeUndefined();
  }
});
