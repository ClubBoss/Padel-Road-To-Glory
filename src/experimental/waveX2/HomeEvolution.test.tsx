import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it,vi } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { enableExpandedLedgerOnFreshDelta } from '../incrementalV02/ledgerMigration';
import { act,configOf,incProgression,INC_VERSION_V2,investedCents,reconcile,validInc } from '../incrementalV02/state';
import { TRACKS } from '../incrementalV02/economy';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import type { IncSave } from '../incrementalV02/extension';
import { prepareDeltaMatch,lockDeltaTactic,settleDeltaMatch } from '../w19/deltaEngine';
import { HOME_NAMES } from '../incrementalV02/IncHomePanel';
import { WaveX2Home } from './WaveX2Home';
import { HomeEvolutionDetails,homeEvolution } from './HomeEvolution';
import { unifiedAlphaEnabled } from '../athleteMastery9/techniqueMasteryFlag';

const flags='closedAlpha1 career8 world7 staminaCareer1 careerMastery1 techniqueMastery1 unifiedAlpha1 athleteDevelopment1 longAthlete1 equipment-mastery outfitStyles1 outfitPacing2 finish beta living integrity legacies convergence closure experience quickwins premium2 complete grand floors wave1 continuous next follow journeys outcomes inc2 ux6 talent3 lifeB gearFitting sessionPace1 living5 careerNotes4 universe4 partnership1 clubGoal1 pastSeriesCase trialSign1 clubSeries1 clubExhibition1 careerBuild1 rpgLive1 rpgDepth1'.split(' ');
const search='?'+flags.map(flag=>`${flag}=1`).join('&')+'&inc2eco=v2';
const location={pathname:'/playtest',hostname:'127.0.0.1',search};
const noop=()=>undefined;
const origin=1796800400000;
const base=enableExpandedLedgerOnFreshDelta(createArchiveCareer(origin,'sport-stable'));
const render=(tier:number,ru:boolean,state=base,legacyWings?:number)=>renderToStaticMarkup(<WaveX2Home state={state} playtest living clubhouse premium2 ru={ru} t={(en,translated)=>ru?translated:en}
  disabled={false} busyPlay={false} onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop}
  onUpgradeHome={noop} onCollect={noop} incremental={{tier,tiers:8,legacyWings,panel:<div data-testid="paid-home-panel"/>}}/>);

it('shows eight distinct earned-tier presentation projections without adding interactive furniture or touching legacy homes',()=>{
  expect(unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(search))).toBe(true);
  vi.stubGlobal('window',{location});
  try {
    const art=new Set<string>(),appearance=new Set<string>();
    for(let tier=0;tier<8;tier++) {
      // Render contract only: no claim of earning these late homes or mutation of a save.
      const en=render(tier,false),ru=render(tier,true);
      const model=homeEvolution(tier,8,false)!;
      appearance.add(model.appearance);
      art.add(model.plate.src+'::'+renderToStaticMarkup(<HomeEvolutionDetails tier={tier}/>));
      expect(en).toContain(`data-housing-tier="${tier}"`);
      expect(en).toContain(`aria-label="${HOME_NAMES.en[tier]}"`);
      expect(ru).toContain(`aria-label="${HOME_NAMES.ru[tier]}"`);
      expect(en).toContain(`data-home-appearance="${model.appearance}"`);
      for(const anchor of ['wx-wardrobe-anchor','wx-train-anchor','wx-room-athlete','wx-home-play','paid-home-panel']) expect(en).toContain(`data-testid="${anchor}"`);
      expect(en.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
      expect(en.includes('alpha-home-evolution-art')).toBe(tier>=4);
      if(tier>=4)expect(en).toMatch(/<svg[^>]*aria-hidden="true"[^>]*focusable="false"[^>]*data-testid="alpha-home-evolution-art"[^>]*pointer-events:none/);
    }
    expect(appearance.size).toBe(8);
    expect(art.size).toBe(8);
    expect(homeEvolution(8,8,false)).toBeUndefined();
    expect(homeEvolution(5,4,false)).toBeUndefined();
    vi.stubGlobal('window',{location:{...location,search:search.replace('unifiedAlpha1=1','unifiedAlpha1=0')}});
    const ordinary=render(7,false);
    expect(ordinary).toContain('aria-label="Court Loft"');
    expect(ordinary).not.toContain('alpha-home-evolution-art');
    expect(ordinary).not.toContain('data-home-appearance');
  } finally {vi.unstubAllGlobals();}
});

it('renders a genuinely paid first home transition using ordinary match and sponsor/collect reducers, not a granted tier or Cash',()=>{
  let d=base;
  for(let i=0;i<6&&d.wins===0;i++)d=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(d,false,'balanced'),'balanced'),'balanced');
  expect(d.wins).toBeGreaterThan(0);
  let host:IncSave=reconcile({...wrapCandidate(d),rpg:freshRpg()},'phase2-200',INC_VERSION_V2);
  const c=configOf(host.inc!);
  const total=investedCents(c,1,{power:0,agility:0,control:0,endurance:0,computer:0});
  // Virtual bounded sponsor accrual and actual Collect; no fabricated Cash or ownership.
  for(let i=0;i<1000 && host.delta.athlete.economy.cashCents<total;i++){
    host=reconcile(advanceCandidate(host,host.delta.clockMs+8*3600000,incProgression(c,host.inc)) as IncSave,'phase2-200',INC_VERSION_V2);
    host=act(host,{op:'collect'},INC_VERSION_V2)!;
    expect(host).toBeDefined();
  }
  expect(host.delta.athlete.economy.cashCents).toBeGreaterThanOrEqual(total);
  vi.stubGlobal('window',{location});
  try{
    expect(render(host.inc!.tier,false,host.delta)).toContain('data-home-appearance="borrowed-room"');
    for(const track of TRACKS){host=act(host,{op:'buy',track,count:'max'},INC_VERSION_V2)!;expect(host).toBeDefined();}
    host=act(host,{op:'move'},INC_VERSION_V2)!;
    expect(validInc(host.inc,host.delta,INC_VERSION_V2)).toBe(true);
    expect(host.inc!.tier).toBe(1);
    expect(host.inc!.spentCents).toBe(total);
    const snapshot=JSON.stringify(host);
    expect(render(host.inc!.tier,false,host.delta)).toContain('data-home-appearance="shared-flat"');
    expect(render(host.inc!.tier,true,host.delta)).toContain('Комната с соседом');
    expect(JSON.stringify(host)).toBe(snapshot);
  }finally{vi.unstubAllGlobals();}
});

it('shows persistent estate Wing insignia only for the validated RPG3 profile and exact earned wing count',()=>{
  vi.stubGlobal('window',{location:{...location,search:search+'&premiumEconomyTest1=1&rpgIncremental3=1'}});
  const rpg3={...base,archive:{...base.archive!,economyPilotV1:1 as const,incremental3V1:1 as const}};
  try{
    expect(render(7,false,rpg3,0)).not.toContain('data-testid="alpha-home-legacy-wing"');
    expect(render(7,false,rpg3,1).match(/data-testid="alpha-home-legacy-wing"/g)).toHaveLength(1);
    expect(render(7,true,rpg3,2).match(/data-testid="alpha-home-legacy-wing"/g)).toHaveLength(2);
    expect(render(6,false,rpg3,2)).not.toContain('data-testid="alpha-home-legacy-wing"');
    expect(render(7,false,base,2)).not.toContain('data-testid="alpha-home-legacy-wing"');
  }finally{vi.unstubAllGlobals();}
});
