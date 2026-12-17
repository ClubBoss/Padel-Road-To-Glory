import type { PracticeEvent } from './simulation';

/** No certainty on contact alone: report the named partner only after their
 * first recorded surface is an in-play far-side floor bounce. */
export function partnerReturnedAfterMiss(events: readonly PracticeEvent[], index: number): boolean {
  const landing = events[index];
  if (landing?.kind !== 'surface' || landing.surface !== 'floor' || landing.team !== 'far') return false;
  let contactTick: number | undefined;
  for (let i = index - 1; i >= 0; i--) {
    const event = events[i]!;
    if (landing.tick - event.tick > 150 || event.tick > landing.tick ||
        event.kind === 'point' || event.kind === 'serve') return false;
    if (contactTick === undefined) {
      if (event.kind === 'surface' || event.kind === 'whiff') return false;
      if (event.kind === 'stroke') {
        if (event.actor !== 'mateo' || !(event.incoming > 0)) return false;
        contactTick = event.tick;
      }
    } else {
      if (contactTick - event.tick > 36 || event.kind === 'stroke') return false;
      if (event.kind === 'whiff') return event.actor === 'alex' && event.reason === 'unreachable';
    }
  }
  return false;
}
