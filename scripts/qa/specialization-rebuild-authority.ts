/** Existing signed Premium Journey seq301 copied to fresh MemoryAuthority only.
 * No personal save migration, no granted SP, no new set replay. */
import assert from 'node:assert/strict';
import {readFileSync,writeFileSync} from 'node:fs';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import {CandidateCareer} from '../../src/experimental/liveSettlement/candidateCareer';
import {CANDIDATE_SLOT,decodeCandidate,encodeCandidate} from '../../src/experimental/liveSettlement/candidateSave';
import {incExtension} from '../../src/experimental/incrementalV02/extension';
import {rebuildReviewKey} from '../../src/lib/legacies/specializationRebuild';
import {availableSp,earnedSp,techniqueAccessV1} from '../../src/lib/legacies/progression';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {eligibleClubRevisitPairs} from '../../src/experimental/road8/clubRevisit';
const fixture=JSON.parse(readFileSync(process.argv[2]!,'utf8'));
const original=decodeCandidate(fixture.row.payload,true,true,false,true,true,true,true,false,true,3,'rpg3',false,true,true,true);
assert(original?.rpg&&original.rpg.sets===301&&original.result?.source==='live');
const now=original.delta.clockMs;
const create=(a:MemoryAuthority,rebuild:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,crownSeries:true,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,premiumJourney:true,specializationRebuild:rebuild
});
const a=new MemoryAuthority();await a.adopt(CANDIDATE_SLOT,encodeCandidate({...original,specializationRebuildV1:1}));
const career=create(a,true),start=await career.open(now);
await assert.rejects(create(a,false).open(now));
const before=start.save.rpg!;
assert.equal(availableSp(before),0);assert(techniqueAccessV1(before,'net_rush'));
const reduced={...before.ranks,power:before.ranks.power-1};
const action={type:'specialization-rebuild-v1',after:reduced,reviewed:rebuildReviewKey(before,start.save.delta.athlete.createdAtMs,start.save.delta.matchSeq)} as const;
assert.equal(await career.write(start,{...action,reviewed:'stale'}),'rejected');
// Ensure the pre-rebuild player (not merely an already spent entitlement)
// cannot change ranks under a reserved signed ordinary setup.
const blockedStore=new MemoryAuthority();
await blockedStore.adopt(CANDIDATE_SLOT,start.row.payload);
const blockedCareer=create(blockedStore,true),unspent=await blockedCareer.open(now);
const blockedRival=eligibleClubRevisitPairs(unspent.save.delta)[0]!;
assert.equal(await blockedCareer.write(unspent,{type:'prepare',args:[false,'balanced',undefined,false,blockedRival.rival],postCrownLive:true,revisitClub:blockedRival.club}),'applied');
const blocked=await blockedCareer.open(now);
assert(!blocked.save.rpg?.rebuildReceiptV1);
assert.equal(await blockedCareer.write(blocked,{...action,reviewed:rebuildReviewKey(blocked.save.rpg!,blocked.save.delta.athlete.createdAtMs,blocked.save.delta.matchSeq)}),'rejected');
assert.equal((await blockedCareer.open(now)).row.payload,blocked.row.payload);
assert.equal(await career.write(start,action),'applied');
const rebuilt=await career.open(now);
assert.equal(availableSp(rebuilt.save.rpg!),1);
assert.equal(earnedSp(rebuilt.save.rpg!),earnedSp(before));
assert.deepEqual(rebuilt.save.rpg!.effort,before.effort);
assert.deepEqual(rebuilt.save.rpg!.earnedSets,before.earnedSets);
assert.equal(rebuilt.save.rpg!.xp,before.xp);
assert.deepEqual(rebuilt.save.delta,start.save.delta);
assert.deepEqual(rebuilt.save.result,start.save.result);
assert.equal(await career.write(rebuilt,{...action,after:{...reduced,power:reduced.power-1},reviewed:rebuildReviewKey(rebuilt.save.rpg!,rebuilt.save.delta.athlete.createdAtMs,rebuilt.save.delta.matchSeq)}),'rejected');
assert.equal(await career.write(rebuilt,{type:'learn-technique-v1',id:'net_rush'}),'applied');
const learned=await career.open(now);
assert.equal(await career.write(learned,{type:'toggle-technique-v1',id:'net_rush'}),'applied');
const fitted=await career.open(now);
assert.equal(availableSp(fitted.save.rpg!),0);
const rival=eligibleClubRevisitPairs(fitted.save.delta).find(p=>p.rival!=='Lina & Hugo')!;
assert(rival);
assert.equal(await career.write(fitted,{type:'prepare',args:[false,'balanced',undefined,false,rival.rival],postCrownLive:true,revisitClub:rival.club,courtSideV1:'left'}),'applied');
const reserved=await career.open(now),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg!)!;
assert(setup.techniqueLoadoutV1?.active.some(t=>t.id==='net_rush'));
assert.equal(await career.write(reserved,{...action,reviewed:rebuildReviewKey(reserved.save.rpg!,reserved.save.delta.athlete.createdAtMs,reserved.save.delta.matchSeq)}),'rejected');
assert.deepEqual(setup.unifiedKitV1?.map(k=>k.id).sort(),Object.values(start.save.delta.archive!.equipped).sort());
if(process.argv[3]){
 for(const [name,snapshot] of [['before',start],['rebuilt',rebuilt],['fitted',fitted],['reserved',reserved]] as const)
 writeFileSync(process.argv[3]+'.'+name+'.json',JSON.stringify({row:snapshot.row,claims:fixture.claims}));
}
console.log(JSON.stringify({seq:start.save.delta.matchSeq,priorMatch:original.result.record.matchId,earnedSp:earnedSp(before),before:before.ranks,after:reduced,free:[availableSp(before),availableSp(rebuilt.save.rpg!),availableSp(fitted.save.rpg!)],eligibleRival:rival.rival,techniques:setup.techniqueLoadoutV1,kit:setup.unifiedKitV1,priorResultUnchanged:true},null,2));
