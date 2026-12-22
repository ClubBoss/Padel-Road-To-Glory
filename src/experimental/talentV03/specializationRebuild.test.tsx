import {it,expect} from 'vitest';
import {renderToStaticMarkup} from 'react-dom/server';
import {freshRpg,availableSp,allocate,techniqueLearnedV1,toggleTechniqueV1,techniqueAccessV1} from '../../lib/legacies/progression';
import {rebuildRanks,rebuildReviewKey,validRebuildReceipt} from '../../lib/legacies/specializationRebuild';
import {validRpg,CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {MemoryAuthority} from '../liveSettlement/authority';
import {incExtension} from '../incrementalV02/extension';
import {SpecializationRebuildPanel} from './SpecializationRebuildPanel';
const now=1796800400000;
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,premiumJourney:true};
const make=(a:MemoryAuthority,enabled:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,specializationRebuild:enabled});
it('returns exact paid points, unequips newly ineligible techniques and retains earned knowledge',()=>{
 // Authored reducer fixture; not a human, career or signed match witness.
 const ids=Array.from({length:16},(_,i)=>i===0?'123456789abcde':'quick:'+i);
 const before={...freshRpg(),xp:160,sets:16,earnedSets:ids,techniqueProfileV1:'ordinary-techniques-v1' as const,athleteDevelopmentV1:3 as const,techniqueOrdinaryMatch:ids[0]!,
 ranks:{power:2,agility:2,control:2,endurance:0},learnedAngle:true,activeAngle:true,learnedNetRush:true as const,activeNetRush:true as const};
 expect(validRpg(before)).toBe(true);expect(availableSp(before)).toBe(0);
 const next=rebuildRanks(before,{...before.ranks,agility:0,control:0})!;
 expect(validRpg(next)).toBe(true);
 expect(availableSp(next)).toBe(6);
 expect(techniqueLearnedV1(next,'soft_angle')).toBe(true);
 expect(techniqueLearnedV1(next,'net_rush')).toBe(true);
 expect(techniqueAccessV1(next,'net_rush')).toBe(false);
 expect(toggleTechniqueV1(next,'net_rush')).toBe(next);
 const trained=allocate(next,'agility');
 expect(techniqueAccessV1(trained,'net_rush')).toBe(true);
 expect(availableSp(toggleTechniqueV1(trained,'net_rush'))).toBe(4);
 expect(rebuildRanks(next,{...next.ranks,power:0})).toBeUndefined();
 expect(rebuildRanks(before,{...before.ranks,power:3})).toBeUndefined();
 expect(rebuildRanks(before,{...before.ranks,power:-1})).toBeUndefined();
 expect(validRebuildReceipt({...next,rebuildReceiptV1:{...next.rebuildReceiptV1!,seq:17}})).toBe(false);
 expect(validRpg({...next,activeNetRush:true})).toBe(false);
});
it('fresh profile is isolated from ordinary Journey, and rebuild cannot be used before Crown',async()=>{
 const a=new MemoryAuthority(),g=make(a,true),fresh=await g.open(now);
 expect(fresh.save.specializationRebuildV1).toBe(1);
 await expect(make(a,false).open(now)).rejects.toThrow();
 const b=new MemoryAuthority(),old=await make(b,false).open(now);
 await expect(make(b,true).open(now)).rejects.toThrow();
 expect((await b.read(CANDIDATE_SLOT))?.payload).toBe(old.row.payload);
 expect(await g.write(fresh,{type:'specialization-rebuild-v1',after:fresh.save.rpg!.ranks,reviewed:rebuildReviewKey(fresh.save.rpg!,fresh.save.delta.athlete.createdAtMs,0)})).toBe('rejected');
 expect(()=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,premiumJourney:false,specializationRebuild:true})).toThrow();
 expect(renderToStaticMarkup(<SpecializationRebuildPanel rpg={fresh.save.rpg!} delta={fresh.save.delta} ru={true} blocked={true} act={()=>{}}/>)).toContain('Перестроить специализацию');
});
