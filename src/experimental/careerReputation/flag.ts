/** Career Reputation TEST: a separate local save on top of the exact Service Rules V3 or V4 Collection B visual profile, or the explicit unified Premium TEST. */
export const CAREER_REPUTATION_FLAG = 'careerReputation1';
export const CAREER_REPUTATION_DB_SUFFIX = '_career_reputation_test_v1';
export type CareerReputationFlag = 'off' | 'on' | 'invalid';
const UNIFIED_SIGNATURE = {
  unifiedPremiumTestV1: '1', careerReputation1: '1', manualServiceCareer1: '6',
  collectionMastery1: '2', visualPilot1: '1', authoredKitMotion1: '1',
  racketRolesV1: '1', rarityOverlapV1: '1', regionalRotation1: '1', worldDraw1: '1',
} as const;
/** The opt-in feature signature only; the outer career/profile authority separately validates its base and identity. */
export function unifiedPremiumSignature(q: URLSearchParams): boolean {
  return Object.entries(UNIFIED_SIGNATURE).every(([k, v]) => q.getAll(k).length === 1 && q.get(k) === v);
}
export function careerReputationFlag(search: string | URLSearchParams): CareerReputationFlag {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search, one = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value;
  if (q.has('unifiedPremiumTestV1')) return unifiedPremiumSignature(q) ? 'on' : 'invalid';
  if (!q.has(CAREER_REPUTATION_FLAG)) return 'off';
  return one(CAREER_REPUTATION_FLAG, '1') && (one('manualServiceCareer1', '3') || one('manualServiceCareer1', '4')) && one('collectionMastery1', '2') && one('visualPilot1', '1') ? 'on' : 'invalid';
}
