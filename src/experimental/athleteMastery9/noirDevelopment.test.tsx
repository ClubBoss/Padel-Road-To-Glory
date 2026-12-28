import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { MoreTools } from '../careerWorld/Tool';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { InteractiveTalentTree } from './InteractiveTalentTree';
import { TECHNIQUE_IDS_V1, TECHNIQUE_PROFILE_V1 } from './techniqueRegistryV1';
import { createArchiveCareer } from '../v10g/sportFirst';
import { NoirDevelopment } from './noirDevelopmentContext';
import { LegacyAthlete } from '../waveX2/LegacyAthlete';
import { pointAllocationPreview } from '../waveX2/PointAllocationReview';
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

const attributeState=createArchiveCareer(1000,'sport-stable');
function attributes(rpg:RpgState,enabled=true){
  return renderToStaticMarkup(<NoirDevelopment.Provider value={enabled}><LegacyAthlete rpg={rpg}
    delta={attributeState} ru={false} disabled={false} act={()=>{}} reviewPermanentAllocation integratedRpg directEarthTraining /></NoirDevelopment.Provider>);
}
const button=(html:string,id:string)=>html.match(new RegExp('<button[^>]*data-testid="'+id+'"[^>]*>'))?.[0]??'';
it('does not promise a technique or an unlock from Quick-only records in the new Attributes sheet',()=>{
  const quick={...ordinary,techniqueOrdinaryMatch:undefined,ranks:{power:1,agility:1,control:1,endurance:0}};
  const html=attributes(quick);
  expect(html).not.toContain('Soft Angle is unlocked to learn');
  expect(html.match(/Locked · finish an ordinary Live set/g)).toHaveLength(2);
  expect(button(html,'convergence-angle')).toContain('disabled');
  expect(button(html,'convergence-net-rush')).toContain('disabled');
  const before=pointAllocationPreview(quick,attributeState,'control',true)!;
  expect(before).toMatchObject({angleBefore:'locked',angleAfter:'locked',unlocksNetRush:false,rushCompetes:false});
  const fromZero={...quick,ranks:{power:1,agility:0,control:0,endurance:0}};
  expect(pointAllocationPreview(fromZero,attributeState,'agility',true)?.unlocksNetRush).toBe(false);
  expect(attributes(quick,false)).toContain('Soft Angle is unlocked to learn');
  const legit={...quick,techniqueOrdinaryMatch:'ordinary-1'};
  expect(attributes(legit)).toContain('Soft Angle is unlocked to learn');
  expect(button(attributes(legit),'convergence-angle')).not.toContain('disabled');
  expect(button(attributes(legit),'convergence-net-rush')).not.toContain('disabled');
});
it('keeps an actual three-slot kit full and distinguishes free learning from adding a fourth technique',()=>{
  // Six invested ranks are not required here: earned training ranks contribute
  // to access but do not spend the independently counted skill points.
  const full:RpgState={...ordinary,xp:160,ranks:{power:1,agility:0,control:1,endurance:0},
    effort:{power:30,agility:90,control:0,endurance:90},
    learnedNetRush:true,activeNetRush:true,learnedAngle:true,
    learnedTechniqueIdsV1:['flat_drive','glass_counter'],activeTechniqueIdsV1:['flat_drive','glass_counter']};
  const html=attributes(full);
  expect(html).toContain('Learned · all 3 slots occupied');
  expect(button(html,'convergence-angle')).toContain('disabled');
  expect(button(html,'convergence-net-rush')).not.toContain('disabled');
  expect(pointAllocationPreview(full,attributeState,'agility',true)?.angleBefore).toBe('no-slot');
  expect(button(attributes({...full,learnedAngle:false}),'convergence-angle')).not.toContain('disabled');
});
it('leads with a rank-qualified technique when only the first ordinary Live witness is missing',()=>{
  const quick={...ordinary,techniqueOrdinaryMatch:undefined,earnedSets:['quick:1','quick:2','quick:3'],sets:3};
  const spotlight=tree(quick).split('data-testid="ad-talent-spotlight"')[1]?.split('data-testid="am9-talent-constellation"')[0]??'';
  expect(spotlight).toContain('data-testid="ordinary-technique-net_rush"');
  expect(spotlight).not.toContain('ordinary-technique-net_rush-action');
  expect(tree({...quick,techniqueOrdinaryMatch:'ordinary-4',earnedSets:[...quick.earnedSets,'ordinary-4'],sets:4})).toContain('ordinary-technique-net_rush-action');
});
