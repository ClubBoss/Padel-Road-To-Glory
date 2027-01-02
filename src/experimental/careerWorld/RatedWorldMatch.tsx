/** Long-rating TEST presentation: only the authority's legal, fixed-seed pairs.
 * Selecting a row is local UI state, never a reservation, match or reward. */
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { ratedWorldChoices } from '../longTerm/ratedWorldChoices';
import type { DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import './ratedWorldMatch.css';
export type RatedWorldView=NonNullable<ReturnType<typeof ratedWorldChoices>>;
export type RatedWorldPair=RatedWorldView['pairs'][number];
export type RatedWorldControls={view:RatedWorldView;prepare(id:string,plan:MatchPlan,side?:'left'|'right'):Promise<DeltaState|undefined>};
const STYLE={power:'Power finishers',agility:'Glass retrievers',control:'Lob tacticians'} as const;
const STAGE={local:'Championship',open:'Open Cup',regional:'Regional Cup',national:'National Cup',world:'World Cup'} as const;
const PLANS=[['balanced','Standard'],['net_pressure','Aggression'],['patient_defense','Defence']] as const;
export function selectedRatedPair(view:RatedWorldView|undefined,id?:string):RatedWorldPair|undefined{
  return view?.available?(view.pairs.find(p=>p.id===id)??view.pairs.find(p=>p.id===view.recommendedId)):undefined;
}
/** A finite shortlist contains only admitted IDs, with some real style variety;
 * the authority's recommendation is first and no completion quota exists. */
export function ratedAlternatives(view:RatedWorldView,selected:string):readonly RatedWorldPair[]{
  if(!view.available)return [];
  const options=view.pairs.filter(p=>p.id!==selected);
  if('law' in view&&view.law==='world-comparable-elo'){
    const near=options.filter(p=>'comparable' in p&&p.comparable), outside=options.filter(p=>!('comparable' in p)||!p.comparable);
    return [...near,...outside].slice(0,3);
  }
  const out:RatedWorldPair[]=[];
  const add=(p:RatedWorldPair|undefined)=>{if(p&&!out.some(q=>q.id===p.id)&&out.length<4)out.push(p);};
  add(options.find(p=>p.id===view.recommendedId));
  for(const style of Object.keys(STYLE) as (keyof typeof STYLE)[])add(options.find(p=>p.cohort===view.stage&&p.style===style));
  for(const p of options){add(p);if(out.length>=4)break;}
  return out;
}
const stakeText=(p:RatedWorldPair)=>'Win +'+p.stakes.win+' · Loss '+(p.stakes.loss===0?'0':'−'+Math.abs(p.stakes.loss));
export function RatedWorldMatch({view,pair,rating,plan,onPlan,onSelect,onPlay,onOther,onTournament,qualification,compact=false,disabled,side,onSide}:{
  view:RatedWorldView;pair:RatedWorldPair;rating:number;plan:MatchPlan;onPlan?:(p:MatchPlan)=>void;onSelect?:(id:string)=>void;onPlay:()=>void;onOther?:()=>void;onTournament?:()=>void;qualification?:{have:number;need:number};compact?:boolean;disabled:boolean;side?:'left'|'right';onSide?:(side:'left'|'right')=>void
}){
  if(!view.available||!view.pairs.some(p=>p.id===pair.id))return null;
  const other=ratedAlternatives(view,pair.id);
  const comparable='law' in view&&view.law==='world-comparable-elo', local=view.stage==='local';
  const unranked=comparable&&'comparable' in pair&&!pair.comparable;
  const venue=local&&'clubIndex' in view&&view.clubIndex!==undefined?FRONTIERS[view.clubIndex]?.name.split('· ')[1]:undefined;
  return <section className={compact&&comparable?"rw-match rw-home":"rw-match"} data-testid="rated-world-match" aria-label={comparable?"Choose an opponent":"Rated world match"}>
    <header><small>{local?(venue??'Club circuit'):'World circuit'} · towards {STAGE[view.stage]}</small><b>{pair.id===view.recommendedId?'Recommended':'Selected'}</b></header>
    <strong className="rw-rival" data-testid="rated-world-pair">{pair.name}</strong>
    <p className="rw-style">{STYLE[pair.style]}{!local&&<> · {STAGE[pair.cohort]} group</>}</p>
    <div className="rw-ratings" aria-label={'Your rating '+rating+', opponent reference '+pair.reference}>
      <span>Your rating <b>{rating}</b></span><span>Pair reference <b>{pair.reference}</b></span>
    </div>
    <p className="rw-stakes" data-testid="rated-world-stakes">{unranked?'Unranked · no rating':stakeText(pair)}{!unranked&&pair.stakes.win===0&&<small> · No rating for a win</small>}{comparable&&!unranked&&pair.stakes.win>0&&pair.stakes.loss===0&&<small> · Newcomer protected</small>}</p>
    {qualification&&<p className="rw-qualification" data-testid="rated-world-qualification">{STAGE[view.stage]}: {qualification.have}/{qualification.need}{qualification.have!==rating&&<> · Best qualification rating</>}</p>}
    {!compact&&<>
      {onSelect&&other.length>0&&<details className="rw-alternatives"><summary>Choose another pair</summary>
        <ul>{other.map(p=><li key={p.id}><button type="button" disabled={disabled} data-testid={'rated-world-select-'+p.id} onClick={()=>onSelect(p.id)}><span><strong>{p.name}</strong><small>{STYLE[p.style]} · {p.reference}</small></span><small>{comparable&&'comparable' in p&&!p.comparable?'Unranked · no rating':stakeText(p)}</small></button></li>)}</ul>
      </details>}
      {onPlan&&<div className="rw-plans" role="group" aria-label="Game plan">{PLANS.map(([id,label])=><button key={id} type="button" disabled={disabled} className="x2-btn is-quiet" aria-pressed={plan===id} onClick={()=>onPlan(id)}>{label}</button>)}</div>}
      {onSide&&<div className="rw-plans rw-side" role="group" aria-label="Court side">{(['left','right'] as const).map(s=><button key={s} type="button" disabled={disabled} className="x2-btn is-quiet" aria-pressed={side===s} onClick={()=>onSide(s)}>{s==='left'?'Left side':'Right side'}</button>)}</div>}
    </>}
    <button type="button" className="x2-cta is-block" disabled={disabled} data-testid="rated-world-play" onClick={onPlay}>{compact?'Prepare match':'Play set'}</button>
    {!compact&&onTournament&&<button type="button" className="x2-btn is-quiet rw-other" disabled={disabled} onClick={onTournament}>Enter a Knockout</button>}
    {!compact&&onOther&&<button type="button" className="x2-btn is-quiet rw-other" disabled={disabled} data-testid="rated-world-other" onClick={onOther}>Other matches &amp; practice</button>}
  </section>;
}
