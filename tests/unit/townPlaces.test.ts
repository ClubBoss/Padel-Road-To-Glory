import { describe, expect, it } from 'vitest';
import { createInitialAthleteState } from '../../src/core/engine';
import { townPlaces } from '../../src/core/world/townPlaces';
import { setGuidanceSkipped } from '../../src/core/discovery/discovery';
describe('Functional town', () => {
  it('only exposes existing activities and respects discovery', () => {
    const state = createInitialAthleteState('cafe_runner', 1000);
    const places = townPlaces(state);
    expect(places).toHaveLength(6);
    expect(places.find(p => p.id === 'club')?.unlocked).toBe(false);
    expect(places.find(p => p.id === 'shop')?.unlocked).toBe(false);
    expect(places.every(p => p.activities.length > 0 && p.activities.every(a => Boolean(a.id)))).toBe(true);
    expect(townPlaces(setGuidanceSkipped(state, true)).every(p => p.unlocked)).toBe(true);
  });
});
