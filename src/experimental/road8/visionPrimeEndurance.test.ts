import {expect,it} from 'vitest';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {incExtension} from '../incrementalV02/extension';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {D23_VISION_PRIME_ENDURANCE_KERNEL,D23_VISION_PRIME_PHYSICAL_KERNEL,LiveMatchRecorder,verifyLiveRecord} from '../liveSettlement/record';
import {CONVERGENCE_SCALE,setupBuilds,validStaminaCareerSetup} from '../livePractice/sportingSetup';
import {primeThreshold} from '../longTerm/athletePrime';
import {primeRecoveryPermille} from '../longTerm/primeEndurance';
import {freshRpg} from '../../lib/legacies/progression';
import {fullStamina,staminaAfterAttempt} from '../livePractice/unifiedStamina';
import {PracticePoint,RACKET_UNIFIED_STAMINA_V2,type PracticeEvent} from '../livePractice/simulation';
import {LiveSet} from '../livePractice/liveSet';
const base={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
 techniqueMastery:true,athleteDevelopment:3 as const,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2 as const,premiumJourney:3 as const,controlJourney:true};
const make=(a:MemoryAuthority,version:3|4)=>new CandidateCareer(a,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...base,visionLongTerm:version});
it('isolates v4 career, pre-Prime ordinary Live is exactly physical v3; settles and reloads only with its new record identity',async()=>{
 const a=new MemoryAuthority(),g=make(a,4),initial=await g.open(1796800400000);
 expect(initial.save.visionLongTermV1).toBe(4);
 await expect(make(a,3).open()).rejects.toThrow();
 expect(await make(a,3).reset(initial.row.rev)).toBe('rejected');
 const b=new MemoryAuthority(),old=await make(b,3).open(1796800400000);
 await expect(make(b,4).open()).rejects.toThrow();
 expect(await g.write(initial,{type:'prepare',args:[false,'balanced',undefined,false,'Mia & Leo']})).toBe('applied');
 const reserved=await g.open(),setup=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
 expect(setup.primeSportV1).toBe(3);expect(setup.primeRecoveryV1).toBe(1000);
 const control=preparedLiveSetup({...reserved.save.delta,draft:{...reserved.save.delta.draft!,primeSportV1:2}},reserved.save.rpg)!;
 expect(setupBuilds(setup,CONVERGENCE_SCALE)).toEqual(setupBuilds(control,CONVERGENCE_SCALE));
 for(const bad of [999,1251,1000.2])expect(validStaminaCareerSetup({...setup,primeRecoveryV1:bad},CONVERGENCE_SCALE)).toBe(false);
 expect(validStaminaCareerSetup({...control,primeRecoveryV1:1000},CONVERGENCE_SCALE)).toBe(false);
 const x=new LiveMatchRecorder(setup,CONVERGENCE_SCALE),y=new LiveMatchRecorder(control,CONVERGENCE_SCALE);
 while(!x.finished&&!y.finished){const p=x.newPoint(),q=y.newPoint();while(!p.result&&x.withinBudget(p))p.step(null);while(!q.result&&y.withinBudget(q))q.step(null);
  expect(p.events).toEqual(q.events);expect(p.result).toEqual(q.result);x.complete(p);y.complete(q);}
 const signed=x.build(),prior=y.build();
 expect(signed.kernelVersion).toBe(D23_VISION_PRIME_ENDURANCE_KERNEL);expect(prior.kernelVersion).toBe(D23_VISION_PRIME_PHYSICAL_KERNEL);
 expect(signed.outcome).toEqual(prior.outcome);expect(signed.attempts).toEqual(prior.attempts);
 expect(verifyLiveRecord(signed).ok).toBe(true);expect(verifyLiveRecord(prior).ok).toBe(true);
 expect(verifyLiveRecord({...signed,kernelVersion:D23_VISION_PRIME_PHYSICAL_KERNEL}).ok).toBe(false);
 // Controlled late recovery against this same lawful prepared court; not an earned late save.
 const modeled=new LiveMatchRecorder({...setup,primeRecoveryV1:1166},CONVERGENCE_SCALE);
 while(!modeled.finished){const point=modeled.newPoint();while(!point.result&&modeled.withinBudget(point))point.step(null);modeled.complete(point);}
 const hypothetical=modeled.build();
 expect(verifyLiveRecord(hypothetical).ok).toBe(true);
 expect(verifyLiveRecord({...hypothetical,setup:{...hypothetical.setup,primeRecoveryV1:1167}}).ok).toBe(false);
 // Standalone replay legality does not grant entitlement to a mismatching career reservation.
 expect(await g.write(reserved,{type:'checkpoint',checkpoint:modeled.checkpoint(),finished:hypothetical})).toBe('rejected');

 expect(await g.write(reserved,{type:'checkpoint',checkpoint:x.checkpoint(),finished:signed})).toBe('applied');
 expect((await g.settle(signed,reserved.save.reservation!)).status).toBe('applied');
 expect((await make(a,4).open()).save.delta.matchSeq).toBe(1);
 await expect(make(a,3).open()).rejects.toThrow();
 expect(old.save.visionLongTermV1).toBe(3);
});
it('bounded recovery is earned-XP and invested-Endurance dependent; observed late reserve changes a matched overhead, never Manual target',()=>{
 const rpg={...freshRpg(),athleteDevelopmentV1:3 as const,xp:primeThreshold(47),ranks:{power:3,agility:2,control:2,endurance:4}};
 expect(primeRecoveryPermille({...rpg,xp:160})).toBe(1000);
 expect(primeRecoveryPermille({...rpg,ranks:{...rpg.ranks,endurance:0}})).toBe(1000);
 expect(primeRecoveryPermille({...rpg,xp:primeThreshold(2)})).toBe(1011);
 expect(primeRecoveryPermille({...rpg,xp:primeThreshold(30)})).toBe(1125);
 expect(primeRecoveryPermille(rpg)).toBe(1166);
 expect(primeRecoveryPermille({...rpg,xp:primeThreshold(1000)})).toBe(1250);
 // Reuse the prior H62 natural observed late reserve, not an earned Prime47 career or win-rate claim.
 const observed=.4082093865378509;
 const actors=(['alex','mateo','mia','leo'] as const).map(id=>({id,staminaV1:observed}));
 const old=staminaAfterAttempt(actors,true),next=staminaAfterAttempt(actors,true,{alex:primeRecoveryPermille(rpg)});
 expect(next.alex-old.alex).toBeGreaterThan(.03);
 expect(next.mateo).toBe(old.mateo);expect(next.mia).toBe(old.mia);expect(next.leo).toBe(old.leo);
 const fresh=actors.map(a=>({...a,staminaV1:1}));
 expect(staminaAfterAttempt(fresh,true,{alex:1250})).toEqual(fullStamina());
 // Same incoming tick-449 overhead from the established H62 matched contact witness.
 function contact(reserve:number,manual:boolean){
  const serve=new LiveSet().next();
  const p=new PracticePoint('serve',16,undefined,{alex:{power:5,agility:5,control:5}},'near',serve,RACKET_UNIFIED_STAMINA_V2,undefined,undefined,fullStamina());
  for(let tick=0;tick<448;tick++)p.step(null,null);
  p.athletes[0]!.staminaV1=reserve;
  if(manual)Object.assign(p,{aimIntent:{x:-.55,y:-.55},aimUntil:449});
  p.step(null,null);
  return p.events.slice().reverse().find((e):e is Extract<PracticeEvent,{kind:'stroke'}>=>e.kind==='stroke'&&e.actor==='alex'&&e.tick===449)!;
 }
 const autoOld=contact(old.alex,false),autoNew=contact(next.alex,false),manualOld=contact(old.alex,true),manualNew=contact(next.alex,true);
 expect(autoNew.speed).toBeGreaterThan(autoOld.speed+.2);
 expect(manualNew.requested).toBe(manualOld.requested);
 expect(manualNew.target).toEqual(manualOld.target);
 expect(manualNew.speed).toBeGreaterThan(manualOld.speed);
 if(process.env.PRIME_ENDURANCE_EVIDENCE)process.stdout.write('Prime endurance controlled recovery '+JSON.stringify({permille:primeRecoveryPermille(rpg),old:old.alex,next:next.alex,autoSpeed:[autoOld.speed,autoNew.speed],manualSpeed:[manualOld.speed,manualNew.speed]})+'\n');
});
