import {
  DELTA_ARENA_EVENTS, DELTA_PLANS, DELTA_TOUR_FORMATS, deltaTourFeatured,
  type DeltaTourJournal, type DeltaTourRound, type DeltaTourState, type DeltaTourTier,
} from './deltaEngine';

export function completedTourJournalEnabled(search: string) {
  const query = new URLSearchParams(search);
  const flags = query.getAll('tourJournal1');
  return flags.length === 1 && flags[0] === '1' && !query.has('offline') && !query.has('localoffline');
}

export const TOUR_TIERS = ['regular','elite'] as const;
const record = (raw: unknown): Record<string,unknown> | undefined =>
  raw && typeof raw === 'object' && !Array.isArray(raw) ? raw as Record<string,unknown> : undefined;
const keysAre = <T extends string>(raw: Record<string,unknown>, known: readonly T[]) =>
  Object.keys(raw).every(key => known.some(value => value === key));

export function readTourJournal(tour: DeltaTourState, matchSeq: number, winOnly = false): DeltaTourJournal | undefined {
  const raw = record(tour.latest);
  if (!raw || !keysAre(raw,TOUR_TIERS)) return;
  const sanitized: DeltaTourJournal = {};
  const ranges: {first:number; last:number}[] = [];
  for (const tier of TOUR_TIERS) {
    if (!Object.hasOwn(raw,tier)) continue;
    const group = record(raw[tier]);
    if (!group || !keysAre(group,DELTA_TOUR_FORMATS)) return;
    for (const format of DELTA_TOUR_FORMATS) {
      if (!Object.hasOwn(group,format)) continue;
      const item = record(group[format]);
      const aggregate = tier === 'elite' ? tour.eliteCompleted?.[format] : tour.completed[format];
      const ordinal = item?.ordinal;
      if (!aggregate || typeof ordinal !== 'number' || !Number.isSafeInteger(ordinal) || ordinal < 1 || ordinal > aggregate ||
          !item || !Array.isArray(item.rounds) ||
          item.rounds.length !== DELTA_ARENA_EVENTS.length) return;
      const rounds: DeltaTourRound[] = [];
      for (const rawRound of item.rounds) {
        const round = record(rawRound);
        if (!round) return;
        const event = DELTA_ARENA_EVENTS.find(value => value === round.event);
        const tactic = DELTA_PLANS.find(value => value === round.tactic);
        const seq = round.seq;
        if (!event || !tactic || typeof seq !== 'number' || !Number.isSafeInteger(seq) || seq > matchSeq ||
            seq <= (rounds.at(-1)?.seq ?? 0) || rounds.some(saved => saved.event === event)) return;
        rounds.push({event,tactic,seq});
      }
      if (format === 'styles' && !winOnly) {
        // The completed count at the time of opening this Styles circuit was
        // precisely one below its ordinal, regardless of current other totals.
        const featured = deltaTourFeatured({completed:{styles:ordinal-1,mastery:0}});
        if (new Set(rounds.map(round=>round.tactic)).size !== rounds.length ||
            rounds.some(round=>round.event === featured.event && round.tactic === featured.usualPlan)) return;
      }
      const first = rounds[0]!.seq, last = rounds.at(-1)!.seq;
      if (ranges.some(other=>first <= other.last && other.first <= last) ||
          (tour.active?.rounds[0] && last >= tour.active.rounds[0].seq)) return;
      ranges.push({first,last});
      (sanitized[tier] ??= {})[format] = {ordinal,rounds};
    }
  }
  return ranges.length ? sanitized : undefined;
}

export function completedTourEntries(tour: DeltaTourState | undefined) {
  return TOUR_TIERS.flatMap((tier: DeltaTourTier) => DELTA_TOUR_FORMATS.flatMap(format=>{
    const completion = tour?.latest?.[tier]?.[format];
    return completion ? [{tier,format,...completion}] : [];
  })).sort((a,b)=>(b.rounds.at(-1)?.seq ?? 0)-(a.rounds.at(-1)?.seq ?? 0));
}
