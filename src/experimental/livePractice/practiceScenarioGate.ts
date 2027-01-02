import { alphaTestRoute, ALPHA_TEST_MARK, WORLD_RATING_TEST_MARK,LONG_WORLD_RATING_TEST_MARK,COMPARABLE_WORLD_RATING_TEST_MARK,fairComparableWorldRatingTest } from '../careerWorld/alphaTest';
export type ScenarioLevel = 1 | 2 | 3;
export function scenarioTestEnabled(href: unknown, dev: boolean, eligible: boolean): boolean {
  if (!dev || !eligible || typeof href !== 'string') return false;
  let url: URL;
  try { url = new URL(href); } catch { return false; }
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    ['http:', 'https:'].includes(url.protocol) && url.searchParams.getAll('practiceScenariosTest').length === 1 &&
    url.searchParams.get('practiceScenariosTest') === '1';
}
/** The accepted Academy is now also available in the exact local release Alpha, never an ordinary career or another TEST. */
export function alphaAcademyEnabled(href: unknown, dev: boolean, eligible: boolean, alphaEnrolled: boolean): boolean {
  if (dev || !eligible || !alphaEnrolled || typeof href !== 'string') return false;
  try {
    const url = new URL(href), q = url.searchParams;
    // The adopted fair-v4 career is the only comparable profile that joins the
    // existing Academy. Keep prior comparable profiles and unrelated routes excluded.
    if(q.has(COMPARABLE_WORLD_RATING_TEST_MARK)&&(!fairComparableWorldRatingTest(q)||q.getAll('lang').length>1||q.has('lang')&&!['en','ru'].includes(q.get('lang')!)))return false;
    return url.pathname === '/' && alphaTestRoute(q, url.origin) && [...q.keys()].every(key => key === ALPHA_TEST_MARK || key === WORLD_RATING_TEST_MARK || key===LONG_WORLD_RATING_TEST_MARK || key===COMPARABLE_WORLD_RATING_TEST_MARK || key === 'lang');
  } catch { return false; }
}
export type ScenarioLearning = Readonly<{ mode: 'manual' | 'demo'; level: ScenarioLevel; onPassed?: (level: ScenarioLevel) => void; /** Stars already shown for this skill; for display. */ done?: readonly ScenarioLevel[]; /** Alpha only: whole-tier access. */ tierLimit?: ScenarioLevel }>;
export const SCENARIO_STAGE_NAME: Readonly<Record<ScenarioLevel, string>> = { 1: 'Tutorial', 2: 'Challenge', 3: 'Master' };
