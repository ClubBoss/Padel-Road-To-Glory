/** Presentation-only permission to request the existing first-game changeover
 * during the completed point's natural closure. The recorder remains the sole
 * sporting authority; no timer is extended and no new point can be rewound. */
export function canRequestTacticsAtBreak(context: {
  pilot: boolean; boundary: boolean; completedPoint: boolean;
  phase: string; alreadyOpen: boolean; transferred: boolean;
}): boolean {
  return context.pilot && context.boundary && context.completedPoint &&
    context.phase === 'ended' && !context.alreadyOpen && !context.transferred;
}
