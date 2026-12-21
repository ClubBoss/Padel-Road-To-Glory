import { kitFittingPreview } from './kitFitting';
import { expect, it } from 'vitest';
import type { PracticeEvent } from '../livePractice/simulation';
import { CONTROL_RACKET_V2 } from '../bplus/racketChoiceV1';
import type { SportingSetup } from '../livePractice/sportingSetup';
import { D23_STAMINA_CAREER_KERNEL, type LiveMatchRecord } from '../liveSettlement/record';
import { createArchiveCareer } from '../v10g/sportFirst';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { developmentPreparationTarget } from './rematchPreparation';
import { allowsGlassKitPreparation, canReadPostCrownTacticalReview, glassContactKitFitting, projectLateTacticalReview, resultMentorLessons } from './postCrownTacticalReview';

const hit: PracticeEvent = {
  kind:'stroke',tick:25,actor:'alex',action:'volley_fh',x:0,y:1,z:2,stretch:.1,incoming:14,
  reach:.7,offGlass:false,speed:12,tendency:'net_attacker',
};
const glass: PracticeEvent = {...hit,actor:'mateo',action:'forehand',offGlass:true,tendency:undefined,tick:51};
const finish: PracticeEvent = {kind:'surface',surface:'floor',team:'far',tick:42,x:1,y:0,z:-1};
const setup: Pick<SportingSetup,'styles'|'racketVariantV1'|'athletes'> = {
  styles: {near:'attacking',far:'balanced'},
  athletes:[{id:'hero',name:'Alex'},{id:'partner',name:'Recorded Mateo'},{id:'rival_a',name:'Rival A'},{id:'rival_b',name:'Rival B'}]
    .map(athlete=>({...athlete,effective:{power:1,agility:1,control:1},permanent:{power:1,agility:1,control:1}})) as unknown as SportingSetup['athletes'],
};
const points = (events:PracticeEvent[]) => [{events,result:{winner:'near' as const,reason:'second_bounce' as const}}];

it('distinguishes occurred Net Rush from equip and names only frozen partner/racket facts', () => {
  const observed=projectLateTacticalReview({...setup,racketVariantV1:CONTROL_RACKET_V2},points([hit,finish,glass]),'patient_defense');
  expect(observed).toMatchObject({partner:'Recorded Mateo',openingPlan:'net_pressure',changeoverPlan:'patient_defense',
    racketProfile:'control',ownVolleys:1,partnerGlassReturns:1,netRush:1,netRushPoint:1,focus:'techniques'});
  expect(projectLateTacticalReview(setup,points([{...hit,tendency:undefined},finish,glass]))).toMatchObject({
    racketProfile:undefined,ownVolleys:1,partnerGlassReturns:1,netRush:0,focus:'training',
  });
});

it('does not call an executed shot playable when the recorded first surface was an error', () => {
  expect(projectLateTacticalReview(setup,points([hit,{...finish,surface:'net'}]))).toMatchObject({
    netRush:1,netRushPoint:undefined,airPlayable:false,focus:'training',
  });
});

it('identifies the first playable learned contact by its real scored point, not an earlier action or error', () => {
  const notApplied={...hit,tendency:undefined};
  const net={...finish,surface:'net' as const};
  const contact=projectLateTacticalReview(setup,[
    ...points([notApplied,finish]), ...points([hit,net]), ...points([hit,finish]), ...points([hit,finish]),
  ]);
  expect(contact.netRushPoint).toBe(3);
  expect(projectLateTacticalReview(setup,points([{...hit,actor:'mateo'},finish])).netRushPoint).toBeUndefined();
  expect(projectLateTacticalReview(setup,points([{...hit,incoming:0},finish])).netRushPoint).toBeUndefined();
});

it('offers tactical review only for the latest evidenced ordinary post-Crown Live receipt',()=>{
  const initial=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
  const state={...initial,cleared:4,matchSeq:15};
  const slot=state.athlete.createdAtMs+':delta:15';
  const rival='Santi & Clara', id='exact-live-id';
  const reward={source:'live' as const,rival,won:false,cashCents:2000,scoreLabel:'2–4'};
  // Receipt gate fixture only; audited rally facts still demand verifyLiveRecord.
  const record={
    kernelVersion:D23_STAMINA_CAREER_KERNEL,scale:CONVERGENCE_SCALE,matchId:id,slot,
    setup:{...setup,rivalName:rival,seed:slot,seq:15,frontierIndex:3,champion:false,
      staminaCareerV1:1,heroMasteryV1:INTEGRATED_RPG_V5},
    outcome:{winner:'far',finalScore:{gamesPlayer:2,gamesOpponent:4,setsWonPlayer:0,setsWonOpponent:1}},
  } as unknown as LiveMatchRecord;
  expect(canReadPostCrownTacticalReview(state,reward,record,id)).toBe(true);
  const reached={...state,titles:4,world:{...initial.world!,rivals:{
    [FRONTIERS[2]!.champion.name]:{played:1,won:1},
    [FRONTIERS[3]!.champion.name]:{played:1,won:1},
    [rival]:{played:2,won:1},
  }}};
  const accepted=resultMentorLessons(reached,reward,record,id,'right',undefined);
  expect(accepted).toMatchObject([{school:'bedrock',target:{rival,plan:'patient_defense',side:'right',development:'live',champion:false}}]);
  expect(resultMentorLessons(state,reward,record,id,'right',undefined)).toEqual([]);
  expect(resultMentorLessons(reached,reward,{...record,setup:{...record.setup,champion:true}},id,'right',undefined)).toEqual([]);
  expect(resultMentorLessons(reached,reward,record,'another-credit','right',undefined)).toEqual([]);
  const quick=developmentPreparationTarget(reached,{rivalName:rival,champion:false},'quick','balanced',undefined,true);
  expect(quick).toBeDefined();
  expect(resultMentorLessons(reached,reward,record,id,'right',quick)).toEqual([]);
  const another=developmentPreparationTarget(reached,{rivalName:'Bruno & Alba',champion:false},'live','balanced','right',true);
  expect(another).toBeDefined();
  expect(resultMentorLessons(reached,reward,record,id,'right',another)).toEqual([]);
  const intended=accepted[0]!.target;
  expect(allowsGlassKitPreparation(reached,intended,false,undefined)).toBe(true);
  expect(allowsGlassKitPreparation(reached,intended,false,intended)).toBe(true);
  expect(allowsGlassKitPreparation(reached,intended,true,intended)).toBe(false);
  expect(allowsGlassKitPreparation(reached,intended,false,undefined,quick)).toBe(false);
  expect(allowsGlassKitPreparation(reached,intended,false,another)).toBe(false);
  expect(allowsGlassKitPreparation(reached,intended,false,{...intended,side:'left'})).toBe(false);
  expect(allowsGlassKitPreparation(reached,intended,false,{...intended,plan:'balanced'})).toBe(false);
  expect(canReadPostCrownTacticalReview(state,{...reward,source:'canonical'},record,id)).toBe(false);
  expect(canReadPostCrownTacticalReview(state,{...reward,scoreLabel:'4–2'},record,id)).toBe(false);
  expect(canReadPostCrownTacticalReview(state,{...reward,arenaEvent:'glass'},record,id)).toBe(false);
  expect(canReadPostCrownTacticalReview(state,reward,record,'another-credited-id')).toBe(false);
  expect(canReadPostCrownTacticalReview({...state,matchSeq:16},reward,record,id)).toBe(false);
  expect(canReadPostCrownTacticalReview(state,reward,{...record,setup:{...record.setup,champion:true}},id)).toBe(false);
  expect(canReadPostCrownTacticalReview(state,reward,{...record,kernelVersion:'legacy'},id)).toBe(false);
});

it('uses an actual athlete glass contact, not the partner or the opponent', () => {
  expect(projectLateTacticalReview(setup,points([glass,{...glass,actor:'mia'}])).athleteGlassReturns).toBe(0);
  expect(projectLateTacticalReview(setup,points([{...glass,actor:'alex'}])).athleteGlassReturns).toBe(0);
  expect(projectLateTacticalReview(setup,points([{...glass,actor:'alex',action:'glass_recover_fh'},
    {...glass,actor:'alex',action:'glass_recover_bh'},{...glass,actor:'mia',action:'glass_recover_fh'}])).athleteGlassReturns).toBe(2);
});

it('projects one owned Control accessory for review, without replacing the equipped racket or writing', () => {
  const initial=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
  const state={...initial,archive:{...initial.archive!,owned:['1:racket:rare','4:racket:rare','1:overgrip:common','1:overgrip:rare'] as NonNullable<typeof initial.archive>['owned'],
    equipped:{racket:'1:racket:rare',overgrip:'1:overgrip:common'} as const}};
  const candidate=glassContactKitFitting(state)!;
  const projection=kitFittingPreview(state,candidate)!;
  expect(candidate.changes).toEqual({overgrip:'1:overgrip:rare'});
  expect(projection.projected.control).toBeGreaterThan(projection.before.control);
  expect(projection.after.racket).toBe(state.archive.equipped.racket);
  expect(state.archive.equipped.overgrip).toBe('1:overgrip:common');
  expect(glassContactKitFitting({...state,draft:{} as NonNullable<typeof state.draft>})).toBeUndefined();
  expect(glassContactKitFitting({...state,archive:{...state.archive,owned:['1:racket:rare','4:racket:rare','1:overgrip:common']}})).toBeUndefined();
});

it('connects a rival choice to only its immediate verified return or point-ending bounce', () => {
  const rival: PracticeEvent = {...hit, tick:42, actor:'mia', action:'lob', rivalDecision:'pressure_lob'};
  const bounce: PracticeEvent = {...finish, tick:46, team:'near',z:8.6};
  const pane: PracticeEvent = {...bounce,tick:49,surface:'glass',wall:'rear_near'};
  const reply: PracticeEvent = {...glass,tick:55};
  expect(projectLateTacticalReview(setup, [
    ...points([hit]), ...points([rival,bounce,pane,reply]),
  ]).rivalExchange).toEqual({point:2,shot:'pressure_lob',reply:'rear_glass',returner:'mateo'});
  const short = {...rival, action:'volley_fh' as const, rivalDecision:'front_corner' as const};
  const last: PracticeEvent = {kind:'point',tick:75,winner:'far',reason:'second_bounce',
    terminal:{kind:'winner',team:'far',actor:'mia',action:'volley_fh'}};
  expect(projectLateTacticalReview(setup, [{events:[short,{...bounce,z:2.2},{...bounce,tick:75,z:3.5},last],
    result:{winner:'far',reason:'second_bounce'}}]).rivalExchange).toEqual({
    point:1,shot:'front_corner',reply:'unreturned',
  });
  for (const events of [
    [rival,pane,bounce,reply], // glass before a lawful floor bounce
    [rival,bounce,reply], // unsupported glass claim
    [rival,bounce,{...rival,tick:50,rivalDecision:undefined},reply],
    [{...rival,action:'forehand' as const},bounce,pane,reply],
    [{...rival,incoming:0},bounce,pane,reply], // never a serve
    [short,{...bounce,z:7},{...bounce,tick:75},last], // chosen short, didn't land short
  ]) expect(projectLateTacticalReview(setup,points(events)).rivalExchange).toBeUndefined();
});
