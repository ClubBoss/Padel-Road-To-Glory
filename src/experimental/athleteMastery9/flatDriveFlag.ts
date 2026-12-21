export const FLAT_DRIVE_DB_SUFFIX = '_flat_drive_closed_alpha_v1';

export function flatDrivePilotEnabled(path:string, host:string, query:URLSearchParams):boolean {
  if (path !== '/playtest' || !['127.0.0.1','localhost','[::1]'].includes(host)) return false;
  for (const flag of ['closedAlpha1','career8','world7','staminaCareer1','careerMastery1','flatDrive1']) {
    const values=query.getAll(flag);
    if (values.length !== 1 || values[0] !== '1') return false;
  }
  return ['a633Career1','elementTraining1','equipment-mastery','outfitStyles1','outfitPacing2','techniqueMastery1'].every(flag=>!query.has(flag));
}
