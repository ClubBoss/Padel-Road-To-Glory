import { useEffect, useId, useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { Check, HeartHandshake, X } from 'lucide-react';
import { clubMentor } from '../livingWorld7/boardModel';
import { recordedSets } from '../livingWorld7/worldModel';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { WatchRally } from '../matchHighlights/WatchRally';
import type { DeltaState } from '../w19/deltaEngine';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { X3PairArt } from '../waveX3/X3PairArt';
import type { Page } from './albumPage';
import type { WorldBlock } from './model';
import { Versus } from './Visual';
import { setLabel, titleName } from './view';
import './albumPage.css';

/** The court behind the object: a club title on its own court, medals and cups in the arena, a lesson at its mentor's club, everything else where the player plays now. */
export function albumScene(page: Pick<Page, 'id' | 'mentor'>, cleared: number): string {
  const club = /^title-club-(\d)/.exec(page.id)?.[1], event = /^title-(medal|cup)-/.test(page.id);
  return `/assets/career-art/stages/stage-club-${Math.min(3, club !== undefined ? Number(club) : event ? 3 : page.mentor ?? cleared)}.webp`;
}

/** One page of the personal album: the object itself, who stood across the net, how it went and what can be played next. */
export function AlbumPage({ page, art, kicker, state, world, record, titleArt, onClose, onNext, returnFocus, ru }: { /** What sort of memory this is, as the shelf card names it. */ kicker?: string; returnFocus?: HTMLElement; titleArt?: (id: string) => ReactNode; page: Page; art: ReactNode; state: DeltaState; world: WorldBlock; record?: LiveMatchRecord; onClose: () => void; onNext?: (goal: HorizonGoal, keyboard: boolean) => void; ru: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null), closeButton = useRef<HTMLButtonElement>(null), title = useId(), l = (p: readonly [string, string]) => p[ru ? 1 : 0], t = (en: string, r: string) => ru ? r : en;
  useLayoutEffect(() => {
    const d = dialog.current, from = returnFocus ?? document.activeElement as HTMLElement | null;
    d?.showModal?.(); closeButton.current?.focus({ preventScroll: true });
    // The album may be nested in a native sheet. Restore the exact opener
    // once the inner dialog has left the top layer (touch as well as keyboard).
    return () => { d?.close?.(); queueMicrotask(() => { if (!d?.open && from?.isConnected) from.focus({ preventScroll: true }); }); };
  }, [returnFocus]);
  // The page belongs to the moment it was opened for; a new set closes it.
  const at = useRef(state.matchSeq);
  useEffect(() => { if (state.matchSeq !== at.current) onClose(); });
  const all = page.rival ? recordedSets(state, page.rival) : undefined, mentor = page.mentor === undefined ? undefined : clubMentor(page.mentor, ru);
  const replay = record && page.sets.length > 0 && page.seq !== undefined && record.setup.seq === page.seq ? record : undefined, next = page.next;
  const timeline = !ru && page.kind === 'rival' && page.sets.length > 0 && page.sets.every(s => s.moment);
  const together = !ru && page.kind === 'pair' && page.tally ? page.tally[0] + page.tally[1] : undefined;
  const pairTimeline = together !== undefined && page.sets.length > 0 && page.sets.every(s => s.moment);
  return <dialog ref={dialog} className="x2 cw-page" data-career-world data-testid="cw-album-page" data-kind={page.kind} aria-labelledby={title} onCancel={e => { if (e.target === e.currentTarget) { e.preventDefault(); onClose(); } }} onClick={e => { if (e.target === e.currentTarget) onClose(); }}>
    <div className="cw-page-in">
      <button type="button" className="cw-page-x" ref={closeButton} aria-label={t('Close', 'Закрыть')} onClick={onClose}><X size={20} aria-hidden="true" /></button>
      <div className="cw-page-art" style={{ '--cw-scene': `url("${albumScene(page, state.cleared)}")` } as CSSProperties}>{art}</div>
      {kicker && <small className="cw-page-kicker">{kicker}</small>}
      <h2 id={title}>{l(page.title).split(': титул')[0]!.split(': club title')[0]}</h2>
      {timeline ? <small>Rival history</small> : together !== undefined ? <small>{together} {together===1?'set':'sets'} together</small> : page.seq !== undefined && <small>{setLabel(world, page.seq, ru)}</small>}
      {page.sets.length > 0 && <ol className="cw-page-sets" data-rival-timeline={timeline || undefined} data-pair-timeline={pairTimeline || undefined}>{page.sets.map((s, i) => <li key={i} data-won={s.won || undefined}>{timeline && s.moment
        ? <><span><strong>{s.moment.caption}</strong><small>{s.moment.when}</small></span><span className="cw-rival-set-result"><b className="x2-num">{s.score}</b><small>{s.won ? 'Won' : 'Lost'}</small></span></>
        : pairTimeline && s.moment ? <><X3PairArt name={s.rival} eager /><span><strong>{s.moment.caption}</strong><small>{s.rival}</small><small>{s.moment.when}</small></span><span className="cw-rival-set-result"><b className="x2-num">{s.score}</b><small>{s.won ? 'Won' : 'Lost'}</small></span></>
        : <><X3PairArt name={s.rival} /><span>{s.label && <small>{l(s.label)}</small>}<strong>{s.rival}</strong></span><b className="x2-num">{s.score}</b></>}</li>)}</ol>}
      {page.lessonQuote && mentor && <blockquote className="cw-album-mentor-quote" data-testid="cw-album-mentor-quote">{page.lessonQuote}<cite>{mentor.face.name}</cite></blockquote>}
      {mentor?.face.src && !page.lessonQuote && <p className="cw-page-fact"><img className="cw-face" src={mentor.face.src} alt="" width={40} height={40} /><strong>{mentor.face.name}</strong></p>}
      {page.tally && <div className="cw-page-fact" data-testid="cw-pair-tally"><Versus won={page.tally[0]} lost={page.tally[1]} label={t(`Together: ${page.tally[0]}–${page.tally[1]}`, `Вместе: ${page.tally[0]}–${page.tally[1]}`)} /></div>}
      {page.titles && page.titles.length > 0 && titleArt && <div className="cw-page-titles" data-testid="cw-pair-titles">{page.titles.map(id => <span key={id} role="img" aria-label={l(titleName(id))}>{titleArt(id)}</span>)}</div>}
      {page.stakes && <p className="cw-page-fact"><Check size={18} aria-hidden="true" /><span>{l(page.stakes)}</span></p>}
      {page.notes && page.notes.length > 0 && <ul className="cw-page-notes" data-testid="cw-page-notes">{page.notes.map(note => <li key={note[0]}><Check size={16} aria-hidden="true" /><span>{l(note)}</span></li>)}</ul>}
      {page.partner && <p className="cw-page-fact"><HeartHandshake size={18} aria-hidden="true" /><span>{t('With', 'В паре с')} {page.partner}</span></p>}
      {all && all.played > 1 && <div className="cw-page-fact" data-testid="cw-album-record"><Versus won={all.won} lost={all.lost} label={t(`${all.won}–${all.lost} against them so far`, `Общий счёт с ними: ${all.won}–${all.lost}`)} /></div>}
      {page.unknown.map(x => <p key={x} className="cw-page-fact" data-unknown data-testid={`cw-album-unknown-${x}`}>{x === 'match' ? t('The match was not recorded', 'Матч не записан') : t('Partner was not recorded', 'Напарник не записан')}</p>)}
      {replay && <WatchRally record={replay} locale={ru ? 'ru' : 'en'} back={t('Back to the album', 'К альбому')} />}
      {next && onNext && <button type="button" className="x2-cta is-block" data-testid="cw-album-next" onClick={e => { onClose(); onNext(next, e.detail === 0); }}>{next.route === 'cup' ? t('Play the cup again', 'К новому розыгрышу') : t('Play them again', 'Сыграть снова')}</button>}
    </div></dialog>;
}
