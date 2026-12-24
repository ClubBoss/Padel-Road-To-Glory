import { reviewLiveRecord, type LiveMatchRecord, type RecordedRallyInput } from '../liveSettlement/record';
import { criticalPriority, criticalRally, type CriticalRally } from './criticalRally';

export interface RallyClip {
  kind: 'decider'|'exchange'|'critical';
  index: number;
  hits: number;
  end: number;
  winner: 'near'|'far';
  input: RecordedRallyInput;
  critical?:CriticalRally;
}

/** Work only on the saved match. Exclude unscored service faults; never replace a loss with a win. */
export function recordedHighlights(record:LiveMatchRecord, showCritical=false):RallyClip[] {
  const verified=reviewLiveRecord(record,showCritical);
  if (!verified.ok || !verified.points.length) return [];
  const rows=verified.points.map((point,index)=>{
    const end=point.events.find(e=>e.kind==='point')?.tick??0;
    const input=verified.rallyInput(index);
    const critical=showCritical && input?.inputs.length && point.result.reason!=='service_fault'
      ? criticalRally(verified.opening(index),point.events,end) : undefined;
    return { index,hits:point.events.filter(e=>e.kind==='stroke').length,end,winner:point.result.winner,input,critical };
  });
  const final=rows[rows.length-1]!;
  const longest=rows.reduce((best,row)=>row.hits>best.hits?row:best);
  type Row=typeof final;
  const picks:{kind:RallyClip['kind'];row:Row}[]=[{kind:'decider',row:final}];
  if (longest.index!==final.index && longest.hits>=3) picks.push({kind:'exchange',row:longest});
  const chosen=rows.filter(row=>!picks.some(p=>p.row.index===row.index)).reduce<Row|undefined>((best,row)=>row.critical &&
    (!best?.critical || criticalPriority(row.critical)>criticalPriority(best.critical)) ? row : best,undefined);
  // Same rally already on the menu? Annotate it rather than rendering a duplicate option.
  if (chosen) picks.push({kind:'critical',row:chosen});
  return picks.flatMap(({kind,row:{index,hits,end,winner,input,critical}})=>
    input && end>0 ? [{kind,index,hits,end,winner,input,...(critical?{critical}:{})}] : []);
}
