import { arenaCopy } from './alphaArenaLabels';
/** What the screens show of the unified rating TEST. Nothing here renders in any other career. */
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import type { CrownMove, EndedRun } from '../liveSettlement/ratedSave';
import { ALPHA_RATING_PROFILE, ledgerStep, type RatingV1 } from '../liveSettlement/ratingLedger';
import {isWorldRatingLaw} from '../liveSettlement/ratingLaws';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import './ratingView.css';

export type RatingView = Readonly<{
  ledger: RatingV1;
  /** What the prepared set would change, when that depends on the pair (Unified Alpha TEST). */
  stakes?: Readonly<{ win: number; loss: number; reference?: number }>;
  /** Alpha only: once the Crown is earned, the ledger still changes but opens no event. */
  progressionRelevant?: boolean;
  disabled: boolean;
  /** Opens the confirmation. Nothing is written before the player confirms it. */
  askForfeit(): void;
}>;
const Rating = createContext<RatingView | undefined>(undefined);
export const RatingProvider = Rating.Provider;
export const useRating = () => useContext(Rating);

/** Presentation only. Keep the real rating stakes in the signed ledger even
 * when they no longer unlock a Championship. Other rating profiles are unchanged. */
export const careerRatingStakesVisible = (ledger: RatingV1 | undefined, cleared: number): boolean =>
  Boolean(ledger && (ledger.profile !== ALPHA_RATING_PROFILE || isWorldRatingLaw(ledger.law) || cleared < FRONTIERS.length));

const signed = (n: number) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0';

export function RatingChip() {
  const view = useRating();
  return view ? <span className="rt-chip" data-testid="rating-chip">{view.progressionRelevant===false ? 'Career rating' : 'Rating'} <b>{view.ledger.rating}</b></span> : null;
}

/** Match: what this set is worth, before it starts. */
export function RatingStakes() {
  const view = useRating(), stakes = view?.progressionRelevant===false ? undefined : view?.stakes;
  return stakes ? <p className="rt-stakes" data-testid="rating-stakes">{stakes.reference!==undefined&&<><span>Rating {view!.ledger.rating} · Rival ref. {stakes.reference}</span><br/></>}{view!.ledger.law==='world-comparable-elo'&&stakes.win===0&&stakes.loss===0?'Unranked · no rating':<>Rating: win <b>{signed(stakes.win)}</b> · loss <b>{signed(stakes.loss)}</b>{view!.ledger.law==='world-comparable-elo'&&stakes.win>0&&stakes.loss===0?' · Newcomer protected':''}</>}</p> : null;
}

/** The change made by the set that a result screen is about. */
export function RatingResult({ seq }: { seq: number }) {
  const view = useRating(), entry = view?.ledger.log.at(-1);
  if (entry?.t !== 'match' || entry.seq !== seq) return null;
  // The last Championship was played on the rating road, even if its win
  // earned the Crown. Later receipts must not promote a non-unlocking rating.
  if (view?.progressionRelevant===false && entry.road?.kind!=='title') return null;
  return <p className="rt-result" data-testid="rating-result">{entry.change ? <>Rating <b>{signed(entry.change)}</b> · now {entry.rating}</> : <>Rating stays <b>{entry.rating}</b></>}</p>;
}

/** The only way to give up a started set. Leaving the court keeps it for later. */
export function ForfeitButton() {
  const view = useRating();
  return view?.ledger.open ? <button type="button" className="x2-btn is-quiet rt-forfeit" data-testid="rating-forfeit" disabled={view.disabled} onClick={view.askForfeit}>Forfeit match…</button> : null;
}

export type ForfeitAsk = Readonly<{ reservation: number; setup: string }>;
type TitleMove = Readonly<{ from: number; to: number }>;
export type ForfeitDone = Readonly<{ rating: number; change: number; rival: string; run?: EndedRun; title?: TitleMove; crown?: CrownMove }>;

const crownCost = ({ to, pair }: CrownMove) => to === 'taken' ? `${pair} take your Crown.` : to === 'kept' ? `${pair} keep your Crown.` : `Your Crown moves on to ${pair}.`;
const crownNow = ({ to, pair }: CrownMove) => to === 'moved' ? `${pair} have your Crown now.` : to === 'kept' ? `${pair} keep your Crown.` : `${pair} have your Crown.`;

function Dialog({ label, onClose, children }: { label: string; onClose(): void; children: ReactNode }) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const node = dialog.current;
    if (node && !node.open) { try { node.showModal(); } catch { node.setAttribute('open', ''); } }
  }, []);
  return <dialog ref={dialog} className="rt-dialog" aria-labelledby={label} onCancel={event => { event.preventDefault(); onClose(); }}>{children}</dialog>;
}

export function ForfeitConfirm({ ledger, ends, title, crown, onKeep, onForfeit }: { ledger: RatingV1; ends?: EndedRun; title?: TitleMove; crown?: CrownMove; onKeep(): void; onForfeit(): Promise<unknown> }) {
  const [busy, setBusy] = useState(false);
  const open = ledger.open;
  if (!open) return null;
  const after = ledgerStep(ledger, 'forfeit', open.foe,open.kind==='world');
  const run = ends ? ` Your ${ends === 'Open' ? 'Knockout' : ends === 'Championship' ? ends : ends.toLowerCase()} ends.` : '';
  return <Dialog label="rt-forfeit-title" onClose={onKeep}>
    <h2 id="rt-forfeit-title">Forfeit this match?</h2>
    <p data-testid="rating-forfeit-cost">Against {open.rival}. {after.change ? <>Rating {signed(after.change)}: <span className="rt-move">{ledger.rating} → {after.rating}</span>.</> : `Rating stays ${after.rating}.`}{title && <> Title progress: <span className="rt-move">{title.from} → {title.to}</span>.</>}{run}</p>
    {crown && <p data-testid="rating-forfeit-crown"><strong>{arenaCopy(crownCost(crown))}</strong></p>}
    <p className="rt-small">No score, XP, money or case. To play on later, keep the match.</p>
    <div className="rt-actions">
      <button type="button" autoFocus data-testid="rating-forfeit-keep" onClick={onKeep}>Keep match</button>
      <button type="button" className="is-loss" data-testid="rating-forfeit-confirm" disabled={busy} onClick={() => { setBusy(true); void onForfeit(); }}>Forfeit</button>
    </div>
  </Dialog>;
}

export function ForfeitResult({ done, onClose }: { done: ForfeitDone; onClose(): void }) {
  return <Dialog label="rt-forfeited-title" onClose={onClose}>
    <h2 id="rt-forfeited-title">Match forfeited</h2>
    <p data-testid="rating-forfeited">{done.change ? `Rating ${signed(done.change)}, now ${done.rating}.` : `Rating stays ${done.rating}.`}{done.title ? ` Title progress now ${done.title.to}.` : ''}{done.run ? ` ${done.run === 'Open' ? 'Knockout' : done.run} over.` : ''}{done.crown ? ` ${arenaCopy(crownNow(done.crown))}` : ''}</p>
    <p className="rt-small">No score or rewards.</p>
    <div className="rt-actions"><button type="button" autoFocus data-testid="rating-forfeited-ok" onClick={onClose}>OK</button></div>
  </Dialog>;
}
