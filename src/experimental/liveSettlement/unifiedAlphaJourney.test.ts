import { expect,it } from 'vitest';
import { creditSet,availableSp,permanentRank,allocate,learnTechniqueV1,toggleTechniqueV1,techniqueEquippedV1,type Axis } from '../../lib/legacies/progression';
import { ARCHIVE_SLOTS,archiveModel,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel } from '../bplus/archive';
import { describeAlphaRarityOutfits } from '../bplus/alphaOutfits';
import { masteryCopies,masteryLevel,masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion,deltaFrontier,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch } from '../w19/deltaEngine';
import { applyPastSeriesCase,pastSeriesCaseQuote,readPastSeriesReceipt } from '../waveX2/pastSeriesCase';
import { compareSportingKitContacts,sportingKitWarmup } from '../waveX2/kitWarmup';
import { applyKitFitting,createKitFitting } from '../waveX2/kitFitting';
import { MemoryAuthority } from './authority';
import { CandidateCareer,type CandidateAction } from './candidateCareer';
import { CANDIDATE_SLOT,encodeCandidate } from './candidateSave';
import { outfitStyleLiveBonus,preparedLiveSetup } from './deltaAdapter';
import { sportingWarmup,sportingWarmupPoint,sportingWarmupSummary,sportingTechniqueDrills,ordinaryTechniqueContext,sportingWarmupRally,MAX_PRACTICE_RALLY_ORDINAL } from '../livePractice/sportingWarmup';
import { TECHNIQUE_ADMITTED_IDS_V1,TECHNIQUE_REQUIREMENTS_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { partnerWarmupServe } from '../livePractice/partnerWarmup';
import { replayPoint, PracticePoint, RACKET_D23_STAMINA_TECHNIQUES } from '../livePractice/simulation';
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
  const startRival=deltaFrontier(combined.save.delta).ordinaryRivals[0]!.name;
  const target={rivalName:startRival,ordinaryName:startRival,champion:false,live:true};
  const pristine=sportingWarmup(combined.save.delta,combined.save.rpg!,target,'balanced','left')!;
  expect(pristine.setup).toMatchObject({a633CareerV1:1,unifiedAlphaV1:1,techniqueLoadoutV1:{active:[]}});
  const point=sportingWarmupPoint(pristine);
  while(!point.result && point.tick<2400)point.step(null);
  expect(point.result).toBeDefined();
  expect(replayPoint(point.replayData()).events).toEqual(point.events);
  expect(sportingTechniqueDrills(pristine)).toEqual([]);
  // The four existing authored feeds, not rerolled serves, preserve the exact
  // earned build. A non-serve can never be admitted to a career recorder.
  const glass=sportingWarmupPoint(pristine,'glass'), high=sportingWarmupPoint(pristine,'coverage'), chase=sportingWarmupPoint(pristine,'chase'), volley=sportingWarmupPoint(pristine,'volley');
  const cover=sportingWarmupPoint({...pristine,sportingWarmupRole:'cover'});
  expect(cover.serve).toEqual(partnerWarmupServe('cover',pristine.setup.courtSideV1));
  expect(point.serve).toEqual(partnerWarmupServe('return',pristine.setup.courtSideV1));
  expect(cover.serve?.deuce).not.toBe(point.serve?.deuce);
  expect(cover.builds).toEqual(point.builds);
  expect([glass.scenario,high.scenario,chase.scenario,volley.scenario]).toEqual(['glass','prep_attack','reach','prep_volley']);
  for(const fed of [glass,high,chase,volley]){
    expect(fed.builds).toEqual(point.builds);
    expect(fed.racketVersion).toBe(point.racketVersion);
    expect(fed.opponentPolicyV1).toEqual(point.opponentPolicyV1);
    expect(fed.serve).toBeUndefined();
    while(!fed.result&&fed.tick<2400)fed.step(null);
    expect(fed.result).toBeDefined();
    expect(replayPoint(fed.replayData()).events).toEqual(fed.events);
    expect(()=>new LiveMatchRecorder(pristine.setup,CONVERGENCE_SCALE).complete(fed)).toThrow('point was not created');
  }
  // Existing overhead feed yields an observable legal Alex shot at this exact fresh build.
  const first=high.events.findIndex(e=>e.kind==='stroke'&&e.actor==='alex');
  expect(first).toBeGreaterThanOrEqual(0);
  expect(high.events.slice(first+1).some(e=>e.kind==='surface'&&e.team==='far'&&e.surface==='floor'||e.kind==='stroke'&&(e.actor==='mia'||e.actor==='leo'))).toBe(true);
  expect(()=>new PracticePoint('glass',16,pristine.setup.styles,pristine.builds,'near',undefined,
    RACKET_D23_STAMINA_TECHNIQUES,undefined,point.opponentPolicyV1,point.unifiedStaminaV1)).toThrow();
  expect(()=>new PracticePoint('coverage',16,pristine.setup.styles,pristine.builds,'near',undefined,
    point.racketVersion,undefined,point.opponentPolicyV1,point.unifiedStaminaV1)).toThrow();
  expect((await combinedStore.read(CANDIDATE_SLOT))!.payload).toBe(combined.row.payload);
  expect(sportingWarmup(combined.save.delta,combined.save.rpg!,{...target,champion:true},'balanced')).toBeUndefined();
  expect(sportingWarmup(combined.save.delta,combined.save.rpg!,{...target,ordinaryName:'fake'},'balanced')).toBeUndefined();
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
  if(a633Career){
    // This very fixture earned both actual rackets; their rarity is the same,
    // tiers differ. No granted catalog item, new draw or seed search.
    expect(archive.owned).toEqual(expect.arrayContaining(['1:racket:common','2:racket:common']));
    const targetRival=deltaFrontier(developed.save.delta).ordinaryRivals[0]!.name;
    const target={rivalName:targetRival,ordinaryName:targetRival,champion:false,
      live:developed.save.delta.cleared!==4,...(developed.save.delta.cleared===4?{postCrownOrdinaryLive:true as const}:{})};
    const review=createKitFitting(developed.save.delta,{racket:'1:racket:common'},'ordinary-collection')!;
    const pair=sportingKitWarmup(developed.save.delta,developed.save.rpg!,target,'balanced',undefined,review)!;
    expect(pair.worn.setup.unifiedKitV1?.find(x=>x.id==='2:racket:common')).toBeDefined();
    expect(pair.proposed.setup.unifiedKitV1?.find(x=>x.id==='1:racket:common')).toBeDefined();
    expect(pair.worn.setup.athletes.slice(1)).toEqual(pair.proposed.setup.athletes.slice(1));
    expect(pair.worn.setup.techniqueLoadoutV1).toEqual(pair.proposed.setup.techniqueLoadoutV1);
    const observed=compareSportingKitContacts(pair);
    expect(observed.worn).toBeDefined();expect(observed.proposed).toBeDefined();
    expect(observed.worn!.speed).not.toBeCloseTo(observed.proposed!.speed,2);
    expect((await g.open()).row.payload).toBe(developed.row.payload);
    expect(sportingKitWarmup(developed.save.delta,developed.save.rpg!,target,'balanced',undefined,
      {...review,changes:{racket:'4:racket:legendary'}})).toBeUndefined();
    // Explicit existing atomic fit is the only path to actual use.
    await write({type:'develop',change:s=>applyKitFitting(s,review)});
    const applied=await g.open();
    const actual=sportingWarmup(applied.save.delta,applied.save.rpg!,target,'balanced')!;
    expect(actual.setup.athletes).toEqual(pair.proposed.setup.athletes);
    expect(actual.setup.unifiedKitV1).toEqual(pair.proposed.setup.unifiedKitV1);
    expect(applied.save.delta.matchSeq).toBe(developed.save.delta.matchSeq);
    expect(applied.save.delta.archive!.cases).toEqual(archive.cases);
    expect(applied.save.delta.archive!.ppHalf).toBe(archive.ppHalf);
    const restore=createKitFitting(applied.save.delta,{racket:'2:racket:common'},'ordinary-collection')!;
    await write({type:'develop',change:s=>applyKitFitting(s,restore)});
  }
  const ordinary=async(active:boolean)=>{
    const original=await g.open();
    const current=original.save.delta;
    const rival=deltaFrontier(current).ordinaryRivals[0]!.name;
    const warmup=sportingWarmup(current,original.save.rpg!,{rivalName:rival,ordinaryName:rival,champion:false,
      live:current.cleared!==4,...(current.cleared===4?{postCrownOrdinaryLive:true as const}:{})},'balanced',undefined,a633Career?'a633':'ordinary');
    if(a633Career){
      expect(warmup!.setup).toMatchObject({a633CareerV1:1,unifiedAlphaV1:1,techniqueLoadoutV1:{active:active?[{id:'soft_angle',tier:1}]:[]}});
      const drills=sportingTechniqueDrills(warmup!);
      expect(drills.map(({id,feed})=>({id,feed}))).toEqual(active?[{id:'soft_angle',feed:'volley'}]:[]);
      if(active){
        const trial=sportingWarmupPoint(drills[0]!.loaded,drills[0]!.feed);
        expect(trial.scenario).toBe('prep_volley');
        expect(trial.builds).toEqual(warmup!.builds);
        while(!trial.result&&trial.tick<2400)trial.step(null);
        expect(trial.result).toBeDefined();
        expect(trial.events.some(e=>e.kind==='stroke'&&e.actor==='alex')).toBe(true);
        expect(replayPoint(trial.replayData()).events).toEqual(trial.events);
        expect(sportingWarmupSummary(trial.events).techniques.every(id=>id==='soft_angle')).toBe(true);
        expect((await g.open()).row.payload).toBe(original.row.payload);
      }
      const point=sportingWarmupPoint(warmup!);
      while(!point.result && point.tick<2400) {
        const held=point.tick>145&&point.tick<440;
        point.step(null,held?{x:.45,y:-.7}:null,{held});
      }
      expect(point.result).toBeDefined();
      expect(replayPoint(point.replayData()).events).toEqual(point.events);
      const summary=sportingWarmupSummary(point.events);
      expect(summary.contacts).toBe(point.events.filter(e=>e.kind==='stroke'&&e.actor==='alex').length);
      expect(summary.techniques.every(id=>warmup!.setup.techniqueLoadoutV1!.active.some(t=>t.id===id))).toBe(true);
      expect(sportingWarmupSummary(replayPoint(point.replayData()).events)).toEqual(summary);
      expect((await g.open()).row.payload).toBe(original.row.payload);
    }
    if(!a633Career) {
      expect(warmup!.setup).toMatchObject({unifiedAlphaV1:1,staminaCareerV1:1,techniqueLoadoutV1:{active:active?[{id:'soft_angle',tier:1}]:[]}});
      expect(warmup!.setup).not.toHaveProperty('a633CareerV1');
      const drills=sportingTechniqueDrills(warmup!);
      expect(drills.map(({id,feed})=>({id,feed}))).toEqual(active?[{id:'soft_angle',feed:'reach'}]:[]);
      if(active){
        const focused=drills[0]!.loaded;
        const point=sportingWarmupPoint(focused);
        const cover=sportingWarmupPoint({...focused,sportingWarmupRole:'cover'});
        expect(point.racketVersion).toBe(RACKET_D23_STAMINA_TECHNIQUES);
        expect(point.scenario).toBe('serve');
        expect(point.serve?.deuce).not.toBe(cover.serve?.deuce);
        expect(point.builds).toEqual(warmup!.builds);
        expect(cover.builds).toEqual(point.builds);
        expect(()=>sportingWarmupPoint(focused,'volley')).toThrow('requires a legal served point');
        // Same legitimately progressed signed career and earned point budget.
        // Branch the disposable build through real allocate/learn/equip rules,
        // never change the saved setup or fish for a different seed.
        const contexts=new Set<string>(),observed:ReturnType<typeof sportingWarmupSummary>[]=[];
        for(const id of TECHNIQUE_ADMITTED_IDS_V1) {
          let candidate=original.save.rpg!;
          if(id!=='soft_angle') candidate=toggleTechniqueV1(candidate,'soft_angle');
          for(const [axis,min] of Object.entries(TECHNIQUE_REQUIREMENTS_V1[id]) as [Axis,number][])
            while(permanentRank(candidate,axis)<min && availableSp(candidate)>0)candidate=allocate(candidate,axis);
          if(!techniqueEquippedV1(candidate,id))candidate=toggleTechniqueV1(learnTechniqueV1(candidate,id),id);
          expect(techniqueEquippedV1(candidate,id)).toBe(true);
          const target={rivalName:rival,ordinaryName:rival,champion:false,live:current.cleared!==4,
            ...(current.cleared===4?{postCrownOrdinaryLive:true as const}:{})};
          const own=sportingWarmup(current,candidate,target,'balanced','left','ordinary')!;
          const drill=sportingTechniqueDrills(own).find(d=>d.id===id)!;
          const context=ordinaryTechniqueContext(drill.loaded)!;
          const trial=sportingWarmupPoint(drill.loaded,drill.feed);
          expect(trial.serve).toEqual(partnerWarmupServe(context.role,'left',context));
          expect(trial.racketVersion).toBe(RACKET_D23_STAMINA_TECHNIQUES);
          expect(trial.scenario).toBe('serve');
          expect(trial.builds).toEqual(own.builds);
          expect(trial.opponentPolicyV1).toEqual(point.opponentPolicyV1);
          contexts.add(JSON.stringify(trial.serve));
          while(!trial.result&&trial.tick<2400)trial.step(null);
          expect(trial.result).toBeDefined();
          expect(trial.events.find(e=>e.kind==='serve')).toMatchObject({actor:context.server,attempt:context.attempt});
          expect(replayPoint(trial.replayData()).events).toEqual(trial.events);
          const read=sportingWarmupSummary(trial.events);
          expect(read.techniques.every(used=>used===id)).toBe(true);
          observed.push(read);

          expect(()=>new LiveMatchRecorder(own.setup,CONVERGENCE_SCALE).complete(trial)).toThrow('point was not created');
        }
        expect(contexts.size).toBe(TECHNIQUE_ADMITTED_IDS_V1.length);
        expect(observed.map(r=>r.firstReturner)).toEqual(['alex','alex','mateo','mateo','alex']);
        expect(observed.filter(r=>r.contacts>0)).toHaveLength(4);
        expect(observed.some(r=>r.techniques.length===0)).toBe(true);
        expect((await g.open()).row.payload).toBe(original.row.payload);
        while(!point.result && point.tick<2400)point.step(null);
        expect(point.result).toBeDefined();
        expect(point.events.some(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0)).toBe(true);
        expect(replayPoint(point.replayData()).events).toEqual(point.events);
        const summary=sportingWarmupSummary(point.events);
        expect(summary.contacts).toBeGreaterThan(0);
        expect(summary.techniques.every(id=>id==='soft_angle')).toBe(true);
        expect(()=>new LiveMatchRecorder(warmup!.setup,CONVERGENCE_SCALE).complete(point)).toThrow('point was not created');
        // Same frozen career, exact repeat then next designed serve variation.
        // No random search; the next ordinal always rotates opponent and advances seed.
        const repeat=sportingWarmupPoint(focused,'reach',0);
        const next=sportingWarmupPoint(focused,'reach',1);
        const nextAgain=sportingWarmupPoint(focused,'reach',1);
        expect(repeat.serve).toEqual(point.serve);
        expect(next.serve).toEqual({...point.serve,server:'leo'});
        expect(next.builds).toEqual(point.builds);
        expect(next.opponentPolicyV1).toEqual(point.opponentPolicyV1);
        for(const rally of [repeat,next,nextAgain]){
          while(!rally.result&&rally.tick<2400)rally.step(null);
          expect(rally.result).toBeDefined();
          expect(replayPoint(rally.replayData()).events).toEqual(rally.events);
          expect(()=>new LiveMatchRecorder(warmup!.setup,CONVERGENCE_SCALE).complete(rally)).toThrow('point was not created');
        }
        expect(repeat.replayData()).toEqual(point.replayData());
        expect(nextAgain.replayData()).toEqual(next.replayData());
        expect(next.replayData().seed).toBe(23);
        expect(next.events).not.toEqual(point.events);
        expect(next.events.find(e=>e.kind==='serve')).toMatchObject({actor:'leo',attempt:1});
        expect(next.events.some(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0)).toBe(true);
        expect(sportingWarmupRally(warmup!,'reach',2).serve).toMatchObject({server:'mia',attempt:2});
        expect(()=>sportingWarmupRally(focused,'reach',MAX_PRACTICE_RALLY_ORDINAL+1)).toThrow();
        expect((await g.open()).row.payload).toBe(original.row.payload);
      }
      expect((await g.open()).row.payload).toBe(original.row.payload);
    }
    await write({type:'prepare',args:[false,'balanced',undefined,false,rival],...(current.cleared===4?{postCrownLive:true as const}:{})});
    const before=await g.open(), s=before.save.delta, r=before.save.rpg!;
    const setup=preparedLiveSetup(s,r)!;
    expect(setup).toMatchObject({unifiedAlphaV1:1,staminaCareerV1:1,techniqueLoadoutV1:{active:active?[{id:'soft_angle',tier:1}]:[]}});
    const frozenCopies=masteryCopies(s.archive!.cases);
    if(warmup) {
      expect(warmup!.setup.athletes).toEqual(setup.athletes);
      expect(warmup!.setup.unifiedKitV1).toEqual(setup.unifiedKitV1);
      expect(warmup!.setup.techniqueLoadoutV1).toEqual(setup.techniqueLoadoutV1);
    }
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
