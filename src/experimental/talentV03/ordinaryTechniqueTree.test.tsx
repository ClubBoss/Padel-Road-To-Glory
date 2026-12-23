import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { TECHNIQUE_IDS_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { createArchiveCareer } from '../v10g/sportFirst';
import { OrdinaryTechniqueTree } from './OrdinaryTechniqueTree';
import { ordinaryAppliedTechnique } from './ordinaryTechniqueContact';
import { TalentWorkbench } from './TalentWorkbench';

const initial: RpgState = { ...freshRpg(), techniqueProfileV1:'ordinary-techniques-v1' };
const ready: RpgState = { ...initial, xp:160, sets:1, earnedSets:['ordinary-one'], techniqueOrdinaryMatch:'ordinary-one',
  ranks:{power:2, agility:1,control:1,endurance:0} };
function node(html:string,id:string) {
  const hit=html.indexOf('data-testid="ordinary-technique-'+id+'"');
  return hit===-1 ? '' : html.slice(hit,html.indexOf('</article>',hit));
}
const render=(rpg:RpgState,ru=false,locked=false)=>renderToStaticMarkup(<OrdinaryTechniqueTree rpg={rpg} ru={ru} locked={locked} act={()=>{}}/>);

it('is one isolated workbench tree, not two active loadouts or a standard career change',()=>{
  const props={ rpg:initial, delta:createArchiveCareer(1000,'sport-stable'), ru:false, disabled:false,
    act:vi.fn(), careerMastery:true, staminaCareer:true, integratedRpg:true };
  const alpha=renderToStaticMarkup(<TalentWorkbench {...props} ordinaryTechniquePilot={{locked:false}}/>);
  expect(alpha).toContain('ordinary-technique-tree-v1');
  expect(alpha).not.toContain('career-mastery-live-techniques');
  expect(TECHNIQUE_IDS_V1.map(id=>node(alpha,id)).filter(Boolean)).toHaveLength(7);
  expect(alpha).toContain('0/3');
  expect(alpha).toContain('Manual choices stay yours');
  expect(alpha).not.toContain('-action"');
  for(const markup of [
    renderToStaticMarkup(<TalentWorkbench {...props}/>),
    renderToStaticMarkup(<TalentWorkbench {...props} rpg={freshRpg()} ordinaryTechniquePilot={{locked:false}}/>),
  ]) {
    expect(markup).not.toContain('ordinary-technique-tree-v1');
    expect(markup).toContain('career-mastery-live-techniques');
  }
  expect(props.act).not.toHaveBeenCalled();
});

it('reads exact signed ordinary progress, permanent requirements, slots and unspent budget in EN and RU',()=>{
  const hasFlat = node(render(ready),'flat_drive');
  expect(hasFlat).toContain('Power 2/2');
  expect(hasFlat).toContain('ready-to-learn');
  expect(node(render(ready),'glass_counter')).not.toContain('glass_counter-action');
  expect(node(render({...ready, techniqueOrdinaryMatch:'other'}),'flat_drive')).not.toContain('flat_drive-action');
  const learned=learnTechniqueV1(ready,'flat_drive');
  const active=toggleTechniqueV1(learned,'flat_drive');
  expect(node(render(learned),'flat_drive')).toContain('ready-to-equip');
  expect(node(render({...learned,xp:25}),'flat_drive')).toContain('needs-point');
  if (active.activeTechniqueIdsV1?.includes('flat_drive')) {
    expect(node(render(active),'flat_drive')).toContain('Unequip · return 1 point');
    expect(node(render(active,false,true),'flat_drive')).toMatch(/disabled=""/);
    expect(node(render(active,true),'flat_drive')).toContain('Снять · вернуть 1 очко');
  }
  expect(node(render(initial,true),'flat_drive')).toContain('Сначала завершите обычный Live-сет.');
  const full: RpgState = { ...ready, learnedAngle:true, activeAngle:true, learnedNetRush:true, activeNetRush:true,
    learnedTechniqueIdsV1: ['flat_drive','reset_lob'] as const, activeTechniqueIdsV1:['flat_drive'] as const,
    ranks:{...ready.ranks,endurance:2} };
  expect(node(render(full),'reset_lob')).toMatch(/needs-slot|planned/);
  expect(node(render(full),'reset_lob')).not.toContain('reset_lob-action');
});

it('labels a named technique only for genuine Alex stroke evidence from the frozen profile', () => {
  const frozen = { techniqueLoadoutV1:{profile:'ordinary-techniques-v1', active:[{id:'flat_drive',tier:1}]} };
  const actual = {kind:'stroke',actor:'alex',technique:'flat_drive'};
  expect(ordinaryAppliedTechnique(actual, frozen)).toBe('flat_drive');
  expect(ordinaryAppliedTechnique({...actual, actor:'mateo'}, frozen)).toBeUndefined();
  expect(ordinaryAppliedTechnique({...actual, kind:'whiff'}, frozen)).toBeUndefined();
  expect(ordinaryAppliedTechnique({...actual, technique:undefined}, frozen)).toBeUndefined();
  expect(ordinaryAppliedTechnique({...actual, technique:'reset_lob'}, frozen)).toBeUndefined();
  expect(ordinaryAppliedTechnique(actual, undefined)).toBeUndefined();
  expect(ordinaryAppliedTechnique(actual, {techniqueLoadoutV1:{...frozen.techniqueLoadoutV1,active:[]}})).toBeUndefined();
});

it('labels the explicit Manual Glass Counter only in the new frozen career profile',()=>{
 const frozen={manualServiceCareerV1:4,techniqueLoadoutV1:{profile:'ordinary-techniques-v1',active:[{id:'glass_counter',tier:1}]}};
 const event={kind:'stroke',actor:'alex',incoming:12,offGlass:true,technique:'glass_counter',requested:'pressure',resolved:'pressure'};
 expect(ordinaryAppliedTechnique(event,frozen)).toBe('glass_counter');
 for(const version of [1,2,3,undefined]) expect(ordinaryAppliedTechnique(event,{...frozen,manualServiceCareerV1:version})).toBeUndefined();
 for(const patch of [{requested:'finesse'},{resolved:'placed'},{offGlass:false},{incoming:0},{technique:'flat_drive'}]) expect(ordinaryAppliedTechnique({...event,...patch},frozen)).toBeUndefined();
});
