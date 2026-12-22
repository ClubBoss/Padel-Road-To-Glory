import { expect,it } from 'vitest';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { economyProfileEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { pilotSponsorBonusCentsH } from '../economyPilot/rewards';
import { PHASE2_ECONOMY_CHALLENGER_V1, PHASE2_ECONOMY_PILOT_V1, price, globalOrdinal, validIncConfig, yieldAt } from '../incrementalV02/economy';
import { incExtension } from '../incrementalV02/extension';
import { CURRENT_PINS, INC_ECONOMY_CHALLENGER_CONFIG_ID, INC_ECONOMY_CHALLENGER_PIN, sponsorCentsH } from '../incrementalV02/state';
import { digestOf } from './digest';
import { MemoryAuthority } from './authority';
import { CandidateCareer } from './candidateCareer';
import { decodeCandidate } from './candidateSave';
import type { EconomyProfile } from '../economyPilot/profileMarker';
import { athleteAtPeak, careerHorizon } from '../waveX2/careerHorizonPlan';

const profile={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const make=(store:MemoryAuthority,p:EconomyProfile)=>
  new CandidateCareer(store,true,true,incExtension('phase2-200',2,p),true,false,{...profile,economyPilot:Boolean(p),economyChallenger:p==='challenger'});
const decode=(raw:string,p:EconomyProfile)=>decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,p);
const now=1796800400000;
const envelope=(raw:string,mutate:(p:Record<string,any>)=>void)=>{
  const p=JSON.parse(JSON.parse(raw).payload); mutate(p);
  const payload=JSON.stringify(p); return JSON.stringify({payload,checksum:computeChecksum(payload)});
};
/** Rewrites the archive inside the checksummed delta envelope, keeping both checksums valid. */
const withArchive=(raw:string,mutate:(a:Record<string,unknown>)=>void)=>envelope(raw,p=>{p.delta=envelope(p.delta,d=>mutate(d.archive));});

it('pins a bounded trainer taper on the same guarded Home prices',()=>{
  expect(validIncConfig(PHASE2_ECONOMY_CHALLENGER_V1)).toBe(true);
  expect(validIncConfig({...PHASE2_ECONOMY_CHALLENGER_V1,yieldTaperV1:{fromTier:3,everyTiers:2}} as never)).toBe(false);
  expect(validIncConfig({...PHASE2_ECONOMY_CHALLENGER_V1,homePilotV1:undefined} as never)).toBe(false);
  expect(INC_ECONOMY_CHALLENGER_PIN).toBe(digestOf(PHASE2_ECONOMY_CHALLENGER_V1));
  expect(CURRENT_PINS[INC_ECONOMY_CHALLENGER_CONFIG_ID]).toBe(INC_ECONOMY_CHALLENGER_PIN);
  for(let g=0;g<200;g++) expect(price(PHASE2_ECONOMY_CHALLENGER_V1,g)).toBe(price(PHASE2_ECONOMY_PILOT_V1,g));
  const at=(c:typeof PHASE2_ECONOMY_PILOT_V1,tier:number,local:number)=>yieldAt(c,globalOrdinal(c,tier,local));
  // Homes 1–2 match the pilot; every later level still adds, but less, and the last level stays far below the pilot.
  expect(at(PHASE2_ECONOMY_CHALLENGER_V1,1,23)).toBe(at(PHASE2_ECONOMY_PILOT_V1,1,23));
  let prev=0;
  for(let g=0;g<200;g++){ const y=yieldAt(PHASE2_ECONOMY_CHALLENGER_V1,g); expect(y).toBeGreaterThanOrEqual(prev); expect(y).toBeLessThanOrEqual(yieldAt(PHASE2_ECONOMY_PILOT_V1,g)); prev=y; }
  expect(yieldAt(PHASE2_ECONOMY_CHALLENGER_V1,198)).toBeLessThan(12000);
  expect(yieldAt(PHASE2_ECONOMY_PILOT_V1,198)).toBeGreaterThan(21000);
});

it('is its own isolated career: marked, bound, refused by the pilot and the ordinary profile',async()=>{
  const store=new MemoryAuthority();
  const opened=await make(store,'challenger').open(now);
  expect(opened.save.delta.archive?.economyPilotV1).toBe(1);
  expect(opened.save.delta.archive?.economyChallengerV1).toBe(1);
  expect(decode(opened.row.payload,'challenger')).not.toBeNull();
  expect(decode(opened.row.payload,true)).toBeNull();
  expect(decode(opened.row.payload,false)).toBeNull();
  await expect(make(store,true).open(now)).rejects.toThrow();
  await expect(make(store,false).open(now)).rejects.toThrow();
  // A pilot save cannot be relabelled as the challenger, nor the challenger stripped back to the pilot.
  const pilot=await make(new MemoryAuthority(),true).open(now);
  expect(decode(pilot.row.payload,'challenger')).toBeNull();
  const marked=withArchive(pilot.row.payload,a=>{a.economyChallengerV1=1;});
  expect(decode(marked,'challenger')).toBeNull();
  const stripped=withArchive(opened.row.payload,a=>{delete a.economyChallengerV1;});
  expect(decode(withArchive(opened.row.payload,()=>{}),'challenger')).not.toBeNull();
  expect(decode(stripped,true)).toBeNull();
  expect(decode(stripped,'challenger')).toBeNull();
  expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,false),true,false,{...profile,economyChallenger:true})).toThrow();
});

it('keeps the original passive income: no achievement sponsor supplement',async()=>{
  const opened=await make(new MemoryAuthority(),'challenger').open(now);
  const s=opened.save.delta;
  const crowned={...s,cleared:4,arenaMedals:['open','masters','finals'] as never,archive:{...s.archive!,economyPilotHistory:{...s.archive!.economyPilotHistory!,sport:['arena:open','arena:masters']}}};
  const pilotLike={...crowned,archive:{...crowned.archive,economyChallengerV1:undefined}};
  delete (pilotLike.archive as Record<string,unknown>).economyChallengerV1;
  expect(pilotSponsorBonusCentsH(crowned as never)).toBe(0);
  expect(sponsorCentsH(crowned as never)).toBe(sponsorCentsH({...crowned,archive:{...s.archive,economyPilotV1:undefined}} as never));
  expect(pilotSponsorBonusCentsH(pilotLike as never)).toBeGreaterThanOrEqual(0);
});

it('needs the pilot flag and the exact challenger flag on the dedicated URL',()=>{
  const base='closedAlpha1=1&career8=1&world7=1&staminaCareer1=1&careerMastery1=1&techniqueMastery1=1&unifiedAlpha1=1&athleteDevelopment1=1&longAthlete1=1&equipment-mastery=1&outfitStyles1=1&outfitPacing2=1&'+
    ['finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete','grand','floors','wave1','continuous','next','follow','journeys','outcomes','inc2','ux6','talent3','lifeB','gearFitting','sessionPace1',
     'living5','careerNotes4','universe4','partnership1','clubGoal1','pastSeriesCase','trialSign1','clubSeries1','clubExhibition1','careerBuild1','rpgLive1','rpgDepth1'].map(k=>k+'=1').join('&')+'&inc2eco=v2';
  const q=(extra:string)=>new URLSearchParams(base+extra);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&premiumEconomyTest1=1'))).toBe(true);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&premiumEconomyTest1=1&premiumEconomyChallenger1=1'))).toBe('challenger');
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&premiumEconomyChallenger1=1'))).toBe(false);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&premiumEconomyTest1=1&premiumEconomyChallenger1=2'))).toBe(false);
  expect(economyProfileEnabled('/playtest','example.com',q('&premiumEconomyTest1=1&premiumEconomyChallenger1=1'))).toBe(false);
});

it('names the athlete-at-peak dead zone on the next-home goal, only for isolated economy careers',async()=>{
  const opened=await make(new MemoryAuthority(),'challenger').open(now);
  const s=opened.save.delta, peakAxes={...s.athlete.axes,power:30,agility:30,control:30};
  const peak={...s,athlete:{...s.athlete,axes:peakAxes}};
  expect(athleteAtPeak(peak)).toBe(true);
  expect(athleteAtPeak(s)).toBe(false);
  const ordinary={...peak,archive:{...peak.archive!,economyPilotV1:undefined}};
  expect(athleteAtPeak(ordinary as never)).toBe(false);
  const home=careerHorizon(peak,opened.save.rpg,(opened.save as {inc?:unknown}).inc as never).find(g=>g.id==='next-home');
  expect(home?.brings?.[0]).toMatch(/^Athlete at peak \(30\/30\/30\): trainer levels now build the home/);
  expect(home?.brings?.[1]).toMatch(/^Атлет на пике/);
});
