import { resolve } from 'node:path';
import { expect } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion } from '../w19/deltaEngine';
import type { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';

export const make=(a:MemoryAuthority,pool:boolean|2)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1,
 ...(pool?{rarityPoolV1:pool===2?2 as const:1 as const}:{})
 });
// Keep the signed Auto fixture seed identical in local and UTC CI time zones.
export const start=Date.UTC(2026,11,28,8);
export const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
export async function play(c:CandidateCareer,at:number){
 const current=await c.open();
 const ready=await c.writeSnapshot(current,{type:'prepare',args:[current.save.delta.cleared<4&&canPlayChampion(current.save.delta),'balanced',undefined,false]},at);
 expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
 const recorder=new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!,CONVERGENCE_SCALE);
 while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
 const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
 expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
 expect((await c.settle(record,reservation,at)).status).toBe('applied');
 const settled=await c.open();
 expect((await c.settle(record,reservation,at)).status).not.toBe('applied');
 expect((await c.open()).save).toEqual(settled.save);
 return settled;
}

/** CI sets neither export variable. If a caller intentionally requests both
 * optional artifacts, keep their output paths disjoint before any test runs. */
export function guardRarityExportPaths() {
  const export108=process.env.RARITY_TEST_EXPORT_108, baseline=process.env.RARITY_BASELINE_METRICS;
  if(export108&&baseline&&[resolve(export108),resolve(export108+'.metrics.json')].includes(resolve(baseline)))
    throw Error('RARITY_TEST_EXPORT_108 and RARITY_BASELINE_METRICS must use distinct output paths');
}
