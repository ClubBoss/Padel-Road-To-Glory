import { beforeAll, describe, expect, it } from 'vitest';
import { newGame, playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { permanentRank, techniqueAccessV1, techniqueEquippedV1, techniqueLearnedV1 } from '../../lib/legacies/progression';
import { techniqueCatalogue, validTechniqueLoadoutV1 } from '../athleteMastery9/techniqueRegistryV1';
import type { IncSave } from '../incrementalV02/extension';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate } from '../liveSettlement/candidateSave';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';

let save: IncSave;
beforeAll(async () => {
  await playCareer(BASE_SEED, 'returning', 'rpg3', 47, 'mixed', s => { if (!s.delta.draft && !s.delta.tour?.active) save = s; }, [22, 26, 31, 36, 41, 47], .6, 'top', undefined, false, 2, true, false,
    { reputation: true, projects: true, world: true, unified: true });
}, 120_000);
const game = (a: MemoryAuthority) => newGame(a, 'rpg3', false, false, 2, true, true, true, true);

describe('second technique catalogue', () => {
  it('keeps v1 loadouts closed to the new techniques', () => {
    const active = [{ id: 'reset_lob', tier: 1 }];
    expect(validTechniqueLoadoutV1({ profile: 'ordinary-techniques-v1', active })).toBe(false);
    expect(validTechniqueLoadoutV1({ profile: 'ordinary-techniques-v2', active })).toBe(true);
    expect(techniqueCatalogue({})).toHaveLength(5);
  });
  it('learns, equips, saves, plays and replays a new technique', async () => {
    const free = { ...save, rpg: { ...save.rpg!, ranks: { ...save.rpg!.ranks, power: save.rpg!.ranks.power - 1 }, effort: { ...save.rpg!.effort, endurance: 90 }, activeAngle: false, activeNetRush: undefined, activeTechniqueIdsV1: undefined } };
    delete (free.rpg as { activeNetRush?: unknown }).activeNetRush; delete (free.rpg as { activeTechniqueIdsV1?: unknown }).activeTechniqueIdsV1;
    expect(permanentRank(free.rpg, 'endurance')).toBeGreaterThanOrEqual(2);
    expect(techniqueAccessV1(free.rpg, 'reset_lob')).toBe(false); // not before the athlete opens the second catalogue
    const authority = new MemoryAuthority();
    await authority.adopt(CANDIDATE_SLOT, encodeCandidate(free));
    const career = game(authority);
    let snapshot = await career.open(BASE_SEED);
    // Techniques open after one ordinary set on court.
    const first = await career.writeSnapshot(snapshot, { type: 'prepare', args: [false, 'balanced', undefined, false, undefined] });
    if (first.status !== 'applied') throw new Error('prepare ' + first.status);
    const opening = new LiveMatchRecorder(preparedLiveSetup(first.snapshot.save.delta, first.snapshot.save.rpg)!, CONVERGENCE_SCALE);
    while (!opening.finished) { const p = opening.newPoint(); while (!p.result && opening.withinBudget(p)) p.step(null); opening.complete(p); }
    const paused = await career.writeSnapshot(first.snapshot, { type: 'checkpoint', checkpoint: opening.checkpoint(), finished: opening.build() });
    if (paused.status !== 'applied') throw new Error('checkpoint ' + paused.status);
    expect((await career.settle(opening.build(), paused.snapshot.save.reservation!)).status).toBe('applied');
    snapshot = await game(authority).open(BASE_SEED);
    for (const type of ['learn-technique-v1', 'toggle-technique-v1'] as const) {
      const next = await career.writeSnapshot(snapshot, { type, id: 'reset_lob' });
      if (next.status !== 'applied') throw new Error(type + ' ' + next.status);
      snapshot = next.snapshot;
    }
    const kept = (await game(authority).open(BASE_SEED)).save;
    expect(kept.rpg).toMatchObject({ techniqueCatalogueV2: 1 });
    expect([techniqueLearnedV1(kept.rpg!, 'reset_lob'), techniqueEquippedV1(kept.rpg!, 'reset_lob')]).toEqual([true, true]);
    // The mark belongs to Career World: the same athlete elsewhere is refused, not repaired.
    const { unifiedCareerWorldV1: _world, ...elsewhere } = kept as IncSave & { unifiedCareerWorldV1?: 1 };
    expect(() => { const back = decodeCandidate(encodeCandidate(elsewhere as IncSave)); if (!back) throw new Error('refused'); }).toThrow();

    const ready = await career.writeSnapshot(snapshot, { type: 'prepare', args: [false, 'patient_defense', undefined, false, undefined] });
    if (ready.status !== 'applied') throw new Error(ready.status);
    const setup = preparedLiveSetup(ready.snapshot.save.delta, ready.snapshot.save.rpg)!;
    expect(setup.techniqueLoadoutV1).toMatchObject({ profile: 'ordinary-techniques-v2', active: [{ id: 'reset_lob' }] });
    const r = new LiveMatchRecorder(setup, CONVERGENCE_SCALE); let used = 0;
    while (!r.finished) {
      const p = r.newPoint(); while (!p.result && r.withinBudget(p)) p.step(null);
      used += p.events.filter(e => e.kind === 'stroke' && e.actor === 'alex' && e.technique === 'reset_lob' && e.action === 'lob').length;
      r.complete(p);
    }
    expect(used).toBeGreaterThan(0);
    expect(verifyLiveRecord(r.build())).toMatchObject({ ok: true });
  });
});
