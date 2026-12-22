import {it,expect} from 'vitest';
import {readFileSync} from 'node:fs';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CANDIDATE_SLOT,encodeCandidate} from '../liveSettlement/candidateSave';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {deltaFrontier,prepareDeltaMatch} from '../w19/deltaEngine';
it.skipIf(!process.env.PADEL_QUICK_NATIVE)('existing native carrier Quick',async()=>{
const a=new MemoryAuthority(),g=new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,visionLongTerm:3});
const raw=JSON.parse(readFileSync(process.env.PADEL_QUICK_NATIVE!,'utf8')).row.payload;
await a.adopt(CANDIDATE_SLOT,raw);
const initial=await g.open(1796800400000);
const pair=deltaFrontier(initial.save.delta).ordinaryRivals[0]!.name;
expect(initial.save.delta.matchSeq).toBe(90);
expect(await g.write(initial,{type:'prepare',args:[false,'balanced',undefined,false,pair]})).toBe('applied');
const pending=await g.open(1796800400000);
expect(pending.save.delta.draft?.primeQuickV1).toBeUndefined();
const control=prepareDeltaMatch(initial.save.delta,false,'balanced',undefined,false,pair).draft!;
expect(pending.save.delta.draft?.choices).toEqual(control.choices);
expect(await g.write(pending,{type:'canonical'})).toBe('applied');
const finish=await g.open(1796800400000);
expect(finish.save.result?.source).toBe('canonical');
expect(finish.save.delta.last?.match.finalScore).toEqual(control.choices.balanced.finalScore);
expect(await g.write(pending,{type:'canonical'})).toBe('stale');
expect(finish.save.delta.matchSeq).toBe(initial.save.delta.matchSeq+1);
});

import {primeQuickForm,withPrimeQuick} from '../longTerm/primeQuick';
import {primeLevel} from '../longTerm/athletePrime';
import {archiveModel} from '../bplus/archive';
import {rebuildReviewKey,respecPriceCents} from '../../lib/legacies/specializationRebuild';
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,version:true|3|4)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:version});
it.skipIf(!process.env.PADEL_PRIME_CARRIER).each([3,4] as const)('earned Prime2 QA profile %s, ordinary Quick exact receipt and protected baseline',async(version)=>{
 const raw=JSON.parse(readFileSync(process.env.PADEL_PRIME_CARRIER!,'utf8')).row.payload;
 const a=new MemoryAuthority(),old=make(a,true);
 await a.adopt(CANDIDATE_SLOT,raw);
 const earned=await old.open(1796800400000);
 expect(earned.save.delta.matchSeq).toBe(301);expect(earned.save.rpg!.xp).toBe(3428);
 const pair=deltaFrontier(earned.save.delta).ordinaryRivals[0]!.name;
 // One ordinary legacy Quick settles its own canonical result; the existing signed
 // Live is not rewritten or reinterpreted. Isolated QA projection, never migration.
 expect(await old.write(earned,{type:'prepare',args:[false,'balanced',undefined,false,pair]})).toBe('applied');
 const oldPending=await old.open();expect(await old.write(oldPending,{type:'canonical'})).toBe('applied');const oldSettled=await old.open();
 const b=new MemoryAuthority(),prime=make(b,version);await b.adopt(CANDIDATE_SLOT,encodeCandidate({...oldSettled.save,visionLongTermV1:version}));
 const p=await prime.open();
 expect(primeLevel(p.save.rpg)).toBeGreaterThan(0);
 const form=primeQuickForm(p.save.rpg!,p.save.delta.athlete.axes);
 const control=prepareDeltaMatch(p.save.delta,false,'balanced',undefined,false,pair).draft!;
 expect(await prime.write(p,{type:'prepare',args:[false,'balanced',undefined,false,pair]})).toBe('applied');
 const reserved=await prime.open();
 expect(reserved.save.delta.draft?.primeQuickV1).toEqual(form);
 expect(reserved.save.delta.draft?.athleteAxes).toEqual(withPrimeQuick(control.athleteAxes,form));
 expect(reserved.save.delta.draft?.choices).not.toEqual(control.choices);
 expect(form).toEqual({power:.0485,agility:.039,control:.0485});
 expect(reserved.save.delta.draft?.choices.balanced.finalScore).toEqual(control.choices.balanced.finalScore);
 expect(await prime.write(reserved,{type:'canonical'})).toBe('applied');
 const done=await prime.open(),receipt=done.save.delta.last!;
 expect(done.save.delta.matchSeq).toBe(p.save.delta.matchSeq+1);
 expect(receipt.primeQuickV1).toEqual(form);
 expect(done.save.result?.source).toBe('canonical');
 if(done.save.result?.source!=='canonical')throw Error('Missing classic receipt');
 const bad=new MemoryAuthority();await bad.adopt(CANDIDATE_SLOT,encodeCandidate({...done.save,result:{source:'canonical'}}));
 await expect(make(bad,version).open()).rejects.toThrow();
 const tampered=new MemoryAuthority();await tampered.adopt(CANDIDATE_SLOT,encodeCandidate({...done.save,delta:{...done.save.delta,last:{...done.save.delta.last!,primeQuickV1:{...form,power:1}}}}));
 await expect(make(tampered,version).open()).rejects.toThrow();
 expect(await prime.write(reserved,{type:'canonical'})).toBe('stale');
 // The last result and earned sequence remain authenticated; no new claim rule.
 expect((await prime.open()).save.rpg!.earnedSets.at(-1)).toBe('quick:'+done.save.delta.matchSeq);
 // A lawful wardrobe change and permanent respec must not invalidate the frozen historic Quick result.
 const archive=done.save.delta.archive!,alternate=archive.owned.find(id=>archive.equipped[archiveModel(id).slot]!==id)!;
 expect(alternate).toBeDefined();expect(await prime.write(done,{type:'equip',model:alternate})).toBe('applied');
 const fitted=await prime.open(),rpg=fitted.save.rpg!;
 const axis=(['power','agility','control','endurance'] as const).find(a=>rpg.ranks[a]>0)!;
 expect(await prime.write(fitted,{type:'respec-v2',after:{...rpg.ranks,[axis]:rpg.ranks[axis]-1},reviewed:rebuildReviewKey(rpg,fitted.save.delta.athlete.createdAtMs,fitted.save.delta.matchSeq),paidCents:respecPriceCents(rpg)})).toBe('applied');
 const rebuilt=await prime.open();expect(rebuilt.save.delta.last?.primeQuickV1).toEqual(form);
 expect(rebuilt.save.rpg!.ranks[axis]).toBe(rpg.ranks[axis]-1);
 // Protected Arena stays exact baseline, not a Prime marked Quick.
 const arena=prepareDeltaMatch(rebuilt.save.delta,true,'balanced','glass').draft;
 expect(arena).toBeDefined();
 expect(await prime.write(rebuilt,{type:'prepare',args:[true,'balanced','glass',false]})).toBe('applied');
 const protectedDraft=(await prime.open()).save.delta.draft!;
 expect(protectedDraft.primeQuickV1).toBeUndefined();expect(protectedDraft.choices).toEqual(arena!.choices);
});
