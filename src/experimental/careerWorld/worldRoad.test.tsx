import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it } from 'vitest';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import type { CupProgress } from '../careerReputation/model';
import type { IncSave } from '../incrementalV02/extension';
import { careerGoals } from './ambition';
import { CareerGoal } from './CareerWorld';

const saves = new Map<number, IncSave>(), t = (en: string) => en;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 150, 'mixed', (s, n) => { if (n === 4 || n === 150) saves.set(n, s); }, [4, 150], .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, clips: true, world: true, unified: true });
}, 90_000);
/** After the last club: no open tour and all three Arena medals, which come before the World League (`oneGame.test.tsx`). */
const goals = (n: number, cups?: CupProgress, ambition?: string) => { const s = saves.get(n)!, delta = n === 150 ? { ...s.delta, draft: null, tour: undefined, arenaMedals: ['glass', 'overhead', 'precision'] } as unknown as typeof s.delta : s.delta; return careerGoals(delta, s.rpg, { ...s.inc!, world: { ...s.inc!.world!, ...(ambition ? { ambition } : {}) } }, undefined, true, cups); };
const show = (n: number, cups?: CupProgress) => { const s = saves.get(n)!, career = goals(n, cups), idle = { ...s.delta, draft: null, tour: undefined } as unknown as typeof s.delta;
  return renderToStaticMarkup(<CareerGoal state={idle} inc={s.inc} career={career} next={career.goals[0]} onNext={() => {}} t={t} ru={false} />); };

it('puts the road to the World Cup first after the Arena medals, one lawful step at a time', () => {
  expect(goals(150, { titles: {}, open: [], league: true }).goals[0]).toMatchObject({ route: 'cup', tier: 'league', title: ['Win a set in the World League', expect.any(String)], have: 0, need: 4 });
  expect(goals(150, { titles: {}, open: ['open'] }).goals[0]).toMatchObject({ tier: 'open', have: 0 });
  expect(goals(150, { titles: { open: 1, regional: 2 }, open: ['open', 'regional', 'national'] }).goals[0]).toMatchObject({ tier: 'national', have: 2, need: 4 });
  expect(goals(150, { titles: { open: 1, regional: 1, national: 1, world: 1 }, open: [] }).goals[0]).not.toMatchObject({ route: 'cup', need: 4 });
});
it('steps aside for the goal the player chose and before the last club', () => {
  expect(goals(150, { titles: {}, open: [], league: true }, 'skill-power').goals[0]).toMatchObject({ mine: true });
  expect(goals(4, { titles: {}, open: [], league: true }).goals[0]!.route).not.toBe('cup');
  expect(goals(150).goals).toEqual(goals(150).goals.filter(g => g.need !== 4 || g.route !== 'cup'));
});
it('draws six stops with the stage reached, and the four clubs before that', () => {
  const html = show(150, { titles: { open: 1 }, open: ['open', 'regional'] });
  expect(html).toContain('Road to the World Cup: 2 of 5');
  expect(html.match(/<li data-state="won"/g)).toHaveLength(3);
  expect(html.match(/data-state="now"/g)).toHaveLength(1);
  expect(html).toContain('data-testid="cw-goal-go"');
  expect(show(4)).not.toContain('cw-world-road');
});
