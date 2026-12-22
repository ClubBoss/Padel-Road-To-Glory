import { expect, it } from 'vitest';
import { ARCHIVE_MODELS } from './archive';
import { collectionPlan } from './collectionPlan';
import { createArchiveCareer } from '../v10g/sportFirst';
import { careerHorizon } from '../waveX2/careerHorizonPlan';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { freshRpg } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';

it('never advertises a 0% case: the last missing Epics lead with the commission and say "under 1%"', () => {
  const base = createArchiveCareer(1000, 'sport-stable');
  const missing = ARCHIVE_MODELS.filter(m => m.tier === 1 && m.grade === 'epic').slice(0, 2).map(m => m.id);
  const owned = ARCHIVE_MODELS.filter(m => m.grade !== 'legendary' && !missing.includes(m.id)).map(m => m.id);
  const state: DeltaState = { ...base, cleared: FRONTIERS.length, titles: FRONTIERS.length, wins: 50, matchSeq: 80,
    archive: { ...base.archive!, owned, incremental3V1: 1 } as never };
  const plan = collectionPlan(state).find(p => p.tier === 1)!;
  expect(plan.newChance).toBe(0);
  expect(plan.newChanceUnderOne).toBe(true);
  const goal = careerHorizon(state, freshRpg(), undefined).find(g => g.id === 'collection-series-1-epic');
  expect(goal?.brings?.[0]).toMatch(/under 1% a model you don't own/);
  expect(goal?.brings?.[0]).not.toMatch(/at least 0%/);
});
