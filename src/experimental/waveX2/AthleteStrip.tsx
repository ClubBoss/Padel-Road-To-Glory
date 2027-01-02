import { Footprints, Mountain, Target, Zap } from 'lucide-react';
import type { Axis } from '../../lib/legacies/progression';
import { AXIS_WORD } from '../livingHome/body';
import type { AttributeReadout } from './attributeReadout';

export const AXIS_ORDER = ['power', 'agility', 'control', 'endurance'] as const;
const ICON = { power: Zap, agility: Footprints, control: Target, endurance: Mountain } as const;
/** The face of the Attributes button: trained level (the number exercises and titles use), ★ rank beside it
 * ("+1★" where the rank adds to the level on court; Living Endurance reads its ★ alone),
 * and the court number both of them and the kit make. */
export function AthleteStrip({ readout, free, skillWeb }: { readout: Readonly<Record<Axis, AttributeReadout>>; free: number; skillWeb?: boolean }) {
  return <>{AXIS_ORDER.map(axis => {
    const Icon = ICON[axis], a = readout[axis];
    return <span key={axis} data-axis={axis} data-testid={`strip-${axis}`}>
      <small>{AXIS_WORD[axis]}</small>
      <b className="x2-num"><Icon size={14} aria-hidden="true" />{a.level}{a.rank > 0 && <i>{axis === 'endurance' ? '' : '+'}{a.rank}★</i>}</b>
      <em className="x2-num">{a.court}{axis === 'endurance' && ' tiring'}</em>
    </span>;
  })}{free > 0 && <strong>+{free} {free === 1 ? 'point' : 'points'}{skillWeb && ' · Skill Web'}</strong>}</>;
}
