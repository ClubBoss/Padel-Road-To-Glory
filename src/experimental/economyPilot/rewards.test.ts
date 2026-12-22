import { expect,it } from 'vitest';
import { incExtension } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { archiveModel,archiveTier,archivePurchaseAllowed,buyArchiveCase,equipArchiveModel,initEconomyPilot,validArchive } from '../bplus/archive';
import { advanceDelta,canPlayChampion,improveDeltaAxis,lockDeltaTactic,prepareDeltaMatch,settleDeltaMatch,deltaTourUnlocked,deltaEliteUnlocked,startDeltaTour,cancelDeltaTour,deltaTourAllowedPlans,DELTA_ARENA_EVENTS,type DeltaArenaEvent } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { pilotEarnedPP,pilotQualifiedXp,pilotRewardForSet,pilotSponsorBonusCentsH,readEconomyPilotCredits } from './rewards';
import { pilotEliteEntitledPP as modelElite,pilotLateEntitledPP as modelLate,pilotSponsorBonusCentsH as modelSponsor } from '../../../scripts/economy-pilot/rewards';

const options={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const ext=incExtension('phase2-200',2);
const axes=['power','agility','control'] as const;
const plans=['balanced','net_pressure','patient_defense'] as const;

it('only arms a fresh existing unified archive and never changes historical reward reads',async()=>{
  const c=new CandidateCareer(new MemoryAuthority(),true,true,ext,true,false,options);
  const d=(await c.open(1796800400000)).save.delta;
  expect(validArchive(d)).toBe(true);
  expect(pilotSponsorBonusCentsH(d)).toBe(0);
  const p=initEconomyPilot(d);
  expect(p).not.toBe(d);
  expect(validArchive(p)).toBe(true);
  expect(initEconomyPilot(p)).toBe(p);
  expect(initEconomyPilot({...d,matchSeq:1}).archive?.economyPilotV1).toBeUndefined();
  expect(validArchive({...p,archive:{...p.archive!,economyPilotHistory:undefined}})).toBe(false);
  expect(validArchive({...d,archive:{...d.archive!,economyPilotHistory:{wins:'',sport:[]}}})).toBe(false);
});

it.each([1796800400000,1796800400001,1796800400002])('runs the actual mixed-tour canonical settlement and purchase replay for predeclared seed %s, awards exactly modeled PP, and rejects forged chronology/balance',async(seed)=>{
  // Same deterministic 300-set career policy as offline pilot compare, but now
  // extra points are genuinely credited and can buy existing legal cases.
  const c=new CandidateCareer(new MemoryAuthority(),true,true,ext,true,false,options);
  let save=(await c.open(seed)).save;
  let d=initEconomyPilot(save.delta),rawXp=0,qualXp=0,attempts=0,tourStarts=0;
  let late=0,elite=0,purchasedAfterAward=false,tamperTested=false;
  expect(d.archive?.economyPilotV1).toBe(1);
  for(let i=1;i<=300;i++){
    d=advanceDelta(d,d.clockMs+5*60000,1,false,{autoCollect:false});
    const axis=axes[(i-1)%3]!;
    for(const a of [axis,...axes.filter(x=>x!==axis)])d=improveDeltaAxis(d,a);
    if(d.tour?.active&&attempts>=16){d=cancelDeltaTour(d);attempts=0;}
    if(d.cleared===FRONTIERS.length&&deltaTourUnlocked(d)&&!d.tour?.active){
      d=startDeltaTour(d,tourStarts%2===1?'mastery':'styles',deltaEliteUnlocked(d));
      if(d.tour?.active){tourStarts++;attempts=0;}
    }
    const champion=canPlayChampion(d);let event:DeltaArenaEvent|undefined,plan:MatchPlan=plans[(i-1)%3]!;
    if(champion&&d.cleared===FRONTIERS.length){
      const active=d.tour?.active;
      event=active?DELTA_ARENA_EVENTS.find(e=>!active.rounds.some(r=>r.event===e)):
        DELTA_ARENA_EVENTS.find(e=>!d.arenaMedals?.includes(e))??DELTA_ARENA_EVENTS[(i-1)%3];
      if(active&&event)plan=active.format==='mastery'?(event==='glass'?'patient_defense':event==='overhead'?'net_pressure':'balanced'):
        deltaTourAllowedPlans(d.tour!,event)[0]??plan;
    }
    if(d.tour?.active)attempts++;
    const prev=d,prepared=lockDeltaTactic(prepareDeltaMatch(d,champion,plan,event,Boolean(event&&d.tour?.active?.elite)),plan);
    expect(prepared.draft).toBeDefined();
    d=settleDeltaMatch(prepared,plan,true);
    expect(d.matchSeq).toBe(i);
    expect(settleDeltaMatch(d,plan)).toBe(d);
    const xp=d.wins>prev.wins?12:10;rawXp+=xp;
    if(d.archive!.eligibleSets!>prev.archive!.eligibleSets!)qualXp+=xp;
    expect(pilotQualifiedXp(d)).toBe(qualXp);
    expect(pilotSponsorBonusCentsH(d)).toBe(modelSponsor(d));
    const award=pilotRewardForSet(d,i);
    late+=award.latePP;elite+=award.elitePP;
    expect(pilotEarnedPP(d)).toBe(late+elite);
    expect(late).toBe(modelLate(d,rawXp,qualXp));
    expect(elite).toBe(modelElite(d));
    if(d.archive!.eligibleSets===prev.archive!.eligibleSets)expect(award).toEqual({latePP:0,elitePP:0});
    if(i%30===0||award.latePP||award.elitePP){
      expect(validArchive(d)).toBe(true);
      expect(validArchive({...d,archive:{...d.archive!,ppHalf:d.archive!.ppHalf+48}})).toBe(false);
    }
    const tier=archiveTier(d.cleared),revision=d.archive!.revision;
    if(archivePurchaseAllowed(d,tier,{kind:'sport'},revision)){
      d=buyArchiveCase(d,tier,{kind:'sport'},revision);
      expect(buyArchiveCase(d,tier,{kind:'sport'},revision)).toBe(d);
      if(late+elite>0){purchasedAfterAward=true;expect(validArchive(d)).toBe(true);}
    }
    const value=(id:Parameters<typeof archiveModel>[0])=>Object.values(archiveModel(id).bonus).reduce((a,b)=>a+b,0);
    for(const id of d.archive!.owned){const worn=d.archive!.equipped[archiveModel(id).slot];if(!worn||value(id)>value(worn))d=equipArchiveModel(d,id,d.archive!.revision);}
    if(!tamperTested&&late+elite>0){
      const p=d.archive!,h=p.economyPilotHistory!,wins=h.wins;
      expect(validArchive({...d,archive:{...p,economyPilotHistory:{...h,wins:wins.slice(0,-1)}}})).toBe(false);
      expect(validArchive({...d,archive:{...p,economyPilotHistory:{...h,sport:[...h.sport,{seq:i+1,mastery:'glass'}]}}})).toBe(false);
      expect(readEconomyPilotCredits({...d,archive:{...p,economyPilotHistory:{...h,sport:[]}}})).toBeUndefined();
      tamperTested=true;
    }
  }
  expect(validArchive(d)).toBe(true);
  expect(late).toBeGreaterThan(0);
  expect(late+elite).toBeLessThanOrEqual(216);
  expect(purchasedAfterAward&&tamperTested).toBe(true);
  expect(late).toBe(120);
  expect(elite).toBe(seed===1796800400000?0:24);
},30000);
