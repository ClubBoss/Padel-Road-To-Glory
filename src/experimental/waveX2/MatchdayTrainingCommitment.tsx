import type { DeltaState } from '../w19/deltaEngine';
import { AXIS, trainingClock, type T } from './waveX2Model';

/** Reads in-flight work only; the match always receives the saved state or its existing draft. */
export function MatchdayTrainingCommitment({ state, ru, t, earthRemainingMs }: { state: DeltaState; ru: boolean; t: T; earthRemainingMs?: number }) {
  const drills = [
    { id: 'home', label: t('Home drill', 'Домашнее упражнение'), program: state.development?.home },
    { id: 'coach', label: t('Coach drill', 'Упражнение с тренером'), program: state.development?.coach },
    { id: 'classic', label: t('Training', 'Тренировка'), program: state.training },
  ].filter(({ program }) => program);
  const earth = earthRemainingMs !== undefined && Number.isFinite(earthRemainingMs) && earthRemainingMs > 0
    ? { remainingMs: earthRemainingMs } : undefined;
  if (!drills.length && !earth) return null;
  const axes = AXIS[ru ? 'ru' : 'en'];
  return (
    <aside className="x2-small" data-testid="wx-match-training-commitment" aria-label={t('Training and match setup', 'Тренировка и подготовка к матчу')}>
      <ul>
        {drills.map(({ id, label, program }) => program && (
          <li key={id}>{label} · {axes[program.axis]} · {trainingClock(state, program, t)}</li>
        ))}
        {earth && <li>{t('Endurance drill', 'Тренировка выносливости')} · {trainingClock(state, earth, t)}</li>}
      </ul>
      <p>{state.draft
        ? t('This set keeps its prepared attributes. Unfinished training is not included.', 'В этом сете сохраняются характеристики на момент подготовки. Незавершённая тренировка не учитывается.')
        : t('Set preparation uses saved attributes. Unfinished training is not included.', 'Для подготовки сета используются сохранённые характеристики. Незавершённая тренировка не учитывается.')}</p>
    </aside>
  );
}
