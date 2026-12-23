import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { createArchiveCareer } from '../v10g/sportFirst';
import { initializeFunctionalWorld } from '../v10d/career';
import { freshRpg } from '../../lib/legacies/progression';
import { WaveX2Athlete } from './WaveX2Athlete';

const fresh = initializeFunctionalWorld(createArchiveCareer(1000,'sport-stable'));
const noop=()=>{};
const curve={requirement:()=>40,bonus:()=>0};
const render=(tab:'training'|'partner'|'talents',change:Partial<Parameters<typeof WaveX2Athlete>[0]>={}, variant: 1 | 2 = 2)=> {
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
  return renderToStaticMarkup(<CollectionMasteryProvider value={{variant,record:earnedRecord('fixture',undefined)}}><WaveX2Athlete
    state={fresh} playtest premiumAthlete clubhouse convergence truthUi curve={curve} tab={tab}
    disabled={false} ru={false} t={(en)=>en}
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop}
    onCancelHomeProgram={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop}
    onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop} {...change}/></CollectionMasteryProvider>);
};
afterEach(()=>vi.unstubAllGlobals());

it('puts the ordinary rank and short session before idle advanced training; exposes active advanced training directly',()=>{
  const elementTraining=<div data-testid="actual-element-session"/>;
  const primary='data-testid="wx-train-power"', element='data-testid="actual-element-session"';
  const normal=render('training',{elementTraining});
  expect(normal.indexOf(primary)).toBeGreaterThan(0);
  expect(normal.indexOf(element)).toBeGreaterThan(normal.indexOf(primary));
  expect(normal).toContain('data-testid="pv-idle-element-training"');
  expect(normal).toContain('data-testid="wx-drill-development-contribution"');
  expect(normal.indexOf('data-testid="pv-training-options"')).toBeLessThan(normal.indexOf('data-testid="wx-train-ext-power"'));
  expect(normal).toContain('data-testid="wx-coach-power"');
  const inProgress=render('training',{elementTraining,elementActive:true,earthActive:true});
  expect(inProgress.indexOf(element)).toBeLessThan(inProgress.indexOf(primary));
  expect(inProgress).not.toContain('data-testid="pv-idle-element-training"');
  expect(render('training',{elementTraining},1).indexOf(element)).toBeLessThan(normal.indexOf(primary));
});

it('keeps current pair first; after Crown eligibility compact previews show actual deltas and lawful action',()=>{
  const normal=render('partner');
  const gate='data-testid="pv-later-partners"';
  expect(normal.indexOf('data-testid="wx-partner-partner_mateo"')).toBeLessThan(normal.indexOf(gate));
  expect(normal).toContain('Partners unlock after your first club title');
  expect(normal).toMatch(/data-testid="pv-later-partners"><summary>/);
  const later=render('partner',{state:{...fresh,cleared:1,titles:1}});
  const available=later.indexOf('data-testid="wx-partner-partner_sofia"');
  expect(available).toBeLessThan(later.indexOf(gate));
  expect(later).toMatch(/data-testid="inc2-compare-partner_sofia"[^]*?data-testid="wx-trial-partner_sofia"/);
  expect(later).toMatch(/data-testid="pv-partner-tradeoff-agility"[^>]*>[^<]*</);
  expect(later).toContain('After stage 2');
  expect(render('partner',{},1)).not.toContain(gate);
});


it('offers the actual permanent-attribute disclosure directly from Talents in the premium profile only',()=>{
  const progressionPanel=<details><summary data-testid="wx-athlete-progression">Attributes</summary><button>Review permanent point</button></details>;
  const talentWorkbench=<div data-testid="actual-talent-workbench"/>;
  const playingRpg={...freshRpg(), techniqueProfileV1:'ordinary-techniques-v1' as const};
  const options={progressionPanel,talentWorkbench,playingRpg};
  const premium=render('talents',options);
  expect(premium.match(/data-testid="wx-athlete-progression"/g)).toHaveLength(1);
  expect(premium.indexOf('data-testid="wx-athlete-progression"')).toBeLessThan(premium.indexOf('data-testid="actual-talent-workbench"'));
  expect(render('talents',options,1)).not.toContain('data-testid="wx-athlete-progression"');
  expect(render('training',options).match(/data-testid="wx-athlete-progression"/g)).toHaveLength(1);
});
