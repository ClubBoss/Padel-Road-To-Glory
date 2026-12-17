import type { Athlete, PracticeEvent } from './simulation';

type CoverSample = Pick<Athlete, 'id' | 'x' | 'z' | 'vx' | 'vz'>;

/** Highlight a role change only when the partner actually starts covering.
 * Never draw the AI's target, forecast contact, or claim the target was reached. */
export function observedPairCover(tick: number, events: readonly PracticeEvent[], actors: readonly CoverSample[]) {
  for (let i = events.length - 1; i >= 0; i--) {
    const event = events[i]!;
    const age = tick - event.tick;
    if (age < 0 || age >= 12 || event.kind === 'stroke' || event.kind === 'point' ||
        event.kind === 'whiff' || event.kind === 'serve') return;
    if (event.kind !== 'coverage') continue;
    if (event.chaser !== 'alex' || event.cover !== 'mateo') return;
    const partner = actors.find(actor => actor.id === event.cover);
    if (!partner) return;
    const dx = event.target.x - partner.x;
    const dz = event.target.z - partner.z;
    const distance = Math.hypot(dx, dz);
    if (distance >= .35 && (dx * partner.vx + dz * partner.vz) / distance >= .75) return event.cover;
    return;
  }
}
