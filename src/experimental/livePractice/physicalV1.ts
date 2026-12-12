import type { PrimaryAxes } from '../../core/types';
import type { Build, Builds } from './simulation';
import type { SportingSetup } from './sportingSetup';

/** Disposable Wave III physical projection. Not a settlement scale or a career migration.
 * Absolute, actor-local, monotonic and bounded. The effective axes already include gear.
 * The fixed curve is a first candidate, not a career balance calibration.
 */
export const PHYSICAL_V1 = 'physical-v1' as const;
export const physicalAxisV1 = (earned: number): number => 1 + 9 * (1 - Math.exp(-Math.max(0, earned) / 12));

/** Wave V.A physical-progression-v2: bounded, monotonic, actor-local linear map. 1 at zero earned, 10 at PHYSICAL_V2_FULL earned, flat beyond.
 * Diagnosis (docs/wave5-progression-calibration.md): v1 spends over half of the 1-10 range below 12 earned, so late upgrades gain 4x less than early ones.
 * No kernel coefficient changed; the same map applies to all four athletes. */
export const PHYSICAL_V2_FULL = 36;
export const physicalAxisV2 = (earned: number): number => 1 + 9 * Math.min(1, Math.max(0, earned) / PHYSICAL_V2_FULL);
type AxisMap = (earned: number) => number;

export function physicalBuildV1(axes: Readonly<PrimaryAxes>, sync?: number, map: AxisMap = physicalAxisV1): Build {
  return {
    power: map(axes.power),
    agility: map(axes.agility),
    control: map(axes.control),
    ...(sync === undefined ? {} : { sync }),
  };
}

export function physicalBuildsV1(setup: SportingSetup, map: AxisMap = physicalAxisV1): Builds {
  const [hero, partner, rivalA, rivalB] = setup.athletes;
  return {
    alex: physicalBuildV1(hero.effective, undefined, map),
    mateo: physicalBuildV1(partner.effective, setup.chemistry, map),
    mia: physicalBuildV1(rivalA.effective, undefined, map),
    leo: physicalBuildV1(rivalB.effective, undefined, map),
  };
}

/** physical-progression-v2 builds: identical execution, only the earned-to-build map differs. */
export const physicalBuildsV2 = (setup: SportingSetup): Builds => physicalBuildsV1(setup, physicalAxisV2);

/** A single effective-axis upgrade for matched practice comparisons, never a save edit. */
export function upgradePhysicalFixture(setup: SportingSetup, axis: string | null): SportingSetup {
  if (axis !== 'power' && axis !== 'agility' && axis !== 'control') return setup;
  const [hero, partner, rivalA, rivalB] = setup.athletes;
  return { ...setup, athletes: [{ ...hero, effective: { ...hero.effective, [axis]: hero.effective[axis] + 1 } }, partner, rivalA, rivalB] };
}
