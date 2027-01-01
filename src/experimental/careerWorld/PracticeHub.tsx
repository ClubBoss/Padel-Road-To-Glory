import { Star, Timer } from 'lucide-react';
import { useState, type ReactNode, type Ref } from 'react';
import { AcademyLesson, AcademyMap, type Learning, type Lesson } from './AcademyJourney';
import { SHOT_CUE, SHOT_NAME, type ShotDrill } from '../livePractice/ShotDrillResult';
import { pairFace } from './pairFace';
import { Sheet } from './Sheet';
import { SHOT_DRILLS } from './shotStars';
import './practiceHub.css';
import type { PracticeTransferReview } from './practiceTransfer';

/** The court from the side: glass on the left, the net in the middle, the way of the ball in gold and the hit as a dot. */
const PATH: Readonly<Record<ShotDrill, readonly [way: string, x: number, y: number]>> = {
  glass: ['M88 14 Q52 4 22 38 L6 26 Q10 24 17 30', 17, 30],
  volley: ['M90 26 Q70 14 40 20 M40 20 L78 38', 40, 20],
  lob: ['M20 32 Q50 -16 88 36', 20, 32],
  smash: ['M84 20 Q56 -4 32 9 M32 9 L66 38', 32, 9],
};
export function ShotDrawing({ drill }: { drill: ShotDrill }) {
  const [way, x, y] = PATH[drill];
  return <svg viewBox="0 0 96 44" aria-hidden="true"><path className="ph-court" d="M4 6V39H92V6M48 39V25" /><path className="ph-ball" d={way} /><circle cx={x} cy={y} r="3.4" /></svg>;
}
export type FriendlyPair = Readonly<{ club: number; rival: string; style: string }>;
/** Everything that is played for nothing but the game itself: one sheet, one tap to the court. */
export function PracticeHub({ ref, general, stars, pairs, recommended, onShot, onPair, transfer, learning }: {
  ref?: Ref<HTMLDialogElement>; /** The free rally of half a minute. */ general?: () => void; stars: readonly ShotDrill[]; pairs: readonly FriendlyPair[];
  recommended?: ShotDrill; transfer?:PracticeTransferReview;
  learning?: Learning;
  onShot: (drill: ShotDrill) => void; onPair?: (pair: FriendlyPair, opener: HTMLButtonElement, keyboard: boolean) => void;
}) {
  const close = (act: () => void) => (e: { currentTarget: HTMLElement }) => { e.currentTarget.closest('dialog')?.close(); act(); };
  const [opened, setLesson] = useState<Lesson>();
  const lesson = learning ? opened : undefined;
  let rows: ReactNode = null;
  if (onPair && pairs.length) rows = <section aria-label="Friendly set"><h3>Friendly set<small>No rewards, nothing to lose</small></h3>
    <div className="ph-pairs">{pairs.map(pair => <button type="button" key={`${pair.club}:${pair.rival}`} data-testid="ph-pair" aria-label={`Friendly set against ${pair.rival}, ${pair.style}`}
      onClick={e => { const opener = e.currentTarget, keyboard = e.detail === 0; opener.closest('dialog')?.close(); onPair(pair, opener, keyboard); }}>
      <span aria-hidden="true">{[false, true].map(b => { const src = pairFace(pair.rival, b); return src ? <img key={String(b)} src={src} alt="" width={40} height={40} decoding="async" /> : null; })}</span>
      <strong>{pair.rival}</strong><small>{pair.style}</small></button>)}</div></section>;
  return <Sheet id="cw-practice-hub" title={learning ? 'Academy' : 'Practice'} ref={ref}>
    <div className="ph-body">
      {learning ? lesson ? <AcademyLesson key={lesson.drill} lesson={lesson} stars={stars} learning={learning} back={() => setLesson(undefined)} open={setLesson} />
        : <AcademyMap stars={stars} recommended={recommended} learning={learning} open={setLesson} /> : <section aria-label="Shots"><h3>Shots<small>{stars.length ? `${stars.length} of ${SHOT_DRILLS.length} learned` : 'Show it once for a star'}</small></h3>
        <div className="ph-shots">{SHOT_DRILLS.map(drill => { const has = stars.includes(drill); return <button type="button" key={drill} data-testid={`ph-shot-${drill}`} data-star={has || undefined} data-recommended={drill === recommended || undefined}
          aria-label={`${SHOT_NAME[drill]}${has ? ', learned' : ''}${drill === recommended ? ', suggested for this pair' : ''}`} onClick={close(() => onShot(drill))}>{drill === recommended && <small className="ph-recommended">For this pair</small>}<ShotDrawing drill={drill} /><strong>{SHOT_NAME[drill]}</strong><span className="ph-shot-cue">{SHOT_CUE[drill]}</span><Star size={16} aria-hidden="true" /></button>; })}</div></section>}
      {lesson ? null : <>{transfer?.uses.length ? <section className="ph-transfer" aria-label="Verified shots in the last Live set" data-testid="ph-transfer"><h3>On the court<small>vs {transfer.rival}</small></h3>{transfer.uses.map(use=><div key={use.drill} data-testid={`ph-used-${use.drill}`}><strong>{SHOT_NAME[use.drill]} · {use.kph} km/h</strong><small>{use.afterPractice?'Used after practice':'Last Live set'} · {use.flight==='bounce'?'landed':'rival returned'}{use.pointWon?' · point won':''}</small></div>)}</section>:null}
      {general && <button type="button" className="ph-general" data-testid="ph-general" onClick={close(general)}><Timer size={18} aria-hidden="true" /><strong>Free rally</strong><small>30 s</small></button>}
      {rows}</>}
    </div>
  </Sheet>;
}
