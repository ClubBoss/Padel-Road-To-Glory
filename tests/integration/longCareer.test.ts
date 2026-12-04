import { describe, expect, it } from 'vitest';
import { allocateAxisPoint, createInitialAthleteState, processClockTick, startActivity } from '../../src/core/engine';
import { canPlayLocalFixture, nextLocalFixture, playLocalFixture, isLeagueProgress } from '../../src/core/match/localLeague';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';
import type { AthleteState } from '../../src/core/types';
describe('Long career and save integrity', () => {
  it('plays ten seasons per specialization using legal activities and save roundtrips', () => {
    const routes = [
      { axis: 'power', drill: 'train_strength_circuit', plan: 'net_pressure', background: 'cafe_runner' },
      { axis: 'agility', drill: 'train_park_run', plan: 'patient_defense', background: 'club_intern' },
      { axis: 'control', drill: 'train_wall_drills', plan: 'balanced', background: 'weekend_recreational' },
    ] as const;
    const totals: Record<string, { wins: number; runs: number; champions: number }> = {};
    for (const route of routes) for (let seed = 0; seed < 5; seed++) {
      const startMs = 1000 + seed * 1000000;
      let now = startMs;
      let state: AthleteState = { ...createInitialAthleteState(route.background, now), careerStarted: true };
      const act = (id: string) => {
        const result = startActivity(state, id, now);
        expect(result.error, id).toBeUndefined();
        state = result.state;
        now = state.activeActivity!.endsAtMs;
        state = processClockTick(state, now);
        expect(state.activeActivity).toBeNull();
      };
      for (let ordinal = 0; ordinal < 30; ordinal++) {
        act('rest_bed_recovery'); act('eat_pantry_bowl'); act('rest_stretch_walk');
        if (ordinal % 3 === 0) { act('work_cafe_shift'); act('rest_bed_recovery'); act('eat_pantry_bowl'); act(route.drill); }
        while (state.unspentAxisPoints > 0) state = allocateAxisPoint(state, route.axis).state;
        const fixture = nextLocalFixture(state);
        expect(canPlayLocalFixture(state, fixture.id)).toBeUndefined();
        const played = playLocalFixture(state, fixture.id, now, ordinal, route.plan);
        expect(played.error).toBeUndefined();
        state = played.state;
        expect(state.league.totalPlayed).toBe(ordinal + 1);
        expect(state.economy.cashCents).toBeGreaterThanOrEqual(0);
        expect(isLeagueProgress(state.league)).toBe(true);
        const raw = serializeEnvelope(state, now);
        expect(raw.length).toBeLessThan(500000);
        state = parseAndVerifyEnvelope(raw).state!;
        expect(playLocalFixture(state, fixture.id, now, ordinal).state).toBe(state);
      }
      const aggregate = totals[route.axis] ?? { wins: 0, runs: 0, champions: 0 };
      aggregate.wins += state.league.totalWins; aggregate.runs++;
      aggregate.champions += Number(state.league.totalWins >= 7);
      totals[route.axis] = aggregate;
      console.log('CAREER PATH: ' + JSON.stringify({ axis: route.axis, seed, wins: state.league.totalWins, level: state.careerLevel, cashCents: state.economy.cashCents, axes: state.axes, minutes: (now - startMs) / 60000 }));
    }
    for (const stats of Object.values(totals)) {
      expect(stats.wins).toBeGreaterThan(0);
      expect(stats.wins).toBeLessThan(stats.runs * 30);
      expect(stats.champions).toBeGreaterThan(0);
    }
    console.log('CAREER AGGREGATE: ' + JSON.stringify(totals));
  });
  it('rejects forged score progression, envelope mismatch, and invalid readiness', () => {
    const s = { ...createInitialAthleteState('cafe_runner', 1000), careerStarted: true };
    const played = playLocalFixture(s, 'court_opening', 1000, 0).state;
    const forged = JSON.parse(JSON.stringify(played)) as AthleteState;
    Object.assign(forged.league.results[0]!.match.events[0]!.scoreAfter, { gamesPlayer: 99 });
    expect(parseAndVerifyEnvelope(serializeEnvelope(forged, 1000)).state).toBeNull();
    const raw = JSON.parse(serializeEnvelope(played, 1000));
    raw.schemaVersion = 1;
    expect(parseAndVerifyEnvelope(JSON.stringify(raw)).state).toBeNull();
    expect(parseAndVerifyEnvelope(serializeEnvelope({ ...s, readiness: { ...s.readiness, energy: 500 } }, 1000)).state).toBeNull();
  });
});
