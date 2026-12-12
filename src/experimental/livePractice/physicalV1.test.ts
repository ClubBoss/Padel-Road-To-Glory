import { describe, expect, it } from 'vitest';
import { stageSetup, STAGE_IDS } from './careerSetup';
import { physicalAxisV1, physicalBuildsV1 } from './physicalV1';
import { setupBuilds, type SportingSetup } from './sportingSetup';

describe('Wave III disposable physical projection', () => {
  it('keeps actual stage fixtures ordered and ordinary increments expressive', () => {
    const builds = STAGE_IDS.map(stage => physicalBuildsV1(stageSetup(stage).setup).alex!);
    for (const axis of ['power', 'agility', 'control'] as const) {
      expect(builds[0]![axis]).toBeLessThan(builds[1]![axis]);
      expect(builds[1]![axis]).toBeLessThan(builds[2]![axis]);
      for (const stage of STAGE_IDS) {
        const v = stageSetup(stage).setup.athletes[0].effective[axis];
        expect(physicalAxisV1(v + 1)).toBeGreaterThan(physicalAxisV1(v));
      }
    }
    expect(physicalAxisV1(0)).toBe(1);
    expect(physicalAxisV1(100)).toBeLessThan(10);
  });

  it('does not transfer a hero upgrade to partner or rivals, unlike the control', () => {
    for (const stage of STAGE_IDS) {
      const s = stageSetup(stage).setup;
      for (const axis of ['power', 'agility', 'control'] as const) {
        const hero = s.athletes[0];
        const upgraded: SportingSetup = { ...s, athletes: [{ ...hero, effective: { ...hero.effective, [axis]: hero.effective[axis] + 1 } }, ...s.athletes.slice(1)] as unknown as SportingSetup['athletes'] };
        const before = physicalBuildsV1(s), after = physicalBuildsV1(upgraded);
        expect(after.alex![axis]).toBeGreaterThan(before.alex![axis]);
        for (const other of ['mateo', 'mia', 'leo'] as const) expect(after[other]).toEqual(before[other]);
        expect(after.mateo!.sync).toBe(s.chemistry);
        expect(setupBuilds(upgraded).mateo![axis]).not.toBe(setupBuilds(s).mateo![axis]);
      }
    }
  });
});
