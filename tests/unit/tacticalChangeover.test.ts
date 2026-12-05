import { serializeEnvelope, parseAndVerifyEnvelope } from '../../src/adapters/storage/saveStorage';
import { beginTacticalFixture, nextLocalFixture, playLocalFixture, previewLocalFixture } from '../../src/core/match/localLeague';
import { expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { simulatePracticeMatch } from '../../src/core/match/practiceMatch';
import { validRecordedMatch } from '../../src/core/match/recordedMatchValidation';

it('preserves the opening games and deterministically changes the remaining rally model', () => {
  const state = createInitialAthleteState('cafe_runner', 1_765_000_000_000, 'Alex');
  for (const seed of ['changeover-a', 'changeover-b', 'changeover-c']) {
    const automatic = simulatePracticeMatch(state, seed);
    const count = automatic.events.findIndex(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1;
    expect(count).toBeGreaterThan(0);
    const attack = simulatePracticeMatch(state, seed, undefined, 'balanced', 'net_pressure');
    const defence = simulatePracticeMatch(state, seed, undefined, 'balanced', 'patient_defense');
    expect(attack.events.slice(0, count)).toEqual(automatic.events.slice(0, count));
    expect(defence.events.slice(0, count)).toEqual(automatic.events.slice(0, count));
    expect(attack.events.slice(count)).not.toEqual(defence.events.slice(count));
    expect(attack).toEqual(simulatePracticeMatch(state, seed, undefined, 'balanced', 'net_pressure'));
    expect(validRecordedMatch(attack)).toBe(true);
    expect(validRecordedMatch(defence)).toBe(true);
    expect(state.league.totalPlayed).toBe(0);
  }
});


it('settles a current league changeover exactly once and rejects an outdated preview', () => {
  const now = 1_765_000_000_000;
  const state = { ...createInitialAthleteState('cafe_runner', now), careerStarted: true };
  const fixture = nextLocalFixture(state);
  const preview = previewLocalFixture(state, 'balanced');
  const change = { tactic: 'patient_defense', preview } as const;
  const result = playLocalFixture(state, fixture.id, now, fixture.ordinal, 'balanced', change);
  expect(result.receipt?.match.tacticalShift).toBe('patient_defense');
  expect(result.state.league.totalPlayed).toBe(1);
  expect(playLocalFixture(result.state, fixture.id, now, fixture.ordinal, 'balanced', change).state).toBe(result.state);
  const different = { ...state, athleteName: 'Changed athlete' };
  expect(playLocalFixture(different, fixture.id, now, fixture.ordinal, 'balanced', change).state).toBe(different);
});


it('keeps the same tactical opening through reload and later setup edits', () => {
  const now = 1_765_000_000_000;
  const initial = { ...createInitialAthleteState('cafe_runner', now), careerStarted: true };
  const started = beginTacticalFixture(initial, 'balanced');
  const draft = started.draft!;
  expect(started.state.league.totalPlayed).toBe(0);
  const loaded = parseAndVerifyEnvelope(serializeEnvelope(started.state, now)).state!;
  const stronger = { ...loaded, axes: { ...loaded.axes, power: loaded.axes.power + 1 } };
  expect(beginTacticalFixture(stronger, 'net_pressure').draft).toEqual(draft);
  const fixture = nextLocalFixture(stronger);
  const choice = { tactic: 'patient_defense', preview: draft.choices.balanced } as const;
  const settled = playLocalFixture(stronger, fixture.id, now, fixture.ordinal, 'balanced', choice);
  expect(settled.receipt?.match).toEqual(draft.choices.patient_defense);
  expect(settled.state.tacticalFixture).toBeUndefined();
  expect(playLocalFixture(settled.state, fixture.id, now, fixture.ordinal, 'balanced', choice).receipt).toBeUndefined();
});
