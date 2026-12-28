import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { MoreTools } from '../careerWorld/Tool';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { InteractiveTalentTree } from './InteractiveTalentTree';
import { TECHNIQUE_IDS_V1, TECHNIQUE_PROFILE_V1 } from './techniqueRegistryV1';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DevelopmentJourney } from '../waveX2/JourneyGoalsCard';

const ordinary:RpgState={...freshRpg(),techniqueProfileV1:TECHNIQUE_PROFILE_V1,xp:80,sets:4,earnedSets:['ordinary-1','ordinary-2','ordinary-3','ordinary-4'],techniqueOrdinaryMatch:'ordinary-1',ranks:{power:0,agility:2,control:0,endurance:0}};
function tree(rpg=ordinary,full=true){
  vi.stubGlobal('window',{location:full?careerWorldUrl():{pathname:'/playtest',hostname:'127.0.0.1',search:'?visualPilot1=1'}});
  return renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}><MoreTools.Provider value={<span>Attributes</span>}><InteractiveTalentTree rpg={rpg} ru={false} locked={false} act={()=>{}} /></MoreTools.Provider></CollectionMasteryProvider>);
}
afterEach(()=>vi.unstubAllGlobals());
it('includes even the highlighted technique in the searchable-by-school library, without any second Learn/Equip transaction',()=>{
  const html=tree(),list=html.split('data-testid="ad-talent-all-list"')[1]?.split('</dialog>')[0]??'';
  for(const id of TECHNIQUE_IDS_V1)expect(list).toContain('data-noir-technique="'+id+'"');
  expect(list).not.toMatch(/data-testid="ordinary-technique-[^"]+-action"/);
  expect(html).not.toContain('All (7)'); // the count follows the actual registry instead of a hard-coded filter
});
it('offers one useful way out of an empty or partial three-slot kit and keeps actual worn choices inspectable',()=>{
  const html=tree(toggleTechniqueV1(learnTechniqueV1(ordinary,'net_rush'),'net_rush'));
  const loadout=html.split('data-testid="am9-loadout-dock"')[1]?.split('</dialog>')[0]??'';
  expect(loadout).toContain('Net Rush');expect(loadout).toContain('data-testid="r8-browse-techniques"');
  expect(loadout.match(/data-slot-index=/g)).toHaveLength(3);
  expect(tree(ordinary,false)).not.toContain('r8-browse-techniques');
});
it('gives a saved journey one immediate goal with optional alternatives, without starting any new activity',()=>{
  const state=createArchiveCareer(1000,'sport-stable');
  const html=renderToStaticMarkup(<DevelopmentJourney state={state} ru={false} t={en=>en} noir onTrain={()=>{}}/>);
  expect(html).toContain('data-testid="r8-next-objective"');
  expect(html).toContain('data-testid="r8-other-objectives"');
  expect(html).toContain('progress');
});
