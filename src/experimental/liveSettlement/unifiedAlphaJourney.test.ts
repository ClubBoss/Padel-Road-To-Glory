import { expect,it } from 'vitest';
import { creditSet,availableSp,permanentRank } from '../../lib/legacies/progression';
import { ARCHIVE_SLOTS,archiveModel,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel } from '../bplus/archive';
import { describeAlphaRarityOutfits } from '../bplus/alphaOutfits';
import { masteryCopies,masteryLevel,masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion,deltaFrontier,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch } from '../w19/deltaEngine';
import { applyPastSeriesCase,pastSeriesCaseQuote,readPastSeriesReceipt } from '../waveX2/pastSeriesCase';
import { applyKitFitting,createKitFitting } from '../waveX2/kitFitting';
import { MemoryAuthority } from './authority';
import { CandidateCareer,type CandidateAction } from './candidateCareer';
import { CANDIDATE_SLOT,encodeCandidate } from './candidateSave';
import { outfitStyleLiveBonus,preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder,verifyLiveRecord } from './record';

const now=1796800400000;
const ext=incExtension('phase2-200',2);
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true};
const gear={equipmentMastery:true,outfitStyles:true,outfitPacing:true};
const tech={techniqueMastery:true,athleteDevelopment:2 as const};
const unified={...gear,...tech,athleteDevelopment:3 as const};
const career=(a:MemoryAuthority,p:typeof base & Readonly<Record<string,boolean|number>>) =>
  new CandidateCareer(a,true,true,ext,true,false,p);

it('only admits the dedicated profile to its own fresh row',async()=>{
  const store=new MemoryAuthority(), g=career(store,{...base,...unified});
  const row=await g.open(now);
  expect(row.save.rpg?.athleteDevelopmentV1).toBe(3);
  expect(row.save.delta.archive).toMatchObject({equipmentMastery:1,outfitStyles:1,outfitPacing:2});
  for(const options of [base,{...base,...gear},{...base,...tech}]) {
    const control=career(store,options);
    await expect(control.open(now)).rejects.toThrow();
    const other=new MemoryAuthority();
    const foreign=await career(other,options).open(now);
    await expect(career(other,{...base,...unified}).open(now)).rejects.toThrow();
    expect((await other.read(CANDIDATE_SLOT))?.payload).toBe(foreign.row.payload);
  }
  expect((await g.open(now)).row.payload).toBe(row.row.payload);
  await expect(career(store,{...base,...unified,a633Career:true}).open(now)).rejects.toThrow();
  const combinedStore=new MemoryAuthority();
  const combined=await career(combinedStore,{...base,...unified,a633Career:true}).open(now);
  expect(combined.save.unifiedA633V1).toBe(1);
  await expect(career(combinedStore,{...base,...unified}).open(now)).rejects.toThrow();
});

it.each([false,true])('plays and reloads one earned merged-outfit + developed technique career (A633: %s)',async(a633Career)=>{
  const initial=(await career(new MemoryAuthority(),{...base,...unified,a633Career}).open(now)).save;
  let {delta,rpg=initial.rpg!}=initial;
  // One deterministic progressed fixture, produced by the real Quick settlement,
  // RPG credit and actual earned-PP case reducers; no granted gear, XP or funds.
  // The downstream setup, claims and reload are through CandidateCareer itself.
  let beforeLastPurchase=delta;
  const earnedOutfit=()=>describeAlphaRarityOutfits(delta.archive)
    .find(x=>x.collected&&x.pieces.some(p=>masteryCopies(delta.archive!.cases).has(p.id)));
  for(let i=0;i<90&&!earnedOutfit();i++){
    const next=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(delta,canPlayChampion(delta),'balanced'),'balanced'),'balanced');
    expect(next.matchSeq).toBe(delta.matchSeq+1);
    rpg=creditSet(rpg,{id:'quick:'+next.matchSeq,won:next.wins>delta.wins});
    delta=next;
    if(archivePurchaseAllowed(delta,1,{kind:'sport'},delta.archive!.revision)){
      beforeLastPurchase=delta;
      delta=buyArchiveCase(delta,1,{kind:'sport'},delta.archive!.revision);
    }
  }
  const outfit=earnedOutfit()!;
  expect(outfit).toBeDefined();
  const beforeCases=delta.archive!.cases;
  expect(beforeCases.every(c=>c.masteryChest && c.draws.length===1 && c.cashCents===25*c.tier)).toBe(true);
  expect(beforeCases.some(c=>c.kind==='sport'&&c.draws.some(x=>x.duplicate))).toBe(true);
  const upgraded=outfit.pieces.find(p=>masteryCopies(beforeCases).has(p.id))!;
  expect(masteryLevel(masteryCopies(beforeCases).get(upgraded.id)!)).toBeGreaterThan(1);

  const store=new MemoryAuthority(), g=career(store,{...base,...unified,a633Career});
  expect(beforeLastPurchase.matchSeq).toBe(delta.matchSeq);
  expect(masteryLevel(masteryCopies(beforeLastPurchase.archive!.cases).get(upgraded.id)??0)).toBe(1);
  await store.adopt(CANDIDATE_SLOT,encodeCandidate(ext.reconcile({...initial,delta:beforeLastPurchase,rpg,result:{source:'canonical'}})));
  const write=async(action:CandidateAction)=>expect(await g.write(await g.open(),action)).toBe('applied');
  const quote=pastSeriesCaseQuote((await g.open()).save.delta,1)!;
  expect(quote).toBeDefined();
  await write({type:'develop',change:s=>applyPastSeriesCase(s,quote)});
  const bought=(await g.open()).save.delta;
  expect(readPastSeriesReceipt(bought,quote)).toEqual(beforeCases.at(-1));
  expect(readPastSeriesReceipt(bought,quote)?.draws).toEqual([{id:upgraded.id,duplicate:true}]);
  expect(masteryLevel(masteryCopies(bought.archive!.cases).get(upgraded.id)!)).toBe(2);
  expect(await g.write(await g.open(),{type:'develop',change:s=>applyPastSeriesCase(s,quote)})).toBe('rejected');
  await write({type:'develop',change:s=>equipArchiveModel(s,'2:racket:common',s.archive!.revision)});
  await write({type:'develop',change:s=>equipArchiveModel(s,'1:overgrip:common',s.archive!.revision)});
  const ready=await g.open(), initialKit=ready.save.delta.archive!.equipped;
  expect(initialKit).toMatchObject({racket:'2:racket:common',overgrip:'1:overgrip:common'});
  const fit=createKitFitting(ready.save.delta,Object.fromEntries(outfit.pieces.map(p=>[p.slot,p.id])),'ordinary-collection')!;
  await write({type:'develop',change:s=>applyKitFitting(s,fit)});
  await write({type:'allocate',axis:'control'});
  const developed=await g.open(), archive=developed.save.delta.archive!;
  expect(permanentRank(developed.save.rpg!,'control')).toBe(1);
  expect(archive.equipped).toMatchObject(Object.fromEntries(outfit.pieces.map(p=>[p.slot,p.id])));
  expect(archive.equipped.racket).toBe(initialKit.racket);
  expect(archive.equipped.overgrip).toBe(initialKit.overgrip);
  expect(archive.cases).toEqual(beforeCases);
  expect(archive.ppHalf).toBe(ready.save.delta.archive!.ppHalf);
  const ordinary=async(active:boolean)=>{
    const current=(await g.open()).save.delta;
    const rival=deltaFrontier(current).ordinaryRivals[0]!.name;
    await write({type:'prepare',args:[false,'balanced',undefined,false,rival],...(current.cleared===4?{postCrownLive:true as const}:{})});
    const before=await g.open(), s=before.save.delta, r=before.save.rpg!;
    const setup=preparedLiveSetup(s,r)!;
    expect(setup).toMatchObject({unifiedAlphaV1:1,staminaCareerV1:1,techniqueLoadoutV1:{active:active?[{id:'soft_angle',tier:1}]:[]}});
    const frozenCopies=masteryCopies(s.archive!.cases);
    expect(setup.unifiedKitV1).toEqual(ARCHIVE_SLOTS.flatMap(slot=>{
      const id=archive.equipped[slot];
      return id?[{id,level:masteryLevel(frozenCopies.get(id)??0)}]:[];
    }));
    expect(setup.unifiedKitV1).toContainEqual({id:upgraded.id,level:2});
    const plain=preparedLiveSetup({...s,archive:{...s.archive!,equipmentMastery:undefined}},r)!;
    const merge=masteryLoadoutBonus(s.archive!,s.draft!.archiveLoadout,id=>archiveModel(id).bonus);
    const style=outfitStyleLiveBonus(s.archive,s.draft!.archiveLoadout);
    expect(setup.athletes.slice(1)).toEqual(plain.athletes.slice(1));
    for(const axis of ['power','agility','control'] as const)
      expect(setup.athletes[0]!.effective[axis]-plain.athletes[0]!.effective[axis])
        .toBeCloseTo(merge[axis]/100+(axis==='power'?0:style[axis]),8);
    const title=preparedLiveSetup({...s,draft:{...s.draft!,champion:true}},r);
    expect(title?.techniqueLoadoutV1).toBeUndefined();
    expect(title ?? {}).not.toHaveProperty('unifiedAlphaV1');
    const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
    while(!rec.finished){
      const point=rec.newPoint();
      while(!point.result&&rec.withinBudget(point))point.step(null);
      rec.complete(point);
    }
    const record=rec.build();
    expect(record.kernelVersion).toBe(a633Career?'live-kernel-d23-unified-a633-1':'live-kernel-d23-unified-alpha-1');
    expect(verifyLiveRecord({...record,kernelVersion:a633Career?'live-kernel-d23-unified-alpha-1':'live-kernel-d23-unified-a633-1'}).ok).toBe(false);
    expect(setup.a633CareerV1).toBe(a633Career?1:undefined);
    expect(verifyLiveRecord(record)).toMatchObject({ok:true});
    expect(verifyLiveRecord({...record,kernelVersion:'live-kernel-d23-rpg-stamina-techniques-1'}).ok).toBe(false);
    await write({type:'checkpoint',checkpoint:rec.checkpoint(),finished:record});
    expect(await g.settle(record,before.save.reservation!)).toMatchObject({status:'applied'});
    expect(await g.settle(record,before.save.reservation!)).toMatchObject({status:'duplicate'});
    const reload=await career(store,{...base,...unified,a633Career}).open();
    expect(reload.save.result?.source).toBe('live');
    expect(reload.save.rpg!.earnedSets.filter(id=>id===record.matchId)).toHaveLength(1);
    expect(reload.save.delta.matchSeq).toBe(current.matchSeq+1);
    expect(reload.save.delta.archive!.equipped).toEqual(archive.equipped);
    return reload;
  };
  await ordinary(false);
  const points=availableSp((await g.open()).save.rpg!);
  await write({type:'learn-technique-v1',id:'soft_angle'});
  await write({type:'toggle-technique-v1',id:'soft_angle'});
  expect(availableSp((await g.open()).save.rpg!)).toBe(points-1);
  await ordinary(true);
},20000);
