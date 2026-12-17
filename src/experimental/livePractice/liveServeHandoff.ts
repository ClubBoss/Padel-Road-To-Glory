import type { Team } from './ball';
import type { SetPointRecord } from './liveSet';
import type { ServeSpec } from './simulation';

/** Compare the actual prior scored point to the engine's current scheduled
 * first serve. Don't infer rotation via score, pair, or receiving side. */
export function liveServeHandoff(previous: Pick<SetPointRecord, 'serverId'> | undefined, next: ServeSpec, winner?: Team) {
  if (!winner && next.attempt === 1 && previous && previous.serverId !== next.server) return next.server;
}
