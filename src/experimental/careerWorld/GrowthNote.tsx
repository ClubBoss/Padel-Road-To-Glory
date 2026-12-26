import { Crosshair, Dumbbell, Footprints, Shirt, TrendingUp } from 'lucide-react';
import { AXIS_NAME } from './moments';
import type { GrowthShot, GrowthSource } from './growthShot';

/** What made the difference: the attribute then and now, or the kit. English only for now. */
const ICON: Readonly<Record<GrowthSource, typeof Shirt>> = { power: Dumbbell, agility: Footprints, control: Crosshair, gear: Shirt };
export function GrowthReason({ shot }: { shot: GrowthShot }) {
  const Icon = ICON[shot.source];
  return <span className="cw-grown-by"><Icon size={16} aria-hidden="true" />{shot.source === 'gear' ? 'Better gear' : AXIS_NAME[shot.source][0]}{shot.from !== undefined && ` ${shot.from} → ${shot.to}`}</span>;
}
export const agoWords = (ago: number) => ago === 1 ? 'Last set' : `${ago} sets ago`;
/** Under the result of a point, where a lesson or the partner speaks. */
export function GrowthNote({ shot }: { shot: GrowthShot }) {
  return <div className="cw-court-lesson cw-court-grown" data-testid="live-growth" data-source={shot.source}><TrendingUp size={24} aria-hidden="true" /><span><b>{agoWords(shot.ago)} you’d have missed that</b><GrowthReason shot={shot} /></span></div>;
}
/** On the result of a set: how many strokes the training, talents and gear have won back. */
export function GrowthLine({ growth }: { growth: { count: number; ago: number; top: GrowthShot } }) {
  const { count, ago, top } = growth;
  return <p className="cw-grown-line" data-testid="cw-result-grown"><TrendingUp size={20} aria-hidden="true" /><span><strong>{count === 1 ? 'You made a shot you would have missed ' : `You made ${count} shots you would have missed `}{ago === 1 ? 'last set' : `${count === 1 ? '' : 'up to '}${ago} sets ago`}</strong><GrowthReason shot={top} /></span></p>;
}
