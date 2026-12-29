/** Generate only disposable QA signed careers using actual live recorder/replay
 * settlement under current release laws. No direct athlete, archive, claim or
 * save edits. Strict time/set bound. Never run against user storage. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {newGame} from '../economy-pilot/playable';
import {MemoryAuthority} from '../../src/experimental/liveSettlement/authority';
import type {ClaimRow} from '../../src/experimental/liveSettlement/claims';
import {preparedLiveSetup} from '../../src/experimental/liveSettlement/deltaAdapter';
import {LiveMatchRecorder} from '../../src/experimental/liveSettlement/record';
import {CONVERGENCE_SCALE} from '../../src/experimental/livePractice/sportingSetup';
import {CANDIDATE_SLOT} from '../../src/experimental/liveSettlement/candidateSave';
import {canPlayChampion,prepareDeltaMatch} from '../../src/experimental/w19/deltaEngine';
import {availableSp} from '../../src/lib/legacies/progression';
import {FRONTIERS} from '../../src/experimental/w181/idleBattlerEngine';
const out=process.argv[2]; assert(out&&path.isAbsolute(out)&&out.includes('critical-path/atlas-screen-refresh'),'Require dedicated durable screenshot QA output');
assert(fs.existsSync(out)&&!fs.readdirSync(out).some(f=>f.startsWith('actual-')),'Output must not overwrite signed carriers');
const seed=1796800400000, a=new MemoryAuthority(),career=newGame(a,'rpg3',false,false,2,true,true,true,true,false),claims:ClaimRow[]=[];
const startAt=Date.now(), maxMs=100000,maxSets=110;
let current=await career.open(seed); let crown=false;
const save=async(name:string)=>{const row=await a.read(CANDIDATE_SLOT);assert(row);fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify({row,claims}));console.log('saved',name,'seq',current.save.delta.matchSeq,'claims',claims.length);};
for(let n=1;n<=maxSets && Date.now()-startAt<maxMs;n++){
 // Spend only actually earned points, through the game's legal write path.
 let count=0;
 while(availableSp(current.save.rpg!)>0&&count++<12){
   const axis=(['agility','control','power'] as const)[(claims.length+count)%3]!;
   const written=await career.writeSnapshot(current,{type:'allocate',axis},seed+n*1000);
   if(written.status!=='applied')break;current=written.snapshot;
 }
 const d=current.save.delta,late=d.cleared>=FRONTIERS.length,champ=canPlayChampion(d),plan='balanced' as const;
 const action=late?{type:'prepare' as const,args:[false,plan,undefined,false,prepareDeltaMatch(d,false,plan).draft?.rivalName] as const,postCrownLive:true as const}:{type:'prepare' as const,args:[champ,plan,undefined,false] as const};
 // Existing tuple API requires mutable args.
 const ready=await career.writeSnapshot(current,{...action,args:[...action.args]} as Parameters<typeof career.writeSnapshot>[1],seed+n*1000);
 if(ready.status!=='applied'){console.log('stop: refused',n,ready.status);break;}current=ready.snapshot;
 const setup=preparedLiveSetup(current.save.delta,current.save.rpg);assert(setup);
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);let i=0;
 while(!rec.finished){
   const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null,null);rec.complete(p);i++;
   if(n===9&&i===2&&!rec.finished){assert.equal(await career.write(current,{type:'checkpoint',checkpoint:rec.checkpoint()}),'applied');current=await career.open(seed+n*1000);await save('actual-interrupted-8');}
 }
 const record=rec.build(),reservation=current.save.reservation!;assert.equal(await career.write(current,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record}),'applied');
 const result=await career.settle(record,reservation);assert.equal(result.status,'applied');const claim=await a.claim(record.slot);assert(claim&&claim.state==='applied');claims.push(claim);
 current=await career.open(seed+n*1000);assert.equal(current.save.delta.matchSeq,n);assert.equal(claims.length,n);
 console.log(n,'clear',current.save.delta.cleared,'winner',record.outcome.winner,'points',record.outcome.scoredPoints);
 if([1,8,30,36,60,110].includes(n))await save('actual-'+n);
 if(!crown&&current.save.delta.cleared>=FRONTIERS.length){crown=true;await save('actual-crown-entry');}
 if(crown&&n>=36){await save('actual-crown-late');break;}
}
console.log('end',current.save.delta.matchSeq,'clear',current.save.delta.cleared,'elapsedMs',Date.now()-startAt);
