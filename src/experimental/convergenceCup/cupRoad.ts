import type { Bo3Terminal } from '../liveSettlement/bo3Proof';

// Display only: cupAuthority verifies the prior receipt belongs to this edition
// only when the current series is the final. A terminal is not yet a claim.
export function cupRoad(
  round: 'glass' | 'overhead',
  prior: Bo3Terminal['sets'] | undefined,
  completed: number,
  active: boolean,
  winner: Bo3Terminal['winner'] | undefined,
  t: (en: string, ru: string) => string,
) {
  const won = t('Won', 'Победа');
  const status = winner === 'far' ? t('Lost', 'Поражение')
    : winner === 'near' ? (round === 'glass' ? won : t('Claim trophy', 'Забрать кубок'))
    : (active ? t('Resume set ', 'Продолжить сет ') : t('Set ', 'Сет ')) + (completed + 1);
  if (round === 'overhead') {
    return [prior ? won + ' ' + prior.near + ':' + prior.far : '—', status];
  }
  return [status, winner === 'far' ? t('Not reached', 'Не пройден')
    : winner === 'near' ? t('Advance to enter', 'Перейдите в финал')
    : t('Win the semifinal', 'Выиграйте полуфинал')];
}

/** Presentation of already verified Cup data: terminal is not a settled claim. */
export function cupEditionRunway(
  { season, round, titles, terminal, previous, fresh }: {
    season: number;
    round: 'glass' | 'overhead';
    titles: number;
    terminal?: Bo3Terminal['winner'];
    previous?: Bo3Terminal['winner'];
    fresh: boolean;
  }, t: (en: string, ru: string) => string,
) {
  if (!Number.isSafeInteger(season) || season < 1 || !Number.isSafeInteger(titles) || titles < 0 || titles >= season) return;
  if (terminal === 'near' && round === 'glass') return {
    stage: t('Final not opened yet', 'Финал пока закрыт'),
    detail: t('Confirm the semifinal result to continue to the final in this edition.',
      'Подтвердите результат полуфинала, чтобы перейти в финал этого розыгрыша.'),
  };
  if (terminal === 'near') return {
    stage: t('Claim pending', 'Кубок ещё не получен'),
    detail: t('Claim this final to record the trophy and start a new edition.',
      'Заберите кубок, чтобы записать трофей и начать новый розыгрыш.'),
  };
  if (terminal === 'far') return {
    stage: t('Result pending', 'Результат ещё не подтверждён'),
    detail: t('Confirm the result to start another edition. Earlier Cup trophies stay on record.',
      'Подтвердите результат для нового розыгрыша. Прежние трофеи сохранятся.'),
  };
  if (season > 1 && round === 'glass' && fresh && previous) return {
    stage: t('New edition', 'Новый розыгрыш'),
    detail: t('Start again in the semifinal. Cup trophies from earlier editions stay on record.',
      'Начните снова с полуфинала. Трофеи прошлых розыгрышей сохранятся.'),
  };
  return undefined;
}

// Readability only: the verified Cup authority still freezes the choice on Play.
export function cupPlayDescription(road: boolean, live: boolean, mayChoose: boolean, resume: boolean) {
  if (!road || !live) return undefined;
  return ['cup-next-set', mayChoose && 'cup-tactic-lock-note', resume && 'cup-resume-note'].filter(Boolean).join(' ');
}

export function cupTacticLockNote(mayChoose: boolean, t: (en: string, ru: string) => string) {
  return mayChoose ? t('Starting Set 1 locks this tactic for the whole series.', 'После начала первого сета тактика закрепляется на всю серию.') : undefined;
}
