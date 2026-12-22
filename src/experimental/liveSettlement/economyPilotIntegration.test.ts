import {expect,it} from 'vitest';
import {MemoryAuthority} from './authority';
import {CANDIDATE_SLOT} from './candidateSave';
import {preparedLiveSetup} from './deltaAdapter';
import {LiveMatchRecorder,verifyLiveRecord} from './record';
import {CONVERGENCE_SCALE} from '../livePractice/sportingSetup';
import {newGame} from '../../../scripts/economy-pilot/playable';
import {incExtension,type IncSave} from '../incrementalV02/extension';
import {validArchive} from '../bplus/archive';

it('plays a real isolated standard Live pilot, settles once, reloads and refuses old economy',async()=>{
 const store=new MemoryAuthority(), g=newGame(store,true), start=await g.open(1796800400000);
 expect(start.save.delta.archive?.economyPilotV1).toBe(1);
 const pay=await g.write(await g.open(),{type:'ext',op:{op:'buy',track:'power',count:1}});
 expect(pay).toBe('applied');
 const training=await g.open();
 expect(start.save.delta.athlete.economy.cashCents-training.save.delta.athlete.economy.cashCents).toBe(600);
 expect(await g.write(training,{type:'prepare',args:[false,'balanced']})).toBe('applied');
 const q=await g.open(), setup=preparedLiveSetup(q.save.delta,q.save.rpg)!;
 expect(setup).toMatchObject({unifiedAlphaV1:1,economyPilotV1:1});
 expect(setup.a633CareerV1).toBeUndefined();
 const rec=new LiveMatchRecorder(setup,CONVERGENCE_SCALE);
 while(!rec.finished){
   const p=rec.newPoint();while(!p.result&&rec.withinBudget(p))p.step(null);rec.complete(p);
 }
 const record=rec.build();
 expect(verifyLiveRecord(record)).toMatchObject({ok:true});
 expect(await g.write(q,{type:'checkpoint',checkpoint:rec.checkpoint(),finished:record})).toBe('applied');
 expect(await g.settle(record,q.save.reservation!)).toMatchObject({status:'applied'});
 expect(await g.settle(record,q.save.reservation!)).toMatchObject({status:'duplicate'});
 const restored=await newGame(store,true).open();
 expect(restored.save.delta.matchSeq).toBe(1);
 expect(restored.save.rpg?.earnedSets.filter(x=>x===record.matchId)).toHaveLength(1);
 expect(restored.save.result?.source).toBe('live');
 expect(validArchive(restored.save.delta)).toBe(true);
 const old=newGame(store,false);await expect(old.open()).rejects.toThrow();
 expect((await store.read(CANDIDATE_SLOT))?.payload).toBe(restored.row.payload);
 const next=incExtension('phase2-200',2,true).reconcile(restored.save) as IncSave;
 expect(next.inc?.bankCents).toBe((restored.save as IncSave).inc?.bankCents);
},20000);
