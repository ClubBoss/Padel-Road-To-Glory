import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { developmentJourney, journeyPhase } from './developmentJourney';

const base = (): DeltaState => createArchiveCareer(1000, 'sport-stable');

describe('long-term development journey (display only)', () => {
  it('gives early, intermediate and advanced athletes different open objectives', () => {
    const early = developmentJourney(base());
    const mid = developmentJourney({ ...base(), cleared: 1, wins: 4 });
    const late = developmentJourney({ ...base(), cleared: FRONTIERS.length, titles: 1 });
    expect([early.phase, mid.phase, late.phase]).toEqual(['early', 'intermediate', 'advanced']);
    const ids = (j: typeof early) => j.objectives.map(o => o.id);
    expect(ids(early)).toContain('first-win');
    expect(ids(mid)).toContain('next-frontier');
    expect(ids(late)).toContain('graded-kit');
    expect(ids(early)).not.toEqual(ids(late));
    for (const j of [early, mid, late]) expect(j.objectives.length).toBeGreaterThan(0);
  });

  it('offers both deepening a strength and raising the gap once an axis leads', () => {
    const state = base();
    const led = { ...state, cleared: 1, athlete: { ...state.athlete, axes: { power: 8, agility: 2, control: 4 } } };
    const j = developmentJourney(led);
    expect(j.objectives.find(o => o.id === 'deepen-strongest')).toMatchObject({ have: 8, need: 10 });
    expect(j.objectives.find(o => o.id === 'lift-weakest')).toMatchObject({ have: 2, need: 3 });
  });

  it('drops finished goals, never mutates, and reads only persisted records', () => {
    const state = { ...base(), wins: 3 }, snapshot = JSON.stringify(state);
    expect(developmentJourney(state).objectives.map(o => o.id)).not.toContain('first-win');
    expect(journeyPhase(state)).toBe('early');
    expect(JSON.stringify(state)).toBe(snapshot);
  });
});
