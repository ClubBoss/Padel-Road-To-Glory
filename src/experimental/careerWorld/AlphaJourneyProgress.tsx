import { titleGates, type RatingLawId } from '../liveSettlement/ratingLaws';
/** Presentation of authenticated career progress only; no event admission or gameplay actions. */
import { Check, Trophy } from 'lucide-react';
import type { CSSProperties } from 'react';
import type { CupProgress } from '../careerReputation/model';
import { DUET_CLUB_EMBLEMS } from '../duetVisualExcellence/careerArt';
import { ROAD_SIZES, roadRounds, type RoadCareer, type RoadRun } from '../longTerm/preCrownRoad';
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

const CLUB_GEOGRAPHY=['Hometown','Hill country','Coastal academy','Premier arena'] as const;
function ClubMarkers({cleared,geography=false}:{cleared:number;geography?:boolean}) {
  return <ol className="aj-trail aj-trail-clubs" data-testid="alpha-road-progress" aria-label="Club Championships">
    {FRONTIERS.map((club,i) => {
      const status=i<cleared?'won':i===cleared?'now':'later';
      return <li key={club.id} data-state={status} aria-current={status==='now'?'step':undefined}
        aria-label={club.name.split('· ')[1] + `, ${ROAD_SIZES[i]} pairs, ${status==='now'?'current club':status==='won'?'title won':'later'}`}>
        <span className="aj-trail-art"><img src={DUET_CLUB_EMBLEMS[i]} alt="" width={28} height={28} decoding="async"/>{status==='won'&&<Check size={13} aria-hidden="true"/>}</span>
        <strong>{CLUB_SHORT[i]}</strong><small>{geography?CLUB_GEOGRAPHY[i]:ROAD_SIZES[i]+' pairs'}</small>
      </li>;
    })}
  </ol>;
}
/** Same read-only Career route, expanded only on its existing Career surface. */
export function AlphaClubTrail({career,fullRoad=false}:{career:RoadCareer;fullRoad?:boolean}) {
  if(!career.roadV1?.field||career.cleared>=FRONTIERS.length)return null;
  if(!fullRoad)return <ClubMarkers cleared={career.cleared}/>;
  return <div className="aj-full-route" data-testid="alpha-full-road">
    <ClubMarkers cleared={career.cleared} geography/>
    <p>Then the world circuit · titles and rating unlock the road</p>
    <ol className="aj-trail aj-trail-future-cups" aria-label="Future World Cups; all locked until earned qualification">
      {CUP_CHAIN.map((id,i)=><li key={id} data-state="later" aria-label={CUPS[i]+' Cup, later'}>
        <span className="aj-trail-art"><img src={tourCupArt(id)} alt="" width={24} height={24} decoding="async"/></span><strong>{CUPS[i]}{id==='world'?' · Crown':''}</strong>
      </li>)}
    </ol>
  </div>;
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

export function AlphaRatingGate({chapter,rating,law,qualificationRating}:{chapter:number;rating:number;law?:RatingLawId;qualificationRating?:number}) {
  const need=titleGates(law)[chapter]!, have=qualificationRating??rating;
  return <div className="aj-rating" data-testid="alpha-rating-gate">
    <div><strong>{have>=need?'Championship unlocked':'Championship locked'}</strong><b>{have>=need?`Rating ${rating}`:`Rating ${rating} / ${need}`}</b></div>
    {have!==rating&&<small>Best qualification rating {have} / {need}</small>}
    <span className="aj-rating-bar" role="img" aria-label={`${have!==rating?'Qualification rating':'Rating'} ${have} of ${need}`} style={{'--aj-progress':`${Math.max(0,Math.min(have/need,1))*100}%`} as CSSProperties}><i/></span>
  </div>;
}

/** Current *road* progress, not the active event's round. The latter remains in EventSet/Ticket. */
export function AlphaWorldTrail({cups,mastery,clubTitles}:{cups:CupProgress;mastery?:Pick<PairList,'round'|'beaten'|'of'|'total'>;clubTitles?:number}) {
  const division=cups.division;
  const steps=[
    ...CUP_CHAIN.map((id,i)=>({id,label:CUPS[i]!,name:id==='world'&&cups.titles.world?'World Cup · Crown':`${CUPS[i]} Cup`,won:Boolean(cups.titles[id])})),
    ...DIVISIONS.map(div=>({id:`league-${div}`,label:ROMAN[div],name:`World League ${ROMAN[div]}`,won:Boolean(division?.open&&division.div<div)})),
  ];
  const next=steps.findIndex(s=>!s.won),cup=next>=0&&next<CUP_CHAIN.length?CUP_CHAIN[next]:undefined;
  const gate=cup&&cups.gate?.tier===cup?cups.gate:undefined, ratingGate=cup&&cups.ratingGate?.tier===cup?cups.ratingGate:undefined;
  const line=next===-1?'World League complete':cup
    ? ratingGate&&!ratingGate.earned ? 'Road: '+steps[next]!.name+' · Best qualification rating '+ratingGate.have+'/'+ratingGate.need : gate ? `Road: ${steps[next]!.name} · ${cups.defended??0}/${gate.need} Arena title wins`
      : `Road: ${steps[next]!.name}${cups.open.includes(cup)?' available':''}`
    : division?.open&&division.div!==0&&cups.ratingJourney ? 'Optional World League '+ROMAN[division.div]+' · '+division.have+'/'+division.need+' wins'
    : division?.open&&division.div!==0 ? `Road: World League ${ROMAN[division.div]} · ${division.have}/${division.need} wins`
      : `Road: ${steps[next]!.name}`;
  const renderStep=(step:typeof steps[number],i:number)=>{
    const state=step.won?'won':i===next?'now':'later',art=tourCupArt(step.id);
    return <li key={step.id} data-state={state} aria-current={state==='now'?'step':undefined} aria-label={step.name+', '+(step.won?'won':state==='now'?'next goal':'later')}>
      <span className="aj-trail-art">{art?<img src={art} alt="" width={24} height={24} decoding="async"/>:<Trophy size={21} aria-hidden="true"/>}{step.won&&<Check size={12} aria-hidden="true"/>}</span><strong>{step.label}</strong>
    </li>;
  };
  return <div className="aj-world" data-testid="alpha-world-progress">
    {cups.ratingJourney&&clubTitles!==undefined&&<div className="aj-full-route" data-testid="alpha-full-road-completed-clubs"><p>Club Championships</p><ClubMarkers cleared={clubTitles} geography/></div>}
    <p>{line}</p>
    {ratingGate&&(!ratingGate.earned||ratingGate.current<ratingGate.need)&&<p data-testid="alpha-world-rating-gate">Current rating {ratingGate.current} · {ratingGate.earned?'Qualification retained · Best '+ratingGate.have:'Reach '+ratingGate.need}</p>}
    {Boolean(cups.titles.world)&&<p data-testid="alpha-earned-world-crown"><strong>World Cup · Crown Champion</strong></p>}
    {cups.ratingJourney?<div className="aj-rating-circuit" data-testid="alpha-rating-circuit">
      <ol className="aj-trail aj-trail-cups" aria-label="Main world route: four Cups">{steps.slice(0,CUP_CHAIN.length).map(renderStep)}</ol>
      <div className="aj-optional-league"><small>Optional · World League</small><ol className="aj-trail aj-trail-divisions" aria-label="Optional World League divisions">{steps.slice(CUP_CHAIN.length).map((step,i)=>renderStep(step,i+CUP_CHAIN.length))}</ol></div>
    </div>:<ol className="aj-trail aj-trail-world" aria-label="World road: four cups and three league divisions">
      {steps.map(renderStep)}
    </ol>}
    {next===-1&&mastery&&<p className="aj-world-mastery" data-testid="alpha-world-mastery">
      {mastery.total===mastery.of*LIST_ROUNDS?'World rivals complete':`World rivals · Round ${mastery.round}/${LIST_ROUNDS} · ${mastery.beaten}/${mastery.of} pairs`}
      <small>{mastery.total}/{mastery.of*LIST_ROUNDS} challenges complete</small>
    </p>}
  </div>;
}
