import { staminaCareerEnabled } from '../livePractice/unifiedStamina';

export const CROWN_MASTERY_FLAG = 'careerMastery1';
export function crownMasteryEnabled(path: string, host: string, query: URLSearchParams) {
  return staminaCareerEnabled(path, host, query) && query.getAll(CROWN_MASTERY_FLAG).length === 1 &&
    query.get(CROWN_MASTERY_FLAG) === '1' &&
    !['offline','localoffline','entry','proof','seed','savekey','mode'].some(key => query.has(key));
}
