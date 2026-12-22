/** Isolated read-only QA carrier, existing earned seq300 row, no career lead-in or personal save. */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {CandidateCareer,type CandidateAction} from '../../src/experimental/liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {archiveModel,archivePurchaseAllowed,buyArchiveCase,commissionAllowed,commissionArchiveModel,commissionOptions,commissionPrice,duplicateFocusProgress,duplicateFocusEligible,equipArchiveModel,validArchive,type ModelId} from '../../src/experimental/bplus/archive';
import {masteryCopies,masteryLevel} from '../../src/experimental/bplus/equipmentMastery';
import {eligibleClubRevisitPairs} from '../../src/experimental/road8/clubRevisit';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {rebuildReviewKey} from '../../src/lib/legacies/specializationRebuild';
import {availableSp,earnedSp} from '../../src/lib/legacies/progression';
import {LiveMatchRecorder,verifyLiveRecord,D23_PREMIUM_MASTERY_JOURNEY_KERNEL} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
const source=process.argv[2],prefix=process.argv[3];
if(!source)throw Error('Supply exact earned Premium Journey before-carrier');
const fixture=JSON.parse(readFileSync(source,'utf8'));
const raw=fixture.row.payload,old=decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,'rpg3',false,true,true,true);
assert(old&&old.delta.matchSeq===300&&old.result?.source==='canonical'&&old.reservation===null&&fixture.claims.length===0&&old.delta.archive);
const now=old.delta.clockMs;
const make=(a:MemoryAuthority,combined:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
  techniqueMastery:true,athleteDevelopment:3,crownSeries:true,clubRevisit:true,premiumJourney:combined?2:true,a633Career:combined?2:false,specializationRebuild:combined,masteryJourney:combined,economyPilot:true,incremental3:true,cashCommission:true,
  duplicateFocus:combined,equipmentJourney:combined});
const control=new MemoryAuthority();await control.adopt(CANDIDATE_SLOT,raw);await assert.rejects(make(control,true).open(now));
const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,encodeCandidate({...old,duplicateFocusV1:1,equipmentJourneyV1:1,premiumJourneyV1:2,unifiedA633V1:2,specializationRebuildV1:1,premiumMasteryJourneyV1:1,
  delta:{...old.delta,archive:{...old.delta.archive,duplicateFocusV1:1,equipmentJourneyV1:1}}}));
const g=make(a,true);
let opened=await g.open(now);
await assert.rejects(make(a,false).open(now));
assert(validArchive(opened.save.delta));
if(opened.save.delta.tour?.active){
 assert.equal(await g.write(opened,{type:'cancelTour'}),'applied');opened=await g.open(now);
}
if(prefix)writeFileSync(prefix+".start.json",JSON.stringify({row:opened.row,claims:[]}));
const before=opened.save.delta,p=before.archive!;
const id=commissionOptions(before).find(id=>commissionAllowed(before,id,p.revision))!;
assert(id&&!p.owned.includes(id));
const price=commissionPrice(id);
const target=p.owned.find(id=>archiveModel(id).tier===1&&duplicateFocusEligible(p,id,1))!;
assert(target&&p.ppHalf>=24);
const request={kind:'sport' as const,mergeTarget:target};
const naturalBefore=buyArchiveCase(before,1,request,p.revision);
assert(naturalBefore!==before);
const commission=(s:typeof before)=>commissionArchiveModel(s,id,p.revision);
assert.equal(await g.write(opened,{type:'develop',change:commission}),'applied');
const bought=await g.open(now),d=bought.save.delta,q=d.archive!;
assert.equal(d.athlete.economy.cashCents,before.athlete.economy.cashCents-price);
assert.equal(q.ppHalf,p.ppHalf);assert.equal(q.cases.at(-1)?.kind,'commission');
assert.equal(masteryCopies(q.cases).get(id),undefined);
assert.equal(commission(d),d);
assert.equal(q.cases.filter(c=>c.kind!=='commission').length,p.cases.filter(c=>c.kind!=='commission').length);
assert.equal(duplicateFocusProgress(q),duplicateFocusProgress(p));
assert.equal(archivePurchaseAllowed(d,4,request,q.revision),false);
assert.equal(archivePurchaseAllowed(d,1,request,p.revision),false);
assert.equal(await g.write(bought,{type:'develop',change:s=>buyArchiveCase(s,1,request,q.revision)}),'applied');
const focused=await g.open(now),after=focused.save.delta,r=after.archive!,receipt=r.cases.at(-1)!;
assert(receipt.kind==='sport'&&receipt.mergeTarget===target&&receipt.tier===1&&receipt.masteryChest?.pricePpHalf===24);
assert.equal(receipt.draws.length,1);assert.equal(receipt.cashCents,25);
assert.equal(r.ppHalf,q.ppHalf+receipt.ppHalf);
assert.equal(after.athlete.economy.cashCents,d.athlete.economy.cashCents+receipt.cashCents);
assert.deepEqual(receipt.masteryChest,naturalBefore.archive!.cases.at(-1)!.masteryChest);
assert.equal(receipt.ppHalf,naturalBefore.archive!.cases.at(-1)!.ppHalf);
const lock=duplicateFocusProgress(r);assert(lock?.target===target&&lock.cases===1);
assert.equal(duplicateFocusEligible(r,id,archiveModel(id).tier),false);
assert.equal(await g.write(bought,{type:'develop',change:s=>buyArchiveCase(s,1,request,q.revision)}),'stale');
assert(validArchive(after));
const forged={...after,archive:{...r,cases:r.cases.map(c=>c===receipt?{...c,mergeTarget:'4:racket:legendary' as ModelId}:c)}};
assert.equal(validArchive(forged),false);
assert.deepEqual((await g.open(now)).save.delta.archive,r);
// An actual earned commissioned item can be equipped, then frozen in the
// same existing sporting setup alongside a pending focus (no free upgrade).
assert.equal(await g.write(focused,{type:'develop',change:s=>equipArchiveModel(s,id,r.revision)}),'applied');
const equipped=await g.open(now);
assert(equipped.save.rpg&&availableSp(equipped.save.rpg)===0);
const preRpg=equipped.save.rpg;
assert.equal(await g.write(equipped,{type:'learn-technique-v1',id:'net_rush'}),'rejected');
assert.equal(await g.write(equipped,{type:'specialization-rebuild-v1',after:{...preRpg.ranks,power:preRpg.ranks.power-1},reviewed:rebuildReviewKey(preRpg,equipped.save.delta.athlete.createdAtMs,equipped.save.delta.matchSeq)}),'applied');
const rebuilt=await g.open(now);
assert.equal(availableSp(rebuilt.save.rpg!),1);assert.equal(earnedSp(rebuilt.save.rpg!),earnedSp(preRpg));
assert.deepEqual(rebuilt.save.delta,equipped.save.delta);
assert.deepEqual(rebuilt.save.rpg!.effort,preRpg.effort);
assert.equal(await g.write(rebuilt,{type:'learn-technique-v1',id:'net_rush'}),'rejected');
const opt=eligibleClubRevisitPairs(equipped.save.delta).find(p=>p.rival==='Lina & Hugo')!;
assert(opt);
const prep:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,opt.rival],postCrownLive:true,revisitClub:opt.club,courtSideV1:'left'};
if(prefix)writeFileSync(prefix+'.before.json',JSON.stringify({row:rebuilt.row,claims:[]}));
if(process.argv[4]==="--pre-only")process.exit(0);
assert.equal(await g.write(rebuilt,prep),'applied');
const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
assert(setup.equipmentJourneyV1===1&&setup.premiumJourneyV1===2&&setup.a633CareerV1===2&&setup.premiumMasteryJourneyV1===1&&setup.clubRevisitV1?.club===opt.club);
assert(setup.unifiedKitV1?.some(k=>k.id===id&&k.level===masteryLevel(masteryCopies(r.cases).get(id)??0)));
assert.equal(await g.write(reserved,{type:'canonical'}),'rejected');
const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
while(!rec.finished){const point=rec.newPoint();while(!point.result&&rec.withinBudget(point))point.step(null);rec.complete(point);}
const record=rec.build();
assert(record.kernelVersion===D23_PREMIUM_MASTERY_JOURNEY_KERNEL);assert(verifyLiveRecord(record).ok);
const {equipmentJourneyV1:_mark,...unmarked}=record.setup;
assert(!verifyLiveRecord({...record,setup:unmarked}).ok);
assert(!verifyLiveRecord({...record,kernelVersion:"live-kernel-d23-premium-sporting-journey-1"}).ok);
assert.equal(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record}),'applied');
const claim=await g.settle(record,reserved.save.reservation!);
assert.equal(claim.status,'applied');assert.equal((await g.settle(record,reserved.save.reservation!)).status,'duplicate');
const final=await g.open(now);assert.equal(final.save.delta.matchSeq,301);assert.equal(final.save.delta.localWins,before.localWins);
assert.deepEqual(duplicateFocusProgress(final.save.delta.archive!),lock);
assert.equal((await control.read(CANDIDATE_SLOT))!.payload,raw);
if(prefix){const persisted=await a.claim(record.slot);assert(persisted?.state==='applied');writeFileSync(prefix+'.settled.json',JSON.stringify({row:final.row,claims:[persisted]}));}
assert.equal(availableSp(final.save.rpg!),1);assert.equal(final.save.rpg?.techniqueOrdinaryMatch,record.matchId);
assert.equal(await g.write(final,{type:'learn-technique-v1',id:'net_rush'}),'applied');
const learned=await g.open(now);
assert.equal(await g.write(learned,{type:'toggle-technique-v1',id:'net_rush'}),'applied');
const fitted=await g.open(now);
assert.equal(availableSp(fitted.save.rpg!),0);
const next=eligibleClubRevisitPairs(fitted.save.delta).find(p=>p.rival!==opt.rival)!;
assert(next);
assert.equal(await g.write(fitted,{type:'prepare',args:[false,'balanced',undefined,false,next.rival],postCrownLive:true,revisitClub:next.club,courtSideV1:'left'}),'applied');
const nextReserved=await g.open(now),nextSetup=preparedLiveSetup(nextReserved.save.delta,nextReserved.save.rpg!)!;
assert(nextSetup.premiumMasteryJourneyV1===1&&nextSetup.a633CareerV1===2&&nextSetup.techniqueLoadoutV1?.active.some(x=>x.id==='net_rush'));
assert.deepEqual(nextSetup.unifiedKitV1,setup.unifiedKitV1);
if(prefix){const persisted=await a.claim(record.slot);for(const [name,carrier] of [['fitted',fitted],['next',nextReserved]] as const)writeFileSync(prefix+'.'+name+'.json',JSON.stringify({row:carrier.row,claims:[persisted]}));}
console.log(JSON.stringify({rebuild:{before:preRpg.ranks,after:rebuilt.save.rpg!.ranks,free:[0,1,0]},nextSetup:{rival:next.rival,techniques:nextSetup.techniqueLoadoutV1},seq:before.matchSeq,commission:{id,price,ppBefore:p.ppHalf/2,ppAfter:q.ppHalf/2},focus:{target,receipt,ppAfter:r.ppHalf/2,lock,ordinal:p.cases.filter(c=>c.kind!=='commission').length+1,drawWithoutCommission:naturalBefore.archive!.cases.at(-1)!.draws},signed:{matchId:record.matchId,outcome:record.outcome,kit:setup.unifiedKitV1,seq:final.save.delta.matchSeq,localWins:final.save.delta.localWins},controlsUnchanged:true},null,2));
