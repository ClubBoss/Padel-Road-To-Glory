import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ARCHIVE_MODELS, validArchive, type ModelId } from './archive';
import { bestCollectionTier, collectionPlan, newItemChance, nextCollectionAccomplishment } from './collectionPlan';
import { CollectionFacts } from './ArchivePanels';
import { CollectionPanel } from '../waveX2/CollectionPanel';
import { careerHorizon } from '../waveX2/careerHorizonPlan';
import { careerMilestones } from '../waveX2/careerMilestones';
import type { DeltaState } from '../w19/deltaEngine';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { playCareer } from '../../../scripts/economy-pilot/playable';

const tierIds = (tier: number) => ARCHIVE_MODELS.filter(m => m.tier === tier).map(m => m.id as ModelId);

async function crowned(cases: 'top' | 'collector') {
  let last: { delta: DeltaState; rpg: unknown; inc: unknown } | undefined;
  await playCareer(BASE_SEED, 'active', 'rpg3', 1000, 'mixed', async (save, n) => {
    if (n === 1000) last = { delta: save.delta, rpg: (save as { rpg?: unknown }).rpg, inc: save.inc };
  }, [], .6, cases);
  return last!;
}

it('predicts the first-draw chance of a new model from the published odds and duplicate protection', async () => {
  const { delta } = await crowned('top');
  const p = delta.archive!;
  const all = ARCHIVE_MODELS.map(m => m.id as ModelId);
  expect(newItemChance({ ...p, owned: [], dry: {} }, 1)).toBe(100);
  expect(newItemChance({ ...p, owned: all, dry: {} }, 2)).toBe(0);
  const lowerOnlyMissing = all.filter(id => !tierIds(1).includes(id)).concat(tierIds(1).slice(0, 1));
  const before = newItemChance({ ...p, owned: lowerOnlyMissing, dry: { 1: 0 } }, 1);
  expect(newItemChance({ ...p, owned: lowerOnlyMissing, dry: { 1: 2 } }, 1)).toBe(100);
  expect(before).toBeLessThan(100);
  // Crowned with only top-tier cases: tiers 1–3 are the real dead zone, and a cheaper open tier is the better pick.
  const plan = collectionPlan(delta);
  expect(plan.map(x => x.tier)).toEqual([1, 2, 3, 4]);
  expect(plan.slice(0, 3).reduce((n, x) => n + x.owned, 0)).toBeLessThan(15);
  expect(bestCollectionTier(delta)!.tier).toBeLessThan(4);
  expect(nextCollectionAccomplishment(delta)?.kind).toBe('basic');
}, 120_000);

it('turns lawful lower-tier case choice into distinct post-Crown goals, shown only in 3.0', async () => {
  const top = await crowned('top');
  const goals = careerHorizon(top.delta, top.rpg as never, top.inc as never);
  const goal = goals.find(g => g.id.startsWith('collection-basic-'))!;
  expect(goal.title[0]).toMatch(/^Complete the tier [123] Basic collection \([0-5]\/6\)$/);
  expect(goal.brings![0]).toMatch(/Sport case, \d+ PP: at least \d+% a model you don't own · earned PP only/);
  expect(goals.some(g => g.id.startsWith('legacy-gear-'))).toBe(false);
  const shop = (s: DeltaState) => [1, 2, 3, 4].map(tier => s.archive!.incremental3V1 === 1 ? renderToStaticMarkup(<CollectionFacts state={s} tier={tier as 1} t={(en) => en}/>) : '').join('');
  expect(shop(top.delta)).toContain('Best for the collection');
  expect(shop(top.delta)).toMatch(/Collection \d+\/\d+ · at least \d+% chance of a model you don&#x27;t own/);
  const plain = { ...top.delta, archive: { ...top.delta.archive!, incremental3V1: undefined } } as DeltaState;
  expect(shop(plain)).not.toContain('archive-collection-facts');
  expect(careerHorizon(plain, top.rpg as never, top.inc as never).some(g => g.id.startsWith('collection-'))).toBe(false);

  const panel = (st: DeltaState, ru: boolean) => renderToStaticMarkup(<CollectionPanel living state={st} ru={ru} t={(en, r) => ru ? r : en}
    disabled={false} onEquip={() => undefined} openPastSeriesCase={async () => undefined} initialOpen initialView="set"/>);
  expect(panel(top.delta, false)).toMatch(/data-testid="wx-col-best-series"[^>]*>Best for the collection: .+ · at least \d+% a new model/);
  expect(panel(top.delta, true)).toContain('Лучше всего для коллекции');
  expect(panel(top.delta, false)).toMatch(/Collection \d+\/24 · /);
  expect(panel(plain, false)).not.toContain('wx-col-best-series');
  expect(panel(plain, false)).not.toContain('archive-collection-facts');
  // A lopsided post-Crown record reads as dominance in 3.0, not as "a real rivalry".
  const { rivalBond } = await import('../livingWorld7/seasonModel');
  const { recordedSets } = await import('../livingWorld7/worldModel');
  const lopsided = Object.keys(top.delta.world?.rivals ?? {}).find(name => { const r = recordedSets(top.delta, name); return r && r.played >= 10 && r.won >= 4 * Math.max(1, r.lost) && r.lost > 0; });
  expect(lopsided).toBeDefined();
  expect(rivalBond(top.delta, lopsided!, false)?.label).toBe('You dominate this pairing');
  expect(rivalBond(plain, lopsided!, false)?.label).toBe('A real rivalry');
  // Choosing the open lower tiers after the Crown completes every Basic collection and roughly doubles the collection.
  const collector = await crowned('collector');
  expect(validArchive(collector.delta)).toBe(true);
  expect(collector.delta.archive!.owned.length).toBeGreaterThan(top.delta.archive!.owned.length + 15);
  const ids = careerMilestones(collector.delta, collector.rpg as never, collector.inc as never).map(m => m.id);
  expect(ids).toEqual(expect.arrayContaining(['basic-1', 'basic-2', 'basic-3', 'basic-4']));
  expect(careerMilestones(plain, top.rpg as never, top.inc as never).some(m => m.id.startsWith('basic-'))).toBe(false);
}, 300_000);
