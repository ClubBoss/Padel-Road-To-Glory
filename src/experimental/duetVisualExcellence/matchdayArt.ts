import { paintedArt } from '../careerWorld/paintedArt';
import { useEffect, useState } from 'react';

/** Matchday backdrop per frontier index (FRONTIERS order). Null keeps the existing Wave X hall backdrop. */
const DUET_MATCHDAY_BACKDROPS: readonly (string | null)[] = [
  null,
  '/assets/duet-visual-excellence/matchday/matchday-regional-clay-circuit.webp',
  '/assets/duet-visual-excellence/matchday/matchday-coastal-masters.webp',
  '/assets/duet-visual-excellence/matchday/matchday-champions-arena.webp',
];

export function duetMatchdayBackdrop(frontierIndex: number, clubhouse = false): string | null {
  if (clubhouse && frontierIndex === 0) return paintedArt('/assets/duet-visual-excellence/matchday/municipal-club-original-study.svg');
  const older = DUET_MATCHDAY_BACKDROPS[frontierIndex];
  return older ? paintedArt(older) : null;
}

/** The club backdrop, or `fallback` if its file cannot load (offline gap, missing asset). */
export function useDuetMatchdayBackdrop(frontierIndex: number, fallback: string, clubhouse = false): string {
  const url = duetMatchdayBackdrop(frontierIndex, clubhouse);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    if (!url) return;
    const image = new Image();
    image.onerror = () => setFailed(url);
    image.src = url;
    return () => { image.onerror = null; };
  }, [url]);
  return url && failed !== url ? url : fallback;
}
