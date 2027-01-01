export type ScenarioLevel = 1 | 2 | 3;
export type ScenarioShot = 'glass' | 'volley' | 'lob' | 'smash';
export function scenarioTestEnabled(href: unknown, dev: boolean, eligible: boolean): boolean {
  if (!dev || !eligible || typeof href !== 'string') return false;
  let url: URL;
  try { url = new URL(href); } catch { return false; }
  return ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    ['http:', 'https:'].includes(url.protocol) && url.searchParams.getAll('practiceScenariosTest').length === 1 &&
    url.searchParams.get('practiceScenariosTest') === '1';
}
export type ScenarioLearning = Readonly<{ mode: 'manual' | 'demo'; level: ScenarioLevel; onPassed?: (level: ScenarioLevel) => void }>;
export const SCENARIO_STAGE_NAME: Readonly<Record<ScenarioLevel, string>> = { 1: 'Tutorial', 2: 'Challenge', 3: 'Master' };
/** Fixed-feed reachability: defensive feeds are intercepted before the first bounce;
 * target the rival's actual contact instead. Attack drills retain actual bounce goals.
 * No aim marker, outcome winner or CPU-idle demonstration qualifies. */
export function scenarioTarget(drill: ScenarioShot, level: ScenarioLevel) {
  return { kind: drill === 'glass' || drill === 'lob' ? 'reply' as const : 'bounce' as const,
    depth: drill === 'smash' ? -7 : -5, left: level === 3, leftEdge: drill === 'glass' ? -2 : -2.5 };
}
export function scenarioGoal(level: ScenarioLevel, drill: ScenarioShot): string {
  if (level === 1) return 'Play the correct first shot';
  const target = scenarioTarget(drill, level);
  const zone = target.left ? (drill === 'glass' ? 'back-left zone' : 'back-left corner') : drill === 'smash' ? 'deep third' : 'back half';
  return (target.kind === 'reply' ? 'Rival contact: ' : 'First bounce: ') + zone;
}
