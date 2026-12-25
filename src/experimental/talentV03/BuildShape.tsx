import type { ReactNode } from 'react';
import { ChevronsUp, Crosshair, Grid3x3, type LucideIcon } from 'lucide-react';
import type { AxisRanks } from '../../lib/legacies/progression';

/**
 * What talent points make of the athlete under depth law 1: not more strength, but a character. Measured in docs/depth-law-1.md:
 * Power smashes more, Agility is surer at the net and off the glass and reads a hard ball sooner, Control is surer on almost every stroke.
 * The dot is the mix of the three; a strong late kit fills every court bar, and this is what still changes then.
 */
type Way = 'power' | 'agility' | 'control';
const WAYS: readonly (readonly [Way, LucideIcon, string, number, number])[] = [['power', ChevronsUp, 'Smashes', 100, 14], ['agility', Grid3x3, 'Net and glass', 28, 122], ['control', Crosshair, 'Sure strokes', 172, 122]];
const CENTER = [100, 86] as const;
export function shapePoint(ranks: Pick<AxisRanks, Way>): readonly [number, number] {
  const sum = ranks.power + ranks.agility + ranks.control;
  // One point alone is not yet a character: the dot leaves the middle as the lead grows and reaches the corner at nine.
  const weight = sum ? Math.min(1, sum / 9) / sum : 0;
  return [0, 1].map(i => Math.round((CENTER[i]! + WAYS.reduce((n, w) => n + weight * ranks[w[0]] * ((w[3 + i] as number) - CENTER[i]!), 0)) * 10) / 10) as unknown as readonly [number, number];
}
const near = (a: readonly number[], b: readonly number[]) => Math.hypot(a[0]! - b[0]!, a[1]! - b[1]!) < 1;

export function BuildShape({ now, then }: { now: AxisRanks; then?: AxisRanks }): ReactNode {
  const from = shapePoint(now), to = then && shapePoint(then), moved = to && !near(from, to), at = to ?? from, r = then ?? now;
  const lead = Math.max(r.power, r.agility, r.control), only = WAYS.filter(w => r[w[0]] === lead);
  return <figure className="mp-shape" data-testid="build-shape" data-lead={only.length === 1 ? only[0]![0] : undefined}>
    <svg viewBox="0 0 200 136" role="img" aria-label={only.length === 1 ? `Your game leans to: ${only[0]![2]}` : 'Your game is even'}>
      <path d="M100 14 28 122H172Z" className="mp-shape-area" /><path d="M100 86V14M100 86 28 122M100 86 172 122" className="mp-shape-rays" />
      {moved && <><path d={`M${from.join(' ')} L${to.join(' ')}`} className="mp-shape-way" /><circle cx={from[0]} cy={from[1]} r="5" className="mp-shape-was" /></>}
      <circle cx={at[0]} cy={at[1]} r="8" className="mp-shape-now" />
    </svg>
    {WAYS.map(([way, Icon, name]) => <span key={way} data-way={way} data-on={only.length === 1 && only[0]![0] === way || undefined}><Icon size={16} aria-hidden="true" />{name}</span>)}
  </figure>;
}
