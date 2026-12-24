import { careerReputationFlag } from '../careerReputation/flag';

/** Career World TEST: a separate local save on top of the exact Career Reputation TEST. */
export const CAREER_WORLD_FLAG = 'careerWorld1';
export const CAREER_WORLD_DB_SUFFIX = '_career_world_test_v1';
export function careerWorldFlag(search: string | URLSearchParams): 'off' | 'on' | 'invalid' {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  if (!q.has(CAREER_WORLD_FLAG)) return 'off';
  return q.getAll(CAREER_WORLD_FLAG).length === 1 && q.get(CAREER_WORLD_FLAG) === '1' && careerReputationFlag(q) === 'on' ? 'on' : 'invalid';
}
