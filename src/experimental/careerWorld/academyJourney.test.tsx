import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { academyFeed, feedPreview } from '../livePractice/academyFeed';
import { LESSONS, retryTip } from '../livePractice/academyLessons';
import { AcademyResult } from '../livePractice/AcademyResult';
import { heldAimV2 } from '../livePractice/joystick';
import { readScenarioAttempt } from '../livePractice/practiceScenarioTest';
import { shotDrillSetup } from '../livePractice/shotDrillSetup';
import { PracticePoint, RACKET_COORDINATION_V1 } from '../livePractice/simulation';
import { AcademyLesson, AcademyMap, type Learning } from './AcademyJourney';
import { forgivingAim } from './aimGuide';
import { SHOT_DRILLS } from './shotStars';

const learning = (progress: Learning['progress'] = {}, control: Learning['control'] = 'manual'): Learning =>
  ({ control, progress, onStage: () => {}, onDemo: () => {} });

describe('Academy advice is what the fixed feed really accepts', () => {
  for (const drill of SHOT_DRILLS) it(drill + ': the shown thumb direction passes its stage', () => {
    const { setup, builds } = shotDrillSetup(), { up, aim } = LESSONS[drill];
    for (const level of [1, 2, 3] as const) {
      const radians = aim[level - 1]! * Math.PI / 180;
      const held = heldAimV2({ x: Math.sin(radians), z: Math.cos(radians) * (up ? -1 : 1) }, null)!;
      const shaped = forgivingAim({ x: held.x, z: held.y }, 1).aim;
      const point = new PracticePoint(academyFeed(drill), undefined, setup.styles, builds, 'near', undefined, RACKET_COORDINATION_V1);
      while (!point.result && point.tick < 1800) point.step(null, { x: shaped.x, y: shaped.z }, { held: true });
      expect(readScenarioAttempt(drill, level, point).status, `${drill} ${level}`).toBe('pass');
    }
  });
  it('draws the drill’s own ball: glass after floor, lob after the bounce, volley and smash in the air', () => {
    expect(feedPreview('glass').touches.map(t => t.surface)).toEqual(['floor', 'glass']);
    expect(feedPreview('lob').touches.map(t => t.surface)).toEqual(['floor']);
    expect(feedPreview('volley').touches).toEqual([]);
    expect(feedPreview('smash').touches).toEqual([]);
    expect(feedPreview('smash').contact.y).toBeGreaterThan(2);
    for (const drill of SHOT_DRILLS) expect(feedPreview(drill).players.map(p => p.id)).toEqual(['alex', 'mateo', 'mia', 'leo']);
  });
});

describe('Academy path and lesson', () => {
  it('shows twelve stars to earn, one lit for an old Tutorial note, and no Auto credit', () => {
    const html = renderToStaticMarkup(<AcademyMap stars={['glass']} learning={learning()} open={() => {}} />);
    expect(html).toContain('<b>1</b>/12 stars');
    expect(html).toContain('Back glass, 1 of 3 stages, Challenge');
    expect(html).toContain('a demo, no stars');
    expect(html).not.toContain('academy-coach-tip');
    expect(html.match(/class="ac-track"/g)).toHaveLength(4);
  });
  it('Alpha shows exact tier progress, replay and the next available lesson without premature mastery', () => {
    const alpha = { ...learning({ glass: [1], volley: [1] }), tiered: true };
    const html = renderToStaticMarkup(<AcademyMap stars={[]} learning={alpha} open={() => {}} />);
    expect(html).toContain('Tutorial · 2/4 complete');
    expect(html).toContain('Coach Elena');
    expect(html).toContain('/assets/w08/elena-portrait.png');
    expect(html).not.toContain('/assets/career-art/faces/elena.webp');
    expect(html).toContain('Start with clean contact.');
    expect(html.match(/data-testid="practice-learning-continue"/g)).toHaveLength(1);
    expect(html).toContain('Back glass, 1 of 3 stages, Tutorial complete · Replay');
    expect(html).toContain('Lob · Tutorial');
    expect(html).not.toContain('Mastered · Replay');
    expect(html).toContain('Stars save with this career');
    const waiting = renderToStaticMarkup(<AcademyLesson lesson={{ drill: 'glass' }} stars={[]} learning={alpha} back={() => {}} open={() => {}} />);
    expect(waiting).toContain('Challenge, locked, finish all four shots at Tutorial');
    expect(waiting).toContain('Next lesson');
    expect(waiting).toContain('Replay Tutorial');
    const unlocked = renderToStaticMarkup(<AcademyLesson lesson={{ drill: 'glass' }} stars={SHOT_DRILLS} learning={{ ...learning(), tiered: true }} back={() => {}} open={() => {}} />);
    expect(unlocked).toContain('Start Challenge');
    expect(unlocked).toContain('Master, locked, finish all four shots at Challenge');
  });
  it('Alpha coach follows the real available tier and stops promising another tier at completion', () => {
    const show = (progress: Learning['progress']) => renderToStaticMarkup(<AcademyMap stars={[]} learning={{ ...learning(progress), tiered: true }} open={() => {}} />);
    const all = (levels: readonly (1|2|3)[]) => Object.fromEntries(SHOT_DRILLS.map(drill => [drill, levels]));
    const challenge = show(all([1]));
    expect(challenge).toContain('Challenge · 0/4 complete');
    expect(challenge).toContain('Aim for the green zone.');
    const master = show(all([1,2]));
    expect(master).toContain('Master · 0/4 complete');
    expect(master).toContain('Refine your placement.');
    const complete = show(all([1,2,3]));
    expect(complete).toContain('All three tiers mastered');
    expect(complete).toContain('Keep your rhythm sharp.');
    expect(complete).toContain('Practice again');
    expect(complete).toContain('Replay any lesson.');
    expect(complete).not.toContain('unlock the next tier');
    expect(complete).toContain('<b>12</b>/12 stars');
  });
  it('a player on Auto sees the demonstration first and is told stars need their own aim', () => {
    const html = renderToStaticMarkup(<AcademyMap stars={[]} learning={learning({}, 'auto')} open={() => {}} />);
    expect(html.indexOf('practice-learning-watch')).toBeLessThan(html.indexOf('ac-path'));
    expect(html).toContain('You play the stars yourself');
  });
  it('locks later stages and shows a target area only where the stage has one', () => {
    const first = renderToStaticMarkup(<AcademyLesson lesson={{ drill: 'volley' }} stars={[]} learning={learning()} back={() => {}} open={() => {}} />);
    expect(first).toContain('Hit it before it bounces.');
    expect(first).not.toContain('academy-court-zone');
    expect(first).toContain('Challenge, locked, pass Tutorial first');
    expect(first).toContain('Start Tutorial');
    const master = renderToStaticMarkup(<AcademyLesson lesson={{ drill: 'volley' }} stars={[]} learning={learning({ volley: [1, 2] })} back={() => {}} open={() => {}} />);
    expect(master).toContain('academy-court-zone');
    expect(master).toContain('Start Master');
    expect(master).toContain('back-left corner');
    const mastered = renderToStaticMarkup(<AcademyLesson lesson={{ drill: 'volley' }} stars={[]} learning={learning({ volley: [1, 2, 3] })} back={() => {}} open={() => {}} />);
    expect(mastered).toContain('Next lesson');
    expect(mastered).toContain('Replay Tutorial');
  });
});

describe('Academy result', () => {
  const show = (props: Partial<Parameters<typeof AcademyResult>[0]>) => renderToStaticMarkup(<AcademyResult drill="lob" level={1} demo={false} learning idle={false} done={[]}
    result={{ status: 'pass', message: 'Correct first shot.' }} onAgain={() => {}} onNext={() => {}} onBack={() => {}} {...props} />);
  it('offers the next stage after a pass and the Academy after the last one', () => {
    expect(show({ done: [1] })).toContain('Next: Challenge');
    const last = show({ level: 3, done: [1, 2, 3] });
    expect(last).toContain('Lob mastered.');
    expect(last).not.toContain('practice-scenario-next');
  });
  it('Alpha returns to the Academy rather than allowing the next tier early', () => {
    const locked = show({ done: [1], tierLimit: 1 });
    expect(locked).toContain('Complete all four Tutorial lessons to unlock Challenge');
    expect(locked).not.toContain('practice-scenario-next');
    expect(locked).toContain('data-primary="back"');
    expect(show({ done: [1], tierLimit: 2 })).toContain('Next: Challenge');
    const challenge = show({ level: 2, done: [1, 2], tierLimit: 2 });
    expect(challenge).toContain('Complete all four Challenge lessons to unlock Master');
    expect(challenge).not.toContain('practice-scenario-next');
    expect(show({ level: 2, done: [1, 2], tierLimit: 3 })).toContain('Next: Master');
  });
  it('says what to do next after a miss, and never gives a demonstration a star', () => {
    const miss = show({ idle: true, result: { status: 'retry', message: 'Forehand · 63 km/h · Different shot.' } });
    expect(miss).toContain('Auto earns no star');
    expect(miss).not.toContain('practice-scenario-next');
    const demo = show({ drill: 'glass', demo: true, result: { status: 'pass', message: 'Auto showed a legal back-glass return.' } });
    expect(demo).toContain('Watching earns no star');
    expect(demo).not.toContain('ac-mark');
    expect(retryTip('lob', 2, 'Forehand · Different shot.', false)).toBe(LESSONS.lob.wrongShot);
  });
});
