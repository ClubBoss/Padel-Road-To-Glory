import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { archiveBonus } from '../bplus/archive';
import { GrowthComparison, growthComparison } from './GrowthComparison';
import { pointAllocationPreview, PointAllocationReview } from './PointAllocationReview';

const en = (text: string) => text;
const ru = (_: string, text: string) => text;
const state = createArchiveCareer(1000, 'sport-stable');

it('compares invested development separately from a capped base and the worn gear', () => {
  const rpg = creditSet(freshRpg(), { id: 'point-review', won: true });
  const axes = { ...state.athlete.axes, control: 30 };
  const equipped = { overgrip: '1:overgrip:rare' as const };
  const delta = { ...state, athlete: { ...state.athlete, axes }, archive: { ...state.archive!, equipped },
    preparedAxis: 'control' as const };
  const raw = JSON.stringify(delta);
  const choice = pointAllocationPreview(rpg, delta, 'control')!;
  const out = renderToStaticMarkup(<PointAllocationReview choice={choice} t={en} onInvest={() => {}} onKeep={() => {}} />);
  expect(out).toContain('Control: development rank 0 → 1');
  expect(out).toContain('Base 30');
  expect(out).toContain('Worn kit bonus +0.845 unchanged');
  expect(out).toContain('Base + development + kit, before separate racket tuning and one-set effects');
  expect(out).not.toContain('permanent rank 30 → 31');
  const endurance = renderToStaticMarkup(<PointAllocationReview choice={pointAllocationPreview(rpg, delta, 'endurance')!}
    t={en} onInvest={() => {}} onKeep={() => {}} />);
  expect(endurance).toContain('Endurance: development rank 0 → 1');
  expect(endurance).not.toContain('Base + development + kit');
  expect(JSON.stringify(delta)).toEqual(raw);
});

it('uses the same arithmetic for an owned kit comparison without raising a permanent rank or counting temporary effects', () => {
  const worn = archiveBonus({ overgrip: '1:overgrip:rare' });
  const candidate = archiveBonus({ overgrip: '1:overgrip:common' });
  const comparison = growthComparison({ axis: 'control', base: 30, beforeRank: 2, beforeKit: worn.control, afterKit: candidate.control });
  const out = renderToStaticMarkup(<GrowthComparison comparison={comparison} t={ru} />);
  expect(comparison.current).toBe(30 + 2 + worn.control);
  expect(comparison.after).toBe(30 + 2 + candidate.control);
  expect(out).toContain('База 30');
  expect(out).toContain('Ранг развития +2 без изменений');
  expect(out).toContain('Бонус экипировки +0.845 → +0.65');
  expect(out).toContain('до отдельной настройки ракетки и эффектов на один сет');
  expect(out).not.toContain('+0.8 ');
});
