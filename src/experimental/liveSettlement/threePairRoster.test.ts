import { expect, it } from 'vitest';
import { CandidateCareer } from './candidateCareer';
import { CANDIDATE_SLOT, decodeCandidate, encodeCandidate, type CandidateSave } from './candidateSave';
import { MemoryAuthority } from './authority';
import { incExtension } from '../incrementalV02/extension';
import { preparedLiveSetup } from './deltaAdapter';
import { LiveMatchRecorder, verifyLiveRecord } from './record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { canPlayChampion, deltaFrontier, type DeltaState } from '../w19/deltaEngine';
import type { ModelId } from '../bplus/archive';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { claimedMasteryCopies, claimManualMerge, manualMergeProgress } from '../bplus/manualMerge';
import { nextMatch } from '../waveX2/waveX2Model';
import { quickMatchPairs, quickMatchSetup } from '../waveX2/quickMatch';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ordinaryRoster, THREE_PAIR_CARDS } from './threePairRoster';

const NOW = Date.UTC(2026, 11, 30, 10);
const opts = { integratedRpgV1: true, integratedDepthPilot: true, staminaCareer: true, crownMastery: true, equipmentMastery: true,
  outfitStyles: true, outfitPacing: true, techniqueMastery: true, athleteDevelopment: 3, clubRevisit: true, economyPilot: true, incremental3: true,
  a633Career: 2, premiumJourney: 3, controlJourney: true, visionLongTerm: 7, rankedRosterPolicy: 2, partnerGrowthV1: 1, upgradeTarget: 2, regionalRotationV1: 1,
  unifiedPremiumTestV1: 1, racketRolesV1: 1, rarityOverlapV1: 1, worldDrawV1: 1, manualServiceCareer: 6, club4ChangeoverV1: 1, unifiedCareerWorldV1: 1, clubSeasonV1: 1 } as const;
const make = (db: MemoryAuthority) => new CandidateCareer(db, true, true, incExtension('phase2-200', 2, 'rpg3', true, true, true), true, false, opts);

it('adds a pair to every club of a new career and leaves the shared list of clubs alone', async () => {
  const fresh = (await make(new MemoryAuthority()).open(NOW)).save;
  expect(FRONTIERS.map(f => f.ordinaryRivals.length)).toEqual([2, 2, 2, 2]);
  FRONTIERS.forEach((_, club) => expect(ordinaryRoster(club, true).map(r => r.name)).toEqual([...ordinaryRoster(club).map(r => r.name), THREE_PAIR_CARDS[club]!.name]));
  expect(deltaFrontier(fresh.delta).ordinaryRivals.map(r => r.name)).toEqual(['Mia & Leo', 'Nora & Sam', 'Gala & Ivo']);
  expect(deltaFrontier({ ...fresh.delta, clubRatingV1: { points: 0, open: false } }).ordinaryRivals).toHaveLength(2);
  expect(quickMatchPairs(fresh.delta).map(p => p.rival)).toContain('Gala & Ivo');
  expect(quickMatchSetup(fresh.delta, fresh.rpg!, { club: 0, rival: 'Gala & Ivo' }, 'balanced', undefined, 'test')?.setup).toMatchObject({ thirdPairV1: 1, rivalName: 'Gala & Ivo' });
});

it('plays the third pair through the ordinary recorder and settles it once', async () => {
  const db = new MemoryAuthority(), game = make(db);
  await game.open(NOW);
  for (let i = 0; i < 3; i++) {
    const before = await game.open(), champion = canPlayChampion(before.save.delta), rival = champion ? nextMatch(before.save.delta).rivalName : 'Gala & Ivo';
    expect(await game.write(before, { type: 'prepare', args: [champion, 'balanced', undefined, false, champion ? undefined : rival] })).toBe('applied');
    const prep = await game.open(), setup = preparedLiveSetup(prep.save.delta, prep.save.rpg)!, third = rival === 'Gala & Ivo';
    expect([setup.rivalName, setup.thirdPairV1]).toEqual([rival, third ? 1 : undefined]);
    const rec = new LiveMatchRecorder(setup, CONVERGENCE_SCALE);
    while (!rec.finished) { const p = rec.newPoint(); while (!p.result && rec.withinBudget(p)) p.step(null); rec.complete(p); }
    const record = rec.build();
    expect(verifyLiveRecord(record).ok).toBe(true);
    expect(await game.write(prep, { type: 'checkpoint', checkpoint: rec.checkpoint(), finished: record })).toBe('applied');
    expect(await game.settle(record, prep.save.reservation!, NOW + i)).toMatchObject({ status: 'applied' });
    if (!third) continue;
    expect((await make(db).open()).save.delta.world?.rivals['Gala & Ivo']?.played).toBe(1);
    expect(await game.settle(record, prep.save.reservation!, NOW + i)).toMatchObject({ status: 'duplicate' });
    return;
  }
  throw new Error('The third pair never came');
}, 60_000);

it('takes one level at a time by hand, for copies alone, and never while a set is open', async () => {
  let at: { row: string; id: ModelId; level: number } | undefined;
  await playCareer(BASE_SEED, 'returning', 'rpg3', 60, 'mixed', save => {
    const p = save.delta.archive!, id = p.owned.find(m => manualMergeProgress(p, m).ready);
    if (id && !at && !save.delta.draft && !save.delta.tour?.active) at = { row: encodeCandidate(save), id, level: manualMergeProgress(p, id).level };
  }, Array.from({ length: 60 }, (_, i) => i + 1), .9, 'collector', undefined, false, 2, true, false, { reputation: true, projects: true, clips: true, world: true, unified: true, life: true, season: 12, hoard: true });
  expect(at).toBeDefined();
  const db = new MemoryAuthority(); await db.adopt(CANDIDATE_SLOT, at!.row);
  const game = make(db), before = await game.open(NOW), p = before.save.delta.archive!, press = { type: 'manual-merge-upgrade' as const, id: at!.id, level: at!.level, revision: p.revision };
  expect(claimedMasteryCopies(p).size).toBe(0);
  expect(await game.write(before, { ...press, level: press.level + 1 })).toBe('rejected');
  expect(await game.write(before, { ...press, revision: press.revision - 1 })).toBe('rejected');
  expect(await game.write(before, { type: 'develop', change: (s: DeltaState) => claimManualMerge(s, press.id, press.level, press.revision) })).toBe('rejected');
  expect(await game.write(before, press)).toBe('applied');
  const after = await make(db).open(), next = after.save.delta.archive!;
  expect(manualMergeProgress(next, press.id).level).toBe(press.level + 1);
  expect([next.cases, next.ppHalf, next.owned, after.save.delta.athlete.economy]).toEqual([p.cases, p.ppHalf, p.owned, before.save.delta.athlete.economy]);
  expect(await game.write(before, press)).not.toBe('applied');
  // A level can only rest on copies the career really has.
  const forged = { ...after.save, delta: { ...after.save.delta, archive: { ...next, cases: next.cases.slice(0, 1) } } };
  expect(game.readForeign(encodeCandidate(forged))).toBeNull();
  expect(await game.write(after, { type: 'prepare', args: [canPlayChampion(after.save.delta), 'balanced'] })).toBe('applied');
  const open = await game.open();
  expect(claimManualMerge(open.save.delta, press.id, press.level + 1, open.save.delta.archive!.revision)).toBe(open.save.delta);
}, 60_000);

it('opens a career that began with the club rating alone, and never gives it the new rules', async () => {
  const fresh = await make(new MemoryAuthority()).open(NOW), { manualMergeV1: _, ...archive } = fresh.save.delta.archive!;
  const earlier = { ...fresh.save, delta: { ...fresh.save.delta, clubRatingV1: { points: 0, open: false }, archive } } as CandidateSave;
  const read = (s: CandidateSave) => make(new MemoryAuthority()).readForeign(encodeCandidate(s));
  expect(read(fresh.save)).not.toBeNull();
  expect(read(earlier)?.delta.archive?.manualMergeV1).toBeUndefined();
  expect(deltaFrontier(read(earlier)!.delta).ordinaryRivals).toHaveLength(2);
  // One of the two marks without the other belongs to no career.
  expect(read({ ...fresh.save, delta: { ...fresh.save.delta, archive } } as CandidateSave)).toBeNull();
  expect(read({ ...fresh.save, delta: { ...fresh.save.delta, clubRatingV1: { points: 0, open: false } } })).toBeNull();
  expect(decodeCandidate(encodeCandidate(fresh.save))).toBeNull();
});
