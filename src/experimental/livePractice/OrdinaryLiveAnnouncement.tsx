import { outcomeWord } from '../careerWorld/scouting';
import type { MatchFormat } from './courtLaw';
import type { T } from '../waveX2/waveX2Model';
import type { courtResultStage } from './courtResultContinuity';

/** Keep terminal explanation and the next meaningful action together. These
 * are the same outcome and receipt-readiness facts used on the visible court. */
export function ordinaryLiveOutcome({ feedback, setWinner, resultStage, format }: {
  feedback?: { title: string; detail: string };
  setWinner?: 'near' | 'far';
  format?: MatchFormat;
  resultStage?: ReturnType<typeof courtResultStage>;
}, t: T) {
  if (!setWinner) return feedback ? [feedback.title, feedback.detail].filter(Boolean).join('. ') : undefined;
  const outcome = outcomeWord(setWinner === 'near', format, t);
  const next = resultStage === 'pending' ? t('Saving set result', 'Сохраняем результат сета')
    : resultStage === 'ready' ? t('View result is available', 'Результат можно открыть') : undefined;
  return next ? outcome + '. ' + next : outcome;
}

/** Persistent text mutation for ordinary Live; the visual result can mount and disappear separately. */
export function OrdinaryLiveAnnouncement({ outcome, score }: { outcome?: string; score: string }) {
  return <span className="live-court-announcement" role="status" aria-atomic="true">
    {outcome ? [outcome, score].join('. ') : ''}
  </span>;
}
