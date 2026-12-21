import { writeFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { describeAlphaOutfitStyles } from '../bplus/alphaOutfits';
import { archivePurchaseAllowed, buyArchiveCase } from '../bplus/archive';
import { outfitStylesEnabled } from '../bplus/equipmentMastery';
import { createKitFitting, applyKitFitting } from '../waveX2/kitFitting';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { incExtension } from '../incrementalV02/extension';
import { creditSet } from '../../lib/legacies/progression';
import { canPlayChampion, deltaFrontier, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from './candidateSave';
import { outfitStyleLiveBonus, preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';

const ext=incExtension('phase2-200',2);
const game=(a:MemoryAuthority,outfitStyles:boolean)=>new CandidateCareer(a,true,true,ext,true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles,
});

it('requires exact closed alpha and equipment flags on loopback', () => {
  const q='closedAlpha1=1&world7=1&career8=1&equipment-mastery=1&outfitStyles1=1';
  for (const host of ['localhost','127.0.0.1','[::1]']) expect(outfitStylesEnabled('/playtest',host,new URLSearchParams(q))).toBe(true);
  for (const value of ['',q.replace('closedAlpha1=1&',''),q+'&outfitStyles1=1',q.replace('equipment-mastery=1','equipment-mastery=0')])
    expect(outfitStylesEnabled('/playtest','localhost',new URLSearchParams(value))).toBe(false);
  expect(outfitStylesEnabled('/playtest','example.com',new URLSearchParams(q))).toBe(false);
});

it('keeps Merge-only saves separate and freezes only the earned worn outfit in real ordinary Live', async () => {
  const initial=(await game(new MemoryAuthority(),true).open(1796800400000)).save;
  expect(initial.delta.archive?.outfitStyles).toBe(1);
  const old=(await game(new MemoryAuthority(),false).open(1796800400000)).save;
  expect(old.delta.archive?.outfitStyles).toBeUndefined();
  expect(decodeCandidate(encodeCandidate(initial),true,true,false,false,true)).toBeNull();
  expect(decodeCandidate(encodeCandidate(old),true,true,false,false,true,true)).toBeNull();
  expect(decodeCandidate(encodeCandidate(old),true,true,false,false,true)).not.toBeNull();
  let {delta, rpg=initial.rpg!}=initial;
  // Deterministic disposable progression uses real credit/settlement and the actual earned case pool.
  for(let i=0;i<300 && !describeAlphaOutfitStyles(delta.archive).some(style=>style.collected);i++) {
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(delta.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
    if(archivePurchaseAllowed(delta,1,{kind:'sport'},delta.archive!.revision)) delta=buyArchiveCase(delta,1,{kind:'sport'},delta.archive!.revision);
  }
  const earned=describeAlphaOutfitStyles(delta.archive).find(style=>style.collected)!;
  expect(earned).toBeDefined();
  expect(earned.fullyWorn).toBe(false);
  expect(outfitStyleLiveBonus(delta.archive)).toEqual({agility:0,control:0});
  const store=new MemoryAuthority();
  await store.adopt(CANDIDATE_SLOT,encodeCandidate(ext.reconcile({...initial,delta,rpg,result:{source:'canonical'}})));
  const career=game(store,true), before=await career.open();
  const fitting=createKitFitting(before.save.delta,Object.fromEntries(earned.pieces.map(piece=>[piece.slot,piece.id])),'ordinary-collection')!;
  expect(await career.write(before,{type:'develop',change:s=>applyKitFitting(s,fitting)})).toBe('applied');
  const worn=await career.open();
  const wornArchive=worn.save.delta.archive!;
  expect(wornArchive.cases).toEqual(before.save.delta.archive!.cases);
  expect(wornArchive.ppHalf).toBe(before.save.delta.archive!.ppHalf);
  expect(worn.save.delta.athlete.economy).toEqual(before.save.delta.athlete.economy);
  expect(outfitStyleLiveBonus(wornArchive)).toEqual(earned.bonus);
  // The caller must choose a new isolated path; this never writes a real browser profile.
  if (process.env.PADEL_OUTFIT_STYLE_QA_ROW) writeFileSync(process.env.PADEL_OUTFIT_STYLE_QA_ROW,
    JSON.stringify({row:worn.row,claims:[],witness:{style:earned.id,tier:earned.tier,seq:worn.save.delta.matchSeq,
      pieces:earned.pieces.map(piece=>piece.id),bonus:earned.bonus}}),{flag:'wx'});

  expect(outfitStyleLiveBonus(wornArchive,{...wornArchive.equipped,[earned.pieces[0]!.slot]:undefined})).toEqual({agility:0,control:0});
  const rival=deltaFrontier(worn.save.delta).ordinaryRivals[0]!.name;
  expect(await career.write(worn,{type:'prepare',args:[false,'balanced',undefined,false,rival],...(worn.save.delta.cleared===4?{postCrownLive:true as const}:{})})).toBe('applied');
  const prepared=await career.open(), s=prepared.save.delta;
  const setup=preparedLiveSetup(s,prepared.save.rpg)!;
  const control=preparedLiveSetup({...s,archive:{...s.archive!,outfitStyles:undefined}},prepared.save.rpg)!;
  const title={...s,draft:{...s.draft!,champion:true}};
  expect(preparedLiveSetup(title,prepared.save.rpg)).toEqual(preparedLiveSetup({...title,archive:{...title.archive!,outfitStyles:undefined}},prepared.save.rpg));
  expect(setup.athletes.slice(1)).toEqual(control.athletes.slice(1));
  expect(setup.athletes[0]!.effective.power).toBe(control.athletes[0]!.effective.power);
  for(const axis of ['agility','control'] as const) expect(setup.athletes[0]!.effective[axis]-control.athletes[0]!.effective[axis]).toBeCloseTo(earned.bonus[axis],9);
  const recorder=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
  while(!recorder.finished) {
    const point=recorder.newPoint();
    while(!point.result && recorder.withinBudget(point)) point.step(null);
    recorder.complete(point);
  }
  const record=recorder.build();
  expect(verifyLiveRecord(record)).toMatchObject({ok:true});
  expect(await career.write(prepared,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
  expect(await career.settle(record,prepared.save.reservation!)).toMatchObject({status:'applied'});
  expect(await career.settle(record,prepared.save.reservation!)).toMatchObject({status:'duplicate'});
  const reopened=await career.open();
  expect(reopened.save.result?.source).toBe('live');
  expect(reopened.save.rpg!.earnedSets.filter(id=>id===record.matchId)).toHaveLength(1);
  expect(describeAlphaOutfitStyles(reopened.save.delta.archive).find(s=>s.tier===earned.tier&&s.id===earned.id)?.collected).toBe(true);
}, 12000);
