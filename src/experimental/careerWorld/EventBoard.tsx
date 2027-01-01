import './eventBoard.css';
import { useRef, useState, type ReactNode } from 'react';
import { BarChart3, Medal, Play, X } from 'lucide-react';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { HeroFace } from '../heroLook/HeroFace';
import { tourCupArt } from '../visualWorld/visualWorldAssets';
import { LivingPlans, PLAN_LABELS } from '../waveX2/LivingPlans';
import { partnerPortrait } from '../waveX2/PlaytestKit';
import type { T } from '../waveX2/waveX2Model';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { SeasonEventId } from './season';
import { openSheet, Sheet } from './Sheet';

/** A ranked event that is being played, read from the ranked layer. Nothing here admits, draws or settles a set. English only for now. */
export type EventNow = Readonly<{
  id: SeasonEventId; /** The division of the League that is played, for its shield. */ division?: 1 | 2 | 3; name: string; next: string; /** Index of the next set and how many sets the event can have. */ leg: number; of: number;
  played: readonly Readonly<{ rival: string; won: boolean; gamesFor: number; gamesAgainst: number }>[];
}>;
/** A cup is won in two steps; a league has sets of equal weight. */
export const stageName = (e: Pick<EventNow, 'id' | 'leg' | 'of'>, leg = e.leg) => e.id === 'league' ? `Set ${leg + 1} of ${e.of}` : leg + 1 === e.of ? 'Final' : 'Semi-final';

function EventArt({ event: { id, division }, size }: { event: Pick<EventNow, 'id' | 'division'>; size: number }) {
  const cup = tourCupArt(division ? `league-${division}` : id);
  return cup ? <img className="cw-event-art" src={cup} alt="" width={size} height={size} decoding="async" /> : <Medal className="cw-event-art" size={size * .8} strokeWidth={1.6} aria-hidden="true" />;
}
/** The way through the event: what has been played, what is next and the prize at the end. */
function EventRoad({ event }: { event: EventNow }) {
  return <ol className="cw-event-road" data-testid="cw-event-road">
    {Array.from({ length: event.of }, (_, i) => { const done = event.played[i];
      return <li key={i} data-state={done ? done.won ? 'won' : 'lost' : i === event.leg ? 'now' : 'later'}>
        <small>{event.id === 'league' ? `Set ${i + 1}` : stageName(event, i)}</small>{done ? <b className="x2-num" aria-label={`${done.won ? 'Won' : 'Lost'} ${done.gamesFor} to ${done.gamesAgainst} against ${done.rival}`}>{done.gamesFor}–{done.gamesAgainst}</b> : <b>{i === event.leg ? 'Next' : '–'}</b>}</li>; })}
    <li data-state="prize" aria-hidden="true"><EventArt event={event} size={40} /></li>
  </ol>;
}

/** Home: the same two lines and one button as before any other set. */
export function EventTicket({ event, journey, disabled, onGo }: { event: EventNow; journey?:ReactNode; disabled: boolean; onGo: (keyboard: boolean) => void }) {
  return <section className="x2-ticket cw-event-ticket" data-testid="cw-event-ticket" aria-label={`${event.name}, ${stageName(event)}`}>
    <div className="pv-home-rival"><X3PairArt name={event.next} variant="chip" eager className="is-rival" /><strong>{event.next}</strong></div>
    <p className="pv-home-objective">{event.name} · {stageName(event)}</p>
    <button type="button" className="x2-cta is-block" data-testid="cw-event-go" disabled={disabled} onClick={e => onGo(e.detail === 0)}><Play size={18} aria-hidden="true" /> Go to the set</button>
    {journey}
  </section>;
}

/** Match: who plays, how far the event has come, the plan and one button, in the order of every other set. */
export function EventSet({ event, journey, you, partner, plan, records, onPlan, about, ground, resume, pending, disabled, canLeave, onPlay, onLeave, t }: {
  event: EventNow; journey?:ReactNode; you: string; partner: string; plan: MatchPlan; records?: readonly { plan: MatchPlan; won: number; lost: number }[]; onPlan: (plan: MatchPlan) => void;
  /** What is known about the pair, for the sheet. */ about?: ReactNode; ground?: ReactNode; /** The set has already been started. */ resume: boolean; pending: boolean; disabled: boolean; canLeave: boolean;
  onPlay: (keyboard: boolean) => void; onLeave: (keyboard: boolean) => void; t: T;
}) {
  const sheet = useRef<HTMLDialogElement>(null), [leaving, setLeaving] = useState(false), mate = PARTNERS_CATALOG[partner]?.name.split(' ')[0];
  return <section className="cw-event-set" data-testid="cw-event-set" data-event={event.id}>
    <header><EventArt event={event} size={36} /><h2>{event.name}</h2><strong>{stageName(event)}</strong></header>
    <div className="cw-event-pairs" data-testid="cw-event-pairs">
      <div data-own=""><span className="cw-event-faces"><HeroFace full decoding="async" /><img src={partnerPortrait(partner, true)} alt="" decoding="async" /></span><strong>{you}{mate && <small>with {mate}</small>}</strong></div>
      <b aria-hidden="true">VS</b>
      <div><span className="cw-event-faces"><X3PairArt name={event.next} variant="faceoff" /></span><strong>{event.next}</strong></div>
    </div>
    <EventRoad event={event} />
    {ground}
    {!resume && <LivingPlans plan={plan} labels={PLAN_LABELS.en} onSelect={onPlan} locked={disabled} t={t} describedBy="cw-event-lock" testIdPrefix="ranked-plan" records={records} />}
    <button type="button" className="x2-cta is-block" data-testid={event.id === 'league' ? 'ranked-league-play' : 'ranked-cup-play'} disabled={disabled} onClick={e => onPlay(e.detail === 0)}><Play size={18} aria-hidden="true" /> {pending ? 'Heading to court…' : resume ? 'Back to the set' : 'Play on court'}</button>
    {journey}
    {leaving ? <div className="cw-event-leave" role="group" aria-label="Leave the event?"><p>{event.played.length ? 'The set you played still counts for your career. The event itself will bring no place and no points.' : 'You can enter again later.'}</p>
      <div><button type="button" className="x2-btn is-quiet" autoFocus onClick={() => setLeaving(false)}>Keep playing</button><button type="button" className="x2-btn is-quiet" data-testid="cw-event-leave-yes" disabled={disabled || !canLeave} onClick={e => { setLeaving(false); onLeave(e.detail === 0); }}>Leave event</button></div></div>
      : <div className="cw-match-more">{about && <button type="button" data-testid="cw-event-about" aria-haspopup="dialog" onClick={() => openSheet(sheet.current)}><BarChart3 size={18} aria-hidden="true" />You and them</button>}
        {canLeave && <button type="button" data-testid="cw-event-leave" disabled={disabled} onClick={() => setLeaving(true)}><X size={18} aria-hidden="true" />Leave event</button>}</div>}
    <p className="cw-event-lock" id="cw-event-lock">Gear, talents and partner stay as they are until the event ends.</p>
    {about && <Sheet ref={sheet} id="cw-event-about-sheet" title={event.next}>{about}</Sheet>}
  </section>;
}
