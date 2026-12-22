import {expect,it} from 'vitest';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedCup,canCancelRankedCup,type CandidateSnapshot} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_VISION_RANKED_CUP_KERNEL,D23_VISION_RANKED_EVENT_KERNEL} from '../liveSettlement/record';
import {restoreCheckpoint} from '../liveSettlement/isolation';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedCupAccess,rankedCupBinding,rankedCupView} from '../longTerm/rankedCup';
import {rankedCupLegFromRecord,rankedCupMatchesBinding,validRankedCupShape} from '../longTerm/rankedCupMark';

const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,v:5|6=6)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:v});
const prep=(s:CandidateSnapshot)=>{const bind=rankedCupBinding(s.save.rankedCupV1)!;return {type:'prepare-ranked-cup' as const,ordinal:bind.ordinal,leg:bind.leg,plan:'balanced' as const,courtSideV1:'right' as const};};
const point=(rec:LiveMatchRecorder)=>{const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);};

it('fresh marker6 and old marker5 are mutually isolated, cup never available before actual qualification',async()=>{
 const a=new MemoryAuthority(),g=make(a),s=await g.open(1796800400000);
 expect(s.save.visionLongTermV1).toBe(6);expect(s.save.rankedCupV1).toBeUndefined();
 expect(canStartRankedCup(s.save)).toBe(false);
 expect(await g.write(s,{type:'ranked-cup-start'})).toBe('rejected');
 await expect(make(a,5).open()).rejects.toThrow();
 const b=new MemoryAuthority(),old=await make(b,5).open();
 await expect(make(b,6).open()).rejects.toThrow();
 expect(await make(b,5).write(old,{type:'ranked-cup-start'})).toBe('rejected');
 expect((await b.read(CANDIDATE_SLOT))!.payload).toBe(old.row.payload);
});

it.skipIf(!process.env.PADEL_RANKED_CUP_CARRIER)('existing signed mini-complete QA carrier: player semifinal and actual final only if won',async()=>{
 // Read-only exact mini carrier; top profile marker changes ONLY in the disposable projected fixture.
 // The signed mini record, earned sets, outcome history and actual qualifying win remain byte-identical.
 const carrier=JSON.parse(readFileSync(process.env.PADEL_RANKED_CUP_CARRIER!,'utf8'));
 const control=new MemoryAuthority();await control.adopt(CANDIDATE_SLOT,carrier.row.payload);
 const prior=await make(control,5).open();
 expect(prior.save.rankedWorldV1?.completed.at(-1)?.legs.some(l=>l.won)).toBe(true);
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,encodeCandidate({...prior.save,visionLongTermV1:6}));
 const g=make(a),initial=await g.open();
 expect(initial.save.result).toEqual(prior.save.result);
 expect(initial.save.rankedWorldV1).toEqual(prior.save.rankedWorldV1);
 expect(canStartRankedCup(initial.save)).toBe(true);
 // Controlled veteran final setup: prove the already-earned club revisit can carry the cup mark.
 // The actual NPC semifinal below decides the real opponent; this disposable branch grants no match or title.
 const access=rankedCupAccess(initial.save.delta,initial.save.rankedWorldV1);
 expect(access.ready).toBe(true);
 if(!access.ready)throw new Error('Actual earned veteran unavailable');
 const veteran=access.roster[2],vAuth=new MemoryAuthority();
 await vAuth.adopt(CANDIDATE_SLOT,initial.row.payload);
 const vg=make(vAuth),vs=await vg.open();
 expect(await vg.write(vs,{type:'prepare',args:[false,'balanced',undefined,false,veteran.name],postCrownLive:true,revisitClub:veteran.club})).toBe('applied');
 const vr=await vg.open(),mark={format:'cup-v1' as const,ordinal:1,leg:1 as const,rivalId:veteran.id};
 const marked=preparedLiveSetup({...vr.save.delta,draft:{...vr.save.delta.draft!,rankedCupEventV1:mark}},vr.save.rpg!)!;
 expect(marked.clubRevisitV1?.club).toBe(veteran.club);
 expect(validRankedCupShape(marked)).toBe(true);
 expect(rankedCupMatchesBinding(mark,{ordinal:1,leg:1,rivalId:veteran.id,rivalName:veteran.name,expectedSeq:marked.seq,revisitClub:veteran.club},marked)).toBe(true);
 expect(()=>new LiveMatchRecorder(marked,CONVERGENCE_SCALE)).not.toThrow();

 if(process.env.PADEL_RANKED_CUP_START)writeFileSync(process.env.PADEL_RANKED_CUP_START,JSON.stringify({row:initial.row,claims:carrier.claims??[]}));
 expect(await g.write(initial,{type:'ranked-cup-start'})).toBe('applied');
 const entered=await g.open(),binding=rankedCupBinding(entered.save.rankedCupV1)!;
 expect(binding).toMatchObject({ordinal:1,leg:0,rivalName:'Bruno & Alba'});
 expect(await g.write(entered,{type:'ranked-world-start'})).toBe('rejected');
 expect(await g.write(entered,{type:'prepare',args:[false,'balanced',undefined,false,'Santi & Clara'],postCrownLive:true})).toBe('rejected');
 expect(await g.write(entered,{...prep(entered),leg:1})).toBe('rejected');
 expect(await g.write(entered,prep(entered))).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(setup.rankedCupEventV1).toEqual({format:'cup-v1',ordinal:binding.ordinal,leg:0,rivalId:binding.rivalId});
 expect(setup.rankedEventV1).toBeUndefined();
 expect(await g.write(reserved,{type:'canonical'})).toBe('rejected');
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);point(rec);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint()})).toBe('applied');
 const resumed=await make(a).open(),restored=restoreCheckpoint(resumed.save.interrupted!.checkpoint,preparedLiveSetup(resumed.save.delta,resumed.save.rpg!)!,CONVERGENCE_SCALE)!;
 expect(restored.checkpoint()).toEqual(rec.checkpoint());
 if(process.env.PADEL_RANKED_CUP_RESUME)writeFileSync(process.env.PADEL_RANKED_CUP_RESUME,JSON.stringify({row:resumed.row,claims:carrier.claims??[]}));
 while(!restored.finished)point(restored);
 const semi=restored.build();expect(semi.kernelVersion).toBe(D23_VISION_RANKED_CUP_KERNEL);
 expect(verifyLiveRecord(semi).ok).toBe(true);
 expect(verifyLiveRecord({...semi,kernelVersion:D23_VISION_RANKED_EVENT_KERNEL}).ok).toBe(false);
 expect(await g.write(resumed,{type:'checkpoint',checkpoint:restored.checkpoint(),finished:semi})).toBe('applied');
 const done=await g.open();expect(canCancelRankedCup(done.save)).toBe(false);
 expect(await g.write(done,{type:'ranked-cup-cancel',ordinal:1})).toBe('rejected');
 expect(await g.write(done,{type:'discard'})).toBe('rejected');
 const claims=await Promise.all([g.settle(semi,done.save.reservation!),g.settle(semi,done.save.reservation!)]);
 expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
 const first=await make(a).open(),ledger=first.save.rankedCupV1!;
 const standard=settleWithLiveOutcome(done.save.delta,semi,semi.outcome,done.save.rpg)!;
 expect(first.save.delta.athlete.economy.cashCents).toBe(standard.athlete.economy.cashCents);
 expect(first.save.delta.xp).toBe(standard.xp);
 expect(first.save.delta.archive?.cases).toEqual(standard.archive?.cases);
 const firstLeg=rankedCupLegFromRecord(semi,semi.outcome)!;
 let finalState=first;let finalSlot:string|undefined;
 if(firstLeg.won){
   expect(ledger.completed).toHaveLength(0);expect(ledger.active?.legs).toEqual([firstLeg]);
   const finalBinding=rankedCupBinding(ledger)!;expect(finalBinding.leg).toBe(1);
   // Abandon a cloned checkpoint, not the actual continuing player. No promised title/rank or extra reward.
   const withdrawn=new MemoryAuthority();await withdrawn.adopt(CANDIDATE_SLOT,first.row.payload);
   const wg=make(withdrawn),ws=await wg.open();
   expect(await wg.write(ws,{type:'ranked-cup-cancel',ordinal:1})).toBe('applied');
   const aborted=await wg.open();
   expect(aborted.save.rankedCupV1!.completed).toHaveLength(0);
   expect(aborted.save.rankedCupV1!.cancelled[0]?.legs).toEqual([firstLeg]);
   expect(aborted.save.delta.athlete.economy).toEqual(first.save.delta.athlete.economy);
   expect(await g.write(first,prep(first))).toBe('applied');
   const final=await g.open(),finalSetup=preparedLiveSetup(final.save.delta,final.save.rpg!)!;
   expect(finalSetup.rivalName).toBe(finalBinding.rivalName);
   expect(finalSetup.rankedCupEventV1?.leg).toBe(1);
   if(finalBinding.revisitClub!==undefined)expect(finalSetup.clubRevisitV1?.club).toBe(finalBinding.revisitClub);
   else expect(finalSetup.clubRevisitV1).toBeUndefined();
   const fr=new LiveMatchRecorder(finalSetup,CONVERGENCE_SCALE);while(!fr.finished)point(fr);
   const signed=fr.build();finalSlot=signed.slot;expect(verifyLiveRecord(signed).ok).toBe(true);
   expect(await g.write(final,{type:'checkpoint',checkpoint:fr.checkpoint(),finished:signed})).toBe('applied');
   expect((await g.settle(signed,final.save.reservation!)).status).toBe('applied');
   finalState=await make(a).open();
   expect(finalState.save.rankedCupV1!.completed[0]?.legs).toEqual([firstLeg,rankedCupLegFromRecord(signed,signed.outcome)]);
 }else{
   expect(ledger.active).toBeUndefined();expect(ledger.completed[0]?.legs).toEqual([firstLeg]);
   expect(await g.write(first,{...prep(entered),leg:1})).toBe('rejected');
 }
 expect(finalState.save.rankedCupV1!.completed).toHaveLength(1);
 expect(finalState.save.delta.matchSeq).toBe(initial.save.delta.matchSeq+(firstLeg.won?2:1));
 expect(finalState.save.delta.titles).toBe(initial.save.delta.titles);
 expect(finalState.save.rankedWorldV1).toEqual(initial.save.rankedWorldV1);
 expect(rankedCupView(finalState.save.rankedCupV1,finalState.save.identity)).toBeDefined();
 await expect(make(a,5).open()).rejects.toThrow();
 if(process.env.PADEL_RANKED_CUP_OUTPUT)writeFileSync(process.env.PADEL_RANKED_CUP_OUTPUT,JSON.stringify({row:finalState.row,claims:[...(carrier.claims??[]),await a.claim(semi.slot),...(finalSlot?[await a.claim(finalSlot)]:[])]}));
 if(process.env.PADEL_RANKED_CUP_EVIDENCE)process.stdout.write('CUP_ACTUAL '+JSON.stringify({firstLeg,complete:finalState.save.rankedCupV1!.completed})+'\n');
},300_000);
