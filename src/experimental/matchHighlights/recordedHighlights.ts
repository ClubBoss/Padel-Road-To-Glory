import { reviewLiveRecord, type LiveMatchRecord, type RecordedRallyInput } from '../liveSettlement/record';

export interface RallyClip {
  kind: 'decider'|'exchange';
  index: number;
  hits: number;
  end: number;
  winner: 'near'|'far';
  input: RecordedRallyInput;
}

/** Work only on the saved match. Exclude unscored service faults; never replace a loss with a win. */
export function recordedHighlights(record: LiveMatchRecord): RallyClip[] {
  const verified = reviewLiveRecord(record);
  if (!verified.ok || !verified.points.length) return [];
  const rows = verified.points.map((point, index) => ({
    index, hits:point.events.filter(e => e.kind === 'stroke').length,
    end:point.events.find(e=>e.kind==='point')?.tick ?? 0,
    winner:point.result.winner,
  }));
  const final = rows[rows.length-1]!;
  const longest = rows.reduce((best,row) => row.hits > best.hits ? row : best);
  const picks = [{kind:'decider' as const,...final},
    ...(longest.index!==final.index && longest.hits>=3 ? [{kind:'exchange' as const,...longest}] : [])];
  return picks.flatMap(clip => {
    const input=verified.rallyInput(clip.index);
    return input && clip.end>0 ? [{...clip,input}] : [];
  });
}
