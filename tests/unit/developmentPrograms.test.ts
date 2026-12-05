import { describe, expect, it } from 'vitest';
import { parseAndVerifyEnvelope, serializeEnvelope } from '../../src/adapters/storage/saveStorage';
import { createInitialAthleteState, processClockTick, startActivity } from '../../src/core/engine';
import { startDevelopment } from '../../src/core/progression/developmentPrograms';

const NOW = 1_765_000_000_000;
const eligible = () => {
  const state = createInitialAthleteState('cafe_runner', NOW, 'Alex');
  return { ...state, careerStarted: true, story: { ...state.story, completedTrainingSessions: 1 } };
};

describe('bounded coaching development', () => {
  it('round-trips a live program and applies bounded skill XP once after a long absence', () => {
    const initial = eligible();
    const started = startDevelopment(initial, 'placement', NOW);
    expect(startDevelopment(started, 'movement', NOW)).toBe(started);
    expect(startActivity(started, 'work_cafe_shift', NOW).error).toBeUndefined();
    const saved = parseAndVerifyEnvelope(serializeEnvelope(started, NOW)).state!;
    expect(saved.developmentRun).toEqual(started.developmentRun);
    expect(processClockTick(saved, NOW - 10_000)).toBe(saved);
    const returned = processClockTick(saved, NOW + 30 * 86_400_000, { recordOfflineSummaryIfSignificant: true });
    expect(returned.offlineSummary?.wasCapped).toBe(true);
    expect(returned.offlineSummary?.developmentCompleted).toEqual(returned.lastDevelopment);
    expect(returned.lastDevelopment?.xp).toBe(12);
    expect(returned.skills.court_technique.xp).toBe(initial.skills.court_technique.xp + 12);
    expect(returned.axes).toEqual(initial.axes);
    expect(returned.developmentRun).toBeUndefined();
    const reload = parseAndVerifyEnvelope(serializeEnvelope(returned, returned.lastTickAtMs)).state!;
    expect(processClockTick(reload, returned.lastTickAtMs + 1).skills).toEqual(returned.skills);
  });

  it('ignores cancelled work and rejects saves with an uncapped XP award', () => {
    const started = startDevelopment(eligible(), 'attack', NOW);
    const cancelled = { ...started, developmentRun: undefined };
    expect(processClockTick(cancelled, NOW + 3_600_000).skills).toBe(started.skills);
    const malformed = { ...started, developmentRun: { ...started.developmentRun!, xp: 999 } };
    expect(parseAndVerifyEnvelope(serializeEnvelope(malformed, NOW)).state).toBeNull();
  });
});
