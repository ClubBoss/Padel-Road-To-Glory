import { expect, it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { developmentPreparationTarget, preparationChoice, readPreparationTarget, writePreparationTarget } from '../waveX2/rematchPreparation';
import { matchIntent } from '../waveX2/waveX2Model';
import { crownMentorPreparation, crownMentorReturn, crownMentorVisits } from './crownMentorPreparation';

const seed=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(1796800400000,'sport-stable'))).delta;
const state={...seed,cleared:4,titles:4,matchSeq:15,world:{...seed.world!,rivals:{
  [FRONTIERS[2]!.champion.name]:{played:1,won:1},
  [FRONTIERS[3]!.champion.name]:{played:1,won:1},
  'Bruno & Alba':{played:2,won:1},'Santi & Clara':{played:1,won:1},
}}};
const bruno=matchIntent(state,{kind:'ordinary',name:'Bruno & Alba'},true)!;
const santi=matchIntent(state,{kind:'ordinary',name:'Santi & Clara'},true)!;

it('brings two past title-winning mentors’ actual plans to the same ordinary Crown opponent without changing career',()=>{
  const before=JSON.stringify(state);
  const attack=crownMentorPreparation(state,'kiln',bruno,'right')!;
  const defense=crownMentorPreparation(state,'bedrock',bruno,'right')!;
  expect(attack).toMatchObject({school:'kiln',club:2,anchor:FRONTIERS[2]!.champion.name,
    target:{rival:'Bruno & Alba',development:'live',champion:false,plan:'net_pressure',side:'right'}});
  expect(defense).toMatchObject({school:'bedrock',club:3,anchor:FRONTIERS[3]!.champion.name,
    target:{rival:'Bruno & Alba',development:'live',champion:false,plan:'patient_defense',side:'right'}});
  const rows=new Map<string,string>();
  const storage={getItem:(k:string)=>rows.get(k)??null,setItem:(k:string,x:string)=>{rows.set(k,x);},removeItem:(k:string)=>{rows.delete(k);}};
  writePreparationTarget('local',defense.target,storage);
  expect(readPreparationTarget('local',storage)).toEqual(defense.target);
  expect(preparationChoice(state,readPreparationTarget('local',storage),true,true)).toEqual({kind:'ordinary',name:'Bruno & Alba'});
  expect(JSON.stringify(state)).toBe(before);
});

it('keeps Quick, an old club, a new rival and a started set out of the former-mentor handoff',()=>{
  const quick=developmentPreparationTarget(state,bruno,'quick','balanced',undefined,true)!;
  const other=developmentPreparationTarget(state,santi,'live','balanced','right',true)!;
  expect(crownMentorPreparation(state,'kiln',bruno,'right',quick)).toBeUndefined();
  expect(crownMentorPreparation(state,'kiln',bruno,'right',other)).toBeUndefined();
  expect(crownMentorPreparation(state,'tide',bruno,'right')).toBeUndefined();
  expect(crownMentorPreparation(state,'kiln',{...bruno,rivalName:'Nadia & Victor',ordinaryName:'Nadia & Victor'},'right')).toBeUndefined();
  expect(crownMentorPreparation(state,'kiln',{...bruno,champion:true},'right')).toBeUndefined();
  expect(crownMentorPreparation({...state,sportResearch:'durable-arena'},'kiln',bruno,'right')).toBeUndefined();
  expect(crownMentorPreparation({...state,draft:{} as NonNullable<typeof state.draft>},'kiln',bruno,'right')).toBeUndefined();
  expect(crownMentorPreparation({...state,world:{...state.world!,rivals:{'Bruno & Alba':{played:1,won:1}}}},'kiln',bruno,'right')).toBeUndefined();
});

it('returns to the exact source school only while the same earned plan and side are still staged',()=>{
  const current=crownMentorPreparation(state,'kiln',bruno,'right')!;
  expect(crownMentorReturn(state,current,bruno,current.target,'net_pressure','right')).toBe(current.anchor);
  expect(crownMentorReturn(state,current,bruno,current.target,'balanced','right')).toBeUndefined();
  expect(crownMentorReturn(state,current,bruno,current.target,'net_pressure','left')).toBeUndefined();
  expect(crownMentorReturn(state,current,santi,current.target,'net_pressure','right')).toBeUndefined();
  expect(crownMentorReturn({...state,matchSeq:16},current,bruno,current.target,'net_pressure','right')).toBeUndefined();
});


it('allows a previous mentor to prepare either actually known ordinary pair without replacing a saved set',()=>{
  const choices=crownMentorVisits(state,'kiln',santi,'left');
  expect(choices.map(v=>[v.target.rival,v.target.plan,v.target.side])).toEqual([
    ['Santi & Clara','net_pressure','left'],['Bruno & Alba','net_pressure','left'],
  ]);
  expect(crownMentorVisits(state,'bedrock',bruno,'right').map(v=>[v.target.rival,v.target.plan])).toEqual([
    ['Bruno & Alba','patient_defense'],['Santi & Clara','patient_defense'],
  ]);
  expect(crownMentorVisits(state,'kiln',santi,'left',choices[0]!.target)).toEqual([choices[0]]);
  const unplayed:DeltaState={...state,world:{...state.world!,rivals:Object.fromEntries(
    Object.entries(state.world!.rivals).filter(([rival])=>rival!=='Bruno & Alba'),
  )}};
  expect(crownMentorVisits(unplayed,'kiln',santi,'left').map(v=>v.target.rival)).toEqual(['Santi & Clara']);
  expect(crownMentorVisits(state,'kiln',{...santi,champion:true},'left')).toEqual([]);
});

it('finds earned ordinary rivals from Career without an active setup only when the caller positively permits that',()=>{
  expect(crownMentorVisits(state,'kiln',undefined,'right')).toEqual([]);
  const available=crownMentorVisits(state,'kiln',undefined,'right',undefined,true);
  expect(available.map(v=>[v.target.rival,v.target.plan,v.target.side])).toEqual(
    FRONTIERS.at(-1)!.ordinaryRivals.map(rival=>[rival.name,'net_pressure','right']),
  );
  expect(crownMentorVisits(state,'kiln',undefined,'right',available[0]!.target,true)).toEqual([]);
  expect(crownMentorVisits({...state,titles:3},'kiln',undefined,'right',undefined,true)).toEqual([]);
  expect(crownMentorVisits({...state,draft:{} as NonNullable<typeof state.draft>},'kiln',undefined,'right',undefined,true)).toEqual([]);
});
