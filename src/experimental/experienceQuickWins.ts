// The UI comparison must not open a previously accepted career or exhibition save.
export const QUICK_WINS_CAREER_DB = 'padel_experience_quick_wins_v1';
export const QUICK_WINS_CUP_DB = 'padel_experience_quick_wins_cup_v1';

export function isExperienceQuickWins(experience: boolean, query: URLSearchParams): boolean {
  return experience && query.get('quickwins') === '1';
}
