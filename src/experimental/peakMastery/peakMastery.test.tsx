import type { ArchiveCase } from '../bplus/archive';
import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { incExtension } from '../incrementalV02/extension';
import { evenHomeFunding } from '../incrementalV02/homeFunding';
import { PHASE2_ECONOMY_CHALLENGER_V1, PHASE2_RPG_INCREMENTAL3_V1, validIncConfig, yieldAt, price } from '../incrementalV02/economy';
import { act, CURRENT_PINS, INC_INCREMENTAL3_CONFIG_ID, INC_INCREMENTAL3_PIN, sponsorCentsH, type IncState } from '../incrementalV02/state';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { decodeCandidate } from '../liveSettlement/candidateSave';
import { digestOf } from '../liveSettlement/digest';
import { economyProfileEnabled } from '../athleteMastery9/techniqueMasteryFlag';
import { pilotSponsorBonusCentsH } from '../economyPilot/rewards';
import type { EconomyProfile } from '../economyPilot/profileMarker';
import { startHomeProgram, advanceDevelopment } from '../v10c/development';
import { careerHorizon } from '../waveX2/careerHorizonPlan';
import { careerMilestones } from '../waveX2/careerMilestones';
import { HomeDrill } from '../waveX2/HomeDrill';
import type { DeltaState } from '../w19/deltaEngine';
import { PEAK_TIER_EFFORT, peakMastery } from './peakMastery';

const profile={integratedRpgV1:true,integratedDepthPilot:true,staminaCareer:true,crownMastery:true,
  equipmentMastery:true,outfitStyles:true,outfitPacing:true,techniqueMastery:true,athleteDevelopment:3 as const};
const make=(store:MemoryAuthority,p:EconomyProfile)=>new CandidateCareer(store,true,true,incExtension('phase2-200',2,p),true,false,
  {...profile,economyPilot:Boolean(p),economyChallenger:p==='challenger',incremental3:p==='rpg3'});
const decode=(raw:string,p:EconomyProfile)=>decodeCandidate(raw,true,true,false,true,true,true,true,false,true,3,p);
const now=1796800400000;
const open=async(p:EconomyProfile)=>{const o=await make(new MemoryAuthority(),p).open(now);return {...o,inc:(o.save as {inc?:IncState}).inc!};};
const atPeak=(s:DeltaState):DeltaState=>({...s,athlete:{...s.athlete,axes:{power:30,agility:30,control:30}}});
const noop=()=>{};

it('pins its own config: the challenger economy plus Peak Mastery, nothing else',()=>{
  expect(validIncConfig(PHASE2_RPG_INCREMENTAL3_V1)).toBe(true);
  expect(validIncConfig({...PHASE2_RPG_INCREMENTAL3_V1,yieldTaperV1:undefined} as never)).toBe(false);
  expect(INC_INCREMENTAL3_PIN).toBe(digestOf(PHASE2_RPG_INCREMENTAL3_V1));
  expect(CURRENT_PINS[INC_INCREMENTAL3_CONFIG_ID]).toBe(INC_INCREMENTAL3_PIN);
  for(let g=0;g<200;g++){
    expect(price(PHASE2_RPG_INCREMENTAL3_V1,g)).toBe(price(PHASE2_ECONOMY_CHALLENGER_V1,g));
    expect(yieldAt(PHASE2_RPG_INCREMENTAL3_V1,g)).toBe(yieldAt(PHASE2_ECONOMY_CHALLENGER_V1,g));
  }
});

it('is an isolated career refused by the ordinary, pilot and challenger profiles, with the original passive income',async()=>{
  const o=await open('rpg3');
  expect(o.save.delta.archive?.incremental3V1).toBe(1);
  expect(o.save.delta.archive?.economyChallengerV1).toBeUndefined();
  expect(decode(o.row.payload,'rpg3')).not.toBeNull();
  for(const other of [false,true,'challenger'] as EconomyProfile[]) expect(decode(o.row.payload,other)).toBeNull();
  const c=await open('challenger');
  expect(decode(c.row.payload,'rpg3')).toBeNull();
  const crowned={...o.save.delta,cleared:4,archive:{...o.save.delta.archive!,economyPilotHistory:{...o.save.delta.archive!.economyPilotHistory!,sport:['arena:open','arena:masters']}}};
  expect(pilotSponsorBonusCentsH(crowned as never)).toBe(0);
  expect(sponsorCentsH(crowned as never)).toBe(sponsorCentsH({...crowned,archive:{...o.save.delta.archive,economyPilotV1:undefined}} as never));
  expect(()=>new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2,'rpg3'),true,false,{...profile,economyPilot:true,economyChallenger:true,incremental3:true})).toThrow();
});

it('keeps drills open at the cap only in 3.0, and a capped drill never changes the rank',async()=>{
  const o=await open('rpg3'), c=await open('challenger');
  const p=atPeak(o.save.delta), q=atPeak(c.save.delta);
  expect(startHomeProgram(q,'power')).toBe(q);
  const started=startHomeProgram(p,'power');
  expect(started.development?.home?.axis).toBe('power');
  const done=advanceDevelopment(started,60_000,false);
  expect(done.development?.home).toBeNull();
  expect(done.athlete.axes).toEqual({power:30,agility:30,control:30});
  expect(done.development?.effort.power).toBe(0);
});

it('tiers count only on a maxed attribute and are bounded by the current home',async()=>{
  const o=await open('rpg3');
  const inc=(power:number,tier:number):IncState=>({...o.inc,tier,bonusEffort:{...o.inc.bonusEffort,power}});
  expect(peakMastery(o.save.delta,inc(9000,7))?.axes[0]?.tier).toBe(0);
  const p=atPeak(o.save.delta);
  expect(peakMastery(p,inc(PEAK_TIER_EFFORT[0]-1,7))?.axes[0]?.tier).toBe(0);
  expect(peakMastery(p,inc(PEAK_TIER_EFFORT[1],7))?.axes[0]?.tier).toBe(2);
  const limited=peakMastery(p,inc(PEAK_TIER_EFFORT[4],2))!.axes[0]!;
  expect([limited.earned,limited.tier,limited.homeLimited]).toEqual([5,3,true]);
  expect(peakMastery(p,inc(1e9,7))?.axes[0]?.tier).toBe(8);
  expect(peakMastery(p,inc(PEAK_TIER_EFFORT[2],7))?.identity).toBe('power');
  const c=await open('challenger');
  expect(peakMastery(atPeak(c.save.delta),{...c.inc,bonusEffort:{...c.inc.bonusEffort,power:9000}})).toBeNull();
});

it('shows Peak Mastery in the drill sheet, Horizon and career milestones, in EN and RU',async()=>{
  const o=await open('rpg3');
  const p=atPeak(o.save.delta), inc={...o.inc,tier:5,bonusEffort:{...o.inc.bonusEffort,power:1300,agility:700,control:100}};
  const pm=peakMastery(p,inc);
  const sheet=(ru:boolean)=>renderToStaticMarkup(<HomeDrill state={p} peak={pm} open nextTrainingUx ru={ru} t={(en,r)=>ru?r:en}
    disabled={false} onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop}/>);
  expect(sheet(false)).not.toMatch(/disabled="" data-testid="hd-start"/);
  expect(sheet(false)).toContain('Peak Mastery II');
  expect(sheet(false)).toContain('recognition only, no stat change');
  expect(sheet(true)).toContain('Мастерство пика II');
  const goals=careerHorizon(p,o.save.rpg,inc);
  expect(goals.find(g=>g.id.startsWith('peak-'))?.title[0]).toMatch(/^Peak Mastery: /);
  expect(goals.find(g=>g.id==='next-home')?.brings?.[0]).toMatch(/^Peak Mastery: this home reaches tier VI, the next reaches VII/);
  const ids=careerMilestones(p,o.save.rpg,inc).map(m=>m.id);
  expect(ids).toEqual(expect.arrayContaining(['peak-power-2','peak-agility-1','identity-power']));
  const c=await open('challenger');
  expect(careerMilestones(atPeak(c.save.delta),c.save.rpg,{...c.inc,bonusEffort:inc.bonusEffort}).some(m=>m.id.startsWith('peak-'))).toBe(false);
});

it('funds every trainer evenly with exact existing buys and the same prices as one by one',async()=>{
  const o=await open('rpg3');
  const cash=50_000;
  const host={delta:{...o.save.delta,athlete:{...o.save.delta.athlete,economy:{...o.save.delta.athlete.economy,cashCents:cash}}},inc:o.inc};
  const plan=evenHomeFunding(host.inc,cash)!;
  expect(plan.levels).toBeGreaterThan(4);
  let h:typeof host|null=host;
  for(const [track,count] of Object.entries(plan.counts)) h=act(h!,{op:'buy',track:track as never,count:count!},2,'rpg3');
  expect(h).not.toBeNull();
  expect(h!.delta.athlete.economy.cashCents).toBe(plan.left);
  expect(h!.inc!.spentCents-host.inc.spentCents).toBe(plan.cost);
  const levels=Object.values(h!.inc!.local);
  expect(Math.max(...levels)-Math.min(...levels)).toBeLessThanOrEqual(1);
  expect(evenHomeFunding(host.inc,0)).toBeNull();
});

it('needs the pilot flag and the exact 3.0 flag, never together with the challenger flag',()=>{
  const base='closedAlpha1=1&career8=1&world7=1&staminaCareer1=1&careerMastery1=1&techniqueMastery1=1&unifiedAlpha1=1&athleteDevelopment1=1&longAthlete1=1&equipment-mastery=1&outfitStyles1=1&outfitPacing2=1&'+
    ['finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete','grand','floors','wave1','continuous','next','follow','journeys','outcomes','inc2','ux6','talent3','lifeB','gearFitting','sessionPace1',
     'living5','careerNotes4','universe4','partnership1','clubGoal1','pastSeriesCase','trialSign1','clubSeries1','clubExhibition1','careerBuild1','rpgLive1','rpgDepth1'].map(k=>k+'=1').join('&')+'&inc2eco=v2&premiumEconomyTest1=1';
  const q=(extra:string)=>new URLSearchParams(base+extra);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&rpgIncremental3=1'))).toBe('rpg3');
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&rpgIncremental3=1&premiumEconomyChallenger1=1'))).toBe(false);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q('&rpgIncremental3=2'))).toBe(false);
  expect(economyProfileEnabled('/playtest','127.0.0.1',q(''))).toBe(true);
});

it('offers Legacy Wings only at the completed final home of 3.0, as a Horizon goal and then a milestone',async()=>{
  const { tierCap } = await import('../incrementalV02/economy');
  const { wingQuote } = await import('../incrementalV02/state');
  const o=await open('rpg3');
  const full=Object.fromEntries(Object.keys(o.inc.local).map(k=>[k,tierCap(PHASE2_RPG_INCREMENTAL3_V1,7)])) as IncState['local'];
  const done={...o.inc,tier:7,local:full};
  expect(wingQuote(o.inc)).toBeNull();
  expect(wingQuote(done)).toBe(7_500_000);
  const goal=(inc:IncState)=>careerHorizon(o.save.delta,o.save.rpg,inc).find(g=>g.id.startsWith('legacy-wing-'));
  expect(goal(done)?.title[0]).toMatch(/^Build Legacy Wing 1: /);
  expect(goal(done)?.brings?.[0]).toContain('tier IX');
  expect(goal({...done,legacyWings:1})?.id).toBe('legacy-wing-2');
  expect(goal({...done,legacyWings:2})).toBeUndefined();
  expect(careerMilestones(o.save.delta,o.save.rpg,{...done,legacyWings:1}).map(m=>m.id)).toContain('legacy-wing-1');
  const c=await open('challenger');
  expect(wingQuote({...c.inc,tier:7,local:full})).toBeNull();
});

it('reports the actual tier dry-counter rule without promising a new Legendary on a natural duplicate',async()=>{
  const { legendaryDryCases, LEGENDARY_GUARANTEE }=await import('../bplus/archive');
  const o=await open('rpg3');
  // Controlled readout fixture, not a constructed career reward or valid save.
  const dry=Array.from({length:LEGENDARY_GUARANTEE-1},(_,i):ArchiveCase=>({
    kind:'sport',seq:i+1,tier:4,draws:[{id:'4:shoes:common',duplicate:i>0}],ppHalf:-96,cashCents:100
  }));
  const base={...o.save.delta,cleared:4,archive:{...o.save.delta.archive!,cases:dry,owned:['4:racket:legendary' as const]}};
  expect(legendaryDryCases(base.archive,4)).toBe(14);
  const goal=careerHorizon(base,o.save.rpg,o.inc).find(g=>g.id.startsWith('legendary-'))!;
  expect(goal.have).toBe(14);
  expect(goal.brings?.[0]).toContain('including a duplicate, resets the count');
  expect(goal.brings?.[1]).toContain('включая дубликат, сбрасывает счётчик');
  expect(goal.brings?.[0]).not.toContain("draws a Legendary you don't own");
  const natural:ArchiveCase={kind:'sport',seq:15,tier:4,draws:[{id:'4:racket:legendary',duplicate:true}],ppHalf:-96,cashCents:100};
  const reset={...base,archive:{...base.archive,cases:[...dry,natural]}};
  expect(legendaryDryCases(reset.archive,4)).toBe(0);
  expect(careerHorizon(reset,o.save.rpg,o.inc).find(g=>g.id.startsWith('legendary-'))?.have).toBe(0);
  expect(careerHorizon({...base,archive:{...base.archive,incremental3V1:undefined}},o.save.rpg,o.inc).some(g=>g.id.startsWith('legendary-'))).toBe(false);
});
