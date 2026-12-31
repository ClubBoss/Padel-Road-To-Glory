import { writeFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { careerOptions } from '../../../scripts/economy-pilot/playable';
import { incExtension } from '../incrementalV02/extension';
import { deltaFrontier } from '../w19/deltaEngine';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { careerFiles } from './careerFile';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { ResultWorld } from '../careerWorld/CareerWorld';
import { settledFact } from '../careerWorld/model';
import { resultRecognition } from '../careerWorld/resultRecognition';
import type { IncSave } from '../incrementalV02/extension';
const make=(a:MemoryAuthority)=>new CandidateCareer(a,true,true,
 incExtension('phase2-200',2,'rpg3',true,true,true,false,true,false,true,false,true),true,false,{
 ...careerOptions,economyPilot:true,incremental3:true,upgradeTarget:2,a633Career:2,clubRevisit:true,premiumJourney:3,controlJourney:true,visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
 unifiedPremiumTestV1:1,unifiedCareerWorldV1:1,club4ChangeoverV1:1,racketRolesV1:1,rarityOverlapV1:1,worldDrawV1:1,regionalRotationV1:1,manualServiceCareer:6,clubSeasonV1:1
 });
const start=new Date(2026,11,28,12).getTime();
const empty=()=>({length:0,key:()=>null,getItem:()=>null,setItem:()=>{},removeItem:()=>{}});
it('recognizes an actual signed ordinary win, reloads exactly, retains Details, and exports valid pending/settled copies for native visual proof',async()=>{
 const a=new MemoryAuthority(),c=make(a);let cur=await c.open(start);
 const files=careerFiles(c,'normal','e6',()=>{},empty);
 let seen=0;
 for(let i=0;i<24;i++){
   const current=cur.save.delta, rivals=deltaFrontier(current).ordinaryRivals;
   const chosen=rivals.find(r=>!current.world?.rivals[r.name]?.won)??rivals[i%rivals.length]!;
   const ready=await c.writeSnapshot(cur,{type:'prepare',args:[false,'balanced',undefined,false,chosen.name]},start+i*3_600_000);
   expect(ready.status).toBe('applied');if(ready.status!=='applied')throw Error('prepare');
   const recorder=new LiveMatchRecorder(preparedLiveSetup(ready.snapshot.save.delta,ready.snapshot.save.rpg)!,CONVERGENCE_SCALE);
   while(!recorder.finished){const p=recorder.newPoint();while(!p.result&&recorder.withinBudget(p))p.step(null,null);recorder.complete(p);}
   const record=recorder.build(),reservation=ready.snapshot.save.reservation!;
   expect(await c.write(ready.snapshot,{type:'checkpoint',checkpoint:recorder.checkpoint(),finished:record})).toBe('applied');
   const pending=await files.save();
   expect((await c.settle(record,reservation,start+i*3_600_000)).status).toBe('applied');
   cur=await c.open();const saved=cur.save as IncSave,state=saved.delta,inc=saved.inc!;
   const old=JSON.stringify(saved),fact=settledFact({delta:state,result:{source:'live',record}}),recognition=resultRecognition(state,inc.world!,fact);
   const visible=renderToStaticMarkup(<ResultWorld part="advice" state={state} inc={inc} record={record} ru={false}/>);
   if(!fact?.won)expect(visible).not.toContain('cw-earned-recognition');
   if(recognition&&visible.includes('cw-earned-recognition')){
     expect(visible.match(/data-testid="cw-earned-recognition"/g)).toHaveLength(1);
     expect(visible).toContain(recognition.title);
     expect(renderToStaticMarkup(<ResultWorld part="rest" state={state} inc={inc} record={record} ru={false}/>)).not.toContain('cw-earned-recognition');
     expect(JSON.stringify(saved)).toBe(old);
     expect((await c.settle(record,reservation,start+i*3_600_000)).status).not.toBe('applied');
     expect((await c.open()).save).toEqual(saved);
     const output=process.env.E6_NATIVE_EXPORT;
     if(output){
       writeFileSync(output+'-pending.json',pending.text);writeFileSync(output+'-settled.json',(await files.save()).text);
       writeFileSync(output+'-metrics.json',JSON.stringify({seq:state.matchSeq,wins:state.wins,rival:fact!.rival,score:[fact!.gamesFor,fact!.gamesAgainst],recognition},null,2));
     }
     seen++;
     if(recognition.kind==='three-pairs'||i>=7)break;
   }
 }
 expect(seen).toBeGreaterThan(0);
},120000);
