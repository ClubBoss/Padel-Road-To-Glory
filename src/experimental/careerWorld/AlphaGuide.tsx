/** Unified Alpha TEST only (docs/unified-alpha-journey.md). Nothing here renders in any other career. English only for now. */
import { useRef, type ReactNode } from 'react';
import { ChevronRight, Lock, Play } from 'lucide-react';
import { X3PairArt } from '../waveX3/X3PairArt';
import { AlphaClubTrail, AlphaRatingGate, AlphaRoundStatus, titlePrize } from './AlphaJourneyProgress';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { ROAD_SIZES, ROAD_TITLE_AT, roadDraw, roadEnter, roadNext, roadOpponent, roadRounds } from '../longTerm/preCrownRoad';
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
import { openSheet, Sheet } from './Sheet';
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
  return <div className="ag-round"><button type="button" className="x2-btn is-quiet ag-enter" data-testid="alpha-round-back" aria-label={`Back to the ${eventName(run)} ${roundName(run.chapter,next.mark.round).toLowerCase()}`} onClick={onBack}>Back to the {run.kind==='open'?'Knockout':'Championship'} {roundName(run.chapter, next.mark.round).toLowerCase()}</button></div>;
}

/**
 * Match, between events. It reads top down: the event that can be entered now, the Championship as the goal with what opens it,
 * how the event is played, who is in it, and the one step. An ordinary set counts for rating and stays a free choice.
 */
export function RoadDoor({ onOrdinary, you, practice }: { onOrdinary(): void; you?: { name: string; partnerId: string }; /** The way to Practice, kept on the same screen. */ practice?: ReactNode }) {
  const view = useRoad(), preview = useRef<HTMLDialogElement>(null);
  if (!roadDoorOpen(view)) return null;
  const { career, rating, disabled } = view!, club = career.cleared, need = ROAD_TITLE_AT[club]!, title = rating >= need;
  const kind = title ? 'title' : 'open', size = ROAD_SIZES[club]!, rounds = roadRounds(club);
  // The draw the button enters: fixed by the career, the club and the event's number, so these are the pairs that will be there.
  const seats = roadDraw(career, roadEnter(career.roadV1!, kind, club).active!).filter(seat => seat.role !== 'player');
  const partner = you && PARTNERS_CATALOG[you.partnerId as keyof typeof PARTNERS_CATALOG], trophy = visualWorldClubTrophy(club);
  const prize = titlePrize(club);
  return <section className="ag-door" data-testid="alpha-road-door" aria-label={eventName({ kind, chapter: club })}>
    <header className="ag-door-hero" style={{ backgroundImage: `url("${duetMatchdayBackdrop(club, true) ?? visualWorldClubStage(club)}")` }}>
      <p className="ag-eyebrow">Road to the Crown · club {club + 1} of {FRONTIERS.length}</p>
      <h2>{eventName({ kind, chapter: club })}</h2>
      {you && partner && <div className="ag-door-pair" data-testid="alpha-door-pair">
        <HeroFace full alt="" decoding="async" /><img src={partnerPortrait(partner.id, true)} alt="" decoding="async" />
        <strong>{you.name} & {partner.name.split(' ')[0]}</strong>
      </div>}
    </header>
    <div className="ag-door-body">
      {title ? <div className="ag-goal-card" data-testid="alpha-door-goal" data-open="true">
        {trophy && <img src={trophy} alt="" width={34} height={34} decoding="async" />}
        <span><span className="ag-goal-head"><strong>Championship unlocked</strong><b>Rating {rating}</b></span><small>Win it for {prize}.</small></span>
      </div> : <button type="button" className="ag-goal-card" data-testid="alpha-door-goal" aria-haspopup="dialog" onClick={() => openSheet(preview.current)}>
        <Lock size={22} aria-hidden="true" />
        <span><span className="ag-goal-head"><strong>Championship locked</strong><b>Rating {rating} / {need}</b></span>
          <span className="ag-goal-bar" aria-hidden="true"><i style={{ width: `${Math.min(rating / need, 1) * 100}%` }} /></span>
          <small>Needs {need} rating. Tap to preview.</small></span>
        <ChevronRight size={18} aria-hidden="true" />
      </button>}
      {!title && <Sheet ref={preview} id="alpha-title-preview" title={eventName({ kind: 'title', chapter: club })}
        footer={<button type="button" className="x2-cta is-block" data-testid="alpha-preview-open" disabled={disabled} onClick={() => view!.enter('open')}>Enter a Knockout · {size} pairs</button>}>
        <div className="ag-preview">
          <p className="ag-preview-lock"><Lock size={18} aria-hidden="true" /><strong>Locked: {need - rating} more rating needed ({rating} / {need}).</strong></p>
          <p>Get it by winning sets, in a Knockout or in a club set. A lost set takes some away.</p>
          <p className="ag-preview-prize">{trophy && <img src={trophy} alt="" width={44} height={44} decoding="async" />}<span>Win the Championship for <b>{prize}</b>.</span></p>
          <PairField title="Who is waiting" pairs={[{ id: 'champion', name: FRONTIERS[club]!.champion.name, note: 'Champions', featured: true }]} />
          <p>{size} pairs, {rounds} wins in a row. You can meet the champions only in the final. The other pairs are drawn when you enter.</p>
        </div>
      </Sheet>}
      <p className="ag-door-how" data-testid="alpha-door-how">{size} pairs: win {rounds} sets in a row. One loss and you’re out.{title ? '' : ' Every set you win adds rating.'}</p>
      <PairField title={`Who is in · ${size} pairs`} pairs={seats.map(seat => ({ id: seat.id, name: seat.name, featured: seat.role === 'champion',
        note: seat.role === 'champion' ? 'Champions' : undefined }))} />
      <button type="button" className="x2-cta is-block" data-testid="alpha-door-enter" disabled={disabled} onClick={() => view!.enter(kind)}>
        {title ? 'Enter the Championship' : `Enter a Knockout · ${size} pairs`}</button>
      <div className="ag-door-more">
        <button type="button" className="x2-btn is-quiet ag-enter" data-testid="alpha-door-ordinary" onClick={onOrdinary}>Play an ordinary club set instead</button>
        {practice}
      </div>
    </div>
  </section>;
}

/** Result: this TEST's road opens its Championship by rating only, so the club title meter says nothing here. */
export function AlphaResultGate() {
  const view = useRoad();
  if (!roadDoorOpen(view)) return null;
  const chapter = view!.career.cleared, need = ROAD_TITLE_AT[chapter]!;
  return <div className="ag-round" data-testid="alpha-result-gate"><AlphaRatingGate chapter={chapter} rating={view!.rating}/>
    <p className="ag-gate-gives">{view!.rating >= need ? 'Win it for' : `Reach ${need} to enter. It gives`} {titlePrize(chapter)}.</p></div>;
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
