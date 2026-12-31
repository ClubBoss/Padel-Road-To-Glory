import {creditSet, freshRpg, toggleAngle, LONG_ATHLETE_THRESHOLDS, remainingSp, availableSp} from '../../lib/legacies/progression';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { AthletePlayingProfile, SavedAthleteCadence } from './AthletePlayingProfile';

it('separates earned base, developed ranks and worn kit without attributing them to a saved set', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  for (const ru of [false, true]) {
    const t = (en: string, local: string) => ru ? local : en;
    const html = renderToStaticMarkup(<AthletePlayingProfile state={state} ru={ru} t={t} ranks={{power:3}} openTraining={()=>{}} />);
    expect(html).toContain(ru ? 'Быстрый сет Арены учитывает базу' : 'Arena Quick uses the base column');
    expect(html).toMatch(/wx-playing-profile-power".*?<td>4<\/td><td>\+3<\/td><td>\+[^<]+<\/td>/);
    expect(html).toContain(ru ? 'К тренировкам' : 'Open training');
    expect(html).toContain(ru ? 'учтены вложенные очки и заработанные ранги' : 'includes point investment and earned ranks');
    expect(html).not.toContain('wx-playing-profile-endurance');
    const frozen = {...state, draft:{plan:'balanced',rivalName:'Mia & Leo'}} as typeof state;
    const draft = renderToStaticMarkup(<AthletePlayingProfile state={frozen} ru={ru} t={t} ranks={{}} />);
    expect(draft).toContain(ru ? 'Подготовленный сет сохраняет' : 'The prepared set keeps its saved setup');
    expect(draft).not.toContain('Open training');
    expect(renderToStaticMarkup(<AthletePlayingProfile state={{...state,archive:undefined}} ru={ru} t={t} ranks={{}} />)).toBe('');
  }
});

it('connects the actual live loadout and unspent budget to their existing decision surfaces', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const earned = creditSet(freshRpg(),{id:'first-fixture-set',won:true});
  const learned = {...earned,learnedAngle:true,effort:{...earned.effort,control:30}};
  const dressed = toggleAngle(learned);
  const noop = () => {};
  const render = (rpg: typeof learned | undefined, ru = false, delta = state) =>
    renderToStaticMarkup(<AthletePlayingProfile state={delta} ranks={{}} ru={ru} t={(en,local)=>ru?local:en}
      rpg={rpg} openAttributes={noop} openTalents={noop}/>);
  expect(render(learned)).toContain('Learned, not equipped');
  expect(render(learned)).toMatch(/aria-valuemax="20" aria-valuenow="12"/);
  expect(render(learned)).not.toContain('data-earned-segment');
  expect(render(learned)).toContain('Skill points available: 1');
  expect(render(learned)).toContain('Review point options');
  expect(render(learned)).toContain('Open Talents');
  expect(render(dressed,true)).toContain('Оснащён');
  expect(render(dressed,true)).toContain('Свободных очков развития: 0');
  expect(render(dressed,true)).not.toContain('К вариантам вложения');
  expect(render(earned)).not.toContain('Open Talents');
  expect(render(earned)).toContain('Locked');
  expect(render(undefined)).not.toContain('wx-playing-profile-live-build');
  const frozen = {...state,draft:{plan:'balanced',rivalName:'Mia & Leo'}} as typeof state;
  const draft = render(learned,false,frozen);
  expect(draft).not.toContain('Review point options');
  expect(draft).not.toContain('Open Talents');
  expect(draft).toContain('The prepared set keeps its saved setup.');
});

it('links real partner specialization to the existing comparison without describing a frozen lineup', () => {
  const career = createArchiveCareer(1000, 'sport-stable');
  const render = (state = career, ru = false) => renderToStaticMarkup(<AthletePlayingProfile
    state={state} ranks={{}} ru={ru} t={(en,local)=>ru?local:en} openPartner={()=>{}} />);
  expect(render()).toContain('Mateo Vega');
  expect(render()).toContain('Highest current rank');
  expect(render()).toContain('View partnership');
  const sofia = {...career, cleared:1,
    athlete:{...career.athlete, selectedPartnerId:'partner_sofia'}};
  expect(render(sofia,true)).toContain('Sofia Navarro');
  expect(render(sofia,true)).toContain('Сравнить напарников');
  expect(render(sofia,true)).toContain('Ловкость');
  expect(render({...sofia, draft:{plan:'balanced',rivalName:'Mia & Leo'}} as typeof career))
    .not.toContain('wx-playing-profile-pair');
  expect(render({...career,athlete:{...career.athlete,selectedPartnerId:'unknown'}}))
    .not.toContain('wx-playing-profile-pair');
});

it('shows the actual missing Soft Angle requirements and separates free study from equip cost', () => {
  const state = createArchiveCareer(1000, 'sport-stable');
  const view = (rpg: ReturnType<typeof freshRpg>, ru = false, delta = state) =>
    renderToStaticMarkup(<AthletePlayingProfile state={delta} ru={ru} t={(en,local)=>ru?local:en}
      ranks={{control:12}} rpg={rpg}/>);
  expect(view(freshRpg())).toContain('Finish one set');
  expect(view(freshRpg())).toContain('Earn one permanent Control rank (kit does not count)');
  const settled = creditSet(freshRpg(), {id:'quick:1',won:false});
  expect(view(settled,true)).toContain('экипировка не считается');
  expect(view(settled)).not.toContain('Finish one set');
  const developed = {...settled, ranks:{...settled.ranks,control:1}};
  expect(view(developed)).toContain('Free to learn; equipping uses one point.');
  expect(view({...developed,learnedAngle:true})).toContain('Need one free point to equip.');
  expect(view(freshRpg(),false,{...state,draft:{rivalName:'Mia & Leo'}} as typeof state))
    .not.toContain('wx-playing-profile-angle-next');
});

it('shows ordinary Live Merge contribution and the complete eligible technique loadout, not legacy Angle alone', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  // Structural fixture: the same two models/levels as the earned B30 kit.
  const grip = '3:overgrip:common' as const, shorts = '1:shorts:common' as const;
  const state = {...base, archive: {...base.archive!, racketRolesV1:1 as const, rarityOverlapV1:1 as const,
    equipmentMastery:1 as const, owned:[grip,shorts], equipped:{overgrip:grip,shorts},
    cases:[{seq:1,tier:3 as const,kind:'sport' as const,draws:[{id:grip,duplicate:true}],ppHalf:0,cashCents:75,
      masteryChest:{version:1 as const,bonusPpHalf:0,pricePpHalf:72}}]}};
  const earned = {...creditSet(freshRpg(), {id:'ordinary-earned-fixture',won:true}), xp:320,
    techniqueProfileV1:'ordinary-techniques-v1' as const, techniqueOrdinaryMatch:'ordinary-earned-fixture',
    athleteDevelopmentV1:3 as const, ranks:{power:2,agility:2,control:1,endurance:0},
    learnedAngle:true,activeAngle:true, learnedTechniqueIdsV1:['flat_drive','overhead_finish','glass_counter'] as const,
    activeTechniqueIdsV1:['flat_drive','overhead_finish'] as const};
  const render=(ru:boolean) => renderToStaticMarkup(<AthletePlayingProfile state={state} ranks={earned.ranks}
    ru={ru} t={(en,local)=>ru?local:en} rpg={earned}/>);
  for(const ru of [false,true]){
    const html=render(ru);
    expect(html).toMatch(/wx-playing-profile-power".*?<td>4<\/td><td>\+2<\/td><td>\+0.46<\/td>/);
    expect(html).toMatch(/wx-playing-profile-agility".*?<td>[^<]+<\/td><td>\+2<\/td><td>\+0.45<\/td>/);
    expect(html).toMatch(/wx-playing-profile-control".*?<td>[^<]+<\/td><td>\+1<\/td><td>\+1.56<\/td>/);
    expect(html).toContain(ru?'Плоский драйв I':'Flat Drive I');
    expect(html).toContain(ru?'Добивание сверху I':'Overhead Finish I');
    expect(html).toContain(ru?'Мягкий угол I':'Soft Angle I');
    expect(html).not.toContain(ru?'Контратака от стекла I':'Glass Counter I');
    expect(html).toContain(ru?'Быстрые и защищённые матчи':'Quick and protected matches');
  }
});

it('allows the profile owner to move the single earned XP cadence into its identity header without sacrificing exact Live inputs',()=>{
 const state=createArchiveCareer(1000,'sport-stable'), rpg=freshRpg(), t=(en:string)=>en;
 const html=renderToStaticMarkup(<AthletePlayingProfile state={state} ranks={{}} rpg={rpg} ru={false} t={t} hideCadence/>);
 expect(html).not.toContain('saved-athlete-cadence');
 expect(html).toContain('wx-playing-profile-power');
 expect(html).toContain('Arena Quick uses the base column');
});

it('V7 uses meaningful independent stat values and keeps the old profile table for older careers', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  const state = {...base,archive:{...base.archive!,rarityPoolV1:7 as const}};
  const html = renderToStaticMarkup(<AthletePlayingProfile state={state} ranks={{power:3}} ru={false} t={en=>en}/>);
  expect(html).toContain('data-profile-v7="true"');
  expect(html).toMatch(/wx-playing-profile-power".*?<dt>Base<\/dt><dd>4<\/dd>.*?<dt>Ranks<\/dt><dd>\+3<\/dd>.*?<dt>Gear points<\/dt><dd>\+0<\/dd>/);
  expect(html).toContain('Shot speed');
  expect(html).toContain('Move &amp; reach');
  expect(html).toContain('Shot accuracy');
  expect(html).toContain('Trains separately');
  expect(html).toContain('Only your base athlete stats unlock techniques');
  expect(html).not.toContain('<table');
});


it('recognizes late V7 levels from existing XP, with no new point issuance, even with unspent points', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  const state = {...base, archive:{...base.archive!, rarityPoolV1:7 as const}};
  const at = (lv:number) => ({...freshRpg(), athleteDevelopmentV1:3 as const, xp:LONG_ATHLETE_THRESHOLDS[lv-1]!});
  const render = (lv:number, {noir=true, ru=false, delta=state, long=true}={}) => renderToStaticMarkup(
    <NoirDevelopment.Provider value={noir}><SavedAthleteCadence rpg={{...at(lv), athleteDevelopmentV1:long?3:undefined}}
      state={delta} t={(en,local)=>ru?local:en}/></NoirDevelopment.Provider>);
  expect(render(44)).toContain('Level 44 → 45');
  expect(render(44)).not.toContain('All 11 skill points earned');
  expect(remainingSp(at(45))).toBe(0);
  expect(availableSp(at(45))).toBe(11);
  for (const [lv,reached,next] of [[45,45,50],[46,45,50],[66,60,70],[67,60,70],[85,85,100]]) {
    const html=render(lv!);
    expect(html).toContain(`Level ${lv} · Next ${next}`);
    expect(html).toContain(`Lv ${reached} reached · All 11 skill points earned`);
    expect(html).toContain(`aria-label="XP from level ${reached} toward level ${next}"`);
    expect(html).toContain(`aria-valuenow="${LONG_ATHLETE_THRESHOLDS[lv!-1]!-LONG_ATHLETE_THRESHOLDS[reached!-1]!}"`);
  }
  expect(render(100)).toContain('Athlete Lv 100 · all skill points earned');
  expect(render(100)).not.toContain('Next 100');
  expect(render(67,{noir:false})).not.toContain('Next 70');
  expect(render(67,{ru:true})).not.toContain('Next 70');
  expect(render(67,{long:false})).not.toContain('Next 70');
  expect(render(67,{delta:{...state,archive:{...state.archive,rarityPoolV1:6 as never}}})).not.toContain('Next 70');
});
