/** Presentation of authenticated career progress only; no event admission or gameplay actions. */
import { Check, Trophy } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { CupProgress } from '../careerReputation/model';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { ROAD_SIZES, ROAD_TITLE_AT, roadRounds, type RoadCareer, type RoadRun } from '../longTerm/preCrownRoad';
import { tourCupArt } from '../visualWorld/visualWorldAssets';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CUP_CHAIN } from './season';
import { LIST_ROUNDS, type PairList } from './ladder';
import './alphaJourneyProgress.css';

const CLUB_SHORT = ['Municipal','Regional','Coastal','Arena'] as const;
const CUPS = ['Open','Regional','National','World'] as const;
const DIVISIONS = [3,2,1] as const;
const ROMAN = {3:'III',2:'II',1:'I'} as const;

/** What winning a club's Championship gives, said the same way on every screen. */
export const titlePrize = (chapter: number) => chapter < FRONTIERS.length - 1 ? 'the club title and the next club' : 'the Arena title and access to world competition';

export function AlphaClubTrail({career}:{career:RoadCareer}) {
  if (!career.roadV1?.field || career.cleared >= FRONTIERS.length) return null;
  return <ol className="aj-trail aj-trail-clubs" data-testid="alpha-road-progress" aria-label="Club Championships">
    {FRONTIERS.map((club,i) => {
      const status=i<career.cleared?'won':i===career.cleared?'now':'later';
      return <li key={club.id} data-state={status} aria-current={status==='now'?'step':undefined}
        aria-label={club.name.split('· ')[1] + `, ${ROAD_SIZES[i]} pairs, ${status==='now'?'current club':status==='won'?'title won':'later'}`}>
        <span className="aj-trail-art"><img src={DUET_CLUB_EMBLEMS[i]} alt="" width={28} height={28} decoding="async"/>{status==='won'&&<Check size={13} aria-hidden="true"/>}</span>
        <strong>{CLUB_SHORT[i]}</strong><small>{ROAD_SIZES[i]} pairs</small>
      </li>;
    })}
  </ol>;
}

export function AlphaRoundStatus({run}:{run:RoadRun}) {
  const rounds=roadRounds(run.chapter),won=run.wins.length;
  return <div className="aj-round-progress" data-testid="alpha-round-progress">
    <span>Round {won+1} of {rounds} · {ROAD_SIZES[run.chapter]} pairs</span>
    <ol aria-label={`${won} rounds won, round ${won+1} of ${rounds}`}>
      {Array.from({length:rounds},(_,i)=><li key={i} data-state={i<won?'won':i===won?'now':'later'} aria-current={i===won?'step':undefined}>{i<won?<Check size={13} aria-hidden="true"/>:i+1}</li>)}
    </ol>
  </div>;
}

export function AlphaRatingGate({chapter,rating}:{chapter:number;rating:number}) {
  const need=ROAD_TITLE_AT[chapter]!;
  return <div className="aj-rating" data-testid="alpha-rating-gate">
    <div><strong>{rating>=need?'Championship unlocked':'Championship locked'}</strong><b>{rating>=need?`Rating ${rating}`:`Rating ${rating} / ${need}`}</b></div>
    <span className="aj-rating-bar" role="img" aria-label={`Rating ${rating} of ${need}`} style={{'--aj-progress':`${Math.max(0,Math.min(rating/need,1))*100}%`} as CSSProperties}><i/></span>
  </div>;
}

/** Current *road* progress, not the active event's round. The latter remains in EventSet/Ticket. */
export function AlphaWorldTrail({cups,mastery}:{cups:CupProgress;mastery?:Pick<PairList,'round'|'beaten'|'of'|'total'>}) {
  const division=cups.division;
  const steps=[
    ...CUP_CHAIN.map((id,i)=>({id,label:CUPS[i]!,name:id==='world'&&cups.titles.world?'World Cup · Crown':`${CUPS[i]} Cup`,won:Boolean(cups.titles[id])})),
    ...DIVISIONS.map(div=>({id:`league-${div}`,label:ROMAN[div],name:`World League ${ROMAN[div]}`,won:Boolean(division?.open&&division.div<div)})),
  ];
  const next=steps.findIndex(s=>!s.won),cup=next>=0&&next<CUP_CHAIN.length?CUP_CHAIN[next]:undefined;
  const gate=cup&&cups.gate?.tier===cup?cups.gate:undefined;
  const line=next===-1?'World League complete':cup
    ? gate ? `Road: ${steps[next]!.name} · ${cups.defended??0}/${gate.need} Arena title wins`
      : `Road: ${steps[next]!.name}${cups.open.includes(cup)?' available':''}`
    : division?.open&&division.div!==0 ? `Road: World League ${ROMAN[division.div]} · ${division.have}/${division.need} wins`
      : `Road: ${steps[next]!.name}`;
  return <div className="aj-world" data-testid="alpha-world-progress">
    <p>{line}</p>
    {Boolean(cups.titles.world)&&<p data-testid="alpha-earned-world-crown"><strong>World Cup · Crown Champion</strong></p>}
    <ol className="aj-trail aj-trail-world" aria-label="World road: four cups and three league divisions">
      {steps.map((step,i)=>{const state=step.won?'won':i===next?'now':'later',art=tourCupArt(step.id);
        return <li key={step.id} data-state={state} aria-current={state==='now'?'step':undefined} aria-label={step.name+', '+(step.won?'won':state==='now'?'next goal':'later')}>
          <span className="aj-trail-art">{art?<img src={art} alt="" width={24} height={24} decoding="async"/>:<Trophy size={21} aria-hidden="true"/>}{step.won&&<Check size={12} aria-hidden="true"/>}</span><strong>{step.label}</strong>
        </li>;})}
    </ol>
    {next===-1&&mastery&&<p className="aj-world-mastery" data-testid="alpha-world-mastery">
      {mastery.total===mastery.of*LIST_ROUNDS?'World rivals complete':`World rivals · Round ${mastery.round}/${LIST_ROUNDS} · ${mastery.beaten}/${mastery.of} pairs`}
      <small>{mastery.total}/{mastery.of*LIST_ROUNDS} challenges complete</small>
    </p>}
  </div>;
}
