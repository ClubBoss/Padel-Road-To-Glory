import { reviewLiveRecord, type LiveMatchRecord, type RecordedRallyInput } from '../liveSettlement/record';
import { criticalPriority, criticalRally, type CriticalRally } from './criticalRally';
import { analyzePointMoment, type RallyStory } from './rallyStory';

export interface RallyClip {
  kind: 'decider'|'exchange'|'critical'|'glass'|'winner';
  index: number;
  hits: number;
  end: number;
  winner: 'near'|'far';
  input: RecordedRallyInput;
  critical?:CriticalRally;
  story?:RallyStory;
}

/** Work only on the saved match. Exclude unscored service faults; never replace a loss with a win. */
export function recordedHighlights(record:LiveMatchRecord, showCritical=false, includeMoments=false):RallyClip[] {
  const verified=reviewLiveRecord(record,showCritical);
  if (!verified.ok || !verified.points.length) return [];
  const [mia,leo]=record.setup.rivalName.split(' & ');
  const names={alex:record.setup.athletes[0].name,mateo:record.setup.athletes[1].name,mia:mia??record.setup.rivalName,leo:leo??record.setup.rivalName};
  const rows=verified.points.map((point,index)=>{
    const end=point.events.find(e=>e.kind==='point')?.tick??0;
    const input=verified.rallyInput(index);
    const critical=showCritical && input?.inputs.length && point.result.reason!=='service_fault'
      ? criticalRally(verified.opening(index),point.events,end) : undefined;
    const story=analyzePointMoment(point.events,point.result.winner,point.result.reason,names);
    return { index,hits:point.events.filter(e=>e.kind==='stroke').length,end,winner:point.result.winner,reason:point.result.reason,input,critical,story };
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
  if (includeMoments) {
    const unused=()=>rows.filter(row=>!picks.some(p=>p.row.index===row.index) && row.reason!=='service_fault');
    const glass=unused().filter(r=>r.story.glassRecoveries>0 && r.hits>=3).sort((a,b)=>b.story.glassRecoveries-a.story.glassRecoveries || b.hits-a.hits)[0];
    if (glass) picks.push({kind:'glass',row:glass});
    const bestWinner=unused().filter(r=>r.story.tag==='winner').sort((a,b)=>Number(b.winner===record.outcome.winner)-Number(a.winner===record.outcome.winner) || b.story.peakKmh-a.story.peakKmh || b.hits-a.hits)[0];
    if (bestWinner) picks.push({kind:'winner',row:bestWinner});
  }
  return picks.flatMap(({kind,row:{index,hits,end,winner,input,critical,story}})=>
    input && end>0 ? [{kind,index,hits,end,winner,input,...(critical?{critical}:{}),story}] : []);
}
