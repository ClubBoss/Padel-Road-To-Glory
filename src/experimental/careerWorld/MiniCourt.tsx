import type { MatchPlan } from '../../core/match/rallyTrace';

/** A court from above, net on top, our half below. A picture of a choice, not a prediction of a rally. */
type Spot = readonly [x: number, y: number];
const PAIR: Readonly<Record<MatchPlan, readonly [Spot, Spot]>> = { net_pressure: [[15, 13], [33, 13]], balanced: [[15, 21], [33, 21]], patient_defense: [[15, 33], [33, 33]] };
function Court({ spots, you, zone, className }: { spots: readonly [Spot, Spot]; /** Which of the two is the athlete. */ you?: 0 | 1; zone?: readonly [x: number, y: number, w: number, h: number]; className: string }) {
  return <svg className={`cw-court ${className}`} viewBox="0 0 48 40" width={48} height={40} aria-hidden="true" focusable="false">
    <rect className="cw-court-floor" x={3} y={5} width={42} height={33} rx={2} />
    {zone && <rect className="cw-court-zone" x={zone[0]} y={zone[1]} width={zone[2]} height={zone[3]} rx={2} />}
    <path className="cw-court-line" d="M3 27H45M24 5V27" /><path className="cw-court-net" d="M1 5H47" />
    {spots.map(([x, y], i) => <circle key={i} className={you === undefined || you === i ? 'is-you' : 'is-mate'} cx={x} cy={y} r={4} />)}
  </svg>;
}
/** Where the pair stands under a plan. */
export const PlanCourt = ({ plan }: { plan: MatchPlan }) => <Court className="is-plan" spots={PAIR[plan]}
  zone={plan === 'net_pressure' ? [3, 5, 42, 14] : plan === 'balanced' ? [3, 13, 42, 15] : [3, 26, 42, 12]} />;
/** Which half the athlete receives on. */
export const SideCourt = ({ side }: { side: 'left' | 'right' }) => <Court className="is-side" spots={[[14, 32], [34, 32]]} you={side === 'left' ? 0 : 1} zone={side === 'left' ? [3, 5, 21, 33] : [24, 5, 21, 33]} />;
/** Progress in whole steps: filled and empty pips read faster than "2/8". */
export const Pips = ({ done, of }: { done: number; of: number }) => <span className="cw-pips" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} data-on={i < done || undefined} />)}</span>;
