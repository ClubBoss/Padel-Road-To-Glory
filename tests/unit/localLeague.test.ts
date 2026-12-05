import { describe, expect, it } from 'vitest';
import { createInitialAthleteState, processClockTick } from '../../src/core/engine';
import { createLeagueProgress, isLeagueProgress, LOCAL_FIXTURES, playLocalFixture } from '../../src/core/match/localLeague';
import { parseAndVerifyEnvelope, serializeEnvelope, InMemoryStorageAdapter } from '../../src/adapters/storage/saveStorage';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
const initial = () => ({ ...createInitialAthleteState('cafe_runner', 1000), careerStarted: true });
describe('Local league settlement', () => {
  it('settles once per fixture, persists immutable replay and protects practice from rewards', async () => {
    const state = initial();
    const before = JSON.stringify(state);
    simulatePracticeMatch(state, 'free');
    expect(JSON.stringify(state)).toBe(before);
    const played = playLocalFixture(state, 'court_opening', 2000, 0, 'patient_defense');
    expect(played.receipt).toBeDefined();
    expect(played.receipt?.match.plan).toBe('patient_defense');
    expect(played.state.league.results).toHaveLength(1);
    expect(played.state.economy.cashCents).toBe(state.economy.cashCents + played.receipt!.cashCents);
    expect(played.state.readiness.energy).toBe(state.readiness.energy - 18);
    expect(played.state.league.rating).toBe(100 + played.receipt!.ratingDelta);
    const storage = new InMemoryStorageAdapter();
    await storage.save(played.state, 2000);
    const loaded = (await storage.load()).state!;
    expect(loaded.league.results[0]).toEqual(played.receipt);
    expect(playLocalFixture(loaded, 'court_opening', 3000, 0).state).toBe(loaded);
    expect(processClockTick(loaded, 100000).league).toEqual(loaded.league);
  });
  it('supports all three fixtures and finishes even with losses, never reopens rewards', () => {
    let s = initial();
    for (const f of LOCAL_FIXTURES) {
      s = { ...s, readiness: { energy: 100, nutrition: 100, fatigue: 0, morale: 100 } };
      const played = playLocalFixture(s, f.id, 2000, s.league.totalPlayed);
      expect(played.error).toBeUndefined();
      s = played.state;
    }
    expect(s.league.results).toHaveLength(3);
    expect(isLeagueProgress(s.league)).toBe(true);
    for (const f of LOCAL_FIXTURES) expect(playLocalFixture(s, f.id, 5000, 0).state).toBe(s);
  });
  it('rejects out of order and exhausted attempts without state changes', () => {
    const s = initial();
    expect(playLocalFixture(s, 'club_final', 2000, 0).state).toBe(s);
    const tired = { ...s, readiness: { ...s.readiness, energy: 0 } };
    expect(playLocalFixture(tired, 'court_opening', 2000, 0).state).toBe(tired);
  });
  it('migrates V1 saves and rejects invalid V3 league data', () => {
    const s = initial();
    const { league, ...legacyState } = s;
    expect(league.results).toHaveLength(0);
    const raw = serializeEnvelope({ ...legacyState, schemaVersion: 1 } as typeof s, 1000);
    expect(parseAndVerifyEnvelope(raw).state?.league).toEqual(createLeagueProgress());
    const invalid = { ...s, league: { ...s.league, rating: 999 } };
    expect(parseAndVerifyEnvelope(serializeEnvelope(invalid, 1000)).state).toBeNull();
  });
});

it('runs successive seasons, bounds replays, and preserves ordinal settlement across reload', () => {
  let s = initial();
  for (let ordinal = 0; ordinal < 12; ordinal++) {
    const fixture = LOCAL_FIXTURES[ordinal % 3]!;
    s = { ...s, readiness: { energy: 100, nutrition: 100, morale: 100, fatigue: 0 } };
    if (ordinal > 0 && ordinal % 3 === 0) {
      expect(playLocalFixture(s, fixture.id, 2000 + ordinal, ordinal).state).toBe(s);
      s = { ...s, story: { ...s.story, completedTrainingSessions: s.story.completedTrainingSessions + 1 } };
    }
    const res = playLocalFixture(s, fixture.id, 2000 + ordinal, ordinal);
    expect(res.error).toBeUndefined();
    s = res.state;
    expect(isLeagueProgress(s.league)).toBe(true);
    s = parseAndVerifyEnvelope(serializeEnvelope(s, 2000 + ordinal)).state!;
    expect(s.league.totalPlayed).toBe(ordinal + 1);
  }
  expect(s.league.results.map(r => r.ordinal)).toEqual([6, 7, 8, 9, 10, 11]);
  expect(playLocalFixture(s, 'court_opening', 9000, 0).state).toBe(s);
});
it('migrates a V2 receipt exactly, keeping rewards and existing replay', () => {
  const s = playLocalFixture(initial(), 'court_opening', 2000, 0).state;
  const { ordinal, ...receipt } = s.league.results[0]!;
  expect(ordinal).toBe(0);
  const old = { ...s, story:{...s.story,pairHistory:undefined}, schemaVersion: 2, league: { rating: s.league.rating, results: [receipt] } };
  const migrated = parseAndVerifyEnvelope(serializeEnvelope(old as unknown as typeof s, 2000)).state!;
  expect(migrated.league.results[0]).toEqual(s.league.results[0]);
  expect(migrated.economy).toEqual(s.economy);
  expect(migrated.schemaVersion).toBe(3);
});

it('keeps legacy receipts under their original payout schedule and rejects an unknown schedule', () => {
  const played = playLocalFixture(initial(), 'court_opening', 2000, 0);
  const receipt = played.receipt!;
  expect(receipt.payoutVersion).toBe(2);
  const won = receipt.match.winner === 'player_pair';
  const legacyV1Receipt = { ...receipt, payoutVersion: undefined, cashCents: won ? 1800 : 0, xp: won ? 36 : 20 };
  const leagueWith = (r: typeof receipt) => ({
    ...played.state.league, results: [r],
  });
  expect(isLeagueProgress(leagueWith(legacyV1Receipt))).toBe(true);
  expect(isLeagueProgress(leagueWith({ ...receipt, payoutVersion: 999 }))).toBe(false);
  const legacy = { ...played.state, league: leagueWith(legacyV1Receipt) };
  expect(parseAndVerifyEnvelope(serializeEnvelope(legacy, 2000)).state?.economy).toEqual(legacy.economy);
});
