/** Original SVG pieces of the DEV Academy: stage marks, the court plan of a drill and the thumb direction. */
import { feedPreview } from './academyFeed';
import { LESSONS } from './academyLessons';
import { SCENARIO_STAGE_NAME, type ScenarioLevel } from './practiceScenarioGate';
import { scenarioTarget } from './practiceScenarioTest';
import type { ShotDrill } from './ShotDrillResult';
import './academy.css';

export type MarkState = 'done' | 'next' | 'locked';
/** Three shapes, not only three colours: a round Tutorial, a six-sided Challenge, a crowned Master. */
const SHAPE: Readonly<Record<ScenarioLevel, string>> = {
  1: 'M16 3a13 13 0 1 1 0 26 13 13 0 0 1 0-26Z',
  2: 'M16 2 28 9V23L16 30 4 23V9Z',
  3: 'M3 8 10 12 16 2 22 12 29 8V20L16 30 3 20Z',
};
const STAR = 'M16 9.5l1.9 4 4.4.5-3.3 3 .9 4.4-3.9-2.2-3.9 2.2.9-4.4-3.3-3 4.4-.5Z';
export function LevelMark({ level, state, size = 30 }: { level: ScenarioLevel; state: MarkState; size?: number }) {
  return <svg className={`ac-mark is-${level}`} data-state={state} viewBox="0 0 32 32" width={size} height={size} aria-hidden="true">
    <path className="ac-mark-body" d={SHAPE[level]} />
    {state === 'done' ? <path className="ac-mark-star" d={STAR} /> : state === 'next'
      ? <text x="16" y="21.500" textAnchor="middle">{level}</text>
      : <g className="ac-mark-lock"><path d="M12.500 15v-2.500a3.500 3.500 0 0 1 7 0V15" fill="none" strokeWidth="2" /><rect x="10.500" y="15" width="11" height="8" rx="1.500" /></g>}
  </svg>;
}

const W = 100, H = 196;
const X = (x: number) => 50 + x * 9.2;
const Z = (z: number) => 98 + z * 9.2;
/** The court from above, the net across the middle and your half at the bottom. The ball and the players are the drill's
 * own start; the green area is exactly the stage's target. `small` leaves only what reads at thumb size. */
export function CourtPlan({ drill, level, small = false }: { drill: ShotDrill; level: ScenarioLevel; small?: boolean }) {
  const feed = feedPreview(drill), target = level === 1 ? undefined : scenarioTarget(drill, level);
  const zone = target && { x: X(-5), y: Z(-10), width: (target.left ? target.leftEdge + 5 : 10) * 9.2, height: (target.depth + 10) * 9.2 };
  const aim = zone ? [zone.x + zone.width / 2, zone.y + zone.height / 2] as const : [X(0), Z(-6)] as const;
  const way = feed.path.map((p, i) => `${i ? 'L' : 'M'}${X(p.x).toFixed(1)} ${Z(p.z).toFixed(1)}`).join('');
  const from = feed.path[0]!, { contact } = feed;
  return <svg className="ac-court" data-testid="academy-court" data-drill={drill} data-level={level} viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
    <rect className="ac-court-floor" x="4" y="6" width="92" height="184" rx="3" />
    <path className="ac-court-lines" d={`M4 ${Z(-6.95)}H96M4 ${Z(6.95)}H96M50 ${Z(-6.95)}V${Z(6.95)}`} />
    <path className="ac-court-glass" d={`M4 ${H - 6}H96M4 6H96`} />
    <path className="ac-court-net" d="M2 98H98" />
    {zone && <rect className="ac-court-zone" data-testid="academy-court-zone" {...zone} />}
    <path className="ac-court-shot" d={`M${X(contact.x)} ${Z(contact.z)}Q${(X(contact.x) + aim[0]) / 2 + 12} 98 ${aim[0]} ${aim[1]}`} />
    <path className="ac-court-way" d={way} />
    {feed.players.map(p => <circle key={p.id} className={p.id === 'alex' ? 'ac-you' : p.id === 'mateo' ? 'ac-mate' : 'ac-rival'} cx={X(p.x)} cy={Z(p.z)} r={p.id === 'alex' ? 6 : 4.8} />)}
    {!small && feed.touches.map((t, i) => <circle key={i} className={`ac-touch is-${t.surface}`} cx={X(t.x)} cy={Z(t.z)} r="3.6" />)}
    <circle className="ac-ball" cx={X(from.x)} cy={Z(from.z)} r="3.6" />
    <circle className="ac-contact" cx={X(contact.x)} cy={Z(contact.z)} r="8.5" />
    {!small && <text className="ac-court-you" x={X(feed.players[0]!.x) + 10} y={Z(feed.players[0]!.z) + 4}>YOU</text>}
  </svg>;
}

/** The same ball from the side: how high it is and what it touched before your racket. Net on the left, glass on the right. */
export function SidePlan({ drill }: { drill: ShotDrill }) {
  const feed = feedPreview(drill);
  const u = (z: number) => 12 + (Math.max(-3, Math.min(10, z)) + 3) * 9.4, v = (y: number) => 66 - Math.max(0, y) * 13;
  return <svg className="ac-side" viewBox="0 0 136 80" aria-hidden="true">
    <path className="ac-side-floor" d="M4 68H134" />
    <path className="ac-side-net" d={`M${u(0)} 68V${v(.9)}`} />
    <path className="ac-side-glass" d={`M${u(10)} 68V10`} />
    <path className="ac-court-way" d={feed.path.map((p, i) => `${i ? 'L' : 'M'}${u(p.z).toFixed(1)} ${v(p.y).toFixed(1)}`).join('')} />
    {feed.touches.map((t, i) => <circle key={i} className={`ac-touch is-${t.surface}`} cx={u(t.z)} cy={v(t.y)} r="3.2" />)}
    <circle className="ac-ball" cx={u(feed.path[0]!.z)} cy={v(feed.path[0]!.y)} r="3.2" />
    <circle className="ac-contact" cx={u(feed.contact.z)} cy={v(feed.contact.y)} r="6.5" />
    <text x={u(0)} y="78" textAnchor="middle">net</text><text x="136" y="78" textAnchor="end">glass</text>
  </svg>;
}

/** Where to push the aim stick for this stage. Stage 1 forgives; the targets need the stick at its edge. */
export function AimPad({ drill, level }: { drill: ShotDrill; level: ScenarioLevel }) {
  const { up, aim } = LESSONS[drill], angle = aim[level - 1]! * Math.PI / 180, reach = level === 1 ? 17 : 24;
  const x = 32 + Math.sin(angle) * reach, y = 32 + Math.cos(angle) * reach * (up ? -1 : 1);
  const turn = Math.atan2(y - 32, x - 32) * 180 / Math.PI;
  return <svg className="ac-pad" data-up={up || undefined} viewBox="0 0 64 64" aria-hidden="true">
    <circle className="ac-pad-ring" cx="32" cy="32" r="28" />
    <circle className="ac-pad-start" cx="32" cy="32" r="7" />
    <path className="ac-pad-way" d={`M32 32L${x.toFixed(1)} ${y.toFixed(1)}`} />
    <path className="ac-pad-head" d="M7 0-4-6.500V6.500Z" transform={`translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${turn.toFixed(0)})`} />
  </svg>;
}

export const LevelName = ({ level }: { level: ScenarioLevel }) => <span className={`ac-level-name is-${level}`}>{SCENARIO_STAGE_NAME[level]}</span>;
