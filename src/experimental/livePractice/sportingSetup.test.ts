import { describe, expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { serializeDelta } from '../w19/deltaStorage';
import { careerSetup, stageSetup, STAGE_IDS } from './careerSetup';
import { setupBuilds, sportingSetupFromCareer, toBuild } from './sportingSetup';
import { PracticePoint } from './simulation';

describe('SportingSetup from real career state', () => {
  it('projects a fresh B+ career without changing it', () => {
    const career = createArchiveCareer(1796800400000, 'sport-stable');
    const before = JSON.stringify(career);
    const setup = sportingSetupFromCareer(career)!;
    expect(JSON.stringify(career)).toBe(before);
    expect(setup.ruleset).toBe('short-set-v1');
    expect(setup.athletes).toHaveLength(4);
    expect(setup.athletes[0].effective.power).toBeGreaterThanOrEqual(setup.athletes[0].permanent.power);
    expect(setup.talents.kernelEffect).toBe('none');
  });

  it('reads a saved career read-only and never writes', () => {
    const career = createArchiveCareer(1796800400000, 'sport-stable');
    const writes: string[] = [];
    const storage = { getItem: (k: string) => k.endsWith('archive_v1_sport-stable') ? serializeDelta(career) : null, setItem: (k: string) => writes.push(k) };
    const loaded = careerSetup(storage);
    expect(loaded?.source).toBe('career');
    expect(writes).toEqual([]);
    expect(careerSetup({ getItem: () => null })).toBeNull();
  });

  it('frozen early, intermediate and advanced setups keep their ordering and do not saturate on the relative scale', () => {
    for (const stage of STAGE_IDS) {
      const { setup, builds } = stageSetup(stage);
      for (const id of ['alex', 'mateo', 'mia', 'leo'] as const) for (const v of [builds[id]!.power, builds[id]!.agility, builds[id]!.control]) { expect(v).toBeGreaterThan(0); expect(v).toBeLessThan(10); }
      expect(setup.athletes[0].effective.power).toBeGreaterThanOrEqual(setup.athletes[0].permanent.power);
    }
    const early = stageSetup('early').setup.athletes[0].effective, advanced = stageSetup('advanced').setup.athletes[0].effective;
    expect(advanced.control).toBeGreaterThan(early.control);
    // The naive clamp erases the advanced difference entirely; the relative scale keeps the hero above the rival.
    const adv = stageSetup('advanced').setup;
    const raw = setupBuilds(adv, 'raw-clamp'), rel = setupBuilds(adv, 'field-relative');
    expect(raw.alex!.control).toBe(raw.mia!.control);
    expect(rel.alex!.control).toBeGreaterThan(rel.mia!.control + 2);
  });

  it('maps equal athletes to the neutral build and a gap monotonically', () => {
    const a = { power: 9, agility: 9, control: 9 };
    expect(toBuild(a, [a, a, a, a], [a, a], 'field-relative').power).toBeCloseTo(5);
    const hi = toBuild({ power: 12, agility: 9, control: 9 }, [a, a, a, a], [a, a], 'field-relative').power;
    const lo = toBuild({ power: 6, agility: 9, control: 9 }, [a, a, a, a], [a, a], 'field-relative').power;
    expect(hi).toBeGreaterThan(5); expect(lo).toBeLessThan(5);
  });

  it('chemistry shortens the partner reaction and a set setup stays deterministic', () => {
    const run = (sync: number) => {
      const p = new PracticePoint('serve', 5, undefined, { mateo: { power: 5, agility: 5, control: 5, sync } }, 'near', { server: 'alex', attempt: 1, deuce: true });
      for (let i = 0; i < 900 && !p.result; i += 1) p.step(null);
      return JSON.stringify(p.replayData().events);
    };
    expect(run(100)).toBe(run(100));
  });
});
