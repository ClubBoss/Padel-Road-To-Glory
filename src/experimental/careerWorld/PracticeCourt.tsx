import { useEffect, useState } from 'react';
import { ArrowLeft, Check, RotateCcw } from 'lucide-react';
import type { ControlMode } from './controlMode';
import { nextStep, PRACTICE_STEPS, type PracticeStep } from './practiceRally';
import './practiceCourt.css';

const words = (step: PracticeStep, control: ControlMode, aimOnLeft: boolean): string => {
  const move = aimOnLeft ? 'Right' : 'Left', aim = aimOnLeft ? 'Left' : 'Right';
  return step === 'run' ? `${move} thumb: drag to run. ${control === 'manual' ? 'Only you move' : 'Lift it for help'}`
    : step === 'aim' ? `${aim} thumb: hold and drag up to aim` : `${aim} thumb: drag down for a high lob`;
};
/** One line on the court with three marks. Drawing only. `made`: the gesture the court has just accepted. */
export function PracticeHint({ made, control, aimOnLeft }: { made: PracticeStep | undefined; control: ControlMode; aimOnLeft: boolean }) {
  const [done, setDone] = useState<ReadonlySet<PracticeStep>>(new Set());
  useEffect(() => { if (made) setDone(before => before.has(made) ? before : new Set(before).add(made)); }, [made]);
  const step = nextStep(done);
  return <div className="cw-practice-hint" data-testid="cw-practice-hint" data-step={step ?? 'free'} role="status">
    <span aria-hidden="true">{PRACTICE_STEPS.map(s => <i key={s} data-done={done.has(s) || undefined}>{done.has(s) && <Check size={12} strokeWidth={4} />}</i>)}</span>
    <strong>{step ? words(step, control, aimOnLeft) : 'Now play freely'}</strong>
  </div>;
}
export function PracticeEnd({ onAgain, onBack, ru=false }: { onAgain: () => void; onBack: () => void; ru?:boolean }) {
  return <div className="live-practice-result cw-practice-end" data-testid="cw-practice-end" role="status">
    <strong>{ru?'Warmed up':'Practice complete'}</strong><span>{ru?'Nothing was counted.':'No score or rewards'}</span>
    <button type="button" data-testid="cw-practice-back" onClick={onBack}><ArrowLeft size={18} aria-hidden="true" />{ru?'Back to the match':'Back to Matchday'}</button>
    <button type="button" className="is-quiet" data-testid="cw-practice-again" onClick={onAgain}><RotateCcw size={16} aria-hidden="true" />Practice again</button>
  </div>;
}
