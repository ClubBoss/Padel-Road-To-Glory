/** Ticks a pair's two players spent near the net, and all their ticks in play. */
export type NetTime = Readonly<{ ours: readonly [net: number, all: number]; theirs: readonly [net: number, all: number] }>;
/** Metres from the net; the same line as the scouted habits (scouting.ts). */
export const AT_NET = 4.2;
type Player = Readonly<{ id: string; z: number }>;
type Phase = 'first' | 'since';

/**
 * Where both pairs stand during the rallies of game 1 and after the plan was changed. Time answers "did my plan do anything":
 * over one game Standard, Aggression and Defence give 52, 60 and 36%. Balls met at the net do not: 45, 43 and 42% (docs/whole-court-1.md).
 */
export class NetTimer {
  private rally = [0, 0, 0, 0];
  private readonly sum: Record<Phase, number[]> = { first: [0, 0, 0, 0], since: [0, 0, 0, 0] };
  /** One tick of a rally in play. */
  tick(players: readonly Player[]) {
    for (const { id, z } of players) {
      const at = id === 'alex' || id === 'mateo' ? 0 : 2;
      if (Math.abs(z) <= AT_NET) this.rally[at]!++;
      this.rally[at + 1]!++;
    }
  }
  /** The rally is over and counts for this phase; without a phase it is only handed back. */
  end(phase?: Phase): NetTime {
    const rally = this.rally;
    if (phase) this.sum[phase] = this.sum[phase].map((n, i) => n + rally[i]!);
    this.rally = [0, 0, 0, 0];
    return pairs(rally);
  }
  read(phase: Phase): NetTime { return pairs(this.sum[phase]); }
}
const pairs = (n: readonly number[]): NetTime => ({ ours: [n[0]!, n[1]!], theirs: [n[2]!, n[3]!] });

/** Only the set just verified: positions are not in the save, so after a reload the result simply has no such line. */
let latest: readonly [matchId: string, time: NetTime] | undefined;
export function rememberNetTime(matchId: string, points: readonly { readonly net?: NetTime }[]) {
  const sum = [0, 0, 0, 0];
  for (const { net } of points) if (net) [...net.ours, ...net.theirs].forEach((n, i) => { sum[i]! += n; });
  latest = [matchId, pairs(sum)];
}
export const netTimeOf = (matchId: string | undefined): NetTime | undefined =>
  matchId !== undefined && latest?.[0] === matchId && latest[1].ours[1] > 0 && latest[1].theirs[1] > 0 ? latest[1] : undefined;
