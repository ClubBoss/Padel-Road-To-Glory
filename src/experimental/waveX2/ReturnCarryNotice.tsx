import { PLAN_LABELS } from './LivingPlans';
import type { ReturnNotice } from './returnCarry';
import type { T } from './waveX2Model';

/** One-time explanation of the carried preparation on return. It starts, spends and equips nothing. */
export function ReturnCarryNotice({ notice, ru, t, onDismiss }: {
  notice: ReturnNotice; ru: boolean; t: T; onDismiss: () => void;
}) {
  const plan = notice.plan ? PLAN_LABELS[ru ? 'ru' : 'en'][notice.plan] : undefined;
  const side = notice.side === 'left' ? t('receive from the left', 'приём слева')
    : notice.side === 'right' ? t('receive from the right', 'приём справа') : undefined;
  const summary = [t(`vs ${notice.rival}`, `против ${notice.rival}`), plan, side].filter(Boolean).join(' · ');
  const reason = notice.reason === 'set-played' ? t('a set has been played since it was saved', 'с тех пор уже сыгран сет')
    : notice.reason === 'career-moved' ? t('your career has moved to another stage', 'карьера перешла на другой этап')
      : t('that opponent or side is not available for the next set', 'этот соперник или сторона сейчас недоступны');
  return <section className="x2-card" data-testid="return-carry" data-status={notice.status} role="status"
    aria-label={t('Your prepared set', 'Ваш подготовленный сет')}>
    {notice.status === 'kept' ? <>
      <p className="x2-eyebrow">{t('Welcome back', 'С возвращением')}</p>
      <strong className="x2-num">{t(`Still prepared: ${summary}`, `Подготовка сохранена: ${summary}`)}</strong>
      <p className="x2-small">{t('Your saved setup is ready to review. Unfinished training does not change this set. Nothing was started, spent or equipped on your return.',
        'Сохранённую подготовку можно посмотреть. Незавершённая тренировка не влияет на этот сет. При возвращении ничего не запущено, не потрачено и не надето.')}</p>
    </> : <>
      <p className="x2-eyebrow">{t('Saved plan no longer applies', 'Сохранённый план больше не действует')}</p>
      <strong className="x2-num">{summary}</strong>
      <p className="x2-small">{t(`It was set aside because ${reason}. Nothing was started, spent or equipped. Choose your next set as usual below.`,
        `План отложен, потому что ${reason}. Ничего не запущено, не потрачено и не надето. Выберите следующий сет как обычно ниже.`)}</p>
    </>}
    <button type="button" className="x2-btn is-quiet" style={{ minHeight: 44 }} data-testid="return-carry-dismiss" onClick={onDismiss}>
      {t('OK', 'Понятно')}
    </button>
  </section>;
}
