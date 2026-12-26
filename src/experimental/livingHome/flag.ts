import { careerWorldFlag } from '../careerWorld/flag';

/** Living Home TEST: a separate new career on top of the exact Career World profile. Off without the mark in the address. */
export const LIVING_HOME_FLAG = 'livingHomeV1';
export const LIVING_HOME_DB_SUFFIX = '_living_home_test_v1';
export function livingHomeFlag(search: string | URLSearchParams): 'off' | 'on' | 'invalid' {
  const q = typeof search === 'string' ? new URLSearchParams(search) : search;
  if (!q.has(LIVING_HOME_FLAG)) return 'off';
  return q.getAll(LIVING_HOME_FLAG).length === 1 && q.get(LIVING_HOME_FLAG) === '1' && careerWorldFlag(q) === 'on' ? 'on' : 'invalid';
}
