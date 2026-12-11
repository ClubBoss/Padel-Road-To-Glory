import { Sparkles } from 'lucide-react';
type Props = { t: (en: string, ru: string) => string; cash?: string; gains: { label: string; from: number; to: number }[]; xp?: number; effort?: boolean; onDismiss: () => void };
/** Welcome-back summary of what already happened while away (existing offline contract income and training). No new entitlement. */
export function ReturnCard({ t, cash, gains, xp, effort, onDismiss }: Props) {
  return <section className="pc-return" role="status" data-testid="final-ux-return">
    <p className="pc-kicker"><Sparkles size={14} aria-hidden="true" /> {t('Welcome back', 'С возвращением')}</p>
    <ul className="pc-return-list">
      {cash && <li className="is-cash"><small>{t('Club contract', 'Контракт клуба')}</small><strong>+{cash}</strong></li>}
      {gains.map(g => <li key={g.label}><small>{g.label}</small><strong>{g.from} → {g.to}</strong></li>)}
      {Boolean(xp) && <li><small>{t('Experience', 'Опыт')}</small><strong>+{xp} XP</strong></li>}
      {effort && <li><small>{t('Training', 'Тренировка')}</small><strong>{t('Progress kept', 'Прогресс сохранён')}</strong></li>}
    </ul>
    <button type="button" className="pc-return-btn" onClick={onDismiss}>{t('Continue', 'Продолжить')}</button>
  </section>;
}
