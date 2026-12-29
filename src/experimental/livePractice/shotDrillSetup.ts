import { stageSetup, type LoadedSetup } from './careerSetup';
import { physicalBuildsV1 } from './physicalV1';

/** The same fixed ball and practice athlete every time, so a star means the same in every career. */
export function shotDrillSetup(): LoadedSetup {
  const base = stageSetup('intermediate');
  return { ...base, builds: physicalBuildsV1(base.setup) };
}
