import { useId } from 'react';
import {
  angleAccess, availableSp, netRushAccess, nextTierRank, permanentRank, techniqueAxis, techniqueTier,
  type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { tierReach } from '../waveX2/techniqueMastery';

const options = ['angle', 'rush'] as const;
type Status = 'locked' | 'ready-to-learn' | 'ready-to-equip' | 'needs-point' | 'equipped';

/** Read the same permanent state and operations that the ordinary V5 Live setup freezes.
 * The preview tree, ordinary base training totals and worn kit cannot qualify either choice. */
export function liveTechniqueOption(rpg: RpgState, technique: TechniqueId) {
  const rank = permanentRank(rpg, techniqueAxis[technique]);
  const access = technique === 'angle' ? angleAccess(rpg) : netRushAccess(rpg);
  const learned = technique === 'angle' ? rpg.learnedAngle : rpg.learnedNetRush === true;
  const equipped = access && learned && (technique === 'angle' ? rpg.activeAngle : rpg.activeNetRush === true);
  const status: Status = !access ? 'locked' : equipped ? 'equipped' : !learned ? 'ready-to-learn'
    : availableSp(rpg) > 0 ? 'ready-to-equip' : 'needs-point';
  const action: CandidateAction | undefined =
    status === 'ready-to-learn' ? {type: technique === 'angle' ? 'learn-angle' : 'learn-net-rush'}
    : status === 'ready-to-equip' || status === 'equipped'
      ? {type: technique === 'angle' ? 'toggle-angle' : 'toggle-net-rush'} : undefined;
  return {rank, tier: rank > 0 ? techniqueTier(rpg, technique) : 0 as const, nextRank: rank > 0 ? nextTierRank(rpg, technique) : 1, status, action};
}

export function LiveTechniqueChoice({rpg, ru, disabled, frozen, act, onTrainAxis}: {
  rpg: RpgState;
  ru: boolean;
  disabled: boolean;
  frozen: boolean;
  act: (action: CandidateAction) => void;
  onTrainAxis?: (axis: (typeof techniqueAxis)[TechniqueId], keyboard: boolean) => void;
}) {
  const heading = useId();
  const t = (en: string, local: string) => ru ? local : en;
  const free = availableSp(rpg);
  const built = options.map(id => ({id, ...liveTechniqueOption(rpg, id)}));
  const names = {angle:t('Soft Angle','Мягкий угол'), rush:t('Net Rush','Атака у сетки')};
  const using = built.filter(option => option.status === 'equipped').map(option => names[option.id]);
  return <section className="t3-live-choice" aria-labelledby={heading} data-testid="career-mastery-live-techniques">
    <h3 id={heading}>{t('Your Live techniques', 'Ваши приёмы для Live')}</h3>
    <p>{t('Same athlete, different options. Compare them before your next ordinary Live set.',
      'Один спортсмен, разные варианты. Сравните их перед следующим обычным Live-сетом.')}</p>
    <p role="status" className="t3-live-choice-budget">
      {t('Development points free', 'Очки развития: свободно')}: <strong>{free}</strong>
      {' · '}{t('Equipped', 'Оснащены')}: {using.join(' + ') || t('None', 'нет')}
    </p>
    {frozen && <p>{t('The prepared set keeps its original loadout. Change techniques between sets.',
      'Подготовленный сет сохраняет прежний набор. Меняйте приёмы между сетами.')}</p>}
    <div className="t3-live-choice-grid">
      {built.map(({id, rank, tier, nextRank, status, action}) => {
        const axis = id === 'angle' ? t('Control', 'Контроль') : t('Agility', 'Ловкость');
        const element = id === 'angle' ? t('Water', 'Вода') : t('Air', 'Воздух');
        return <article key={id} className="t3-live-choice-option" data-testid={`career-mastery-technique-${id}`}
          data-status={status} data-tier={tier}>
          <header><strong>{names[id]}</strong><small>{element} · {axis} {rank}</small></header>
          <p>{id === 'angle'
            ? t('Shortens a suitable volley into an angle.', 'Укорачивает подходящий удар с лёта под углом.')
            : t('Looks for a front-corner opening.', 'Ищет возможность сыграть в передний угол.')}</p>
          <small>{tier !== 0 ? `${t('Tier','Уровень')} ${tier}/3: ${tierReach(id, tier, t)}.`
            : t('Unlocked by permanent rank, not kit.', 'Открывается постоянным рангом, не снаряжением.')}
          {tier > 0 && nextRank !== undefined && ` ${t('Next tier at rank', 'Следующий уровень на ранге')} ${nextRank}.`}</small>
          {status === 'locked' ? <>
            <small>
              {rpg.sets <= 0 && t('Finish one career set. ', 'Завершите один сет карьеры. ')}
              {rank < 1 && t('Reach permanent rank 1 in this attribute.', 'Получите постоянный ранг 1 по этой характеристике.')}
            </small>
            {rpg.sets > 0 && rank < 1 && !disabled && !frozen && onTrainAxis &&
              <button type="button" className="t3-link-btn" style={{ minHeight: 44 }}
                data-testid={`career-mastery-technique-${id}-train-${techniqueAxis[id]}`}
                onClick={event => onTrainAxis(techniqueAxis[id], event.detail === 0)}>
                {t(`Review ${axis} training`, `К тренировкам: ${axis}`)}
              </button>}
          </> : status === 'needs-point' ? <small>{using.length
            ? t('Free a point by removing an equipped technique. Learned techniques stay learned.',
              'Освободите очко, сняв оснащённый приём. Изученные приёмы сохраняются.')
            : t('Equipping needs one free development point.', 'Для оснащения нужно одно свободное очко развития.')}</small>
          : action && <button type="button" className="t3-link-btn"
            data-testid={`career-mastery-technique-${id}-action`}
            aria-label={`${names[id]}: ${status === 'equipped' ? t('Unequip', 'Снять') : status === 'ready-to-learn' ? t('Learn', 'Изучить') : t('Equip', 'Оснастить')}`}
            disabled={disabled || frozen} onClick={() => act(action)}>
            {status === 'equipped' ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко')
              : status === 'ready-to-learn' ? t('Learn for free', 'Изучить бесплатно')
              : t('Equip · use 1 point', 'Оснастить · занять 1 очко')}
          </button>}
        </article>;
      })}
    </div>
    <small>{t('Auto only uses a technique when the return gets harder. Manual shot choices are not replaced.',
      'Авто применяет приём только когда ответ усложняется. Выбранные вручную удары не подменяются.')}</small>
  </section>;
}
