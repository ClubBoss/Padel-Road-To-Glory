import { renderToStaticMarkup } from 'react-dom/server';
import { beforeAll, expect, it } from 'vitest';
import { availableSp, freshRpg, type RpgState } from '../../lib/legacies/progression';
import { placeRanks, RESPEC_CENTS_PER_SET } from '../../lib/legacies/specializationRebuild';
import type { IncSave } from '../incrementalV02/extension';
import { followGoal } from '../waveX2/CareerHorizonCard';
import { HomeLifeSection } from '../waveX2/HomeLifeSection';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { deedGoal } from '../careerReputation/ReputationCard';
import { nextDeeds, careerView } from '../careerReputation/model';
import { BuildShape, shapePoint } from './BuildShape';
import { MovePoints, movedPoints } from './MovePoints';

let save: IncSave;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 200, 'mixed', s => { if (s.delta.tour?.active) save = s; }, [80, 120, 160, 200], .6, 'collector', undefined, false, 2, true, false, { reputation: true, world: true, unified: true });
}, 120_000);
const ids = Array.from({ length: 60 }, (_, i) => i === 0 ? '123456789abcde' : `quick:${i}`);
const rpg: RpgState = { ...freshRpg(), xp: 100_000, sets: 60, earnedSets: ids, techniqueProfileV1: 'ordinary-techniques-v1', athleteDevelopmentV1: 3, techniqueOrdinaryMatch: ids[0]!, ranks: { power: 4, agility: 3, control: 4, endurance: 0 } };

it('moves points in one step and never makes or loses one', () => {
  const step = movedPoints(rpg, { power: 1, agility: 3, control: 4, endurance: 3 })!;
  expect(step.moved).toBe(3);
  expect(step.after).toEqual({ power: 1, agility: 3, control: 4, endurance: 0 });
  expect(step.next.ranks).toEqual({ power: 1, agility: 3, control: 4, endurance: 3 });
  expect(availableSp(step.next)).toBe(availableSp(rpg));
  // A point may stay free; more than the returned points cannot be placed; an unchanged board is no rebuild.
  expect(availableSp(movedPoints(rpg, { ...rpg.ranks, power: 3 })!.next)).toBe(availableSp(rpg) + 1);
  expect(movedPoints(rpg, { power: 3, agility: 3, control: 4, endurance: 2 })).toBeUndefined();
  expect(movedPoints(rpg, rpg.ranks)).toBeUndefined();
  expect(placeRanks(rpg, { ...rpg.ranks, power: 3 })).toBeUndefined();
  // The wait is the old one, and so is its price.
  expect(movedPoints(step.next, { ...step.next.ranks, power: 0, endurance: 4 })).toBeUndefined();
  const later = { ...step.next, sets: 70, earnedSets: [...ids, ...Array.from({ length: 10 }, (_, i) => `quick:late${i}`)] };
  expect(movedPoints(later, { ...later.ranks, power: 0, endurance: 4 }, 15 * RESPEC_CENTS_PER_SET)!.next.ranks.endurance).toBe(4);
});
it('shows the board, its wait and what holds it back', () => {
  const free = { ...save.delta, tour: undefined, training: undefined, development: undefined }, show = (delta: typeof save.delta, r = rpg, blocked = false) => renderToStaticMarkup(<MovePoints rpg={r} delta={delta} blocked={blocked} ru={false} act={() => {}} />);
  expect(show(free)).toContain('Free');
  expect(show(free)).toContain('Then free again after 25 sets');
  expect(show({ ...save.delta }, rpg, true)).toContain('After the Arena tour');
  expect(show(free, movedPoints(rpg, { ...rpg.ranks, power: 3 })!.next)).toContain('After your next set');
});
it('keeps goals, training and investments open while an Arena tour runs in Career World', () => {
  expect(save.delta.tour?.active).toBeTruthy();
  const t = (en: string) => en, noop = () => {}, home = (activeArena: boolean) => renderToStaticMarkup(<HomeLifeSection clubhouse activeArena={activeArena} state={save.delta} rpg={save.rpg!} inc={save.inc!} act={noop} routes={{ home: noop, match: noop, athlete: noop, gear: noop, career: noop }} t={t} ru={false} disabled={false} />);
  const open = home(false);
  for (const id of ['cw-drills', 'cw-spend', 'career-horizon-go-']) expect(open).toContain(id);
  expect(open).not.toContain('arena-home-goals-readonly');
  // A goal about tours leads to the tour that is already running.
  const view = careerView(save.delta, save.inc!)!, step = nextDeeds(save.delta, save.inc!).find(s => s.deed.family === 'tours');
  if (step) { let went = ''; followGoal(deedGoal(save.delta, step, view), { match: () => { went = 'match'; }, career: () => { went = 'career'; } }, false); expect(went).toBe('match'); }
});
it('draws the character that points make, also when the kit fills every court bar', () => {
  const at = (power: number, agility: number, control: number) => shapePoint({ power, agility, control });
  expect(at(0, 0, 0)).toEqual([100, 86]);
  expect(at(3, 3, 3)).toEqual([100, 86]);
  expect(at(9, 0, 0)).toEqual([100, 14]);
  expect(at(0, 9, 0)).toEqual([28, 122]);
  expect(at(0, 0, 9)).toEqual([172, 122]);
  expect(at(1, 0, 0)[1]).toBeGreaterThan(at(4, 0, 0)[1]);
  const now = { power: 1, agility: 4, control: 1, endurance: 0 }, html = renderToStaticMarkup(<BuildShape now={now} then={{ ...now, agility: 0, control: 5 }} />);
  expect(html).toContain('data-lead="control"');
  expect(html).toContain('mp-shape-way');
  expect(renderToStaticMarkup(<BuildShape now={now} />)).not.toContain('mp-shape-way');
});
