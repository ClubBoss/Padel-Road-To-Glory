import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { CareerBuildCard, HomeBuildStrip, ResultBuildStep } from './CareerBuildCard';
import { MatchBuildsPanel } from './MatchBuildsPanel';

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
    expect(result).toContain('review the development point or Soft Angle');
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
  const open = view.slice(view.indexOf('buildStep={careerBuildNamespace'),view.indexOf('story={<LivingStoryTeaser'));
  expect(open).toMatch(/if \(winDevelopment \|\| \(!rewardInfo\.won && lossSetupReview\?\.development === 'live' && !lossSetupReview\.champion\)\)\s*prepareFromResult\(true\);[\s\S]*?onDismissReward\(\);\s*goFromControl\('athlete', keyboard, 'training'\)/);
});
