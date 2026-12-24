/** Career Reputation TEST: a separate local save on top of the exact Service Rules V3 or V4 (Manual Glass Counter) Collection B visual profile. */
export const CAREER_REPUTATION_FLAG = 'careerReputation1';
export const CAREER_REPUTATION_DB_SUFFIX = '_career_reputation_test_v1';
export type CareerReputationFlag = 'off' | 'on' | 'invalid';
export function careerReputationFlag(search: string | URLSearchParams): CareerReputationFlag {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search, one = (key: string, value: string) => q.getAll(key).length === 1 && q.get(key) === value;
  if (!q.has(CAREER_REPUTATION_FLAG)) return 'off';
  return one(CAREER_REPUTATION_FLAG, '1') && (one('manualServiceCareer1', '3') || one('manualServiceCareer1', '4')) && one('collectionMastery1', '2') && one('visualPilot1', '1') ? 'on' : 'invalid';
}
