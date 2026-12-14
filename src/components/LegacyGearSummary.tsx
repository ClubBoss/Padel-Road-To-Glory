import { Award } from 'lucide-react';
import { archiveBonus, archiveTier, ARCHIVE_SLOTS } from '../experimental/bplus/archive';
import { archiveSeriesName, basicCollectionSlots } from '../experimental/bplus/ArchivePanels';
import { gearValue } from '../experimental/waveX2/gearCompare';
import { DELTA_AXES, type DeltaState } from '../experimental/w19/deltaEngine';

export function LegacyGearSummary({ state, ru, ranks, showTotals = false }: { state: DeltaState; ru: boolean; showTotals?: boolean; ranks?: Partial<DeltaState['athlete']['axes']> }) {
  if (!state.archive) return null;
  const t = (en: string, russian: string) => ru ? russian : en;
  const gear = archiveBonus(state.archive.equipped), tier = archiveTier(state.cleared);
  const slots = basicCollectionSlots(state.archive.owned, tier).length;
  const names = [t('Power','Сила'), t('Agility','Ловкость'), t('Control','Контроль')];
  return <section className="x2-card" aria-label={t('Gear contribution','Бонус снаряжения')} data-testid="legacies-gear-summary">
    <p className="x2-eyebrow">{showTotals ? t('Current build', 'Текущие параметры') : t('Permanent + equipment', 'База + снаряжение')}</p>
    <dl style={{ display:'grid', gridTemplateColumns:'repeat(3,minmax(0,1fr))', gap:4 }}>
      {DELTA_AXES.map((a,i) => {
        const permanent = state.athlete.axes[a] + (ranks?.[a] ?? 0);
        const bonus = gearValue(gear[a]);
        return <div key={a}><dt className="x2-muted">{names[i]}</dt>
          {showTotals ? <dd data-testid={`legacies-gear-total-${a}`}>
            <b>{gearValue(permanent + gear[a])}</b>
            <small className="x2-small" style={{display:'block'}}>{t(
              `${gearValue(permanent)} base + ${bonus} gear`,
              `${gearValue(permanent)} база + ${bonus} снар.`,
            )}</small>
          </dd> : <dd><b>{permanent}</b> <span className="x6-bonus">+{bonus}</span></dd>}
        </div>;
      })}
    </dl>
    <details className="x2-muted">
      <summary>{t('About these bonuses','Об этих бонусах')}</summary>
      <p>{t('Equipment contributes on court, not to talent requirements. No Endurance bonus from these items.',
        'Снаряжение помогает на корте, но не открывает таланты. Эти предметы не добавляют выносливость.')}</p>
    </details>
    <p style={{ display:'flex', alignItems:'center', gap:6 }} data-testid="legacies-series-mark">
      <Award size={18} aria-hidden="true" /> <span>{archiveSeriesName(t,tier)} · <b>{slots}/{ARCHIVE_SLOTS.length}</b> {t('slots collected','слотов собрано')}</span>
      {slots === ARCHIVE_SLOTS.length && <span>{t('✓ Complete','✓ Собрано')}</span>}
    </p>
  </section>;
}
