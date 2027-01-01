import { useEffect, useState } from 'react';
import { introSeen, markIntroSeen, type SetIntro } from './matchFeel';
import './matchFeel.css';

export const INTRO_MS = 3600, REASON_MIN_MS = 1300;

/** True while the introduction of this set is on the court. It starts once, ends by itself and never holds the serve. */
export function useSetIntro(key: string | undefined, onCourt: boolean, dismissed: boolean): boolean {
  const [state, setState] = useState<'waiting' | 'shown' | 'gone'>(() => key && !introSeen(key) ? 'waiting' : 'gone');
  useEffect(() => {
    if (state === 'waiting') {
      if (key && onCourt && !dismissed) { markIntroSeen(key); setState('shown'); }
      return;
    }
    if (state !== 'shown') return;
    if (!onCourt || dismissed) { setState('gone'); return; }
    const end = setTimeout(() => setState('gone'), INTRO_MS);
    return () => clearTimeout(end);
  }, [key, state, onCourt, dismissed]);
  return state === 'shown' && onCourt && !dismissed;
}

export function SetIntroCard({ intro, ours, theirs, rating }: { intro: SetIntro; ours: string; theirs: string; rating?: Readonly<{ win: number; loss: number }> }) {
  const signed = (n: number) => n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '±0';
  return <div className="mf-intro" data-testid="mf-set-intro" role="status" style={{ animationDuration: `${INTRO_MS}ms` }}>
    <small>{intro.event}</small>
    <strong><span data-side="near">{ours}</span> <i>vs</i> <span data-side="far">{theirs}</span></strong>
    {intro.stake && <b>{intro.stake}</b>}
    {rating && <small>Rating: win {signed(rating.win)} · loss {signed(rating.loss)}</small>}
  </div>;
}

export type Reason = Readonly<{ word: string; won: boolean; fault: boolean }>;

/** A point of fast Auto leaves the screen almost at once. Its reason stays for the rest of a readable moment. */
export function useReasonLinger(shown: Reason | undefined, blocked: boolean): Reason | undefined {
  const [left, setLeft] = useState<Reason & { ms: number }>();
  const word = shown?.word, won = shown?.won, fault = shown?.fault;
  useEffect(() => {
    if (word === undefined) return;
    setLeft(undefined);
    const from = performance.now();
    return () => {
      const ms = REASON_MIN_MS - (performance.now() - from);
      if (ms > 100) setLeft({ word, won: won!, fault: fault!, ms });
    };
  }, [word, won, fault]);
  useEffect(() => {
    if (!left) return;
    const end = setTimeout(() => setLeft(undefined), left.ms);
    return () => clearTimeout(end);
  }, [left]);
  return shown || blocked ? undefined : left;
}

const side = (reason: Reason) => reason.fault ? 'fault' : reason.won ? 'won' : 'lost';
/** The reason of the point, large, at the top of the point card. */
export const PointReason = ({ reason }: { reason: Reason }) =>
  <em className="mf-reason" data-testid="mf-point-reason" data-side={side(reason)} data-long={reason.word.length > 6 || undefined}>{reason.word}</em>;
export const LingeringReason = ({ reason }: { reason: Reason }) =>
  <div className="mf-linger" data-testid="mf-point-reason-linger" data-side={side(reason)} aria-hidden="true">
    <em>{reason.word}</em>{!reason.fault && <span>{reason.won ? 'Point won' : 'Point lost'}</span>}
  </div>;
