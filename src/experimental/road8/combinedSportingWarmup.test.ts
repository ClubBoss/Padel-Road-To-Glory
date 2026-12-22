import {expect,it} from 'vitest';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {MemoryAuthority} from '../liveSettlement/authority';
import {incExtension} from '../incrementalV02/extension';
import {sportingWarmup} from '../livePractice/sportingWarmup';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {deltaFrontier} from '../w19/deltaEngine';
const now=1796800400000;
const common={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,cashCommission:true,premiumJourney:2 as const,a633Career:2 as const};
it('projects the same owned sporting setup for both exact combined profiles without reserving a match',async()=>{
 for(const all of [false,true]){
   const a=new MemoryAuthority(),g=new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...common,
     ...(all?{duplicateFocus:true,equipmentJourney:true,masteryJourney:true,specializationRebuild:true,controlJourney:true}:{})});
   const start=await g.open(now),state=start.save.delta,rpg=start.save.rpg!;
   const rival=deltaFrontier(state).ordinaryRivals[0]!.name;
   const target={rivalName:rival,ordinaryName:rival,champion:false,live:true};
   expect(sportingWarmup(state,rpg,target,'balanced','left','a633-v2')).toBeUndefined(); // no profile authorization
   const loaded=sportingWarmup(state,rpg,target,'balanced','left','a633-v2',true)!;
   expect(loaded?.setup).toMatchObject({a633CareerV1:2,premiumJourneyV1:2,economyPilotV1:1});
   expect(loaded.setup.equipmentJourneyV1).toBe(all?1:undefined);
   expect(loaded.setup.premiumMasteryJourneyV1).toBe(all?1:undefined);
   expect((await g.open(now)).row.payload).toBe(start.row.payload);
   expect(await g.write(start,{type:'prepare',args:[false,'balanced',undefined,false,rival],courtSideV1:'left'})).toBe('applied');
   const reserved=await g.open(now),live=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
   expect(loaded.setup).toEqual(live);
 }
});
