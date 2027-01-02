import { EarthTraining } from '../waveX2/EarthTraining';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import { MoreTools } from '../careerWorld/Tool';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { freshRpg, learnTechniqueV1, toggleTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { InteractiveTalentTree } from './InteractiveTalentTree';
import { TECHNIQUE_IDS_V1, TECHNIQUE_PROFILE_V1 } from './techniqueRegistryV1';
import { createArchiveCareer } from '../v10g/sportFirst';
import { NoirDevelopment, NoirPointEntry } from './noirDevelopmentContext';
import { LegacyAthlete } from '../waveX2/LegacyAthlete';
import { HomeDrill } from '../waveX2/HomeDrill';
import { ElementTraining } from '../waveX2/ElementTraining';
import { AthleteSpecializationCard } from './AthleteSpecializationCard';
import { SavedAthleteCadence } from '../waveX2/AthletePlayingProfile';
import { pointAllocationPreview } from '../waveX2/PointAllocationReview';
import { DevelopmentJourney } from '../waveX2/JourneyGoalsCard';
import { BodyLevels } from '../livingHome/body';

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
it('leads the filtered library with real available choices and keeps all seven inspectable',()=>{
  const html=tree(),list=html.split('data-testid="ad-talent-all-list"')[1]?.split('</dialog>')[0]??'';
  expect(list.match(/data-noir-technique="([^"]+)"/)?.[1]).toBe('net_rush');
  expect(list).toContain('Needs Power');
  expect(list).not.toContain('Agility · Free to learn');
  expect(list.match(/data-noir-technique=/g)).toHaveLength(TECHNIQUE_IDS_V1.length);
});
it('uses one refund explanation for three real empty slots and keeps manual authority clear',()=>{
  const html=tree(),kit=html.split('data-testid="am9-loadout-dock"')[1]?.split('</dialog>')[0]??'';
  expect(kit.match(/data-slot-index=/g)).toHaveLength(3);
  expect(kit).not.toContain('ready in library · tap to browse');
  expect(kit).toContain('refund between sets');
  expect(html).toContain('You choose every shot.');
  expect(html).toContain('Techniques never override your input.');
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

it('Cluster A: converges HomeDrill, truthful XP milestones, Mastery and Profile in Court Noir without altering legacy or RU',()=>{
  const state = createArchiveCareer(1000,'sport-stable');
  const noop = () => {};
  const t = (en: string, _ru: string) => en;
  const tRu = (_en: string, ru: string) => ru;

  // UX-S08 HomeDrill: noir marker + gym art + collapsed note + all controls preserved; legacy untouched
  const drillNoir = renderToStaticMarkup(<HomeDrill noir state={state} rpg={ordinary} completeRpg nextTrainingUx comparePrograms
    curve={{requirement:()=>30,bonus:()=>0}} open ru={false} t={t} disabled={false}
    onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop} onReviewPrimary={()=>true}/>);
  expect(drillNoir).toContain('data-court-noir-drill="true"');
  expect(drillNoir).toContain('/assets/career-art/home/pushups.webp');
  expect(drillNoir).toContain('data-testid="hd-start"');
  expect(drillNoir).toMatch(/data-testid="training-outcome-home"[^>]*>12\/30</);
  expect(drillNoir).toMatch(/data-testid="training-outcome-coach"[^>]*>24\/30</);
  expect(drillNoir).toMatch(/data-up="true" data-testid="training-outcome-focus"/);
  expect(drillNoir).toContain('data-testid="hd-coach"');
  expect(drillNoir).toContain('data-testid="hd-long"');
  expect(drillNoir).toContain('data-testid="hd-away-start"');
  expect(drillNoir).toContain('data-testid="hd-review-primary"');
  expect(drillNoir).toContain('data-testid="hd-options"');
  const drillLegacy = renderToStaticMarkup(<HomeDrill state={state} rpg={ordinary} completeRpg nextTrainingUx comparePrograms
    curve={{requirement:()=>30,bonus:()=>0}} open ru={false} t={t} disabled={false}
    onClose={noop} onTrain={noop} onCoach={noop} onToggle={noop} onStop={noop} onOptions={noop}/>);
  expect(drillLegacy).not.toContain('data-court-noir-drill');
  expect(drillLegacy).toContain('HOME BASE');

  // UX-S39 Attributes: truthful Level 19 -> 20 XP bar vs Level 25 (401 XP) skill-point milestone + spaced stat/rank markup
  const longRpg: RpgState = {...ordinary, athleteDevelopmentV1: 2, xp: 316, sets: 30, ranks:{power:3,agility:3,control:3,endurance:0}};
  const attrNoir = attributes(longRpg, true);
  expect(attrNoir).toContain('Level 19 → 20 · 316/321 XP');
  expect(attrNoir).toContain('Next skill point: Level 25 (401 XP)');
  // The card shows the athlete tile's number (base 4 + 3 points) and says how much came from points.
  expect(attrNoir).toContain('<strong>7</strong> <b>Power</b>');
  expect(attrNoir).toContain('+3 from points');
  const attrLegacy = attributes(longRpg, false);
  expect(attrLegacy).toContain('Next skill point at 401 XP');
  expect(attrLegacy).not.toContain('cn-next-point-milestone');

  // UX-S41 Mastery: stat-first picker & consequence in noir, RU unchanged
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const masteryNoir = renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
    <NoirDevelopment.Provider value={true}><ElementTraining rpg={longRpg} state={state} disabled={false} act={noop} t={t} development={{crowned:false}}/></NoirDevelopment.Provider>
  </CollectionMasteryProvider>);
  expect(masteryNoir).toContain('data-noir-mastery="true"');
  expect(masteryNoir).toContain('Power</span><strong class="x2-num">');
  expect(masteryNoir).not.toContain('Fire');
  expect(masteryNoir).toContain('data-testid="cn-mastery-consequence"');
  expect(masteryNoir).toContain('data-testid="wx-element-power-train"');
  const masteryRu = renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
    <NoirDevelopment.Provider value={true}><ElementTraining rpg={longRpg} state={state} disabled={false} act={noop} t={tRu} development={{crowned:false}}/></NoirDevelopment.Provider>
  </CollectionMasteryProvider>);
  expect(masteryRu).not.toContain('data-noir-mastery');
  expect(masteryRu).toContain('Тренировка стихий');

  // UX-S42 Athlete Profile: noir marker + Rank N + SavedAthleteCadence level clarity
  const profileNoir = renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
    <NoirDevelopment.Provider value={true}>
      <AthleteSpecializationCard rpg={longRpg} delta={state} ru={false} t={t} />
      <SavedAthleteCadence rpg={longRpg} t={t} state={state} />
    </NoirDevelopment.Provider>
  </CollectionMasteryProvider>);
  expect(profileNoir).toContain('data-noir-spec="true"');
  expect(profileNoir).toContain('Playing style · athlete stats');
  expect(profileNoir).toContain('Rank 3');
  expect(profileNoir).toContain('Level 19 → 20 · 316/321 XP');
});

it('Wave B: converges Talents status bar/library/guide, Training goals CTA, and Partner side/later preview in Court Noir without altering legacy or RU', () => {
  vi.stubGlobal('window', { location: careerWorldUrl() });
  const noop = () => {};
  const t = (en: string, _ru: string) => en;

  // S43/S45/S46: Talents on-court 3-slot + SP status bar, sport-stat pillars, enriched library (zero action buttons in list)
  const equipped = toggleTechniqueV1(learnTechniqueV1(ordinary, 'net_rush'), 'net_rush');
  const talentHtml = tree(equipped, true);
  expect(talentHtml).toContain('data-testid="cn-talent-status-bar"');
  expect(talentHtml).toContain('On court 1/3');
  expect(talentHtml).toContain('data-testid="cn-talent-sp-pill"');
  expect(talentHtml).toContain('<span class="am9-root-name">Power</span>');
  expect(talentHtml).toContain('<span class="am9-root-name">Endurance</span>');
  expect(talentHtml).toContain('data-noir-talent-spotlight="true"');
  const libHtml = talentHtml.split('data-testid="ad-talent-all-list"')[1]?.split('</dialog>')[0] ?? '';
  expect(libHtml).toContain('Agility · Lv 1/3');
  expect(libHtml).toMatch(/data-noir-technique="net_rush"[\s\S]*?data-tone="equipped"[\s\S]*?On court/);
  expect(libHtml).toContain('Needs Power rank 2');
  expect(libHtml).not.toMatch(/data-testid="ordinary-technique-[^"]+-action"/);

  // RU remains unchanged (no Court Noir English deck)
  const talentRu = renderToStaticMarkup(
    <CollectionMasteryProvider value={{ variant: 2, record: earnedRecord('fixture', undefined) }}>
      <MoreTools.Provider value={<span>Атрибуты</span>}>
        <InteractiveTalentTree rpg={equipped} ru={true} locked={false} act={noop} />
      </MoreTools.Provider>
    </CollectionMasteryProvider>,
  );
  expect(talentRu).not.toContain('cn-talent-status-bar');
  expect(talentRu).toContain('Огонь');

  // S40: Training goals brushed-gold CTA with capitalized axis name in noir; legacy unaffected
  const state = createArchiveCareer(1000, 'sport-stable');
  const postWin = { ...state, wins: 1, played: 1, cleared: 1 };
  const journeyNoir = renderToStaticMarkup(<DevelopmentJourney state={postWin} ru={false} t={t} noir onTrain={noop} />);
  expect(journeyNoir).toContain('data-noir-journey="true"');
  expect(journeyNoir).toContain('cn-goal-cta is-primary');
  expect(journeyNoir).toMatch(/Start free drill · (Power|Agility|Control)/);
  const journeyRu = renderToStaticMarkup(<DevelopmentJourney state={postWin} ru={true} t={(_e, ru) => ru} noir onTrain={noop} />);
  expect(journeyRu).not.toContain('data-noir-journey');
});

it('distinguishes development ranks from base and gear, and reports the actual complete Endurance drill rank gain',()=>{
  const rpg={...ordinary,effort:{...ordinary.effort,endurance:0}};
  const html=attributes(rpg,true);
  expect(html).toContain('Your athlete stats · gear adds on court');
  expect(html).toContain('Home drills raise base Power, Agility and Control.');
  const earth=renderToStaticMarkup(<NoirDevelopment.Provider value={true}><EarthTraining
    rpg={rpg} state={createArchiveCareer(1000,'sport-stable')} credit={156} disabled={false}
    act={()=>{}} t={en=>en} staminaCareer /></NoirDevelopment.Provider>);
  expect(earth).toContain('After this completed drill: rank 0 → 2');
  expect(earth).toContain('Free +156 effort');
  const short=renderToStaticMarkup(<NoirDevelopment.Provider value={true}><EarthTraining
    rpg={rpg} state={createArchiveCareer(1000,'sport-stable')} credit={15} disabled={false}
    act={()=>{}} t={en=>en} staminaCareer /></NoirDevelopment.Provider>);
  expect(short).toContain('15 more effort to rank 1 after this drill');
});

it('Techniques wave (S43-46): unifies status/SP header, adds icon branch filter pills, interactive empty slots & Auto/Manual guide without altering RU', () => {
  vi.stubGlobal('window', { location: careerWorldUrl() });
  const noop = () => {};
  const lockedEarly: RpgState = { ...ordinary, techniqueOrdinaryMatch: undefined, xp: 44, sets: 4, ranks: { power: 0, agility: 1, control: 1, endurance: 0 } };
  const html = tree(lockedEarly, true);
  // S43 unified header + interactive empty slots + honest early next-step hint
  expect(html).toContain('data-noir-tree="true"');
  expect(html).toContain('44 XP');
  expect(html).toContain('data-testid="cn-talent-next-step"');
  expect(html).toContain('Ranks met — finish 1 set on Matchday to unlock learning.');
  // S44 interactive empty slot buttons in Equipped sheet
  const loadout = html.split('data-testid="am9-loadout-dock"')[1]?.split('</dialog>')[0] ?? '';
  expect(loadout).toContain('cn-kit-empty-btn');
  // S45 icon-coded branch filter pills + summary bar in Library
  const lib = html.split('data-testid="ad-talent-all-list"')[1]?.split('</dialog>')[0] ?? '';
  expect(lib).toContain('data-testid="cn-lib-summary"');
  expect(lib).toContain('data-testid="cn-lib-filter-all"');
  expect(lib).toContain('data-testid="cn-lib-filter-agility"');
  expect(lib).toContain('data-testid="cn-lib-filter-hybrid"');
  // S46 3-step guide + Auto vs Manual visual cards
  expect(html).toContain('cn-guide-steps');
  expect(html).toContain('cn-guide-modes');
  // RU remains untouched
  const ruHtml = renderToStaticMarkup(
    <CollectionMasteryProvider value={{ variant: 2, record: earnedRecord('fixture', undefined) }}>
      <MoreTools.Provider value={<span>Атрибуты</span>}>
        <InteractiveTalentTree rpg={lockedEarly} ru={true} locked={false} act={noop} />
      </MoreTools.Provider>
    </CollectionMasteryProvider>,
  );
  expect(ruHtml).not.toContain('data-noir-tree');
  expect(ruHtml).not.toContain('cn-lib-filter-all');
  expect(ruHtml).not.toContain('cn-guide-modes');
});

it('opens the existing Attributes path from a locked technique only when permanent ranks and points are actionable',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const needsRank={...ordinary,ranks:{power:0,agility:0,control:0,endurance:0}};
  const render=(rpg:RpgState,locked=false,entry=true)=>renderToStaticMarkup(
    <CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}>
      <NoirPointEntry.Provider value={entry?<span>Existing attributes tool</span>:undefined}><MoreTools.Provider value={<span>More</span>}>
        <InteractiveTalentTree rpg={rpg} ru={false} locked={locked} act={()=>{}}/>
      </MoreTools.Provider></NoirPointEntry.Provider>
    </CollectionMasteryProvider>);
  expect(render(needsRank)).toMatch(/data-testid="cn-talent-spend-points"[^>]*>Spend points · \d+ SP free/);
  expect(render(needsRank)).not.toMatch(/<button[^>]*data-testid="cn-talent-sp-pill"/);
  expect(render(needsRank,true)).not.toContain('cn-talent-spend-points');
  expect(render(needsRank,false,false)).not.toContain('cn-talent-spend-points');
  expect(render({...needsRank,techniqueOrdinaryMatch:undefined})).not.toContain('cn-talent-spend-points');
  expect(render(learnTechniqueV1(ordinary,'net_rush'))).toContain('Learned · Lv 1/3');
});

it('keeps the selected move, action and touch-friendly optional technique paths distinct in English/noir only',()=>{
  const html=tree(ordinary);
  const fold=html.match(/<details[^>]*data-testid="cn-technique-paths"[^>]*>/)?.[0];
  expect(fold).toBeDefined();
  expect(fold).not.toContain('open=');
  expect(html.indexOf('ad-talent-spotlight')).toBeLessThan(html.indexOf('cn-technique-paths'));
  expect(html).toContain('Permanent ranks &amp; unlocks');
  expect(html).toContain('Learn once for free. Equip for 1 refundable SP.');
  expect(html).toContain('data-testid="cw-tool-all"');
  expect(tree(learnTechniqueV1(ordinary,'net_rush'))).toContain('Learned for good. Remove from court to get your point back.');
  expect(tree(ordinary,false)).not.toContain('cn-technique-paths');
});

it('does not tell players to equip an unlearned technique; distinguishes learning from taking a slot',()=>{
 const before=tree(ordinary);
 expect(before).toContain('Learn a technique free');
 expect(before).not.toContain('Tap to equip a technique');
 expect(before).toContain('Ready to learn');
 const after=tree(learnTechniqueV1(ordinary,'net_rush'));
 expect(after).toContain('Equip a learned technique');
});


it('makes the Arena-locked technique a truthful neutral locked action instead of a primary Learn button',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const render=(locked:boolean)=>renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}><InteractiveTalentTree rpg={ordinary} ru={false} locked={locked} lockedUntil={locked?'After the Arena tour':undefined} act={()=>{}}/></CollectionMasteryProvider>);
  const locked=render(true).match(/<button[^>]*data-testid="ordinary-technique-net_rush-action"[^>]*>.*?<\/button>/s)?.[0] ?? '';
  expect(locked).toContain('is-locked');
  expect(locked).not.toContain('is-primary');
  expect(locked).not.toContain('pv-primary');
  expect(locked).toContain('disabled=""');
  expect(locked).toContain('aria-label="Net Rush: After the Arena tour"');
  expect(locked).toContain('lucide-lock');
  const open=render(false).match(/<button[^>]*data-testid="ordinary-technique-net_rush-action"[^>]*>.*?<\/button>/s)?.[0] ?? '';
  expect(open).toContain('is-primary');
  expect(open).not.toContain('is-locked');
  expect(open).toContain('Learn for free');
});

it('separates the held technique requirement from its Train navigation label',()=>{
  vi.stubGlobal('window',{location:careerWorldUrl()});
  const poised={...ordinary,ranks:{...ordinary.ranks,agility:3}};
  const html=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('fixture',undefined)}}><BodyLevels.Provider value={{level:()=>9,train:()=>{}}}><InteractiveTalentTree rpg={poised} ru={false} locked={false} act={()=>{}}/></BodyLevels.Provider></CollectionMasteryProvider>);
  expect(html).toContain('class="am9-held-training" aria-label="Train Agility · 9 of 15"');
  expect(html).toContain('9</b> of 15</span> <em>Train</em>');
});
