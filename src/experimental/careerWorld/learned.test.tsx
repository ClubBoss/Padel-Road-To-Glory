import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it, vi } from 'vitest';
import { freshRpg, learnTechniqueV1, type RpgState } from '../../lib/legacies/progression';
import { OrdinaryTechniqueTree } from '../talentV03/OrdinaryTechniqueTree';
import { aimAgain } from './courtWords';

vi.mock('./flag', async original => ({ ...await original<typeof import('./flag')>(), careerWorldPage: () => true }));
const ready: RpgState = { ...freshRpg(), techniqueProfileV1: 'ordinary-techniques-v1', xp: 160, sets: 1, earnedSets: ['ordinary-one'], techniqueOrdinaryMatch: 'ordinary-one', ranks: { power: 2, agility: 1, control: 1, endurance: 0 } };

it('says that a technique is learned even when no point is free to equip it', () => {
  const broke = { ...learnTechniqueV1(ready, 'flat_drive'), xp: 25 };
  const html = renderToStaticMarkup(<OrdinaryTechniqueTree rpg={broke} ru={false} locked={false} act={() => {}} />);
  expect(html).toContain('Learned · needs a point');
  expect(renderToStaticMarkup(<OrdinaryTechniqueTree rpg={{ ...ready, xp: 25 }} ru={false} locked={false} act={() => {}} />)).not.toContain('Learned · needs a point');
});
it('names the thumb that aims', () => { expect([aimAgain(false), aimAgain(true)]).toEqual(['Hold right to aim again', 'Hold left to aim again']); });
