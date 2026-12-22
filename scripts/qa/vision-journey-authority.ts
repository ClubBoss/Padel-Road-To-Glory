/** Test-only projection of the retained 300-set pre-commission QA carrier.
 * No migration path, no actual commission receipts or cash debits were present.
 * All earned inventory, rewards, rank and history data remain byte-equivalent;
 * only the test profile stamps differ in this fresh MemoryAuthority. */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {CandidateCareer} from '../../src/experimental/liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder,D23_VISION_JOURNEY_KERNEL,D23_PREMIUM_SPORTING_JOURNEY_KERNEL,verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {eligibleClubRevisitPairs,clubRevisitProgress} from '../../src/experimental/road8/clubRevisit';
import {commissionOptions} from '../../src/experimental/bplus/archive';

const rawFixture=readFileSync(process.argv[2],'utf8'),fixture=JSON.parse(rawFixture),raw=fixture.row.payload;
const original=decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,'rpg3',false,true);
assert(original?.rpg&&original.delta.matchSeq===300&&original.delta.cleared===4&&fixture.claims.length===0&&original.result?.source==='canonical');
assert(original.delta.archive?.cashCommissionV1===1);
assert(!original.delta.archive.cases.some(c=>c.kind==='commission'));
assert(!original.delta.athlete.economy.processedTxIds.some(id=>id.includes(':archive-commission:')));
const {cashCommissionV1:_top,...rest}=original;
const {cashCommissionV1:_archive,...archive}=original.delta.archive;
const a=new MemoryAuthority(),oldStore=new MemoryAuthority();
await oldStore.adopt(CANDIDATE_SLOT,raw);
const now=original.delta.clockMs;
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,crownSeries:true,clubRevisit:true,economyPilot:true,incremental3:true,premiumJourney:3 as const,a633Career:2 as const};
const make=(authority:MemoryAuthority,controlJourney=false)=>new CandidateCareer(authority,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,controlJourney});
await assert.rejects(make(oldStore).open(now));
await a.adopt(CANDIDATE_SLOT,encodeCandidate({...rest,delta:{...original.delta,archive},clubRevisitV1:1,premiumJourneyV1:3,unifiedA633V1:2}));
const g=make(a),start=await g.open(now);
assert.deepEqual(start.save.delta.athlete.economy,original.delta.athlete.economy);
assert.deepEqual(start.save.delta.archive,archive);
assert.deepEqual(start.save.rpg,original.rpg);
assert.equal(commissionOptions(start.save.delta).length,0);
assert(start.save.delta.tour?.active?.rounds.length===0);
assert.equal(await g.write(start,{type:'cancelTour'}),'applied');
const before=await g.open(now),pair=eligibleClubRevisitPairs(before.save.delta).find(p=>p.rival==='Lina & Hugo')!;
assert(pair);
assert.equal(await g.write(before,{type:'prepare',args:[false,'balanced',undefined,false,pair.rival],postCrownLive:true,revisitClub:pair.club,courtSideV1:'left'}),'applied');
const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
assert(setup?.premiumJourneyV1===3&&setup.a633CareerV1===2&&setup.clubRevisitV1?.club===pair.club&&setup.economyPilotV1===1);
assert.equal(await g.write(reserved,{type:'canonical'}),'rejected');
const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
const record=rec.build();
assert.equal(record.kernelVersion,D23_VISION_JOURNEY_KERNEL);assert(verifyLiveRecord(record).ok);
assert(!verifyLiveRecord({...record,kernelVersion:D23_PREMIUM_SPORTING_JOURNEY_KERNEL}).ok);
assert.equal(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record}),'applied');
const claims=await Promise.all([g.settle(record,reserved.save.reservation!),g.settle(record,reserved.save.reservation!)]);
assert.deepEqual(claims.map(c=>c.status).sort(),['applied','duplicate']);
const after=await make(a).open(now);
assert.equal(after.save.delta.matchSeq,301);
assert.equal(after.save.delta.localWins,before.save.delta.localWins);
assert.equal(after.save.delta.titles,before.save.delta.titles);
assert.equal(after.save.delta.cleared,before.save.delta.cleared);
assert(!after.save.delta.archive!.cashCommissionV1);
assert.equal(after.save.rpg!.earnedSets.filter(id=>id===record.matchId).length,1);
assert.equal((await oldStore.read(CANDIDATE_SLOT))!.payload,raw);
const claim=await a.claim(record.slot);assert(claim?.state==='applied');
if(process.argv[3]){
 writeFileSync(process.argv[3]+'.before.json',JSON.stringify({row:before.row,claims:[]}));
 writeFileSync(process.argv[3]+'.settled.json',JSON.stringify({row:after.row,claims:[claim]}));
}
console.log(JSON.stringify({fixture:'retained pre-commission 300-set QA projection; no migration or equipment grants',marker:setup.premiumJourneyV1,kit:setup.unifiedKitV1,record:record.matchId,kernel:record.kernelVersion,venue:pair.venue,rival:pair.rival,outcome:record.outcome,
 earnedCash:after.save.delta.athlete.economy.cashCents-before.save.delta.athlete.economy.cashCents,earnedXP:after.save.delta.xp-before.save.delta.xp,recognition:clubRevisitProgress(after.save.delta,after.save.clubRevisitWins).completed,localWins:[before.save.delta.localWins,after.save.delta.localWins],claims:claims.map(c=>c.status)},null,2));
