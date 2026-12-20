import { expect, it } from 'vitest';
import { advanceDevelopment, cancelHomeProgram, startHomeProgram } from '../v10c/development';
import { lateMovementEffect, linkedMovementStart } from './lateMovementReview';
import { createArchiveCareer } from '../v10g/sportFirst';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { D23_STAMINA_CAREER_KERNEL, type LiveMatchRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { beginLateJourney, currentLateJourney, earnedLateJourneyObjective, lateJourneyObjective, readLateJourney, recordedLateFollowUp, writeLateJourney } from './lateCareerJourney';
import { developmentPreparationTarget } from './rematchPreparation';

const initial=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
const state={...initial,cleared:4,matchSeq:15};
const sourceId='0eacf15adb5a32', nextId='1eacf15adb5a32';
const rival='Santi & Clara', other='Bruno & Alba';
const slot=state.athlete.createdAtMs+':delta:15';
const reward={source:'live' as const,rival,won:false,cashCents:2000,xp:10,scoreLabel:'2–4'};
// Only tests already-verified receipt binding, not a new engine outcome.
const live=(overrides: Partial<LiveMatchRecord['setup']> = {}, matchId=sourceId, recordSlot=slot) => ({
  kernelVersion:D23_STAMINA_CAREER_KERNEL,scale:CONVERGENCE_SCALE,matchId,slot:recordSlot,
  setup:{rivalName:rival,seed:slot,seq:15,frontierIndex:3,champion:false,
    staminaCareerV1:1,heroMasteryV1:INTEGRATED_RPG_V5,courtSideV1:'left',styles:{near:'attacking',far:'balanced'},...overrides},
  outcome:{winner:'far',finalScore:{gamesPlayer:2,gamesOpponent:4,setsWonPlayer:0,setsWonOpponent:1}},
}) as unknown as LiveMatchRecord;
const origin=developmentPreparationTarget(state,{rivalName:rival,champion:false},'live','net_pressure','left',true)!;

it('starts from the actual credited post-Crown receipt and proposes a different lawful ordinary rival',()=>{
  const started=beginLateJourney(state,reward,live(),sourceId,origin)!;
  expect(started).toMatchObject({matchId:sourceId,origin});
  expect(lateJourneyObjective(state,started)?.target).toMatchObject({rival:other,plan:'patient_defense',side:'left',
    career:state.athlete.createdAtMs,seq:15,champion:false,development:'live'});
  expect(currentLateJourney(state,started,reward,live(),sourceId)).toEqual(started);
  expect(currentLateJourney(state,started,reward,live(),nextId)).toBeUndefined();
  expect(beginLateJourney(state,{...reward,source:'canonical'},live(),sourceId,origin)).toBeUndefined();
  expect(beginLateJourney(state,reward,live({courtSideV1:'right'}),sourceId,origin)).toBeUndefined();
  expect(lateJourneyObjective({...state,sportResearch:'durable-arena'},started)).toBeUndefined();
});

it('stores an editable in-tab handoff; only the real matching follow-up yields result feedback',()=>{
  const start=beginLateJourney(state,reward,live(),sourceId,origin)!;
  const followUp=lateJourneyObjective(state,start)!.target;
  const values=new Map<string,string>();
  writeLateJourney('local',{...start,followUp},{setItem:(key,value)=>{values.set(key,value);}});
  const read={getItem:(key:string)=>values.get(key)??null};
  expect(readLateJourney('control',read)).toBeUndefined();
  const restored=readLateJourney('local',read)!;
  expect(restored.origin).toEqual(origin);
  expect(restored.followUp).toEqual(followUp);
  const next={...state,matchSeq:16};
  const nextSlot=next.athlete.createdAtMs+':delta:16';
  const checked=live({rivalName:other,seq:16,seed:nextSlot,styles:{near:'defensive',far:'balanced'}},nextId,nextSlot);
  const credits=Array.from({length:16},(_,i)=>i===14?sourceId:i===15?nextId:'earlier:'+i);
  expect(recordedLateFollowUp(next,restored,{...reward,rival:other},checked,credits)).toEqual(
    {rival:other,opening:'patient_defense',score:'2–4'});
  expect(recordedLateFollowUp(next,restored,{...reward,rival:other,source:'canonical'},checked,credits)).toBeUndefined();
  expect(recordedLateFollowUp(next,restored,{...reward,rival:other},checked,credits.slice(1))).toBeUndefined();
  expect(recordedLateFollowUp(next,restored,{...reward,rival:other},{...checked,setup:{...checked.setup,courtSideV1:'right'}},credits)).toBeUndefined();
  expect(recordedLateFollowUp({...next,matchSeq:17},restored,{...reward,rival:other},checked,credits)).toBeUndefined();
});

it('offers a real second opponent after linked ordinary Agility, never before the same drill is credited',()=>{
  const started=beginLateJourney(state,reward,live(),sourceId,origin)!;
  const drill='4501068b-58ba-4d61-86b8-000000000000:0';
  const committed=startHomeProgram(state,'agility',false,drill);
  const mark=linkedMovementStart(state,committed,origin,drill);
  expect(mark).toBeDefined();
  const choose=(candidate:typeof state)=>earnedLateJourneyObjective(candidate,started,undefined,
    lateMovementEffect(candidate,origin,mark));
  expect(choose(committed)).toBeUndefined();
  expect(choose(cancelHomeProgram(committed))).toBeUndefined();
  const earned=advanceDevelopment(committed,60_000,false);
  expect(choose(earned)).toMatchObject({development:'movement',
    objective:{target:{rival:other,development:'live',champion:false,side:'left',plan:'patient_defense'}}});
  expect(choose({...earned,matchSeq:16})).toBeUndefined();
  expect(earnedLateJourneyObjective(earned,started,undefined,lateMovementEffect(earned,{...origin,side:'right'},mark)))
    .toBeUndefined();
});
