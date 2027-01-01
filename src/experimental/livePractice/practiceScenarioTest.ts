import type { ShotDrill } from './ShotDrillResult';
import { advanceGlassMastery } from './academyGlassMastery';
import { advanceVolleyMastery } from './academyVolleyMastery';
import { academyShotFeed, advanceAcademyShot } from './academyShotMastery';
import { firstPracticeContact, firstPracticePlacement, practiceContactText } from './courtContactReadout';
import { DEFAULT_SEED, RACKET_COORDINATION_V1, type PracticePoint } from './simulation';

import { type ScenarioLevel } from './practiceScenarioGate';
export { scenarioTestEnabled, type ScenarioLevel } from './practiceScenarioGate';
import { assessBackGlass } from './glassAcademy';
/** Fixed-feed reachability: defensive feeds are intercepted before the first bounce;
 * target the rival's actual contact instead. Attack drills retain actual bounce goals.
 * No aim marker, outcome winner or CPU-idle demonstration qualifies. */
export function scenarioTarget(drill: ShotDrill, level: ScenarioLevel) {
  return { kind: drill === 'glass' || drill === 'lob' ? 'reply' as const : 'bounce' as const,
    depth: drill === 'smash' ? -7 : -5, left: level === 3, leftEdge: drill === 'glass' ? -2 : -2.5 };
}
export function scenarioGoal(level: ScenarioLevel, drill: ShotDrill): string {
  if (level === 1) return 'Play the correct first shot';
  const target = scenarioTarget(drill, level);
  const zone = target.left ? (drill === 'glass' ? 'back-left zone' : 'back-left corner') : drill === 'smash' ? 'deep third' : 'back half';
  return (target.kind === 'reply' ? 'Rival contact: ' : 'First bounce: ') + zone;
}
export const nextScenarioLevel = (level: ScenarioLevel): ScenarioLevel => level === 1 ? 2 : level === 2 ? 3 : 1;
export function inScenarioTarget(level: ScenarioLevel, p: { x: number; z: number }, drill: ShotDrill): boolean {
  if (!Number.isFinite(p.x) || !Number.isFinite(p.z) || Math.abs(p.x) > 5 || p.z < -10 || p.z >= 0) return false;
  const target = scenarioTarget(drill, level);
  return level === 1 || (p.z <= target.depth && (!target.left || p.x <= target.leftEdge));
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
  const target = scenarioTarget(drill, level);
  if (!placement) return { status: 'retry', message: 'No measured first bounce or rival contact. Try the same ball.' };
  if (placement.observed.kind !== target.kind) return { status: 'retry', message: placement.observed.kind === 'reply'
    ? 'Rival reached the ball before the bounce.' : 'Ball bounced before the rival contact.' };
  const name = target.kind === 'reply' ? 'Rival contact' : 'First bounce';
  return inScenarioTarget(level, placement.observed.point, drill)
    ? { status: 'pass', message: name + ' inside the target.' } : { status: 'retry', message: name + ' outside the target.' };
}

/** Watch-only evidence from the already-settled fixed glass feed. Never credit a star. */
export function readAutoGlassDemo(point: Attempt): ScenarioResult {
  if (point.scenario !== 'glass' || point.seed !== DEFAULT_SEED || point.receiver !== 'near' || point.serve ||
      point.racketVersion !== RACKET_COORDINATION_V1 || !point.result || point.events.at(-1)?.kind !== 'point')
    return { status: 'unavailable', message: 'This feed is not eligible for the demonstration.' };
  if (point.events.some(e => (e.kind === 'authority' && e.authority === 'manual') ||
      (e.kind === 'stroke' && e.actor === 'alex' && e.requested !== undefined)))
    return { status: 'retry', message: 'You took control. Try again to watch Auto.' };
  return assessBackGlass(point.events) === 'legal'
    ? { status: 'pass', message: 'Auto showed a legal back-glass return.' }
    : { status: 'retry', message: 'Auto did not show a legal back-glass return this time.' };
}
