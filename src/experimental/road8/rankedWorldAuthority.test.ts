import {expect,it} from 'vitest';
import {writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,canStartRankedWorld,canCancelRankedWorld,type CandidateSnapshot} from '../liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {incExtension} from '../incrementalV02/extension';
import {cancelDeltaTour} from '../w19/deltaEngine';
import {playCareer} from '../../../scripts/economy-pilot/playable';
import {BASE_SEED} from '../../../scripts/economy-pilot/trace';
import {preparedLiveSetup,settleWithLiveOutcome} from '../liveSettlement/deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord,D23_VISION_RANKED_EVENT_KERNEL,D23_VISION_PRIME_ENDURANCE_KERNEL} from '../liveSettlement/record';
import {restoreCheckpoint} from '../liveSettlement/isolation';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {rankedEventBinding,rankedWorldView} from '../longTerm/rankedWorld';
import {rankedLegFromRecord} from '../longTerm/rankedEventMark';

const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,v:4|5=5)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:v});
const prep=(s:CandidateSnapshot)=>{const bind=rankedEventBinding(s.save.rankedWorldV1)!;return {type:'prepare-ranked-world' as const,ordinal:bind.ordinal,leg:bind.leg,plan:'balanced' as const,courtSideV1:'right' as const};};
const point=(rec:LiveMatchRecorder)=>{const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);};

it('separate marker5 starts fresh without event eligibility, historical marker4 remains immutable',async()=>{
 const a=new MemoryAuthority(),g=make(a),s=await g.open(BASE_SEED);
 expect(s.save.visionLongTermV1).toBe(5);expect(s.save.rankedWorldV1).toBeUndefined();
 expect(canStartRankedWorld(s.save)).toBe(false);
 expect(await g.write(s,{type:'ranked-world-start'})).toBe('rejected');
 await expect(make(a,4).open(BASE_SEED)).rejects.toThrow();
 expect(await make(a,4).reset(s.row.rev,BASE_SEED)).toBe('rejected');
 const b=new MemoryAuthority(),v4=await make(b,4).open(BASE_SEED);
 await expect(make(b).open(BASE_SEED)).rejects.toThrow();
 expect(await make(b,4).write(v4,{type:'ranked-world-start'})).toBe('rejected');
 expect((await b.read(CANDIDATE_SLOT))!.payload).toBe(v4.row.payload);
});

it('two genuine signed player legs only; resume, duplicate settlement and abandonment are honest and isolated',async()=>{
 // Existing deterministic chest-only career harness earns Crown; no fabricated item, rank or player/device acceptance.
 let raw='';
 await playCareer(BASE_SEED,'returning','rpg3',120,'mixed',(save,n)=>{
  if(n===120){
   const delta=save.delta.tour?.active?cancelDeltaTour(save.delta):save.delta;
   raw=encodeCandidate({...save,delta,clubRevisitV1:1,premiumJourneyV1:3,unifiedA633V1:2,premiumControlJourneyV1:1,visionLongTermV1:5});
  }
 },[120],.15);
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,raw);const g=make(a),start=await g.open(BASE_SEED);
 expect(canStartRankedWorld(start.save)).toBe(true);
 if(process.env.PADEL_RANKED_NATIVE_START)writeFileSync(process.env.PADEL_RANKED_NATIVE_START,JSON.stringify({row:start.row,claims:[]},null,2));
 expect(await g.write(start,{type:'ranked-world-start'})).toBe('applied');
 const event1=await g.open();expect(canCancelRankedWorld(event1.save)).toBe(true);
 expect(await g.write(event1,{type:'ranked-world-cancel',ordinal:1})).toBe('applied');
 const withdrawn=await g.open();
 expect(withdrawn.save.rankedWorldV1!.cancelled).toHaveLength(1);
 expect(withdrawn.save.rankedWorldV1!.completed).toHaveLength(0);
 expect(withdrawn.save.delta.matchSeq).toBe(start.save.delta.matchSeq);
 expect(await g.write(withdrawn,{type:'ranked-world-start'})).toBe('applied');
 const e2=await g.open();expect(rankedEventBinding(e2.save.rankedWorldV1)).toMatchObject({ordinal:2,leg:0,rivalName:'Bruno & Alba'});
 expect(await g.write(e2,{...prep(e2),ordinal:1})).toBe('rejected');
 expect(await g.write(e2,{type:'prepare',args:[false,'balanced',undefined,false,'Santi & Clara'],postCrownLive:true})).toBe('rejected');
 expect(await g.write(e2,{type:'prepare',args:[false,'balanced',undefined,false,'Bruno & Alba']})).toBe('rejected');
 // The bank can be taken between the sets of an event; the rest of the career still waits, and the event settles as before.
 expect(await g.write(e2,{type:'advance',now:e2.save.delta.clockMs+3_600_000})).toBe('applied');
 const rested=await g.open(),cash=rested.save.delta.athlete.economy.cashCents;
 expect(await g.write(rested,{type:'ext',op:{op:'collect'}})).toBe('applied');
 const paid=await g.open();expect(paid.save.delta.athlete.economy.cashCents).toBeGreaterThan(cash);
 expect(await g.write(paid,{type:'ext',op:{op:'move'}})).toBe('rejected');
 expect(await g.write(paid,prep(paid))).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
 expect(setup.rankedEventV1).toEqual({ordinal:2,leg:0,rivalId:rankedEventBinding(e2.save.rankedWorldV1)!.rivalId});
 expect(await g.write(reserved,{type:'canonical'})).toBe('rejected');
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);point(rec);
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint()})).toBe('applied');
 const resumed=await make(a).open(),restored=restoreCheckpoint(resumed.save.interrupted!.checkpoint,preparedLiveSetup(resumed.save.delta,resumed.save.rpg!)!,CONVERGENCE_SCALE)!;
 expect(restored.checkpoint()).toEqual(rec.checkpoint());
 if(process.env.PADEL_RANKED_NATIVE_RESUME)writeFileSync(process.env.PADEL_RANKED_NATIVE_RESUME,JSON.stringify({row:resumed.row,claims:[]},null,2));
 const interruptedCopy=new MemoryAuthority();await interruptedCopy.adopt(CANDIDATE_SLOT,resumed.row.payload);
 const ig=make(interruptedCopy),is=await ig.open();
 expect(canCancelRankedWorld(is.save)).toBe(true);
 expect(await ig.write(is,{type:'discard'})).toBe('applied');
 const withdrawnDraft=await ig.open();
 expect(withdrawnDraft.save.rankedWorldV1!.active).toBeUndefined();
 expect(withdrawnDraft.save.rankedWorldV1!.cancelled.at(-1)?.legs).toEqual([]);
 expect(withdrawnDraft.save.delta.draft).toBeNull();
 expect(withdrawnDraft.save.delta.athlete.economy).toEqual(resumed.save.delta.athlete.economy);

 while(!restored.finished)point(restored);
 const signed=restored.build();expect(signed.kernelVersion).toBe(D23_VISION_RANKED_EVENT_KERNEL);
 expect(verifyLiveRecord(signed).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_VISION_PRIME_ENDURANCE_KERNEL}).ok).toBe(false);
 expect(await g.write(resumed,{type:'checkpoint',checkpoint:restored.checkpoint(),finished:signed})).toBe('applied');
 const done=await g.open();expect(canCancelRankedWorld(done.save)).toBe(false);
 expect(await g.write(done,{type:'ranked-world-cancel',ordinal:2})).toBe('rejected');
 expect(await g.write(done,{type:'discard'})).toBe('rejected');
 const claims=await Promise.all([g.settle(signed,done.save.reservation!),g.settle(signed,done.save.reservation!)]);
 expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
 const first=await make(a).open(),world=first.save.rankedWorldV1!;
 const ordinaryReward=settleWithLiveOutcome(done.save.delta,signed,signed.outcome,done.save.rpg)!;
 expect(first.save.delta.athlete.economy.cashCents).toBe(ordinaryReward.athlete.economy.cashCents);
 expect(first.save.delta.xp).toBe(ordinaryReward.xp);
 expect(first.save.delta.archive?.cases).toEqual(ordinaryReward.archive?.cases);

 expect(world.active?.legs).toEqual([rankedLegFromRecord(signed,signed.outcome)]);
 expect(world.completed).toHaveLength(0);
 expect(rankedEventBinding(world)).toMatchObject({ordinal:2,leg:1,rivalName:'Santi & Clara'});
 // Fork only this immutable checkpoint to test honest abandonment after one real leg (no extra earnings/result).
 const cancelled=new MemoryAuthority();await cancelled.adopt(CANDIDATE_SLOT,first.row.payload);
 const cg=make(cancelled),cs=await cg.open();
 expect(await cg.write(cs,{type:'ranked-world-cancel',ordinal:2})).toBe('applied');
 const abandoned=await cg.open();
 expect(abandoned.save.rankedWorldV1!.completed).toHaveLength(0);
 expect(abandoned.save.rankedWorldV1!.cancelled.at(-1)?.legs).toEqual(world.active?.legs);
 expect(abandoned.save.delta.athlete.economy).toEqual(first.save.delta.athlete.economy);
 expect(abandoned.save.delta.matchSeq).toBe(first.save.delta.matchSeq);
 expect(await g.write(first,{...prep(first),leg:0})).toBe('rejected');
 expect(await g.write(first,prep(first))).toBe('applied');
 const next=await g.open(),nextSetup=preparedLiveSetup(next.save.delta,next.save.rpg!)!;
 const rec2=new LiveMatchRecorder(nextSetup,CONVERGENCE_SCALE);while(!rec2.finished)point(rec2);
 const signed2=rec2.build();expect(signed2.setup.rivalName).toBe('Santi & Clara');
 expect(signed2.setup.rankedEventV1?.leg).toBe(1);expect(verifyLiveRecord(signed2).ok).toBe(true);
 expect(await g.write(next,{type:'checkpoint',checkpoint:rec2.checkpoint(),finished:signed2})).toBe('applied');
 expect((await g.settle(signed2,next.save.reservation!)).status).toBe('applied');
 const complete=await make(a).open(),ledger=complete.save.rankedWorldV1!;
 expect(ledger.active).toBeUndefined();expect(ledger.completed).toHaveLength(1);
 expect(ledger.completed[0]!.legs).toEqual([rankedLegFromRecord(signed,signed.outcome),rankedLegFromRecord(signed2,signed2.outcome)]);
 expect(complete.save.delta.matchSeq).toBe(start.save.delta.matchSeq+2);
 expect(complete.save.delta.titles).toBe(start.save.delta.titles);
 expect(complete.save.rpg!.earnedSets.slice(-2)).toEqual([signed.matchId,signed2.matchId]);
 const view=rankedWorldView(ledger,complete.save.identity);expect(view).toBeDefined();
 // Latest signed match and raw ledger must agree on the actual score, even if someone reconstructs a checksum.
 const altered={...ledger,completed:[{...ledger.completed[0]!,legs:[ledger.completed[0]!.legs[0],{...ledger.completed[0]!.legs[1],setupDigest:'abcdef12345678'}] as const}]};
 const tampered=new MemoryAuthority();await tampered.adopt(CANDIDATE_SLOT,encodeCandidate({...complete.save,rankedWorldV1:altered}));
 await expect(make(tampered).open()).rejects.toThrow();
 await expect(make(a,4).open()).rejects.toThrow();
 if(process.env.PADEL_RANKED_NATIVE_COMPLETE)writeFileSync(process.env.PADEL_RANKED_NATIVE_COMPLETE,JSON.stringify({row:complete.row,claims:[await a.claim(signed.slot),await a.claim(signed2.slot)]},null,2));
},300_000);
