// The UI comparison must not open a previously accepted career or exhibition save.
export const QUICK_WINS_CAREER_DB = 'padel_experience_quick_wins_v1';
export const QUICK_WINS_CUP_DB = 'padel_experience_quick_wins_cup_v1';

export function isExperienceQuickWins(experience: boolean, query: URLSearchParams): boolean {
  return experience && query.get('quickwins') === '1';
}

// A separate candidate must never open a Quick Wins or accepted database.
export const PREMIUM_EXPERIENCE_CAREER_DB = 'padel_experience_masterclass_ii_v1';
export const PREMIUM_EXPERIENCE_CUP_DB = 'padel_experience_masterclass_ii_cup_v1';

export function isPremiumExperience(quickWins: boolean, query: URLSearchParams): boolean {
  return quickWins && query.get('premium2') === '1';
}

// Owner-authorized completion preview: deliberately no migration from prior controls.
export const COMPLETION_CAREER_DB = 'padel_maximum_completion_v1';
export const COMPLETION_CUP_DB = 'padel_maximum_completion_cup_v1';

export function isMaximumCompletion(premium: boolean, query: URLSearchParams): boolean {
  return premium && query.get('complete') === '1';
}

// A new isolated quality candidate; no reads or migration from the completion save.
export const GRAND_QUALITY_CAREER_DB = 'padel_grand_quality_v1';
export const GRAND_QUALITY_CUP_DB = 'padel_grand_quality_cup_v1';

export function isGrandQuality(complete: boolean, query: URLSearchParams): boolean {
  return complete && query.get('grand') === '1';
}

// Quality-floor validation uses fresh career and Cup ledgers on its dedicated origin.
export const QUALITY_FLOORS_CAREER_DB = 'padel_quality_floors_v1';
export const QUALITY_FLOORS_CUP_DB = 'padel_quality_floors_cup_v1';

export function isQualityFloors(grand: boolean, query: URLSearchParams): boolean {
  return grand && query.get('floors') === '1';
}

// A separate local experiment must never read or write a Floors or earlier candidate save.
export const PEX_WAVE1_CAREER_DB = 'padel_pex_wave1_career_v1';
export const PEX_WAVE1_CUP_DB = 'padel_pex_wave1_cup_v1';

export function isProductWave1(floors: boolean, query: URLSearchParams): boolean {
  return floors && query.get('wave1') === '1';
}

// Continuous PEX runs against its own disposable career and Cup, without migration.
export const PEX_CONTINUOUS_CAREER_DB = 'padel_pex_continuous_career_v1';
export const PEX_CONTINUOUS_CUP_DB = 'padel_pex_continuous_cup_v1';

export function isProductContinuous(wave1: boolean, query: URLSearchParams): boolean {
  return wave1 && query.get('continuous') === '1';
}

export const PEX_NEXT_CAREER_DB = 'padel_pex_next_career_v1';
export const PEX_NEXT_CUP_DB = 'padel_pex_next_cup_v1';

export function isProductNext(continuous: boolean, query: URLSearchParams): boolean {
  return continuous && query.get('next') === '1';
}

export const PEX_FOLLOW_CAREER_DB = 'padel_pex_follow_career_v1';
export const PEX_FOLLOW_CUP_DB = 'padel_pex_follow_cup_v1';

export function isProductFollow(next: boolean, query: URLSearchParams): boolean {
  return next && query.get('follow') === '1';
}

export const PEX_JOURNEYS_CAREER_DB = 'padel_pex_journeys_career_v1';
export const PEX_JOURNEYS_CUP_DB = 'padel_pex_journeys_cup_v1';

export function isProductJourneys(follow: boolean, query: URLSearchParams): boolean {
  return follow && query.get('journeys') === '1';
}

export const PEX_OUTCOMES_CAREER_DB = 'padel_pex_local_v01_career_v1';
export const PEX_OUTCOMES_CUP_DB = 'padel_pex_local_v01_cup_v1';

export function isProductOutcomes(journeys: boolean, query: URLSearchParams): boolean {
  return journeys && query.get('outcomes') === '1';
}
