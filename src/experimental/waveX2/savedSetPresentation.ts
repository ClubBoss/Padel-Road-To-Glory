import type { T } from './waveX2Model';

export type SavedSetPhase = 'prepared' | 'paused' | 'result' | 'quick';

/** Read-only presentation of a confirmed draft; finished always takes precedence. */
export function savedSetPhase(checkedLive: boolean, savedAttempts: number, finished: boolean): SavedSetPhase {
  return finished ? 'result' : savedAttempts > 0 ? 'paused' : checkedLive ? 'prepared' : 'quick';
}

export function savedSetCopy(phase: SavedSetPhase, t: T) {
  switch (phase) {
    case 'prepared': return { label: t('Open prepared set', 'Открыть подготовленный сет'),
      detail: t('Set prepared. No points recorded yet.', 'Сет подготовлен. Сыгранных очков пока нет.') };
    case 'paused': return { label: t('Review paused set', 'Открыть приостановленный сет'),
      detail: t('Played points and serve attempts are saved. The current point restarts.',
        'Сыгранные очки и попытки подачи сохранены. Текущее очко начнётся заново.') };
    case 'result': return { label: t('Review saved result', 'Открыть сохранённый результат'),
      detail: t('Set finished. Recover its result without replaying.', 'Сет завершён. Восстановите результат без повторной игры.') };
    case 'quick': return { label: t('Open Quick setup', 'Открыть подготовку к быстрому сету'),
      detail: t('Quick setup saved. No set played yet.', 'Подготовка к быстрому сету сохранена. Сет ещё не сыгран.') };
  }
}
