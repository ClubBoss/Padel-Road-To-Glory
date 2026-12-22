/** Same authorized earned RPG3 Commission QA carrier, copied only into fresh
 * MemoryAuthority. No migration, permanent saves, granted items or new career. */
import {readFileSync,writeFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {CandidateCareer,type CandidateAction} from '../../src/experimental/liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {commissionArchiveModel,commissionAllowed,commissionPrice,type ModelId} from '../../src/experimental/bplus/archive';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder,D23_PREMIUM_SPORTING_JOURNEY_KERNEL,D23_CLUB_REVISIT_KERNEL,D23_UNIFIED_ALPHA_KERNEL,verifyLiveRecord} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE,validStaminaCareerSetup} from '../../src/experimental/livePractice/sportingSetup';
import {eligibleClubRevisitPairs,clubRevisitProgress} from '../../src/experimental/road8/clubRevisit';
import {availableSp} from '../../src/lib/legacies/progression';

const path=process.argv[2];
if(!path)throw Error('Usage: node --import tsx scripts/qa/premium-sporting-journey-authority.ts <earned commission carrier> [optional QA export prefix]');
const fixture=JSON.parse(readFileSync(path,'utf8')),raw=fixture.row.payload;
const original=decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,'rpg3',false,true);
assert(original&&original.delta.matchSeq===300&&original.delta.cleared===4&&fixture.claims.length===0&&original.rpg);
const now=original.delta.clockMs;
const make=(a:MemoryAuthority,mode:'combined'|'commission'|'revisit'|'ordinary')=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,mode==='combined'||mode==='commission'?'rpg3':false),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,crownSeries:true,clubRevisit:mode==='combined'||mode==='revisit',
 economyPilot:mode==='combined'||mode==='commission',incremental3:mode==='combined'||mode==='commission',cashCommission:mode==='combined'||mode==='commission',
 premiumJourney:mode==='combined'?2:false,a633Career:mode==='combined'?2:false
});
const ordinaryStore=new MemoryAuthority();await ordinaryStore.adopt(CANDIDATE_SLOT,raw);
await assert.rejects(make(ordinaryStore,'combined').open(now));
const a=new MemoryAuthority();
await a.adopt(CANDIDATE_SLOT,encodeCandidate({...original,clubRevisitV1:1,premiumJourneyV1:2,unifiedA633V1:2}));
const g=make(a,'combined'),start=await g.open(now);
for(const mode of ['ordinary','commission','revisit'] as const)await assert.rejects(make(a,mode).open(now));
assert.equal(start.save.premiumJourneyV1,2);
const item=fixture.id as ModelId,price=commissionPrice(item),revision=start.save.delta.archive!.revision;
assert(commissionAllowed(start.save.delta,item,revision));
assert.equal(price,fixture.price);
const commission=(s:typeof start.save.delta)=>commissionArchiveModel(s,item,revision);
assert.equal(await g.write(start,{type:'develop',change:commission}),'applied');
let commissioned=await g.open(now);
assert.equal(commissioned.save.delta.athlete.economy.cashCents,start.save.delta.athlete.economy.cashCents-price);
assert(commissioned.save.delta.archive!.owned.includes(item));
assert.equal(commissioned.save.delta.archive!.ppHalf,start.save.delta.archive!.ppHalf);
assert.equal(commission(commissioned.save.delta),commissioned.save.delta);
assert.deepEqual(commissioned.save.delta.archive!.equipped,start.save.delta.archive!.equipped);
// The earned carrier is at the start of an elite tour. Respect that gate;
 // the normal explicit cancel (no rounds played) is the only legal detour.
 assert(commissioned.save.delta.tour?.active&&commissioned.save.delta.tour.active.rounds.length===0);
 const blocked:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Lina & Hugo'],postCrownLive:true,revisitClub:1};
 assert.equal(await g.write(commissioned,blocked),'rejected');
 assert.equal(await g.write(commissioned,{type:'cancelTour'}),'applied');
 commissioned=await g.open(now);
 const rival=eligibleClubRevisitPairs(commissioned.save.delta).find(p=>p.rival==='Lina & Hugo')!;
assert(rival);
if(process.argv[3])writeFileSync(process.argv[3]+'.prereservation.json',JSON.stringify({row:commissioned.row,claims:[]}));
if(process.argv[4]==='--pre-only')process.exit(0);
const prep:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,rival.rival],postCrownLive:true,revisitClub:rival.club,courtSideV1:'left'};
assert.equal(await g.write(commissioned,prep),'applied');
const reserved=await g.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
assert(setup?.premiumJourneyV1===2&&setup.a633CareerV1===2&&setup.clubRevisitV1?.club===rival.club&&setup.economyPilotV1===1);
assert.equal(await g.write(reserved,{type:'canonical'}),'rejected');
const {premiumJourneyV1:_marker,...noCombined}=setup;
assert.equal(validStaminaCareerSetup(noCombined,CONVERGENCE_SCALE),false);
const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
while(!rec.finished){const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);}
const signed=rec.build();
assert.equal(signed.kernelVersion,D23_PREMIUM_SPORTING_JOURNEY_KERNEL);
assert(verifyLiveRecord(signed).ok);
for(const kernelVersion of [D23_CLUB_REVISIT_KERNEL,D23_UNIFIED_ALPHA_KERNEL])assert.equal(verifyLiveRecord({...signed,kernelVersion}).ok,false);
assert.equal(await g.write(reserved,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:signed}),'applied');
const claims=await Promise.all([g.settle(signed,reserved.save.reservation!),g.settle(signed,reserved.save.reservation!)]);
assert.deepEqual(claims.map(c=>c.status).sort(),['applied','duplicate']);
const paid=await make(a,'combined').open(now),before=commissioned.save.delta,after=paid.save.delta;
assert.equal(after.matchSeq,301);assert.equal(after.cleared,before.cleared);assert.equal(after.localWins,before.localWins);
assert.equal(after.titles,before.titles);assert.deepEqual(after.arenaMedals,before.arenaMedals);assert.deepEqual(after.tour,before.tour);
assert(after.archive!.owned.includes(item));assert.deepEqual(after.archive!.equipped,before.archive!.equipped);
assert.equal(after.archive!.economyPilotHistory!.wins.length,301);
assert.equal(paid.save.rpg!.earnedSets.filter(id=>id===signed.matchId).length,1);
assert.equal(paid.save.rpg!.techniqueOrdinaryMatch,signed.matchId);
assert.deepEqual(paid.save.rpg!.ranks,commissioned.save.rpg!.ranks);
assert.equal(availableSp(paid.save.rpg!),availableSp(commissioned.save.rpg!));
assert.equal((await ordinaryStore.read(CANDIDATE_SLOT))!.payload,raw);
for(const mode of ['ordinary','commission','revisit'] as const)await assert.rejects(make(a,mode).open(now));
if(process.argv[3]){
 const claim=await a.claim(signed.slot);assert(claim?.state==='applied');
 writeFileSync(process.argv[3]+'.before.json',JSON.stringify({row:start.row,claims:[]}));
 writeFileSync(process.argv[3]+'.settled.json',JSON.stringify({row:paid.row,claims:[claim]}));
}
console.log(JSON.stringify({fixture:300,item,price,commission:{cash:commissioned.save.delta.athlete.economy.cashCents,ppHalf:commissioned.save.delta.archive!.ppHalf},
 mark:setup.premiumJourneyV1,a633:setup.a633CareerV1,kit:setup.unifiedKitV1,techniques:setup.techniqueLoadoutV1,sp:availableSp(paid.save.rpg!),matchId:signed.matchId,
 outcome:signed.outcome,earned:{cash:after.athlete.economy.cashCents-before.athlete.economy.cashCents,xp:after.xp-before.xp,ppHalf:after.archive!.ppHalf-before.archive!.ppHalf},
 localWins:[before.localWins,after.localWins],recognition:clubRevisitProgress(after,paid.save.clubRevisitWins).completed,claims:claims.map(c=>c.status)},null,2));
