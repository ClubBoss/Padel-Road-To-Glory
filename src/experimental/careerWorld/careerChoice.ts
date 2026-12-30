import { returnStreakTest } from './returnStreak';
import { rivalIdentityTest } from './rivalIdentity';
/** Two careers live side by side on one phone: the main one and the Living Home trial, each in its own database. This is only about which one opens. */
export const OPEN_CAREER_KEY = 'padel_rtg_open_career_v1';
export const TRIAL_ADDRESS = '/?career=living';
/** The release page answers the address (scripts/release-page.mjs); every other build has the mark in the address itself. */
export const onTrial = (): boolean => { try { return new URLSearchParams(location.search).get('livingHomeV1') === '1'; } catch { return false; } };
/** The home-screen icon always asks for `/`, so the choice is remembered: the career that was open last opens again. */
export function openCareer(trial: boolean): void {
  try { if (trial) localStorage.setItem(OPEN_CAREER_KEY, 'living'); else localStorage.removeItem(OPEN_CAREER_KEY); } catch { /* The address still opens the right one this time. */ }
  // Not a step in the history: a swipe back must not land in the other career.
  location.replace(trial ? TRIAL_ADDRESS : '/');
}
/** Small notes the phone keeps for one career at a time. The trial has its own, or a visit there would make the main career forget its unopened cases. */
export const careerNoteKey = (key: string, trial = onTrial()): string => trial ? `${key}_living` : returnStreakTest() ? `${key}_return_streak_test` : rivalIdentityTest() ? `${key}_rival_identity_test` : key;
