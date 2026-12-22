import { expect,it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { incExtension } from '../incrementalV02/extension';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { deltaFrontier } from '../w19/deltaEngine';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, hasRawEconomyPilot } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder } from './record';
import { restoreCheckpoint } from './isolation';

const profile={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const make=(store:MemoryAuthority,pilot:boolean)=>
  new CandidateCareer(store,true,true,incExtension('phase2-200',2,pilot),true,false,{...profile,economyPilot:pilot});
const decode=(raw:string,pilot:boolean)=>decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,pilot);
const now=1796800400000;

function mutateEnvelope(raw:string,mutate:(p:Record<string,unknown>)=>void):string{
  const p=JSON.parse(JSON.parse(raw).payload);
  mutate(p);
  const payload=JSON.stringify(p);
  return JSON.stringify({payload,checksum:computeChecksum(payload)});
}

it('requires exact binding and preserves the independent current economy row',async()=>{
  const store=new MemoryAuthority(), controlStore=new MemoryAuthority();
  const pilot=make(store,true), control=make(controlStore,false);
  const p=await pilot.open(now), c=await control.open(now);
  expect(p.save.economyPilotV1).toBe(1);
  expect(p.save.delta.archive?.economyPilotV1).toBe(1);
  expect(decode(p.row.payload,true)).not.toBeNull();
  expect(decode(p.row.payload,false)).toBeNull();
  expect(decode(c.row.payload,true)).toBeNull();
  expect(decode(c.row.payload,false)).not.toBeNull();
  const noEnvelopeMark=mutateEnvelope(p.row.payload,p=>delete p.economyPilotV1);
  expect(hasRawEconomyPilot(noEnvelopeMark)).toBe(true);
  expect(decode(noEnvelopeMark,false)).toBeNull();
  expect(decode(noEnvelopeMark,true)).toBeNull();
  const falseEnvelopeMark=mutateEnvelope(p.row.payload,p=>{p.economyPilotV1=0;});
  expect(decode(falseEnvelopeMark,true)).toBeNull();
  await expect(make(store,false).open(now)).rejects.toThrow();
  await expect(make(controlStore,true).open(now)).rejects.toThrow();
  expect(await make(store,false).reset(p.row.rev,now)).toBe('rejected');
  expect(await make(controlStore,true).reset(c.row.rev,now)).toBe('rejected');
  expect(await make(store,false).recoverCorrupt(now)).toBe('rejected');
  expect((await store.read(CANDIDATE_SLOT))?.payload).toBe(p.row.payload);
  expect((await controlStore.read(CANDIDATE_SLOT))?.payload).toBe(c.row.payload);
});

it('adds the pilot marker to frozen sporting setup and refuses cross-profile checkpoints',async()=>{
  const store=new MemoryAuthority(), pilot=make(store,true);
  let {save,row}=await pilot.open(now);
  const rival=deltaFrontier(save.delta).ordinaryRivals[0]!.name;
  const result=await pilot.writeSnapshot({save,row},{type:'prepare',args:[false,'balanced',undefined,false,rival]});
  expect(result.status).toBe('applied');
  if(result.status!=='applied')throw new Error('prepare was not applied');
  ({save,row}=result.snapshot);
  const setup=preparedLiveSetup(save.delta,save.rpg)!;
  expect(setup.economyPilotV1).toBe(1);
  const cp=new LiveMatchRecorder(setup,CONVERGENCE_SCALE).checkpoint();
  expect(cp.economyPilotV1).toBe(1);
  const controlCheckpoint={...cp};
  delete (controlCheckpoint as {economyPilotV1?:1}).economyPilotV1;
  expect(restoreCheckpoint(controlCheckpoint,setup,CONVERGENCE_SCALE)).toBeNull();
  expect(restoreCheckpoint(cp,setup,CONVERGENCE_SCALE)).not.toBeNull();
});
