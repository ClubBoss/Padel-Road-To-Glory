import { expect, it } from 'vitest';
import { ARCHIVE_MODELS, archiveModel } from './archive';
import { focusChoiceGroups } from './DuplicateFocusPanel';
import { createArchiveCareer } from '../v10g/sportFirst';

it('groups Merge focus choices by slot, worn item first, then highest tier and rarity', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  const rackets = ARCHIVE_MODELS.filter(m => m.slot === 'racket' && m.grade !== 'legendary').map(m => m.id);
  const shoes = ARCHIVE_MODELS.filter(m => m.slot === 'shoes' && m.tier === 1).map(m => m.id);
  const worn = rackets.find(id => archiveModel(id).tier === 1)!;
  const state = { ...base, archive: { ...base.archive!, owned: [...rackets, ...shoes], equipped: { racket: worn } } };
  const groups = focusChoiceGroups(state, [...shoes, ...rackets].reverse());
  expect(groups.map(g => g.slot)).toEqual(['racket', 'shoes']);
  expect(groups[0]!.items[0]).toBe(worn);
  const rest = groups[0]!.items.slice(1).map(id => archiveModel(id).tier);
  expect(rest).toEqual([...rest].sort((a, b) => b - a));
  expect(groups.flatMap(g => g.items).sort()).toEqual([...rackets, ...shoes].sort());
});
