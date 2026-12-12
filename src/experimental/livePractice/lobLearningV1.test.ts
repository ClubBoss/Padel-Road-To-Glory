import { describe, expect, it } from 'vitest';
import { canDiscoverLob, discoverLob, readLobLearning, learnedAim, LOB_LEARNING_KEY } from './lobLearningV1';
import { stageSetup } from './careerSetup';
import { upgradePhysicalFixture } from './physicalV1';

describe('disposable early Lob discovery', () => {
  it('learns free from permanent axes, not effective equipment', () => {
    const save = new Map<string, string>();
    const storage = { getItem: (key: string) => save.get(key) ?? null, setItem: (key: string, value: string) => { save.set(key, value); } };
    const setup = stageSetup('early').setup;
    const weak = { power: 4, agility: 4, control: 4 };
    expect(canDiscoverLob(weak)).toBe(false);
    expect(discoverLob(storage, weak)).toBe(false);
    expect(readLobLearning(storage)).toBe(false);
    expect(upgradePhysicalFixture(setup, 'control').athletes[0].permanent).toEqual(setup.athletes[0].permanent);
    expect(discoverLob(storage, setup.athletes[0].permanent)).toBe(true);
    expect(readLobLearning(storage)).toBe(true);
    expect([...save.keys()]).toEqual([LOB_LEARNING_KEY]);
  });

  it('guided always permits intent; unlock gates only directed loft before discovery', () => {
    const down = { x: 0.5, y: 0.8 }, up = { x: 0.5, y: -0.8 };
    expect(learnedAim(down, 'guided', false)).toEqual(down);
    expect(learnedAim(down, 'unlock', false)).toEqual({ x: 0.5, y: 0 });
    expect(learnedAim(down, 'unlock', true)).toEqual(down);
    expect(learnedAim(up, 'unlock', false)).toEqual(up);
    expect(learnedAim(null, 'unlock', false)).toBeNull();
  });
});
