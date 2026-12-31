import { useEffect, useState } from 'react';
import { Check, Pointer } from 'lucide-react';
import './firstTouch.css';

/**
 * The first matches teach the two drags by showing them: a finger that runs, then a finger that aims. One gesture at a time,
 * and each lesson ends when the player has made that gesture. Drawing only: the court, its input and its records do not know about it.
 */
export type Touch = 'run' | 'aim';
export type Learned = Readonly<Partial<Record<Touch, true>>>;
const KEY = 'padel_rtg_career_world_first_touch_v1';
const ORDER: readonly Touch[] = ['run', 'aim'];
const DONE_MS = 1600;

export function readTouches(storage?: Pick<Storage, 'getItem'>): Learned {
  try {
    const saved = ((storage ?? window.localStorage).getItem(KEY) ?? '').split(',');
    return Object.fromEntries(ORDER.filter(t => saved.includes(t)).map(t => [t, true]));
  } catch { return {}; }
}
export function writeTouches(learned: Learned, storage?: Pick<Storage, 'setItem'>): void {
  try { (storage ?? window.localStorage).setItem(KEY, ORDER.filter(t => learned[t]).join(',')); } catch { /* The lesson is shown again next time. */ }
}
export const nextTouch = (learned: Learned): Touch | undefined => ORDER.find(t => !learned[t]);

/** A first match can volunteer the lesson. Later matches stay quiet until the player
 * tries Manual or asks for help; an explicit choice wins for the rest of that court. */
export const touchLessonVisible = (format: string | undefined, requested: boolean | undefined, tried: boolean) =>
  requested ?? (format === 'points3' || tried);

// A short opt-in invitation in the existing status chip, not a tutorial or extra control.
export function firstSetAimCue(seq:number|undefined, requested:boolean|undefined, tried:boolean, aimOnLeft:boolean, control:'auto'|'assisted'='auto'):string|undefined {
  return seq===1 && requested!==false && !tried ? `${control==='assisted'?'Assisted':'Auto'} · Drag ${aimOnLeft?'left':'right'} to aim` : undefined;
}

/** `made` is the gesture the court has just accepted from the player's thumb. */
export function useFirstTouch(active: boolean, made: Touch | undefined): Readonly<{ show?: Touch; done?: Touch }> {
  const [learned, setLearned] = useState<Learned>(() => readTouches()), [done, setDone] = useState<Touch>();
  const fresh = active && made && !learned[made] ? made : undefined;
  useEffect(() => {
    if (!fresh) return;
    setLearned(before => { const now = { ...before, [fresh]: true as const }; writeTouches(now); return now; });
    setDone(fresh);
  }, [fresh]);
  useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => setDone(undefined), DONE_MS);
    return () => window.clearTimeout(timer);
  }, [done]);
  if (!active) return {};
  const show = nextTouch(learned);
  return done ? { done } : show ? { show } : {};
}

const WORDS: Readonly<Record<Touch, readonly [title: string, note: string]>> = {
  run: ['Drag to run', 'Let go: your player plays on'],
  aim: ['Hold and drag to aim', 'Toward a corner. Up: hard. Down: high lob'],
};
export function FirstTouch({ show, done, aimOnLeft, alone = false }: { show?: Touch; done?: Touch; aimOnLeft: boolean; /** Manual control: nobody plays on for the player. */ alone?: boolean }) {
  const touch = done ?? show;
  if (!touch) return null;
  const [title, words] = WORDS[touch], note = alone && touch === 'run' ? 'Let go: your player stands' : words, left = (touch === 'aim') === aimOnLeft;
  return <div className="cw-touch" data-testid="cw-first-touch" data-touch={touch} data-done={done ? '' : undefined} data-side={left ? 'left' : 'right'} role="status">
    <span className="cw-touch-pad" aria-hidden="true">{done ? <Check size={16} strokeWidth={2.25} /> : <Pointer size={40} strokeWidth={2.25} />}</span>
    {done ? <><strong aria-hidden="true">{done === 'aim' ? 'Aim received' : 'Move received'}</strong>
      <span className="cw-touch-status-text">{done === 'aim' ? 'Aim input received' : 'Move input received'}</span></> : <><strong>{title}</strong><small>{note}</small></>}
  </div>;
}
