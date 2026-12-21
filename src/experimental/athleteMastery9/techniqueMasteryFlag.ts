export const TECHNIQUE_MASTERY_DB_SUFFIX = '_ordinary_techniques_v1';

export function techniqueMasteryEnabled(path:string, host:string, q:URLSearchParams):boolean {
  if (path !== '/playtest' || !['127.0.0.1', 'localhost', '[::1]'].includes(host)) return false;
  const required = ['closedAlpha1','career8','world7','staminaCareer1','careerMastery1','techniqueMastery1'];
  const conflicting = ['flatDrive1','a633Career1','elementTraining1','equipment-mastery','outfitStyles1','outfitPacing2','dualStamina1'];
  return required.every(k => q.getAll(k).length === 1 && q.get(k) === '1') && conflicting.every(k => !q.has(k));
}
