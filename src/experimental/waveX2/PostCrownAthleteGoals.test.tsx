import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import type { AthleteGoal } from './athleteHorizon';
import { PostCrownAthleteGoals } from './PostCrownAthleteGoals';

const goals: AthleteGoal[] = [
  { kind: 'learn', technique: 'rush', blocked: 'points-invested' },
  { kind: 'endurance', rank: 0, effort: 15, goal: 30, sessions: 1, route: 'training' },
  { kind: 'base', axis: 'agility', rank: 6, drills: 4, route: 'training' },
  { kind: 'technique', technique: 'angle', tier: 1, needRank: 3, haveRank: 1, route: 'talents' },
];
const render = (ru = false, disabled = false) => renderToStaticMarkup(<ul><PostCrownAthleteGoals goals={goals} disabled={disabled}
  t={(en, r) => ru ? r : en} routes={{ talents: () => {}, train: () => {} }} /></ul>);

describe('PostCrownAthleteGoals', () => {
  it('routes reachable goals and explains, without a button, the one the build cannot reach', () => {
    const html = render();
    expect(html).toContain('Learn Net Rush');
    expect(html).toContain('all 8 are already invested');
    expect(html).not.toContain('lw-after-athlete-learn-rush');
    expect(html).toContain('lw-after-athlete-endurance');
    expect(html).toContain('15/30 effort from Earth sessions');
    expect(html).toContain('lw-after-athlete-base-agility');
    expect(html).toContain('Soft Angle mastery 2/3');
    expect(html).toContain('lw-after-athlete-technique-angle');
    expect((html.match(/min-height:44px/g) ?? []).length).toBe(3);
  });
  it('is fully translated and inert while the career is busy', () => {
    const ru = render(true);
    expect(ru).toContain('Ранг Выносливости 1');
    expect(ru).toContain('все 8 очков этой сборки уже вложены');
    expect(ru).not.toMatch(/Endurance|Learn Net Rush/);
    expect(render(false, true)).not.toContain('<button');
  });
});
