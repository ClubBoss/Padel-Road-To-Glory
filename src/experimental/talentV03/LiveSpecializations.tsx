import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { playerWords } from '../careerWorld/plainWords';
import { useId } from 'react';
import type { RpgState, TechniqueId } from '../../lib/legacies/progression';
import { tierReach } from '../waveX2/techniqueMastery';
import { liveSpecializationOption } from './liveSpecialization';

export type SpecializationFluency = Readonly<Partial<Record<TechniqueId, boolean>>>;
const techniques = ['angle','rush'] as const;

export function LiveSpecializations({rpg, fluency, ru, disabled, onApply}: {
  rpg: RpgState;
  fluency: SpecializationFluency;
  ru: boolean;
  disabled: boolean;
  onApply: (technique: TechniqueId) => void;
}) {
  const title = useId();
  const t = playerWords((en, local) => ru ? local : en, ru);
  return <section className="t3-live-choice t3-specializations" aria-labelledby={title}
    data-testid="career-mastery-specializations">
    <h3 id={title}>{t('Earned Live specializations','Заработанные специализации Live')}</h3>
    <p>{t('One reserved point either way. Change your active technique between sets without resetting ranks.',
      'Обе специализации занимают 1 очко. Меняйте активный приём между сетами без сброса рангов.')}</p>
    <div className="t3-live-choice-grid">
      {techniques.map(technique => {
        const option = liveSpecializationOption(rpg, technique, fluency[technique] === true);
        const water = technique === 'angle';
        const name = water ? t('Water specialist','Специализация Воды') : t('Air specialist','Специализация Воздуха');
        const current = option.status === 'equipped';
        return <article key={technique} className="t3-live-choice-option"
          tabIndex={-1} data-testid={`career-mastery-specialization-${technique}`} data-status={option.status}>
          <header><strong>{name}</strong><small>{water ? t('Soft Angle','Мягкий угол') : t('Net Rush','Атака у сетки')}</small></header>
          <p>{water
            ? t('Can shorten a suitable deeper volley into an angle.', 'Может укоротить подходящий удар с лёта в глубину под углом.')
            : t('Can find a drop after back glass when both rivals stay back.', 'Может укоротить после заднего стекла, когда оба соперника сзади.')}</p>
          {option.status === 'rank-required' ? <small>
            {water ? t('Permanent Control', 'Постоянный Контроль') : t('Permanent Agility', 'Постоянная Ловкость')}: {option.rank}/{option.requiredRank}
          </small> : option.status === 'learning-required' ? <small>{t('Learn this technique below first.','Сначала изучите приём ниже.')}</small>
          : option.status === 'fluency-required' ? <small>{t(arenaCopy('Match proof still needed: use the equipped technique on a scoring point in Crown Mastery.'),
              'Нужно подтверждение в матче: примените оснащённый приём в выигранном розыгрыше «Мастерства после короны».')}</small>
          : option.status === 'point-required' ? <small>{t('Needs one free skill point.', 'Нужно одно свободное очко развития.')}</small>
          : <>
            <small>{t('Tier', 'Уровень')} {option.tier}/3: {tierReach(technique, option.tier, t)}.
              {option.releasesOther && t(' Applying this removes the other active technique but keeps it learned.',
                ' При выборе другой активный приём будет снят, но останется изученным.')}</small>
            {current ? <small role="status">{t('Active for the next ordinary Live set.','Активна для следующего обычного Live-сета.')}</small>
              : <button type="button" className="t3-link-btn"
                data-testid={`career-mastery-specialization-${technique}-apply`} disabled={disabled}
                onClick={() => onApply(technique)}>{water
                  ? t('Use Water specialization','Выбрать специализацию Воды')
                  : t('Use Air specialization','Выбрать специализацию Воздуха')}</button>}
          </>}
        </article>;
      })}
    </div>
    <small>{t('The specialized technique is an Auto option, not a guaranteed winner or a replacement for Manual choices.',
      'Приём специализации — вариант для Авто, а не гарантированное очко или замена ручному выбору.')}</small>
  </section>;
}
