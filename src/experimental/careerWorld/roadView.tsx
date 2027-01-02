import { titleGates, type RatingLawId } from '../liveSettlement/ratingLaws';
/** What the screens show of the road to the Crown TEST. Nothing here renders in any other career. English only for now. */
import { createContext, useContext, useRef } from 'react';
import { RaiseRating } from './RaiseRating';
import { openSheet } from './Sheet';
import { Play } from 'lucide-react';
import type { DeltaState } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { ROAD_SIZES, roadChampionPath, roadDraw, roadNext, roadOpponent, roadRounds, type RoadCareer, type RoadKind, type RoadMark, type RoadSeat } from '../longTerm/preCrownRoad';
import { X3PairArt } from '../waveX3/X3PairArt';
import './roadView.css';
import { AlphaClubTrail, AlphaRatingGate, AlphaRoundStatus, titlePrize } from './AlphaJourneyProgress';

export type RoadView = Readonly<{
  career: RoadCareer & Readonly<Pick<DeltaState, 'matchSeq' | 'world'>>;
  rating: number;
  law?:RatingLawId;
  /** Exact authenticated peak only for comparable-rating TEST. */
  qualificationRating?:number;
  disabled: boolean;
  enter(kind: RoadKind): void;
  /** Prepares the next set of the open event with this game plan (Standard if none); the court is opened from the match screen. */
  play(plan?: MatchPlan): void;
}>;
const Road = createContext<RoadView | undefined>(undefined);
export const RoadProvider = Road.Provider;
export const useRoad = () => useContext(Road);
/** The road ends at the Crown: after it the career is the ordinary one. */
export const onRoad = (view: RoadView | undefined): view is RoadView => Boolean(view?.career.roadV1 && view.career.cleared < FRONTIERS.length);

const venue = (chapter: number) => FRONTIERS[chapter]!.name.split('· ')[1]!;
export const eventName = (e: Readonly<{ kind: RoadKind; chapter: number }>) => `${venue(e.chapter)} ${e.kind === 'open' ? 'Knockout' : 'Championship'}`;
export function roundName(chapter: number, round: number) {
  const left = ROAD_SIZES[chapter]! / 2 ** round;
  return left === 2 ? 'Final' : left === 4 ? 'Semi-final' : left === 8 ? 'Quarter-final' : `Round of ${left}`;
}
export const kindOf = (seat: RoadSeat) => seat.role === 'champion' ? 'Club champions' : seat.role === 'regular' ? 'Club regulars' : `Visiting pair · ${seat.style}`;

type Run = NonNullable<NonNullable<RoadCareer['roadV1']>['active']>;
/** The player's way through one bracket: who was beaten, who is next and who may wait later. */
function RoadPath({ view, run }: { view: RoadView; run: Run }) {
  const seats = roadDraw(view.career, run), now = run.wins.length;
  return <ol className="rd-path" data-testid="road-path">
    {Array.from({ length: roadRounds(run.chapter) }, (_, round) => {
      const block = seats.slice(2 ** round, 2 ** (round + 1));
      const who = round <= now ? roadOpponent(view.career, run, round).name
        : run.kind === 'title' && round === roadRounds(run.chapter) - 1 ? FRONTIERS[run.chapter]!.champion.name
        : block.length === 2 ? `${block[0]!.name} or ${block[1]!.name}`
        : `One of ${block.length} pairs`;
      const state = round < now ? 'won' : round === now ? 'now' : 'later';
      return <li key={round} data-state={state}><small>{roundName(run.chapter, round)}</small><span>{who}</span><b>{state === 'won' ? 'Won' : state === 'now' ? 'Next' : ''}</b></li>;
    })}
  </ol>;
}

/** Championship only: the champion goes through the other half round by round, beside the player. */
function ChampionPath({ view, run }: { view: RoadView; run: Run }) {
  const way = roadChampionPath(view.career, run), now = run.wins.length, champion = FRONTIERS[run.chapter]!.champion.name;
  const beaten = way.slice(0, now).map(s => s.name).join(', then ');
  return <p className="rd-champion" data-testid="road-champion">Other half: {champion} {now === 0 ? `play ${way[0]!.name}.`
    : now < way.length ? `beat ${beaten}. They play ${way[now]!.name} next.` : `beat ${beaten} to reach the final.`}</p>;
}

function lastLine(view: RoadView) {
  const last = view.career.roadV1!.last;
  if (!last) return null;
  const name = eventName(last);
  return <p className="rd-last" data-testid="road-last">{last.end === 'won' ? `You won the ${name}.`
    : `${name}: ${last.end === 'forfeit' ? 'forfeited' : 'out'} in the ${roundName(last.chapter, last.wins.length).toLowerCase()} against ${roadOpponent(view.career, last, last.wins.length).name}.`}</p>;
}

/** Home: the place of the ordinary ticket while the road to the Crown is open. One obvious next step. */
export function RoadTicket({ plan, onMatch, fullRoad }: { fullRoad?:boolean; /** The plan chosen on Match. */ plan?: MatchPlan; /** Alpha: the way to a club match. */ onMatch?(): void }) {
  const view = useRoad(), choice = useRef<HTMLDialogElement>(null);
  if (!onRoad(view)) return null;
  const { career, rating, disabled } = view, chapter = career.cleared, run = career.roadV1!.active, need = titleGates(view.law)[chapter]!;
  const admission=view.qualificationRating??rating;
  const next = run && roadNext(career), rival = run && roadOpponent(career, run, run.wins.length);
  const seats = run && roadDraw(career, run), alpha=Boolean(career.roadV1?.field);
  return <section className="x2-ticket rd-ticket" data-alpha={alpha || undefined} data-testid="road-ticket" aria-label={alpha?"Club Championships":"Road to the Crown"}>
    <p className="rd-eyebrow">{alpha?"Main Quest":"Road to the Crown"} · club {chapter + 1} of {FRONTIERS.length}</p>
    <h3>{run ? eventName(run) : venue(chapter)}</h3>
    {run && next && rival ? <>
      <div className="rd-rival"><X3PairArt name={rival.name} variant="chip" eager className="is-rival" /><strong>{rival.name}<small>{kindOf(rival)}</small></strong></div>
      <button type="button" className="x2-cta is-block" data-testid="road-play" disabled={disabled} onClick={() => view.play(plan)}><Play size={18} aria-hidden="true" /> Play the {roundName(run.chapter, next.mark.round).toLowerCase()}</button>
      {alpha&&<><AlphaRoundStatus run={run}/><AlphaClubTrail career={career} fullRoad={fullRoad}/></>}
      {alpha ? <details className="rd-draw"><summary>Road through the bracket</summary><RoadPath view={view} run={run}/>{run.kind==='title'&&<ChampionPath view={view} run={run}/>}</details> : <><RoadPath view={view} run={run} />
      {run.kind === 'title' && <ChampionPath view={view} run={run} />}</>}
      <details className="rd-draw"><summary>The draw · {ROAD_SIZES[run.chapter]} pairs</summary>
        <ol data-testid="road-draw">{Array.from({ length: seats!.length / 2 }, (_, i) => <li key={i}>{seats![2 * i]!.name} <i>v</i> {seats![2 * i + 1]!.name}</li>)}</ol>
        <p>{run.kind === 'title' ? `${FRONTIERS[run.chapter]!.champion.name} go through the other half by the story. Those games have no scores.` : 'Anyone can be beaten in a Knockout, the champions too.'}</p>
      </details>
    </> : <>
      {!alpha&&lastLine(view)}
      {alpha ? <div data-testid="road-rank"><AlphaRatingGate chapter={chapter} rating={rating} law={view.law} qualificationRating={view.qualificationRating}/></div> : <p className="rd-rank" data-testid="road-rank">{admission >= need ? `Your rating ${rating} opens the Championship.` : `Championship opens at rating ${need}. Yours is ${rating}.`}</p>}
      {admission >= need && <button type="button" className="x2-cta is-block" data-testid="road-enter-title" disabled={disabled} onClick={() => view.enter('title')}>Enter the Championship</button>}
      {!alpha && <button type="button" className={admission >= need ? 'x2-btn is-quiet' : 'x2-cta is-block'} data-testid="road-enter-open" disabled={disabled} onClick={() => view.enter('open')}>Enter a Knockout · {ROAD_SIZES[chapter]} pairs</button>}
      {alpha&&<>{admission < need && <p className="rd-how" data-testid="road-how">Not enough rating yet. The Championship gives {titlePrize(chapter)}.</p>}
        <button type="button" className={admission >= need ? 'x2-btn is-quiet' : 'x2-cta is-block'} data-testid="road-raise" aria-haspopup="dialog" disabled={disabled} onClick={() => openSheet(choice.current)}>{admission >= need ? 'Play for more rating' : 'Raise your rating'}</button>
        <RaiseRating ref={choice} id="road-raise-sheet" open={admission >= need} size={ROAD_SIZES[chapter]!} rounds={roadRounds(chapter)} disabled={disabled} onMatch={onMatch} onTournament={() => view.enter('open')} tournamentTestId="road-enter-open" />
        <AlphaClubTrail career={career} fullRoad={fullRoad}/>{lastLine(view)}</>}
    </>}
  </section>;
}

/** Result: the one next step on the road, in place of the ordinary next set. A lost or finished event leads back Home. */
export function roadStep(view: RoadView | undefined) {
  if (!onRoad(view)) return;
  const run = view.career.roadV1!.active;
  return run ? { label: `Next: the ${roundName(run.chapter, run.wins.length).toLowerCase()}`, next: true as const }
    : { label: 'Back to the road', next: false as const };
}

/** Match: which round the prepared set is. */
export function RoadRound({ mark }: { mark?: RoadMark }) {
  return useRoad() && mark ? <p className="rd-round" data-testid="road-round">{eventName(mark)} · {roundName(mark.chapter, mark.round)}</p> : null;
}

/** Result: what the settled set did to its event. */
export function RoadResult({ seq }: { seq: number }) {
  const view = useRoad(), road = view?.career.roadV1;
  if (!road) return null;
  const { active, last } = road;
  const line = active?.wins.at(-1) === seq ? `${eventName(active)}: you are in the ${roundName(active.chapter, active.wins.length).toLowerCase()}.`
    : last?.at !== seq || last.end === 'forfeit' ? undefined
    : last.end === 'won' ? `You won the ${eventName(last)}.`
    : `Out of the ${eventName(last)} in the ${roundName(last.chapter, last.wins.length).toLowerCase()}.`;
  return line ? <p className="rd-result" data-testid="road-result">{line}</p> : null;
}
