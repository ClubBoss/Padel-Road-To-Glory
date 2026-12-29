import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { freshRpg,learnAngle } from '../../lib/legacies/progression';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { TECHNIQUE_PROFILE_V1 } from '../athleteMastery9/techniqueRegistryV1';
import { buildSteps } from './careerBuild';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CareerBuildCard, HomeBuildStrip, ResultBuildStep } from './CareerBuildCard';
import { MatchBuildsPanel } from './MatchBuildsPanel';
import { saveMatchRecipe } from './careerBuild';

const t = (en: string) => en;
const state = createArchiveCareer(1234, 'sport-stable');
const rpg = { ...freshRpg(), xp: 20, sets: 1 };

describe('career build surfaces', () => {
  it('asks first, then offers only actions whose existing authority is wired', () => {
    expect(renderToStaticMarkup(<CareerBuildCard state={state} rpg={rpg} onChoose={() => {}} disabled={false} ru={false} t={t} />))
      .not.toContain('wx-career-build-point');
    const bare = renderToStaticMarkup(<CareerBuildCard state={state} rpg={rpg} build="power-control" onChoose={() => {}} disabled={false} ru={false} t={t} />);
    expect(bare).toContain('Placed Attacker (H2)');
    expect(bare).not.toContain('wx-career-build-point');
    const wired = renderToStaticMarkup(<CareerBuildCard state={state} rpg={rpg} build="power-control" onChoose={() => {}}
      onAllocate={() => {}} onTrain={() => {}} disabled={false} ru={false} t={t} />);
    expect(wired).toContain('data-testid="wx-career-build-point"');
    expect(wired).toContain('data-testid="wx-career-build-drill"');
    expect(wired).not.toContain('wx-career-build-practice');
    const power = renderToStaticMarkup(<CareerBuildCard state={state} rpg={rpg} build="power" onChoose={() => {}} disabled={false} ru={true} t={(_, ru) => ru} />);
    expect(power).toContain('specialize=power');
  });

  it('continues earned Soft Angle to existing review and diverts one-click last-point spends', () => {
    const learned = { ...rpg, learnedAngle: true, ranks: { ...rpg.ranks, control: 1 } };
    const noop = () => {};
    const props = { state, rpg: learned, build: 'control' as const, disabled: false, ru: false, t };
    const initial = renderToStaticMarkup(<CareerBuildCard {...props} onChoose={noop}
      onAllocate={noop} onReviewPoint={noop} onReviewAngle={noop}/>);
    expect(initial).toContain('Review Soft Angle for Live');
    expect(initial).toContain('data-testid="wx-career-build-review-point"');
    expect(initial).not.toContain('data-testid="wx-career-build-point"');
    const home = renderToStaticMarkup(<HomeBuildStrip {...props} onAllocate={noop} onOpen={noop}/>);
    expect(home).toContain('data-step="review"');
    expect(home).not.toContain('data-testid="wx-home-build-point"');
    const result = renderToStaticMarkup(<ResultBuildStep {...props} onOpen={noop}/>);
    expect(result).toContain('review the skill point or Soft Angle');
    const noAuthority = renderToStaticMarkup(<CareerBuildCard {...props} onAllocate={noop} onChoose={noop}/>);
    expect(noAuthority).not.toContain('data-testid="wx-career-build-point"');
    expect(noAuthority).not.toContain('data-testid="wx-career-build-review-point"');
    expect(noAuthority).not.toContain('data-testid="wx-career-build-review-angle"');
    const unavailable = renderToStaticMarkup(<CareerBuildCard
      {...props} state={{ ...state, draft: {} as NonNullable<typeof state.draft> }}
      onReviewAngle={noop} onReviewPoint={noop} onAllocate={noop} onChoose={noop}/>);
    expect(unavailable).not.toContain('data-testid="wx-career-build-review-angle"');
    expect(unavailable).not.toContain('data-testid="wx-career-build-point"');
  });

  it('offers Endurance through its existing Earth route', () => {
    const endurance = renderToStaticMarkup(<CareerBuildCard state={state} rpg={rpg} build="endurance" onChoose={() => {}}
      onAllocate={() => {}} onEarth={() => {}} onTrain={() => {}} disabled={false} ru={false} t={t} />);
    expect(endurance).toContain('Place 1 of 2 free points in Endurance');
    expect(endurance).toContain('data-testid="wx-career-build-earth"');
    expect(endurance).toContain('Earth effort 0/30');
    expect(endurance).toContain('still under evaluation');
    expect(endurance).not.toContain('wx-career-build-drill');
    const home = renderToStaticMarkup(<HomeBuildStrip state={state} rpg={{ ...rpg, xp: 0 }} build="endurance" onEarth={() => {}} onOpen={() => {}} disabled={false} ru={false} t={t} />);
    expect(home).toContain('data-step="earth"');
  });

  it('uses the same saturated Earth guidance without consuming or suggesting another point on any surface', () => {
    const capped = { ...rpg, athleteDevelopmentV1: 3 as const, xp: 160, ranks: { ...rpg.ranks, endurance: 4 } };
    const b = { ...state, archive: { ...state.archive!, upgradeTargetV1: 2 as const } };
    const noop = () => {};
    const props = { state: b, rpg: capped, build: 'endurance' as const, disabled: false, ru: false, onChoose: noop, t };
    const card = renderToStaticMarkup(<CareerBuildCard {...props} staminaCareer onAllocate={noop} onEarth={noop} />);
    expect(card).toContain('Save it for a technique');
    expect(card).not.toContain('earn the next point');
    expect(card).not.toContain('data-testid="wx-career-build-point"');
    const home = renderToStaticMarkup(<HomeBuildStrip {...props} onOpen={noop} onAllocate={noop} onEarth={noop} />);
    expect(home).toContain('Build options');
    expect(home).not.toContain('data-testid="wx-home-build-point"');
    expect(renderToStaticMarkup(<ResultBuildStep {...props} onOpen={noop} />)).toBe('');
    expect(renderToStaticMarkup(<CareerBuildCard {...props} staminaCareer ru t={(_, ru) => ru} />)).toContain('Оставьте его для приёма');
  });

  it('Home and Result show the same single next step', () => {
    const home = renderToStaticMarkup(<HomeBuildStrip state={state} rpg={rpg} build="agility" onAllocate={() => {}} onOpen={() => {}} disabled={false} ru={false} t={t} />);
    expect(home).toContain('data-step="point"');
    expect(home).toContain('Place a point in Agility');
    const result = renderToStaticMarkup(<ResultBuildStep state={state} rpg={rpg} build="agility" onOpen={() => {}} ru={false} t={t} />);
    expect(result).toContain('next, place a point in Agility');
    expect(renderToStaticMarkup(<HomeBuildStrip state={state} rpg={rpg} onOpen={() => {}} disabled={false} ru={false} t={t} />)).toContain('Choose a build');
  });

  it('match builds start empty and offer saving the current preparation', () => {
    const html = renderToStaticMarkup(<MatchBuildsPanel state={state} namespace="test-ns" plan="balanced" sideAvailable
      disabled={false} onStage={() => {}} confirmKit={async () => false} ru={false} t={t} />);
    expect(html).toContain('data-testid="wx-match-build-A"');
    expect(html).toContain('data-state="empty"');
    expect(html).toContain('Save current as A');
  });
});

it('carries only the exact ordinary Live preparation on the existing Result build action', async () => {
  // The result receipt/choice contracts have independent runtime tests. This
  // checks that the separate Build shortcut uses them before dismissing Result.
  const { readFileSync } = await import('node:fs');
  const view = readFileSync(new URL('./WaveX2CareerView.tsx',import.meta.url),'utf8');
  const open = view.slice(view.indexOf('buildStep={!rankedResult && careerBuildNamespace'),view.indexOf('story={<LivingStoryTeaser'));
  expect(open).toContain('buildStep={!rankedResult && careerBuildNamespace');
  expect(open).toMatch(/if \(winDevelopment \|\| \(!rewardInfo\.won && lossSetupReview\?\.development === 'live' && !lossSetupReview\.champion\)\)\s*prepareFromResult\(true\);[\s\S]*?onDismissReward\(\);\s*goFromControl\('athlete', keyboard, 'training'\)/);
});

it('renders Air and ordinary choices in the existing A/B slots only behind atomic confirmation', () => {
  const data = new Map<string,string>();
  const localStorage = {getItem: (k:string) => data.get(k) ?? null, setItem:(k:string,v:string)=>void data.set(k,v), removeItem:(k:string)=>void data.delete(k)};
  const kit = {racket:'2:racket:rare'} as const;
  const stocked = {...state,archive:{...state.archive!,owned:[kit.racket],equipped:kit}};
  const earned = {...freshRpg(),xp:160,sets:16,ranks:{power:2,agility:3,control:2,endurance:0},learnedNetRush:true as const};
  const now = stocked.athlete.createdAtMs;
  expect(saveMatchRecipe('qa',now,'A',{plan:'patient_defense',side:'left',kit,technique:'rush'},localStorage)).toBe(true);
  expect(saveMatchRecipe('qa',now,'B',{plan:'balanced',side:'right',kit,technique:'none'},localStorage)).toBe(true);
  const base = {state:stocked,namespace:'qa',plan:'balanced' as const,sideAvailable:true,disabled:false,
    onStage:()=>undefined,confirmKit:async()=>true,ru:false,t};
  vi.stubGlobal('window',{localStorage});
  try {
    const html = renderToStaticMarkup(<MatchBuildsPanel {...base} rpg={earned} fluency={{rush:true}} confirmRecipe={async()=>true}/>);
    expect(html).toMatch(/data-testid="wx-match-build-A" data-state="ready" data-technique="rush" data-racket="2:racket:rare"/);
    expect(html).toContain('Net Rush 2/3');
    expect(html).toContain('Ordinary shots only');
    expect(html).toContain('Racket P/A/C');
    expect(html).toContain('wx-match-build-use-A');
    const stale = renderToStaticMarkup(<MatchBuildsPanel {...base} rpg={earned} confirmRecipe={async()=>true}/>);
    expect(stale).toMatch(/data-testid="wx-match-build-A" data-state="stale"/);
    expect(stale).not.toContain('wx-match-build-use-A');
    expect(renderToStaticMarkup(<MatchBuildsPanel {...base}/>)).not.toContain('wx-match-build-use-A');
  } finally { vi.unstubAllGlobals(); }
});

it('never advertises free Soft Angle learning from Quick-only career experience',()=>{
 const q={...freshRpg(),xp:46,sets:4,earnedSets:['quick:1','quick:2','quick:3','quick:4'],
   ranks:{power:0,agility:1,control:1,endurance:0},techniqueProfileV1:TECHNIQUE_PROFILE_V1};
 const noop=()=>{};
 const render=(r:typeof q)=>renderToStaticMarkup(<CareerBuildCard state={state} rpg={r} build="control" onChoose={noop}
   onLearnAngle={noop} onAllocate={noop} onReviewPoint={noop} onReviewAngle={noop} disabled={false} ru={false} t={t}/>);
 expect(learnAngle(q)).toBe(q);
 expect(buildSteps(state,q,'control')).toMatchObject({learnAngle:false,needsLiveSet:true,pointNeedsTechniqueReview:false});
 const screen=render(q);
 expect(screen).toContain('Quick sets do not qualify');
 expect(screen).not.toContain('wx-career-build-angle');
 expect(screen).not.toContain('wx-career-build-review-point');
 const result=renderToStaticMarkup(<ResultBuildStep state={state} rpg={q} build="control" onOpen={noop} ru={false} t={t}/>);
 expect(result).not.toContain('Soft Angle');
 // A signed Live result still opens the existing learner at exactly the same ranks.
 const signed={...q,earnedSets:['quick:1','quick:2','quick:3','ordinary:4'],techniqueOrdinaryMatch:'ordinary:4'};
 expect(learnAngle(signed)).not.toBe(signed);
 expect(render(signed)).toContain('wx-career-build-angle');
 expect(render(signed)).not.toContain('wx-build-live-witness');
 const full={...signed,xp:160,learnedAngle:true,activeNetRush:true as const,learnedNetRush:true as const,
   activeTechniqueIdsV1:['flat_drive','glass_counter'] as const};
 expect(buildSteps(state,full,'control').angleReview).toBe('needs-slot');
});

it('keeps the English training-focus surface flat and foregrounds an actual free drill before future mastery and focus changes',()=>{
 const player={...rpg,xp:50,athleteDevelopmentV1:3 as const,learnedAngle:true,ranks:{...rpg.ranks,control:1}};
 const html=renderToStaticMarkup(<NoirDevelopment.Provider value={true}><CareerBuildCard state={state} rpg={player} build="control"
   onChoose={()=>{}} onAllocate={()=>{}} onTrain={()=>{}} onReviewAngle={()=>{}} onFitKit={()=>{}} disabled={false} ru={false} t={t}/></NoirDevelopment.Provider>);
 expect(html).toMatch(/^<section[^>]*data-testid="wx-career-build"/);
 expect(html).not.toContain('Your build');
 expect(html.indexOf('data-testid="wx-career-build-drill"')).toBeLessThan(html.indexOf('data-testid="wx-career-build-point"'));
 expect(html).toMatch(/<details[^>]*><summary>Future mastery<\/summary>[\s\S]*?court option is not released yet/);
 expect(html.indexOf('data-testid="wx-career-build-drill"')).toBeLessThan(html.indexOf('Change focus'));
 expect(html).toContain('Review Soft Angle for Live');
 const unchosen=renderToStaticMarkup(<NoirDevelopment.Provider value={true}><CareerBuildCard state={state} rpg={player} onChoose={()=>{}} disabled={false} ru={false} t={t}/></NoirDevelopment.Provider>);
 expect(unchosen).toMatch(/^<section[^>]*data-testid="wx-career-build"/);
 expect(unchosen).toContain('Nothing already earned changes');
 expect(unchosen).toContain('data-testid="wx-career-build-control"');
 expect(unchosen).toContain('Shot placement');
 expect(unchosen).toMatch(/<details[^>]*data-testid="cn-plan-hybrids"[^>]*><summary>Combine two attributes<\/summary>/);
});
