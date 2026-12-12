import type { PrimaryAxes } from '../../core/types';
import type { Build, Builds } from './simulation';
import type { SportingSetup } from './sportingSetup';

/** Disposable Wave III physical projection. Not a settlement scale or a career migration.
 * Absolute, actor-local, monotonic and bounded. The effective axes already include gear.
 * The fixed curve is a first candidate, not a career balance calibration.
 */
export const PHYSICAL_V1 = 'physical-v1' as const;
export const physicalAxisV1 = (earned: number): number => 1 + 9 * (1 - Math.exp(-Math.max(0, earned) / 12));

export function physicalBuildV1(axes: Readonly<PrimaryAxes>, sync?: number): Build {
  return {
    power: physicalAxisV1(axes.power),
    agility: physicalAxisV1(axes.agility),
    control: physicalAxisV1(axes.control),
    ...(sync === undefined ? {} : { sync }),
  };
}

export function physicalBuildsV1(setup: SportingSetup): Builds {
  const [hero, partner, rivalA, rivalB] = setup.athletes;
  return {
    alex: physicalBuildV1(hero.effective),
    mateo: physicalBuildV1(partner.effective, setup.chemistry),
    mia: physicalBuildV1(rivalA.effective),
    leo: physicalBuildV1(rivalB.effective),
  };
}

/** A single effective-axis upgrade for matched practice comparisons, never a save edit. */
export function upgradePhysicalFixture(setup: SportingSetup, axis: string | null): SportingSetup {
  if (axis !== 'power' && axis !== 'agility' && axis !== 'control') return setup;
  const [hero, partner, rivalA, rivalB] = setup.athletes;
  return { ...setup, athletes: [{ ...hero, effective: { ...hero.effective, [axis]: hero.effective[axis] + 1 } }, partner, rivalA, rivalB] };
}
