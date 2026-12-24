import { careerReputationFlag } from '../careerReputation/flag';

/** Career World TEST: a separate local save on top of the exact Career Reputation TEST. */
export const CAREER_WORLD_FLAG = 'careerWorld1';
export const CAREER_WORLD_DB_SUFFIX = '_career_world_test_v1';
export function careerWorldFlag(search: string | URLSearchParams): 'off' | 'on' | 'invalid' {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  const combined = q.has('unifiedPremiumTestV1');
  const single = q.getAll('unifiedCareerWorldV1').length === 1 && q.get('unifiedCareerWorldV1') === '1';
  if(q.has('unifiedCareerWorldV1') && (!combined || !single || !q.has(CAREER_WORLD_FLAG) ||
     q.getAll('club4ChangeoverV1').length!==1 || q.get('club4ChangeoverV1')!=='1'))return 'invalid';
  if (!q.has(CAREER_WORLD_FLAG)) return 'off';
  // The queue-capable donor remains an immutable Git control, never a launch path here.
  if (!combined || !single) return 'invalid';
  return q.getAll(CAREER_WORLD_FLAG).length === 1 && q.get(CAREER_WORLD_FLAG) === '1' && careerReputationFlag(q) === 'on' ? 'on' : 'invalid';
}
/** Whether this page runs Career World. False where there is no page address, as in a render without a browser.
 * Asked hundreds of times per screen, so the last address is remembered instead of parsed again. */
let last: { search: string; on: boolean } | undefined;
export const careerWorldPage = (): boolean => {
  if (typeof window === 'undefined') return false;
  const search = window.location?.search ?? '';
  if (last?.search !== search) last = { search, on: careerWorldFlag(search) === 'on' };
  return last.on;
};
