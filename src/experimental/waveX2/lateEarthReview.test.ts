import { expect, it } from 'vitest';
import { creditSet, creditTraining, freshRpg } from '../../lib/legacies/progression';
import { incExtension } from '../incrementalV02/extension';
import { advanceStamina } from '../livePractice/unifiedStamina';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, wrapCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { lateEarthEffect, lateEarthMark, readLateEarth, rememberLateEarth } from './lateEarthReview';
import { developmentPreparationTarget, type PreparationTarget } from './rematchPreparation';

const target: PreparationTarget = {career:8,seq:16,frontier:4,rival:'Santi & Clara',champion:false,
  development:'live', plan:'net_pressure',side:'left'};

it('only reports the exact newly credited elapsed drill on the same plan, opponent and career', () => {
  const rpg = freshRpg();
  const mark = lateEarthMark(target, '8:earth:3', rpg);
  expect(lateEarthEffect(mark,target,rpg,'8:earth:3')).toEqual({kind:'active'});
  expect(lateEarthEffect(mark,target,rpg)).toBeUndefined();
  const next = creditTraining(rpg,{id:'8:earth:3',axis:'endurance',effort:15});
  expect(lateEarthEffect(mark,target,next)).toEqual({kind:'completed', effort:15,before:0,rank:0,lowerCost:false});
  expect(lateEarthEffect(mark,{...target,side:'right'},next)).toBeUndefined();
  expect(lateEarthEffect(mark,{...target,rival:'Bruno & Alba'},next)).toBeUndefined();
  expect(lateEarthEffect(mark,{...target,seq:17},next)).toBeUndefined();
  expect(lateEarthEffect(mark,target,creditTraining(rpg,{id:'8:earth:4',axis:'endurance',effort:15}))).toBeUndefined();
  expect(lateEarthEffect(mark,target,{...next, ranks:{...next.ranks,endurance:1}})).toBeUndefined();
  const storage = new Map<string,string>();
  rememberLateEarth('a',mark,{setItem:(key,value)=>{storage.set(key,value);}});
  const reader = {getItem:(key:string)=>storage.get(key) ?? null};
  expect(readLateEarth('a',reader)).toEqual(mark);
  expect(readLateEarth('b',reader)).toBeUndefined();
});

it('carries a rank-producing ordinary drill to exactly the same frozen Stamina setup without awarding or reserving a match', async () => {
  const ext = incExtension('phase2-200',2);
  const start = ext.prepareInitial!({...wrapCandidate(createArchiveCareer(1796800400000,'sport-stable')),rpg:freshRpg()});
  let delta = {...start.delta, athlete:{...start.delta.athlete, axes:{power:30,agility:30,control:30}}};
  let rpg = start.rpg!;
  for(let n=0;n<24 && delta.cleared<4;n++){
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins}); delta=next;
  }
  expect(delta.cleared).toBe(4);
  const authority=new MemoryAuthority();
  const attach=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,ext,true,false,{
    integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  });
  const saved=ext.reconcile({...wrapCandidate(delta),rpg});
  await authority.adopt(CANDIDATE_SLOT,encodeCandidate(saved));
  const game=attach(authority);
  const run = async () => {
    const at=await game.open();
    expect(await game.write(at,{type:'train-earth'})).toBe('applied');
    return game.open();
  };
  const one=await run();
  expect(await game.write(one,{type:'advance',now:one.save.delta.clockMs+60000})).toBe('applied');
  const before=await game.open();
  expect(before.save.rpg?.effort.endurance).toBe(15);
  const legal=developmentPreparationTarget(before.save.delta,{rivalName:'Santi & Clara',champion:false},'live','net_pressure','left',true);
  expect(legal).toBeDefined();
  const prepare={type:'prepare' as const,args:[false,'net_pressure',undefined,false,'Santi & Clara'] as [false,'net_pressure',undefined,false,string],
    postCrownLive:true as const,courtSideV1:'left' as const};
  const controlAuthority=new MemoryAuthority();
  await controlAuthority.adopt(CANDIDATE_SLOT,before.row.payload);
  const control=attach(controlAuthority);
  expect(await control.write(await control.open(),prepare)).toBe('applied');
  const original=await control.open();
  const baseline=preparedLiveSetup(original.save.delta,original.save.rpg)!;

  const two=await run();
  const mark=lateEarthMark(legal!,two.save.earth!.id,before.save.rpg!);
  expect(await game.write(two,{type:'advance',now:two.save.delta.clockMs+60000})).toBe('applied');
  const after=await attach(authority).open();
  expect(lateEarthEffect(mark,legal,after.save.rpg!)).toEqual({kind:'completed',effort:15,before:0,rank:1,lowerCost:true});
  expect(after.save.delta.matchSeq).toBe(before.save.delta.matchSeq);
  expect(after.save.delta.athlete.economy).toEqual(before.save.delta.athlete.economy);
  expect(after.save.rpg?.xp).toBe(before.save.rpg?.xp);
  expect(after.save.reservation).toBeNull();
  expect(await game.write(after,prepare)).toBe('applied');
  const ready=await game.open();
  const trained=preparedLiveSetup(ready.save.delta,ready.save.rpg)!;
  expect(trained.progression?.endurance).toBe(1);
  expect(baseline.progression?.endurance).toBe(0);
  expect({...trained,progression:baseline.progression}).toEqual(baseline);
  expect(advanceStamina(1,trained.progression!.endurance,.5)).toBeGreaterThan(advanceStamina(1,baseline.progression!.endurance,.5));
});
