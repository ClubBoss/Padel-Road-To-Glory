import type { LivePoint } from '../livePractice/liveObjectives';
import type { LiveMatchRecord } from '../liveSettlement/record';

/** Balls each pair met in play, and how many of them near the net. The scout's line (scouting.ts), so both screens mean the same place. */
export type NetShare = Readonly<{ ours: readonly [net: number, all: number]; theirs: readonly [net: number, all: number] }>;
export const AT_NET = 4.2;
/** Too few balls say nothing about a plan. */
export const NET_BALLS = 12;

/** Serves are left out: nobody chooses where to stand for them. */
export function readNetShare(points: readonly Pick<LivePoint, 'events'>[]): NetShare {
  const ours: [number, number] = [0, 0], theirs: [number, number] = [0, 0];
  for (const { events } of points) for (const e of events) {
    if (e.kind !== 'stroke' || e.incoming <= 0 || !Number.isFinite(e.z)) continue;
    const side = e.actor === 'alex' || e.actor === 'mateo' ? ours : theirs;
    side[1]++;
    if (Math.abs(e.z) <= AT_NET) side[0]++;
  }
  return { ours, theirs };
}
/** Only the set just verified: point events are not in the save, so after a reload the result simply has no such line. */
let latest: readonly [matchId: string, share: NetShare] | undefined;
export const rememberNetShare = (record: LiveMatchRecord, points: readonly LivePoint[]) => { latest = [record.matchId, readNetShare(points)]; };
export const netShareOf = (record: LiveMatchRecord | undefined): NetShare | undefined =>
  record && latest?.[0] === record.matchId && latest[1].ours[1] >= NET_BALLS && latest[1].theirs[1] >= NET_BALLS ? latest[1] : undefined;
