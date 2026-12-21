import type { T } from '../waveX2/waveX2Model';
import { TalentNodeCard } from '../rewardExperience/TalentTreePrimitives';

/** This bridge is supplied only by the marked career authority; UI does not admit claims or bind a sporting rule. */
export type FlatDrivePilotView = {
  unlocked: boolean;
  earnedOrdinary: boolean;
  learned: boolean;
  equipped: boolean;
  locked?: boolean;
  learn: () => void;
  toggle: () => void;
};

export function FlatDrivePilotChoice({ pilot, power, free, locked, t }: {
  pilot: FlatDrivePilotView; power: number; free: number; locked: boolean; t: T;
}) {
  const ready = pilot.unlocked && pilot.earnedOrdinary && power >= 2;
  const status = !ready ? 'locked' : pilot.equipped && pilot.learned ? 'equipped'
    : !pilot.learned ? 'ready-to-learn' : free > 0 ? 'ready-to-equip' : 'needs-point';
  const action = status === 'ready-to-learn' ? pilot.learn
    : status === 'ready-to-equip' || status === 'equipped' ? pilot.toggle : undefined;
  return <TalentNodeCard family="power" status={status === 'ready-to-learn' || status === 'ready-to-equip' ? 'ready' : status}
    rawStatus={status} maxTier={0} elementLabel={t('Fire', 'Огонь')} statLabel={t(`Power ${power}`, `Сила ${power}`)}
    badgeLabel={status === 'locked' ? t('Locked', 'Закрыт') : status === 'needs-point' ? t('Needs a point', 'Нужно очко')
      : status === 'equipped' ? t('Equipped', 'Оснащён') : status === 'ready-to-learn' ? t('Ready to learn', 'Можно изучить')
      : t('Ready to equip', 'Можно оснастить')} testId="career-mastery-technique-flat-drive">
    <header><strong>{t('Flat Drive', 'Плоский драйв')}</strong><small>{t('Auto-only · Local pilot', 'Только Авто · Локальный тест')}</small></header>
    <p>{t('On a suitable prepared groundstroke from the back of the court, Auto may play flatter into an open corner if that makes the reply harder. Manual aim stays yours.',
      'При подходящем подготовленном ударе с отскока в глубине корта Авто может сыграть площе в свободный угол, если это усложнит ответ. Ручной прицел остаётся под вашим контролем.')}</p>
    {!ready && <small>{t('Finish one ordinary Live set and earn permanent Power rank 2. Gear does not count.',
      'Завершите обычный Live-сет и получите постоянный ранг Силы 2. Экипировка не считается.')}</small>}
    {status === 'needs-point' && <small>{t('One free development point is needed. Unequipping returns it.',
      'Нужно одно свободное очко развития. Снятие приёма возвращает его.')}</small>}
    {action && <button type="button" className="t3-link-btn" style={{minHeight:44}}
      data-testid="career-mastery-technique-flat-drive-action" disabled={locked || pilot.locked} onClick={action}>
      {status === 'ready-to-learn' ? t('Learn for free', 'Изучить бесплатно')
        : status === 'equipped' ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко')
        : t('Equip · use 1 point', 'Оснастить · занять 1 очко')}
    </button>}
  </TalentNodeCard>;
}
