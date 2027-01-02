import { titleGates } from '../liveSettlement/ratingLaws';
/** Unified Alpha TEST only (docs/unified-alpha-journey.md). Nothing here renders in any other career. English only for now. */
import { useRef, type ReactNode } from 'react';
import { ChevronLeft, Lock, Play } from 'lucide-react';
import { X3PairArt } from '../waveX3/X3PairArt';
import { AlphaClubTrail, AlphaRatingGate, AlphaRoundStatus, titlePrize } from './AlphaJourneyProgress';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { ROAD_SIZES, roadDraw, roadEnter, roadNext, roadOpponent, roadRounds } from '../longTerm/preCrownRoad';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { duetMatchdayBackdrop } from '../duetVisualExcellence/matchdayArt';
import { HeroFace } from '../heroLook/HeroFace';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import { visualWorldClubStage, visualWorldClubTrophy } from '../visualWorld/visualWorldAssets';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { eventName, kindOf, onRoad, roundName, useRoad, type RoadView } from './roadView';
import { useRating } from './ratingView';
import { stalled, stallHelps, type Help } from './alphaHelp';
import { PairField } from './PairField';
import { EventPoster, type PosterStep } from './EventPoster';
import { RaiseRating } from './RaiseRating';
import { openSheet } from './Sheet';
import { alphaRoadVoice } from './rivalPresentation';
import { RivalVoice } from './RivalVoice';
import './alphaGuide.css';

/** The road of this TEST: the only one whose clubs have a field of strength. */
export const alphaRoad = (view: RoadView | undefined): view is RoadView => Boolean(view?.career.roadV1?.field);
/** The open event whose round waits, while no set is prepared. */
/** The Championship final is left out: Match and Career already show it as the title set, with its plan and preparation. */
export const waitingRound = (view: RoadView | undefined) => alphaRoad(view) && onRoad(view) && roadNext(view.career)?.champion !== true ? view.career.roadV1!.active : undefined;

const PLANS = [['balanced', 'Standard'], ['net_pressure', 'Aggression'], ['patient_defense', 'Defence']] as const;
const courtOf = (chapter: number) => duetMatchdayBackdrop(chapter, true) ?? visualWorldClubStage(chapter)!;
const SHORT: Readonly<Record<string, string>> = { 'Quarter-final': 'Quarter', 'Semi-final': 'Semi', 'Round of 16': 'Last 16' };

/** Match and Career: the same round as Home, so the three screens never name different next sets. */
export function RoundCard({ plan, onPlan, onOrdinary, fullRoad, poster, compact, practice }: { plan: MatchPlan; onPlan(plan: MatchPlan): void; fullRoad?:boolean; poster?:boolean; compact?:boolean; practice?:ReactNode; /** Match only: an ordinary club set stays a free choice. */ onOrdinary?: () => void }) {
  const view = useRoad(), run = waitingRound(view);
  const next = run && roadNext(view!.career);
  if (!view || !run || !next) return null;
  const round = roundName(run.chapter, next.mark.round), rival = roadOpponent(view.career, run, run.wins.length);
  const speech = alphaRoadVoice(view.career, rival);
  if(poster){
    const won=run.wins.length,rounds=roadRounds(run.chapter);
    const steps:PosterStep[]=Array.from({length:rounds},(_,i)=>{const name=roundName(run.chapter,i);
      return {name,label:SHORT[name]??name,state:i<won?'won':i===won?'now':'later'};});
    return <section className="ag-poster" data-testid="alpha-round">
      <EventPoster compact={compact} backdrop={courtOf(run.chapter)} kicker={eventName(run)} title={round} steps={steps}
        stepsLabel={`Round ${won+1} of ${rounds} · ${ROAD_SIZES[run.chapter]} pairs`} pair={rival.name} note={kindOf(rival)}
        voice={speech&&<RivalVoice name={rival.name} speech={speech} testId="alpha-round-voice"/>}>
        <div className="ag-plans" role="group" aria-label="Game plan">{PLANS.map(([id,name])=><button key={id} type="button" className="x2-btn is-quiet" aria-pressed={plan===id} data-testid={`alpha-plan-${id}`} onClick={()=>onPlan(id)}>{name}</button>)}</div>
        <button type="button" className="x2-cta is-block" data-testid="alpha-round-play" disabled={view.disabled} onClick={()=>view.play(plan)}><Play size={18} aria-hidden="true"/> Play the {round.toLowerCase()}</button>
        {(onOrdinary||practice)&&<div className="ep-more">{onOrdinary&&<button type="button" className="x2-btn is-quiet" data-testid="alpha-round-ordinary" onClick={onOrdinary}>Club match instead</button>}{practice}</div>}
        <AlphaClubTrail career={view.career} fullRoad={fullRoad}/>
      </EventPoster>
    </section>;
  }

  return <section className="ag-round" data-testid="alpha-round">
    <AlphaClubTrail career={view.career} fullRoad={fullRoad}/>
    <p className="ag-eyebrow">{eventName(run)} · {round}</p>
    <div className="rd-rival"><X3PairArt name={rival.name} variant="chip" eager className="is-rival"/><strong>vs {rival.name}<small>{kindOf(rival)}</small></strong></div>
    {speech && <RivalVoice name={rival.name} speech={speech} testId="alpha-round-voice" />}
    <AlphaRoundStatus run={run}/>
    <div className="ag-plans" role="group" aria-label="Game plan">{PLANS.map(([id, name]) => <button key={id} type="button" className="x2-btn is-quiet" aria-pressed={plan === id} data-testid={`alpha-plan-${id}`} onClick={() => onPlan(id)}>{name}</button>)}</div>
    <button type="button" className="x2-cta is-block" data-testid="alpha-round-play" disabled={view.disabled} onClick={() => view.play(plan)}><Play size={18} aria-hidden="true" /> Play the {round.toLowerCase()}</button>
    {onOrdinary && <button type="button" className="x2-btn is-quiet" data-testid="alpha-round-ordinary" onClick={onOrdinary}>Play a club match instead</button>}
  </section>;
}

/** Between events: the road moves only through the next event, so Match leads with it, as Home does. */
export const roadDoorOpen = (view: RoadView | undefined) => alphaRoad(view) && onRoad(view) && !view.career.roadV1!.active;

/** Match, while an ordinary set is shown: the way back to the round or the event entry that waits. */
export function RoundBack({ onBack }: { onBack(): void }) {
  const view = useRoad(), run = waitingRound(view), next = run && roadNext(view!.career);
  if (roadDoorOpen(view)) return <button type="button" className="ag-back" data-testid="alpha-door-back" onClick={onBack}><ChevronLeft size={18} aria-hidden="true" /> Back to the road</button>;
  if (!run || !next) return null;
  return <button type="button" className="ag-back" data-testid="alpha-round-back" aria-label={`Back to the ${eventName(run)} ${roundName(run.chapter,next.mark.round).toLowerCase()}`} onClick={onBack}><ChevronLeft size={18} aria-hidden="true" /> Back to the {run.kind==='open'?'Knockout':'Championship'} {roundName(run.chapter, next.mark.round).toLowerCase()}</button>;
}

/**
 * Match, between events: the Championship, what it gives and whether the rating lets you in. Locked, the one step is to raise the
 * rating, by a club match or a Knockout tournament. Unlocked, the one step is to enter.
 */
export function RoadDoor({ onOrdinary, you, practice, poster }: { onOrdinary(): void; poster?:boolean; you?: { name: string; partnerId: string }; /** The way to Practice, kept on the same screen. */ practice?: ReactNode }) {
  const view = useRoad(), choice = useRef<HTMLDialogElement>(null);
  if (!roadDoorOpen(view)) return null;
  const { career, rating, disabled } = view!, club = career.cleared, need = titleGates(view!.law)[club]!, have=view!.qualificationRating??rating, title = have >= need;
  const size = ROAD_SIZES[club]!, rounds = roadRounds(club);
  // The draw the button enters: fixed by the career, the club and the event's number, so these are the pairs that will be there.
  const seats = title ? roadDraw(career, roadEnter(career.roadV1!, 'title', club).active!).filter(seat => seat.role !== 'player') : [];
  const partner = you && PARTNERS_CATALOG[you.partnerId as keyof typeof PARTNERS_CATALOG], trophy = visualWorldClubTrophy(club);
  const prize = titlePrize(club);
  if(poster)return <section className="ag-door ag-poster" data-testid="alpha-road-door" aria-label={eventName({kind:'title',chapter:club})}>
    <EventPoster backdrop={courtOf(club)} kicker={`${eventName({kind:'title',chapter:club}).replace(/ Championship$/,'')} · club ${club+1} of ${FRONTIERS.length}`} title="Championship" locked={!title}
      pair={FRONTIERS[club]!.champion.name} note={title?'The champions wait in the final':'The champions are waiting'}>
      <div className="ag-goal-card" data-testid="alpha-door-goal" data-open={title||undefined}>
        {title&&trophy&&<img src={trophy} alt="" width={34} height={34} decoding="async"/>}
        <span><span className="ag-goal-head"><strong>{title?'Championship unlocked':'Not enough rating'}</strong><b>{title?`Rating ${rating}`:`Rating ${rating} / ${need}`}</b></span>
          {!title&&<span className="ag-goal-bar" aria-hidden="true"><i style={{width:`${Math.min(have/need,1)*100}%`}}/></span>}
          {have!==rating&&<small>Best qualification rating {have} / {need}</small>}
          <small>{title?'':`${need-have} more to get in. `}Win it for {prize}.</small></span>
      </div>
      <p className="ag-door-how" data-testid="alpha-door-how">{size} pairs: win {rounds} sets in a row. One loss and you’re out.</p>
      {title?<button type="button" className="x2-cta is-block" data-testid="alpha-door-enter" disabled={disabled} onClick={()=>view!.enter('title')}>Enter the Championship</button>
        :<button type="button" className="x2-cta is-block" data-testid="alpha-door-raise" aria-haspopup="dialog" disabled={disabled} onClick={()=>openSheet(choice.current)}>Raise your rating</button>}
      <RaiseRating ref={choice} id="alpha-raise" open={title} size={size} rounds={rounds} disabled={disabled} onMatch={onOrdinary} onTournament={()=>view!.enter('open')} tournamentTestId="alpha-raise-tournament"/>
      <div className="ep-more">{title&&<button type="button" className="x2-btn is-quiet" data-testid="alpha-door-more" aria-haspopup="dialog" disabled={disabled} onClick={()=>openSheet(choice.current)}>Play for more rating</button>}{practice}</div>
      {title&&<PairField title={`Who is in · ${size} pairs`} pairs={seats.map(seat=>({id:seat.id,name:seat.name,featured:seat.role==='champion',note:seat.role==='champion'?'Champions':undefined}))}/>}
    </EventPoster>
  </section>;

  return <section className="ag-door" data-testid="alpha-road-door" aria-label={eventName({ kind: 'title', chapter: club })}>
    <header className="ag-door-hero" style={{ backgroundImage: `url("${duetMatchdayBackdrop(club, true) ?? visualWorldClubStage(club)}")` }}>
      <p className="ag-eyebrow">Club Championships · club {club + 1} of {FRONTIERS.length}</p>
      <h2>{eventName({ kind: 'title', chapter: club })}</h2>
      {you && partner && <div className="ag-door-pair" data-testid="alpha-door-pair">
        <HeroFace full alt="" decoding="async" /><img src={partnerPortrait(partner.id, true)} alt="" decoding="async" />
        <strong>{you.name} & {partner.name.split(' ')[0]}</strong>
      </div>}
    </header>
    <div className="ag-door-body">
      <div className="ag-goal-card" data-testid="alpha-door-goal" data-open={title || undefined}>
        {title ? trophy && <img src={trophy} alt="" width={34} height={34} decoding="async" /> : <Lock size={22} aria-hidden="true" />}
        <span><span className="ag-goal-head"><strong>{title ? 'Championship unlocked' : 'Not enough rating'}</strong><b>{title ? `Rating ${rating}` : `Rating ${rating} / ${need}`}</b></span>
          {!title && <span className="ag-goal-bar" aria-hidden="true"><i style={{ width: `${Math.min(have / need, 1) * 100}%` }} /></span>}
          {have!==rating&&<small>Best qualification rating {have} / {need}</small>}
          <small>{title ? `Win it for ${prize}.` : `${need - have} more to get in.`}</small></span>
      </div>
      {!title && <p className="ag-preview-prize">{trophy && <img src={trophy} alt="" width={40} height={40} decoding="async" />}<span>Win the Championship for <b>{prize}</b>.</span></p>}
      <p className="ag-door-how" data-testid="alpha-door-how">{size} pairs: win {rounds} sets in a row. One loss and you’re out.{title ? '' : ' The champions wait in the final.'}</p>
      <PairField title={title ? `Who is in · ${size} pairs` : 'Who is waiting'} pairs={title ? seats.map(seat => ({ id: seat.id, name: seat.name, featured: seat.role === 'champion',
        note: seat.role === 'champion' ? 'Champions' : undefined })) : [{ id: 'champion', name: FRONTIERS[club]!.champion.name, note: 'Champions', featured: true }]} />
      {title ? <button type="button" className="x2-cta is-block" data-testid="alpha-door-enter" disabled={disabled} onClick={() => view!.enter('title')}>Enter the Championship</button>
        : <button type="button" className="x2-cta is-block" data-testid="alpha-door-raise" aria-haspopup="dialog" disabled={disabled} onClick={() => openSheet(choice.current)}>Raise your rating</button>}
      <RaiseRating ref={choice} id="alpha-raise" open={title} size={size} rounds={rounds} disabled={disabled} onMatch={onOrdinary} onTournament={() => view!.enter('open')} tournamentTestId="alpha-raise-tournament" />
      <div className="ag-door-more">
        {title && <button type="button" className="x2-btn is-quiet ag-enter" data-testid="alpha-door-more" aria-haspopup="dialog" disabled={disabled} onClick={() => openSheet(choice.current)}>Play for more rating</button>}
        {practice}
      </div>
    </div>
  </section>;
}

/** Result: this TEST's road opens its Championship by rating only, so the club title meter says nothing here. */
export function AlphaResultGate() {
  const view = useRoad();
  if (!roadDoorOpen(view)) return null;
  const chapter = view!.career.cleared, need = titleGates(view!.law)[chapter]!;
  return <div className="ag-round" data-testid="alpha-result-gate"><AlphaRatingGate chapter={chapter} rating={view!.rating} law={view!.law} qualificationRating={view!.qualificationRating}/>
    <p className="ag-gate-gives">{(view!.qualificationRating??view!.rating) >= need ? 'Win it for' : `Reach ${need} to enter. It gives`} {titlePrize(chapter)}.</p></div>;
}

/** After a losing run: what is waiting to be used, each with the way to it. */
export function StallHelp({ state, rpg, disabled, onGo }: { state: DeltaState; rpg?: RpgState; disabled: boolean; onGo(to: Help['to'], keyboard: boolean): void }) {
  const view = useRoad(), ledger = useRating()?.ledger;
  const lost = alphaRoad(view) && ledger && !state.draft ? stalled(ledger.log) : undefined;
  if (lost === undefined) return null;
  const helps = stallHelps(state, rpg);
  return <section className="ag-stall" data-testid="alpha-stall" aria-label="What would help">
    <p className="ag-eyebrow">{lost} of your last 10 sets were lost</p>
    {helps.length ? <ul>{helps.map(help => <li key={help.id} data-testid={`alpha-help-${help.id}`}>
      <span><b>{help.title}</b><small>{help.why}</small></span>
      <button type="button" className="x2-btn is-quiet" disabled={disabled} onClick={e => onGo(help.to, e.detail === 0)}>{help.button}</button>
    </li>)}</ul> : <p>Your skills, training and gear are all in use. Try another game plan, or a pair you do better against.</p>}
  </section>;
}
