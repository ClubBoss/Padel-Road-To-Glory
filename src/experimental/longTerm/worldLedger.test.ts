import {expect,it} from 'vitest';
import {writeFileSync} from 'node:fs';
import type {ClaimRow} from '../liveSettlement/claims';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { CANDIDATE_SLOT, encodeCandidate, type CandidateSave } from '../liveSettlement/candidateSave';
import { incExtension } from '../incrementalV02/extension';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { reconcileWorldJournal, validWorldJournal, worldEvidence } from './worldLedger';
import { simulateWorld } from './worldAscent';

const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,longTerm=true)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:longTerm?3 as const:false});
const project=(save:CandidateSave)=>({...save,clubRevisitV1:1 as const,premiumJourneyV1:3 as const,unifiedA633V1:2 as const,premiumControlJourneyV1:1 as const,visionLongTermV1:3 as const});

it('starts a durable world only from a genuine Crown transition, credits actual ordinary Live outcomes atomically, and preserves old profiles',async()=>{
 const fresh=await make(new MemoryAuthority()).open(BASE_SEED);
 expect(fresh.save.worldJournalV1).toBeUndefined();
 let before:CandidateSave|undefined, crowned:CandidateSave|undefined;
 const afterCrown:CandidateSave[]=[];
 // Exact pre-Crown/Crown sequence from the existing reviewed fixed-seed QA path; no forced score, reward or inventory edit.
 await playCareer(BASE_SEED,'returning','rpg3',90,'mixed',(save,n)=>{
   if(n===84)before=project(save);
   if(n===85)crowned=project(save);
   if(n>85)afterCrown.push(project(save));
 },[84,85,86,87,88,89,90],.15);
 expect(before?.delta.cleared).toBe(3);expect(crowned?.delta.cleared).toBe(4);
 if(!before||!crowned)throw new Error('Expected actual QA Crown transition');
 expect(worldEvidence(crowned)?.crownSeq).toBe(85);
 const durable=reconcileWorldJournal(before,crowned);
 expect(durable.worldJournalV1).toMatchObject({identity:crowned.identity,crownSeq:85,seenSeq:85,ordinary:[],weeks:[]});
 expect(durable.delta).toBe(crowned.delta);expect(durable.rpg).toBe(crowned.rpg);
 expect(validWorldJournal(durable,true)).toBe(true);
 expect(validWorldJournal(durable,false)).toBe(false);
 expect(validWorldJournal({...durable,visionLongTermV1:1},true)).toBe(false);
 expect(validWorldJournal({...durable,visionLongTermV1:2},true)).toBe(false);
 // Existing legitimate Quick results remain genuine canonical settlements. Protected matches must not advance the week.
 let quick=durable,observedOrdinary=0,excluded=0;
 for(const next of afterCrown) {
   const last=next.delta.last!;
   const isOrdinary=!last.champion&&!last.arenaEvent&&FRONTIERS.at(-1)!.ordinaryRivals.some(r=>r.name===last.match.opponentName);
   if(isOrdinary)observedOrdinary++;else excluded++;
   const settled=reconcileWorldJournal(quick,{...next,worldJournalV1:quick.worldJournalV1});
   expect(settled.worldJournalV1!.ordinary).toHaveLength(observedOrdinary);
   expect(settled.worldJournalV1!.seenSeq).toBe(next.delta.matchSeq);
   expect(settled.delta).toBe(next.delta);
   quick=settled;
 }
 expect(observedOrdinary).toBeGreaterThan(0);expect(excluded).toBeGreaterThan(0);
 const quickStore=new MemoryAuthority();await quickStore.adopt(CANDIDATE_SLOT,encodeCandidate(quick));
 expect((await make(quickStore).open(BASE_SEED)).save.worldJournalV1).toEqual(quick.worldJournalV1);
 const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,encodeCandidate(durable));
 const g=make(a);
 let snap=await g.open(BASE_SEED);
 const old=new MemoryAuthority();await old.adopt(CANDIDATE_SLOT,encodeCandidate(crowned));
 expect((await make(old).open(BASE_SEED)).save.worldJournalV1).toBeUndefined();
 const rival=FRONTIERS.at(-1)!.ordinaryRivals[0]!.name;
 const nativeClaims:ClaimRow[]=[];
 for(let i=0;i<5;i++){
   expect(await g.write(snap,{type:'prepare',args:[false,'balanced',undefined,false,rival],postCrownLive:true})).toBe('applied');
   const reserved=await g.open(BASE_SEED),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
   const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
   while(!rec.finished){const point=rec.newPoint();while(!point.result&&rec.withinBudget(point))point.step(null);rec.complete(point);}
   const signed=rec.build();expect(verifyLiveRecord(signed).ok).toBe(true);
   expect(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed})).toBe('applied');
   const claims=await Promise.all([g.settle(signed,reserved.save.reservation!),g.settle(signed,reserved.save.reservation!)]);
   expect(claims.map(c=>c.status).sort()).toEqual(['applied','duplicate']);
   const duplicate=claims.find(c=>c.status==='duplicate');if(duplicate?.status==='duplicate')nativeClaims.push(duplicate.row);
   snap=await make(a).open(BASE_SEED);
   const j=snap.save.worldJournalV1!;
   expect(j.seenSeq).toBe(86+i);expect(j.ordinary).toHaveLength(i+1);
   expect(j.ordinary.at(-1)).toEqual({seq:86+i,matchId:signed.matchId,rival,won:signed.outcome.winner==='near'});
   expect(j.weeks.length).toBe(i===4?1:0);
   expect(reconcileWorldJournal(snap.save,snap.save)).toBe(snap.save);
 }
 const j=snap.save.worldJournalV1!,world=simulateWorld(j);
 expect(j.weeks).toEqual([{r:durable.worldJournalV1!.openRating,w:j.ordinary.filter(s=>s.won).length}]);
 expect(world.simulated).toBe(true);expect(world.results.length).toBe(1);
 expect(world.record.bestRank).toBe(world.rank);
 expect(validWorldJournal({...snap.save,worldJournalV1:{...j,ordinary:j.ordinary.slice(0,-1)}},true)).toBe(false);
 expect(validWorldJournal({...snap.save,worldJournalV1:{...j,ordinary:j.ordinary.map((r,i)=>i===0?{...r,matchId:'forged'}:r)}},true)).toBe(false);
 expect(validWorldJournal({...snap.save,worldJournalV1:{...j,seenSeq:j.seenSeq-1}},true)).toBe(false);
 const altered=new MemoryAuthority();await altered.adopt(CANDIDATE_SLOT,encodeCandidate({...snap.save,worldJournalV1:{...j,seenSeq:j.seenSeq-1}}));
 await expect(make(altered).open(BASE_SEED)).rejects.toThrow();
 await expect(make(a,false).open(BASE_SEED)).rejects.toThrow();
 // No simulated standings/rewards are stored as actual sporting accomplishments or match receipts.
 expect(snap.save.delta.titles).toBe(crowned.delta.titles);
 expect(snap.save.delta.matchSeq).toBe(90);
 expect(snap.save.delta.archive!.economyPilotHistory!.wins.length).toBe(90);
 if(process.env.PADEL_WORLD_NATIVE_CARRIER)writeFileSync(process.env.PADEL_WORLD_NATIVE_CARRIER,JSON.stringify({row:snap.row,claims:nativeClaims},null,2));
},300_000);
