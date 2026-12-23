import { expect,it,vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeClockCandidate } from './candidateSave';
import { incExtension } from '../incrementalV02/extension';
import { settledHistory } from './settledHistory';
import type {LiveMatchRecord} from './record';

const make=(store:MemoryAuthority,manual=false)=>new CandidateCareer(store,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
 integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
 visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,upgradeTarget:2,manualServiceCareer:manual});

it('does not accept a malformed envelope or a profile mismatch on the optional clock path', async()=>{
 const store=new MemoryAuthority(),game=make(store);
 const f=await game.open(1796800400000);
 expect(await decodeClockCandidate(JSON.stringify({...JSON.parse(f.row.payload),checksum:'invalid'}))).toBeNull();
 expect(await decodeClockCandidate(f.row.payload)).toBeNull(); // no experimental profile requested
 const wrong=make(store,true);
 expect(await wrong.write(f,{type:'advance',now:f.save.delta.clockMs+2000})).toBe('rejected');
 expect((await store.read(CANDIDATE_SLOT))?.payload).toBe(f.row.payload);
});

it.skipIf(!process.env.PADEL_CLOCK_SIGNED_CARRIER)('validates fresh history per write, preserves the committed row across a verification race, and reopens',async()=>{
 const carrier=JSON.parse(readFileSync(process.env.PADEL_CLOCK_SIGNED_CARRIER!,'utf8'));
 const a=new MemoryAuthority(),b=new MemoryAuthority();for(const x of [a,b])await x.adopt(CANDIDATE_SLOT,carrier.row.payload);
 const g=make(a),control=make(b),s=await g.open(),c=await control.open();
 const now=s.save.delta.clockMs+2000;
 const expected=await control.writeSnapshot(c,{type:'advance',now});
 expect(expected.status).toBe('applied');
 if(expected.status!=='applied')throw Error('missing control');
 let release: (()=>void)|undefined;
 let calls=0;
 class HeldVerifier extends EventTarget {
   postMessage(record:LiveMatchRecord,ports:MessagePort[]) {
     calls++;const copy=structuredClone(record);
     release=()=>{ports[0].postMessage(settledHistory(copy));ports[0].close();};
   }
   terminate(){}
 }
 vi.stubGlobal('Worker',HeldVerifier);
 try{
   const task=g.writeSnapshot(s,{type:'advance',now});
   expect(calls).toBe(1);release!();
   const applied=await task;expect(applied.status).toBe('applied');
   if(applied.status!=='applied')throw Error('missing candidate');
   expect(applied.snapshot.row).toEqual(expected.snapshot.row);
   expect((await g.open()).save.result).toEqual(s.save.result);
   const stale=g.writeSnapshot(applied.snapshot,{type:'advance',now:now+2000});
   expect(calls).toBe(2);
   const newer=await a.commit(CANDIDATE_SLOT,applied.snapshot.row.rev,applied.snapshot.row.payload);
   expect(newer.ok).toBe(true);release!();
   expect((await stale).status).toBe('stale');
   expect((await a.read(CANDIDATE_SLOT))?.payload).toEqual(expected.snapshot.row.payload);
 }finally{vi.unstubAllGlobals();}
});
