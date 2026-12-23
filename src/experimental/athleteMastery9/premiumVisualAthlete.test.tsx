import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { createArchiveCareer } from '../v10g/sportFirst';
import { ElementTraining } from '../waveX2/ElementTraining';
import { AthleteSpecializationCard } from './AthleteSpecializationCard';
import { InteractiveTalentTree } from './InteractiveTalentTree';
import { TECHNIQUE_PROFILE_V1 } from './techniqueRegistryV1';

const state = createArchiveCareer(1000, 'sport-stable');
const delta = { ...state, development: {...state.development!} };
const air: RpgState = {...freshRpg(), techniqueProfileV1:TECHNIQUE_PROFILE_V1, xp:160, sets:4,
  earnedSets:['ordinary-1','ordinary-2','ordinary-3','ordinary-4'], techniqueOrdinaryMatch:'ordinary-1',
  ranks:{power:0,agility:2,control:0,endurance:0}};
const t = (en: string) => en;
const noop = () => {};
const pilot = (jsx: React.ReactNode, variant:1|2 = 2, search='?visualPilot1=1') => {
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'127.0.0.1',search}});
  return renderToStaticMarkup(<CollectionMasteryProvider value={{variant,record:earnedRecord('1000',undefined)}}>{jsx}</CollectionMasteryProvider>);
};
afterEach(()=>vi.unstubAllGlobals());

it('B makes one authentic actionable technique the main choice and keeps learned separate from equipped',()=>{
  const before = pilot(<InteractiveTalentTree rpg={air} ru={false} locked={false} act={noop} />);
  expect(before).toMatch(/data-testid="ad-talent-spotlight"[^]*?data-testid="ordinary-technique-net_rush"[^]*?Learn for free[^]*?data-testid="ad-talent-all-drawer"/);
  expect(before).toContain('5 playable');
  expect(before).toContain('160 XP');
  expect(before).not.toContain('ordinary-technique-reset_lob-action');
  const known=learnTechniqueV1(air,'net_rush');
  const after=pilot(<InteractiveTalentTree rpg={known} ru={false} locked={false} act={noop} />);
  expect(after).toMatch(/data-testid="ad-talent-spotlight"[^]*?Equip · use 1 point[^]*?data-testid="ad-talent-all-drawer"/);
  expect(after).not.toContain('Unequip');
  expect(pilot(<InteractiveTalentTree rpg={air} ru={false} locked={false} act={noop}/>,1)).not.toContain('data-testid="ad-talent-spotlight"');
  expect(pilot(<InteractiveTalentTree rpg={air} ru={false} locked={false} act={noop}/>,2,'?visualPilot1=1&visualPilot1=1')).not.toContain('data-testid="ad-talent-spotlight"');
});

it('B places the actionable spotlight before the art and hides the empty loadout behind a disclosure',()=>{
  const b = pilot(<InteractiveTalentTree rpg={air} ru={true} locked={false} act={noop}/>);
  const spotlight = b.indexOf('data-testid="ad-talent-spotlight"');
  const chart = b.indexOf('data-testid="am9-talent-constellation"');
  expect(spotlight).toBeGreaterThan(0);
  expect(spotlight).toBeLessThan(chart);
  const primary=b.slice(spotlight,chart);
  expect(primary).toContain('data-testid="ordinary-technique-net_rush-action"');
  expect(primary).toContain('Ловкость 2/1');
  expect(primary).toContain('Изучить бесплатно');
  expect(primary).not.toContain('rx-talent-node-rail');
  const loadout=b.indexOf('data-testid="am9-pv-loadout-disclosure"');
  expect(loadout).toBeGreaterThan(chart);
  expect(b.slice(loadout-60,loadout+95)).not.toMatch(/\sopen/);
  expect(b.slice(loadout,loadout+110)).toContain('0/3');
  const a = pilot(<InteractiveTalentTree rpg={air} ru={true} locked={false} act={noop}/>,1);
  expect(a.indexOf('data-testid="am9-loadout-dock"')).toBeLessThan(a.indexOf('data-testid="am9-talent-constellation"'));
});

it('B specialization has four actual permanent ranks and keeps supporting explanation folded',()=>{
  const html=pilot(<AthleteSpecializationCard rpg={toggleTechniqueV1(learnTechniqueV1(air,'net_rush'),'net_rush')}
    delta={state} ru t={(_en,ru)=>ru}/>);
  expect(html).toContain('data-compact-ranks="true"');
  for(const axis of ['power','agility','control','endurance']) expect(html).toContain('data-testid="am9-pillar-'+axis+'"');
  expect(html).toContain('Выносливость');
  expect(html).toContain('1/3');
  expect(html).toMatch(/<details class="am9-pv-build-detail pv-disclosure">/);
  expect(pilot(<AthleteSpecializationCard rpg={air} delta={state} ru={false} t={t} />,1)).not.toContain('am9-pv-rank-grid');
});

it('B element training exposes one free action and keeps stop available for the actual running axis',()=>{
  const panel=(rpg=air, runningId?:string, ru=false)=>pilot(<ElementTraining rpg={rpg} state={delta} runningId={runningId}
    remaining={runningId ? 25000 : undefined} disabled={false} act={noop} t={(en,local)=>ru?local:en}/>);
  expect(panel({...air,xp:159})).toBe('');
  expect(panel()).toContain('data-testid="am9-pv-element-picker"');
  expect(panel().match(/data-testid="wx-element-(power|agility|control)-train"/g)).toEqual(['data-testid="wx-element-power-train"']);
  expect(panel({...air,effort:{...air.effort,power:90}})).toContain('wx-element-agility-train');
  const running=panel(air,'1000:earth:4:control',true);
  expect(running).toContain('data-testid="wx-element-stop"');
  expect(running).toContain('25 с');
  expect(running).not.toMatch(/data-testid="wx-element-(power|agility|control)-train"/);
});
