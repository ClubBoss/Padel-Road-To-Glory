import { expect, it } from 'vitest';
import { advanceDevelopment, cancelHomeProgram, startHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { incExtension } from '../incrementalV02/extension';
import { developmentPreparationTarget } from './rematchPreparation';
import { linkedMovementStart, lateMovementEffect, readLateMovement, rememberLateMovement } from './lateMovementReview';

const start=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
const state={...start,cleared:4,matchSeq:26,athlete:{...start.athlete,axes:{...start.athlete.axes,agility:9}},
  development:{...start.development!,effort:{...start.development!.effort,agility:36}}};
const target=developmentPreparationTarget(state,{rivalName:'Bruno & Alba',champion:false},'live','patient_defense','left',true)!;
const drill='4501068b-58ba-4d61-86b8-000000000000:0';
const another='4501068b-58ba-4d61-86b8-000000000001:0';
const curve={requirement:(level:number)=>10+5*level,bonus:()=>22};

it('credits only the completed tagged Short toward the same current lawful movement setup',()=>{
  const committed=startHomeProgram(state,'agility',false,drill);
  const mark=linkedMovementStart(state,committed,target,drill,curve)!;
  expect(lateMovementEffect(committed,target,mark,curve)).toEqual({kind:'active',paused:false});
  expect(lateMovementEffect(cancelHomeProgram(committed),target,mark,curve)).toEqual({kind:'uncredited'});
  const after=advanceDevelopment(committed,60_000,false,curve);
  expect(lateMovementEffect(after,target,mark,curve)).toEqual({kind:'completed',before:9,rank:10,effort:34});
  expect(lateMovementEffect(after,{...target,side:'right'},mark,curve)).toBeUndefined();
  expect(lateMovementEffect(after,{...target,rival:'Santi & Clara'},mark,curve)).toBeUndefined();
  const replacement=advanceDevelopment(startHomeProgram(state,'agility',false,another),60_000,false,curve);
  expect(lateMovementEffect(replacement,target,mark,curve)).toEqual({kind:'uncredited'});
  expect(linkedMovementStart(state,startHomeProgram(state,'control',false,drill),target,drill,curve)).toBeUndefined();
});

it('keeps durable game receipt separate from the reloadable same-tab preparation hint',()=>{
  const committed=startHomeProgram(state,'agility',false,drill);
  const mark=linkedMovementStart(state,committed,target,drill)!;
  const rows=new Map<string,string>();
  const storage={getItem:(k:string)=>rows.get(k)??null,setItem:(k:string,v:string)=>{rows.set(k,v);}};
  rememberLateMovement('challenger',mark,storage);
  expect(readLateMovement('challenger',storage)).toEqual(mark);
  expect(readLateMovement('control',storage)).toBeUndefined();
  const after=advanceDevelopment(committed,60_000,false);
  expect(lateMovementEffect(after,target,readLateMovement('challenger',storage))).toEqual(
    {kind:'completed',before:9,rank:9,effort:12});
});
