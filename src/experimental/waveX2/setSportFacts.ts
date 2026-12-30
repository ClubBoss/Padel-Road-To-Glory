import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';

type Verified = Extract<ReturnType<typeof verifyLiveRecord>, { ok: true }>;

/** Sport facts of a verified set. Winners are this pair's; a miss is a point given away without a rival winner. */
export function sportFactsOf(points: Verified['points']) {
  let longestRally = 0, winners = 0, misses = 0;
  for (const point of points) {
    let strokes = 0;
    for (const event of point.events) {
      if (event.kind === 'stroke') strokes++;
      else if (event.kind === 'point') {
        if (event.terminal?.kind === 'winner') { if (event.terminal.team === 'near') winners++; }
        else if (event.winner === 'far') misses++;
      }
    }
    longestRally = Math.max(longestRally, strokes);
  }
  return { longestRally, winners, misses };
}
/** Replays the whole set, so ask only when the player opens the details. */
export function setSportFacts(record: LiveMatchRecord) {
  const replay = verifyLiveRecord(record);
  return replay.ok && replay.points.length ? { points: record.outcome.scoredPoints, ...sportFactsOf(replay.points) } : undefined;
}
