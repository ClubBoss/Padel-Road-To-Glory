import type { ReactNode } from 'react';
import { archiveModel, type ArchiveCase } from '../bplus/archive';
import { ItemPortrait } from '../bplus/ArtSlice';
import { formatCashCents } from '../../core/economy/ledger';
import type { DeltaState } from '../w19/deltaEngine';
import { GRADES, IDENTITY, SERIES, SLOTS } from './names';

const AXES = [['power', 'Power', 'Сила'], ['agility', 'Agility', 'Ловкость'], ['control', 'Control', 'Контроль']] as const;
const signed = (n: number) => (n > 0 ? '+' : '') + Number(n.toFixed(2));

/**
 * Presentation-only reveal. Every fact comes from the settled case in the save: grade, duplicate flag,
 * compensation and attribute difference. Rarity changes light and motion only; nothing here can alter odds or entitlement.
 * The full result is visible immediately (no forced wait); animation is a single short entrance and is disabled for reduced motion.
 */
export function RewardStage({ receipt, state, t, children }: { receipt: ArchiveCase; state: DeltaState; t: (en: string, ru: string) => string; children?: ReactNode }) {
  const draw = receipt.draws[0]!;
  const model = archiveModel(draw.id);
  const equippedId = state.archive!.equipped[model.slot];
  const prev = equippedId ? archiveModel(equippedId).bonus : { power: 0, agility: 0, control: 0 };
  const isEquipped = equippedId === draw.id;
  const name = `${t(...SERIES[model.tier]!)} ${t(...IDENTITY[model.grade]!)} ${t(...SLOTS[model.slot]!)}`;
  const tone = draw.duplicate ? 'duplicate' : model.grade;
  return <section className="pc-reward" data-testid="premium-reward" data-rarity={model.grade} data-tone={tone} role="status" aria-label={t('Reward received', 'Награда получена')}>
    <div className="pc-reward-stage" aria-hidden="true"><i className="pc-reward-glow" /><i className="pc-reward-sweep" />{tone === 'epic' || tone === 'legendary' ? <span className="pc-reward-motes"><b /><b /><b /><b /><b /></span> : null}
      <div className="pc-reward-art" data-plate={tone}><ItemPortrait slot={model.slot} id={draw.id} large /></div></div>
    <div className="pc-reward-copy">
      <p className="pc-reward-kicker">{draw.duplicate ? t('Duplicate', 'Дубликат') : t('New find', 'Новая находка')} · {receipt.kind === 'earned' ? t('Earned case', 'Заработанный кейс') : t('Sport case', 'Спортивный кейс')}</p>
      <h2 className="pc-reward-name">{name}</h2>
      <p className="pc-reward-grade"><span className="pc-grade-pip" />{t(...GRADES[model.grade]!)}</p>
      {draw.duplicate
        ? <p className="pc-reward-note">{t('Already in your collection. Compensation added:', 'Уже в коллекции. Компенсация:')} <strong>+{formatCashCents(receipt.cashCents)}</strong></p>
        : <ul className="pc-reward-delta" aria-label={t('Attribute change if equipped', 'Изменение характеристик при экипировке')}>
          {AXES.map(([a, en, ru]) => { const d = Math.round((model.bonus[a] - prev[a]) * 100) / 100; return model.bonus[a] === 0 && prev[a] === 0 ? null : <li key={a} data-sign={d > 0 ? 'up' : d < 0 ? 'down' : 'flat'}><span>{t(en, ru)}</span><strong>{isEquipped ? Number(model.bonus[a].toFixed(2)) : signed(d)}</strong></li>; })}
        </ul>}
    </div>
    {children && <div className="pc-reward-actions">{children}</div>}
  </section>;
}
