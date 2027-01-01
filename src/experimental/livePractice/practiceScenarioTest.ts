import type { ShotDrill } from './ShotDrillResult';
import { advanceGlassMastery } from './academyGlassMastery';
import { advanceVolleyMastery } from './academyVolleyMastery';
import { academyShotFeed, advanceAcademyShot } from './academyShotMastery';
import { firstPracticeContact, firstPracticePlacement, practiceContactText } from './courtContactReadout';
import { DEFAULT_SEED, RACKET_COORDINATION_V1, type PracticePoint } from './simulation';

export type ScenarioLevel = 1 | 2 | 3;
export function scenarioTestEnabled(href: unknown, dev: boolean, eligible: boolean): boolean {
  if (!dev || !eligible || typeof href !== 'string') return false;
  let url: URL;
  try { url = new URL(href); } catch { return false; }
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    ['http:', 'https:'].includes(url.protocol) && url.searchParams.getAll('practiceScenariosTest').length === 1 &&
    url.searchParams.get('practiceScenariosTest') === '1';
}
export const scenarioGoal = (level: ScenarioLevel): string => level === 1 ? 'Play the correct first shot'
  : level === 2 ? 'First bounce in the back half' : 'First bounce in the back-left quarter';
export const nextScenarioLevel = (level: ScenarioLevel): ScenarioLevel => level === 1 ? 2 : level === 2 ? 3 : 1;
export function inScenarioTarget(level: ScenarioLevel, p: { x: number; z: number }): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 5 || p.z < -10 || p.z >= 0) return false;
  return level === 1 || (p.z <= -5 && (level === 2 || p.x <= -2.5));
}
type Attempt = Pick<PracticePoint, 'scenario' | 'seed' | 'receiver' | 'serve' | 'racketVersion' | 'events' | 'result'>;
export type ScenarioResult = Readonly<{ status: 'pass' | 'retry' | 'unavailable'; message: string }>;
export function readScenarioAttempt(drill: ShotDrill, level: ScenarioLevel, point: Attempt): ScenarioResult {
  const expected = drill === 'glass' ? 'glass' : drill === 'volley' ? 'prep_volley' : academyShotFeed(drill);
  if (point.scenario !== expected || point.seed !== DEFAULT_SEED || point.receiver !== 'near' || point.serve ||
      point.racketVersion !== RACKET_COORDINATION_V1 || !point.result || point.events.at(-1)?.kind !== 'point')
    return { status: 'unavailable', message: 'This feed is not eligible for the challenge.' };
  const mastered = drill === 'glass' ? advanceGlassMastery(0, point)
    : drill === 'volley' ? advanceVolleyMastery(0, point) : advanceAcademyShot(drill, 0, point);
  if (!mastered) {
    const contact = firstPracticeContact(point.events);
    const first = point.events.find(e => e.kind === 'stroke' && e.actor === 'alex' && e.incoming > 0);
    if (first?.kind !== 'stroke') return { status: 'retry', message: contact ? practiceContactText(contact) : 'No contact. Try the same ball.' };
    const family = drill === 'glass' ? first.offGlass && (first.action === 'glass_recover_fh' || first.action === 'glass_recover_bh')
      : drill === 'volley' ? first.action === 'volley_fh' || first.action === 'volley_bh' : first.action === drill;
    if (!family) return { status: 'retry', message: contact ? practiceContactText(contact) + ' · Different shot.' : 'Different shot.' };
    if (!first.requested || first.requested !== first.resolved) return { status: 'retry', message: 'Aim not applied. Hold through contact.' };
    return { status: 'retry', message: 'First shot did not meet the legal drill objective.' };
  }
  if (level === 1) return { status: 'pass', message: 'Correct first shot.' };
  const placement = firstPracticePlacement(point.events);
  if (!placement) return { status: 'retry', message: 'No measured first bounce. Try the same ball.' };
  if (placement.observed.kind === 'reply') return { status: 'retry', message: 'Rival reached the ball before the bounce.' };
  return inScenarioTarget(level, placement.observed.point)
    ? { status: 'pass', message: 'Target hit.' } : { status: 'retry', message: 'First bounce outside the target.' };
}
