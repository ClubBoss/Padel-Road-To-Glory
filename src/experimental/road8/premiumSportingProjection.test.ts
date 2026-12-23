import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {expect,it} from 'vitest';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CANDIDATE_SLOT} from '../liveSettlement/candidateSave';
import {preparedLiveSetup} from '../liveSettlement/deltaAdapter';
import {incExtension} from '../incrementalV02/extension';
import {sportingWarmup,sportingWarmupPoint,sportingWarmupRally} from '../livePractice/sportingWarmup';
import {CONVERGENCE_SCALE,executionForSetup,setupBuilds} from '../livePractice/sportingSetup';
import {PracticePoint} from '../livePractice/simulation';
import {fullStamina} from '../livePractice/unifiedStamina';
import {veteranPartnerGrowth} from '../longTerm/partnerVeteranGrowth';

const make=(authority:MemoryAuthority)=>new CandidateCareer(authority,true,true,incExtension('phase2-200',2,'rpg3'),true,false,{
  integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,
  techniqueMastery:true,athleteDevelopment:3,clubRevisit:true,economyPilot:true,incremental3:true,a633Career:2,premiumJourney:3,controlJourney:true,
  visionLongTerm:7,rankedRosterPolicy:2,partnerGrowthV1:1,
});
const now=1796800400000;
it('makes Prime authority an explicit rehearsal context and retains the old profile',async()=>{
  const career=make(new MemoryAuthority()),fresh=await career.open(now);
  const {delta,rpg}=fresh.save;
  const target={rivalName:'Mia & Leo',ordinaryName:'Mia & Leo',champion:false,live:true};
  expect(sportingWarmup(delta,rpg!,target,'balanced','right','a633-v2',false,true)).toBeUndefined();
  expect(sportingWarmup(delta,rpg!,target,'balanced','right','a633',3,true)).toBeUndefined();
  expect(sportingWarmup(delta,rpg!,{...target,champion:true},'balanced','right','a633-v2',3,true)).toBeUndefined();
  const legacy=sportingWarmup(delta,rpg!,target,'balanced','right','a633-v2',3)!;
  const pilot=sportingWarmup(delta,rpg!,target,'balanced','right','a633-v2',3,true)!;
  expect(legacy.setup.primeSportV1).toBeUndefined();
  expect(pilot.setup.primeSportV1).toBe(3);
  expect(pilot.setup.primeRecoveryV1).toBe(1000);
  expect((await career.open(now)).row.payload).toBe(fresh.row.payload);
  expect(await career.write(fresh,{type:'prepare',args:[false,'balanced',undefined,false,target.rivalName],courtSideV1:'right'})).toBe('applied');
  expect(pilot.setup).toEqual(preparedLiveSetup((await career.open(now)).save.delta,rpg));
});

it.skipIf(!process.env.PADEL_PREMIUM4_PROJECTION_CARRIER)('same actual earned veteran pair contact in rehearsal and the authoritative next ordinary match',async()=>{
  const bytes=readFileSync(process.env.PADEL_PREMIUM4_PROJECTION_CARRIER!);
  expect(createHash('sha256').update(bytes).digest('hex')).toEqual('b94fc6065d3840237402ecbe64143d2e199245e1da50e32e89dc9a51bdc5517f');
  const input=JSON.parse(bytes.toString('utf8'));
  expect(input.claims).toHaveLength(11);
  const authority=new MemoryAuthority();await authority.adopt(CANDIDATE_SLOT,input.row.payload);
  const career=make(authority),earned=await career.open();
  const {delta,rpg}=earned.save;
  expect(delta.matchSeq).toBe(131);expect(delta.preparedAxis).toBeUndefined();
  expect(veteranPartnerGrowth(delta,delta.athlete.selectedPartnerId)).toBeTruthy();
  const target={rivalName:'Bruno & Alba',ordinaryName:'Bruno & Alba',champion:false,live:false,postCrownOrdinaryLive:true as const};
  const old=sportingWarmup(delta,rpg!,target,'patient_defense','right','a633-v2',3)!;
  const pilot=sportingWarmup(delta,rpg!,target,'patient_defense','right','a633-v2',3,true)!;
  expect(pilot.setup.partnerGrowthV1?.played).toBe(131);
  expect(pilot.setup.athletes[1].effective.power).toBeGreaterThan(old.setup.athletes[1].effective.power);
  expect(old.setup.partnerGrowthV1).toBeUndefined();
  expect(old.setup.primeSportV1).toBeUndefined();
  expect((await career.open()).row.payload).toBe(earned.row.payload);
  expect(await career.write(earned,{type:'prepare',args:[false,'patient_defense',undefined,false,target.rivalName],postCrownLive:true,courtSideV1:'right'})).toBe('applied');
  const reserved=await career.open(),actual=preparedLiveSetup(reserved.save.delta,reserved.save.rpg)!;
  expect(pilot.setup).toEqual(actual);
  expect(pilot.builds).toEqual(setupBuilds(actual,CONVERGENCE_SCALE));
  // Fixed legal receiving feed, same actual frozen build and deterministic kernel.
  // Rehearsal deliberately starts with full stamina and never settles a career set.
  const loaded={...pilot,sportingWarmupRole:'cover' as const};
  const rally=sportingWarmupRally(loaded,'reach',0);
  const rehearsal=sportingWarmupPoint(loaded,'reach',0);
  const reference=new PracticePoint('serve',rally.seed,actual.styles,setupBuilds(actual,CONVERGENCE_SCALE),'near',rally.serve,
    executionForSetup(actual,CONVERGENCE_SCALE),undefined,actual.opponentPolicyV1,fullStamina());
  const oldPoint=sportingWarmupPoint({...old,sportingWarmupRole:'cover'},'reach',0);
  for(const p of [rehearsal,reference,oldPoint])while(!p.result&&p.tick<1800)p.step(null);
  expect(rehearsal.result).toBeTruthy();
  expect(rehearsal.events).toEqual(reference.events);
  const contact=rehearsal.events.find(e=>e.kind==='stroke'&&e.actor==='mateo'&&e.incoming>0);
  expect(contact).toBeTruthy();
  expect(rehearsal.events).not.toEqual(oldPoint.events);
  expect((await career.open()).save.delta.matchSeq).toBe(131);
  if(process.env.PADEL_PREMIUM4_PROJECTION_CARRIER)process.stdout.write('PREMIUM_SPORTING_PROJECTION '+JSON.stringify({
    seq:delta.matchSeq,rival:target.rivalName,old:old.setup.athletes[1].effective,projected:actual.athletes[1].effective,
    prime:actual.primeFormV1,recovery:actual.primeRecoveryV1,rehearsalContact:contact,actualIdentical:true,unchangedCareerSeq:131})+'\n');
});
