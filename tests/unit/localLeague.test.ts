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
    const played = playLocalFixture(state, 'court_opening', 2000, 'patient_defense');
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
    expect(playLocalFixture(loaded, 'court_opening', 3000).state).toBe(loaded);
    expect(processClockTick(loaded, 100000).league).toEqual(loaded.league);
  });
  it('supports all three fixtures and finishes even with losses, never reopens rewards', () => {
    let s = initial();
    for (const f of LOCAL_FIXTURES) {
      s = { ...s, readiness: { energy: 100, nutrition: 100, fatigue: 0, morale: 100 } };
      const played = playLocalFixture(s, f.id, 2000);
      expect(played.error).toBeUndefined();
      s = played.state;
    }
    expect(s.league.results).toHaveLength(3);
    expect(isLeagueProgress(s.league)).toBe(true);
    for (const f of LOCAL_FIXTURES) expect(playLocalFixture(s, f.id, 5000).state).toBe(s);
  });
  it('rejects out of order and exhausted attempts without state changes', () => {
    const s = initial();
    expect(playLocalFixture(s, 'club_final', 2000).state).toBe(s);
    const tired = { ...s, readiness: { ...s.readiness, energy: 0 } };
    expect(playLocalFixture(tired, 'court_opening', 2000).state).toBe(tired);
  });
  it('migrates V1 saves and rejects invalid V2 league data', () => {
    const s = initial();
    const { league, ...legacyState } = s;
    expect(league.results).toHaveLength(0);
    const raw = serializeEnvelope({ ...legacyState, schemaVersion: 1 } as typeof s, 1000);
    expect(parseAndVerifyEnvelope(raw).state?.league).toEqual(createLeagueProgress());
    const invalid = { ...s, league: { rating: 999, results: [] } };
    expect(parseAndVerifyEnvelope(serializeEnvelope(invalid, 1000)).state).toBeNull();
  });
});
