import type { MatchScoreEvent } from './contracts';
/** Choose highlights from the immutable log; never simulate or grant rewards. */
export function highlightPoints(events: readonly MatchScoreEvent[]): number[] {
  if (!events.length) return [];
  const indices = new Set<number>([0, events.length - 1]);
  for (let i = 0; i < events.length; i++) {
    const event = events[i]!;
    const prev = events[i - 1]?.scoreAfter;
    if (event.scoreAfter.gamesPlayer !== (prev?.gamesPlayer ?? 0) || event.scoreAfter.gamesOpponent !== (prev?.gamesOpponent ?? 0)
      || event.perkActivation || event.rallyLength >= 8 || event.coordination?.kind === 'side_gap') indices.add(i);
  }
  return [...indices].sort((a,b)=>a-b);
}
export function nextPlaybackPoint(shown: number, length: number, highlights: readonly number[] | null): number {
  return highlights ? (highlights.find(i=>i>=shown) ?? length) : Math.min(shown,length);
}

/** Step to the next selected point and include skipped points in the scoreboard. */
export function advancePlaybackPoint(shown: number, length: number, highlights: readonly number[] | null): number {
  return Math.min(length, nextPlaybackPoint(shown, length, highlights) + 1);
}
