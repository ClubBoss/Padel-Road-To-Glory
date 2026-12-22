import {expect,it} from 'vitest';
import {FRONTIERS} from '../w181/idleBattlerEngine';
import {admittedClubOrdinaryPair,readClubRevisitMark,validClubRevisitAxes,veteranRevisitRival,eligibleClubRevisitPairs} from './clubRevisit';
import {isNamedOrdinaryPair} from '../livePractice/heroMasteryV1';
import {createDelta} from '../w19/deltaEngine';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer,type CandidateAction} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';

it('requires explicit marker for earlier named roster, preserves all Arena peers as the difficulty floor',()=>{
 const last=FRONTIERS.length-1;
 for(const club of FRONTIERS.slice(0,last))for(const pair of club.ordinaryRivals){
   const v=veteranRevisitRival(club.index,pair.name)!;
   const setup={frontierIndex:last,rivalName:pair.name,champion:false,clubRevisitV1:{version:1 as const,club:club.index}};
   expect(isNamedOrdinaryPair(last,pair.name)).toBe(false);
   expect(admittedClubOrdinaryPair({frontierIndex:last,rivalName:pair.name,champion:false})).toBe(false);
   expect(admittedClubOrdinaryPair(setup)).toBe(true);
   for(const p of FRONTIERS[last]!.ordinaryRivals)for(const axis of ['power','agility','control'] as const){
     expect(v.axes[axis]).toBeGreaterThanOrEqual(p.axes[axis]);
   }
   expect(v.axes.power-v.axes.control).toBe(pair.axes.power-pair.axes.control);
   expect(validClubRevisitAxes(setup,v.axes)).toBe(true);
   expect(validClubRevisitAxes(setup,pair.axes)).toBe(false);
   expect(admittedClubOrdinaryPair({...setup,champion:true})).toBe(false);
 }
 expect(readClubRevisitMark({version:1,club:last})).toBeUndefined();
 expect(readClubRevisitMark({version:1,club:0,extra:1})).toBeUndefined();
 expect(eligibleClubRevisitPairs(createDelta(1796800400000))).toEqual([]);
});

it('requires separate top-level profile marker, rejects ordinary and other pilot rows',async()=>{
 const make=(a:MemoryAuthority,clubRevisit:boolean)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2),true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
  techniqueMastery:true,athleteDevelopment:3,clubRevisit
 });
 const a=new MemoryAuthority(),g=make(a,true);
 const s=await g.open(1796800400000);
 expect(s.save.clubRevisitV1).toBe(1);
 await expect(make(a,false).open(1796800400000)).rejects.toThrow();
 const other=new MemoryAuthority(),ordinary=await make(other,false).open(1796800400000);
 await expect(make(other,true).open(1796800400000)).rejects.toThrow();
 expect((await make(other,false).open(1796800400000)).row.payload).toBe(ordinary.row.payload);
 const prep:CandidateAction={type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo'],postCrownLive:true,revisitClub:0};
 expect(await g.write(s,prep)).toBe('rejected');
 expect(await make(other,false).write(ordinary,prep)).toBe('rejected');
 expect((await g.open(1796800400000)).row.payload).toBe(s.row.payload);
});
