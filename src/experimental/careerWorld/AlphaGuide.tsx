/** Unified Alpha TEST only (docs/unified-alpha-journey.md). Nothing here renders in any other career. English only for now. */
import { Play } from 'lucide-react';
import { X3PairArt } from '../waveX3/X3PairArt';
import { AlphaClubTrail, AlphaRatingGate, AlphaRoundStatus } from './AlphaJourneyProgress';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { ROAD_SIZES, ROAD_TITLE_AT, roadNext, roadOpponent } from '../longTerm/preCrownRoad';
import { eventName, kindOf, onRoad, roundName, useRoad, type RoadView } from './roadView';
import { useRating } from './ratingView';
import { stalled, stallHelps, type Help } from './alphaHelp';
import './alphaGuide.css';

/** The road of this TEST: the only one whose clubs have a field of strength. */
export const alphaRoad = (view: RoadView | undefined): view is RoadView => Boolean(view?.career.roadV1?.field);
/** The open event whose round waits, while no set is prepared. */
/** The Championship final is left out: Match and Career already show it as the title set, with its plan and preparation. */
export const waitingRound = (view: RoadView | undefined) => alphaRoad(view) && onRoad(view) && roadNext(view.career)?.champion !== true ? view.career.roadV1!.active : undefined;

const PLANS = [['balanced', 'Standard'], ['net_pressure', 'Aggression'], ['patient_defense', 'Defence']] as const;

/** Match and Career: the same round as Home, so the three screens never name different next sets. */
export function RoundCard({ plan, onPlan, onOrdinary }: { plan: MatchPlan; onPlan(plan: MatchPlan): void; /** Match only: an ordinary club set stays a free choice. */ onOrdinary?: () => void }) {
  const view = useRoad(), run = waitingRound(view);
  const next = run && roadNext(view!.career);
  if (!view || !run || !next) return null;
  const round = roundName(run.chapter, next.mark.round), rival = roadOpponent(view.career, run, run.wins.length);
  return <section className="ag-round" data-testid="alpha-round">
    <AlphaClubTrail career={view.career}/>
    <p className="ag-eyebrow">{eventName(run)} · {round}</p>
    <div className="rd-rival"><X3PairArt name={rival.name} variant="chip" eager className="is-rival"/><strong>vs {rival.name}<small>{kindOf(rival)}</small></strong></div>
    <AlphaRoundStatus run={run}/>
    <div className="ag-plans" role="group" aria-label="Game plan">{PLANS.map(([id, name]) => <button key={id} type="button" className="x2-btn is-quiet" aria-pressed={plan === id} data-testid={`alpha-plan-${id}`} onClick={() => onPlan(id)}>{name}</button>)}</div>
    <button type="button" className="x2-cta is-block" data-testid="alpha-round-play" disabled={view.disabled} onClick={() => view.play(plan)}><Play size={18} aria-hidden="true" /> Play the {round.toLowerCase()}</button>
    {onOrdinary && <button type="button" className="x2-btn is-quiet" data-testid="alpha-round-ordinary" onClick={onOrdinary}>Play an ordinary club set instead</button>}
  </section>;
}

/** Between events: the road moves only through the next event, so Match leads with it, as Home does. */
export const roadDoorOpen = (view: RoadView | undefined) => alphaRoad(view) && onRoad(view) && !view.career.roadV1!.active;

/** Match, while an ordinary set is shown: the way back to the round or the event entry that waits. */
export function RoundBack({ onBack }: { onBack(): void }) {
  const view = useRoad(), run = waitingRound(view), next = run && roadNext(view!.career);
  if (roadDoorOpen(view)) return <div className="ag-round"><button type="button" className="x2-btn is-quiet ag-enter" data-testid="alpha-door-back" onClick={onBack}>Back to the road</button></div>;
  if (!run || !next) return null;
  return <div className="ag-round"><button type="button" className="x2-btn is-quiet ag-enter" data-testid="alpha-round-back" aria-label={`Back to the ${eventName(run)} ${roundName(run.chapter,next.mark.round).toLowerCase()}`} onClick={onBack}>Back to the {run.kind==='open'?'Open':'Championship'} {roundName(run.chapter, next.mark.round).toLowerCase()}</button></div>;
}

/** Match, between events: the same single next step as Home; an ordinary set counts for rating and stays a free choice. */
export function RoadDoor({ onOrdinary }: { onOrdinary(): void }) {
  const view = useRoad();
  if (!roadDoorOpen(view)) return null;
  const { career, rating, disabled } = view!, need = ROAD_TITLE_AT[career.cleared]!, title = rating >= need;
  return <section className="ag-round" data-testid="alpha-road-door">
    <p className="ag-eyebrow">Road to the Crown · club {career.cleared + 1}</p>
    <strong>{title ? 'The Championship is open' : 'Next: a club Open'}</strong>
    <AlphaRatingGate chapter={career.cleared} rating={rating}/>
    <button type="button" className="x2-cta is-block" data-testid="alpha-door-enter" disabled={disabled} onClick={() => view!.enter(title ? 'title' : 'open')}>
      {title ? 'Enter the Championship' : `Enter an Open · ${ROAD_SIZES[career.cleared]} pairs`}</button>
    <button type="button" className="x2-btn is-quiet" data-testid="alpha-door-ordinary" onClick={onOrdinary}>Play an ordinary club set instead</button>
  </section>;
}

/** Result: this TEST's road opens its Championship by rating only, so the club title meter says nothing here. */
export function AlphaResultGate() {
  const view = useRoad();
  if (!roadDoorOpen(view)) return null;
  return <div className="ag-round" data-testid="alpha-result-gate"><AlphaRatingGate chapter={view!.career.cleared} rating={view!.rating}/></div>;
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
