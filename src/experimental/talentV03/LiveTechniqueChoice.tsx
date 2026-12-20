import { useId, useRef, useState } from 'react';
import {
  angleAccess, availableSp, level, netRushAccess, nextTierRank, permanentRank, techniqueAxis, techniqueTier, thresholds,
  type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import { tierReach } from '../waveX2/techniqueMastery';
import { PointAllocationReview, pointAllocationPreview } from '../waveX2/PointAllocationReview';
import type { DeltaState } from '../w19/deltaEngine';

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

export function LiveTechniqueChoice({rpg, ru, disabled, frozen, act, onTrainAxis, delta}: {
  rpg: RpgState;
  delta?: DeltaState;
  ru: boolean;
  disabled: boolean;
  frozen: boolean;
  act: (action: CandidateAction) => void;
  onTrainAxis?: (axis: (typeof techniqueAxis)[TechniqueId], keyboard: boolean) => void;
}) {
  const heading = useId();
  const reviewDetails = useId();
  const [airReview, setAirReview] = useState<string>();
  const airReviewOpener = useRef<HTMLButtonElement>(null);
  const airLabel = useRef<HTMLElement>(null);
  const t = (en: string, local: string) => ru ? local : en;
  const free = availableSp(rpg);
  const built = options.map(id => ({id, ...liveTechniqueOption(rpg, id)}));
  const names = {angle:t('Soft Angle','Мягкий угол'), rush:t('Net Rush','Атака у сетки')};
  const using = built.filter(option => option.status === 'equipped').map(option => names[option.id]);
  const lockedAir = rpg.sets > 0 && permanentRank(rpg,'agility') < 1;
  // Home and Coach train the base athlete; only this existing RPG investment
  // qualifies the permanent technique rank. Keep its confirmation explicit.
  const eligibleDelta = lockedAir && !disabled && !frozen && delta && !delta.draft &&
    !delta.training && !delta.tour?.active && !delta.sportResearch && !delta.trialPartner ? delta : undefined;
  const airChoice = eligibleDelta ? pointAllocationPreview(rpg,eligibleDelta,'agility') : undefined;
  const airKey = airChoice && eligibleDelta ? JSON.stringify([
    eligibleDelta.athlete.createdAtMs,eligibleDelta.matchSeq,rpg.xp,rpg.ranks,rpg.effort,
    rpg.learnedNetRush,eligibleDelta.archive?.equipped,airChoice,
  ]) : undefined;
  const reviewedAir = Boolean(airKey && airReview === airKey);
  function closeAirReview() {
    setAirReview(undefined);
    airReviewOpener.current?.focus({preventScroll:true});
  }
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
          <header><strong ref={id === 'rush' ? airLabel : undefined} tabIndex={id === 'rush' ? -1 : undefined}>{names[id]}</strong>
            <small>{element} · {axis} {rank}</small></header>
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
            {id === 'rush' && eligibleDelta && free === 0 &&
              <small>{rpg.learnedAngle && rpg.activeAngle && angleAccess(rpg) && level(rpg) >= thresholds.length
                // At the point cap the freed point would be spent on Agility, leaving none to equip either technique.
                ? t('All 8 development points are invested. Opening Net Rush would use Soft Angle\'s point, and then neither technique could be equipped. Keeping your current build is the playable choice.',
                    'Все 8 очков развития вложены. Открытие атаки у сетки заберёт очко «Мягкого угла», и тогда ни один приём нельзя будет оснастить. Текущая сборка остаётся играбельным выбором.')
                : rpg.learnedAngle && rpg.activeAngle && angleAccess(rpg)
                ? t('Unequip Soft Angle to free a point, or keep it and play your current build.',
                    'Снимите «Мягкий угол», чтобы освободить очко, или продолжайте с текущей сборкой.')
                : level(rpg) >= thresholds.length
                  ? t('This build has invested all its development points. You can still play without Net Rush.',
                      'В этой сборке все очки вложены. Можно играть и без атаки у сетки.')
                  : t('Earn a development point through career sets. Home and Coach train your base Agility, not this technique rank.',
                      'Заработайте очко развития в карьерных сетах. Дом и тренер развивают базовую ловкость, не этот ранг приёма.')}</small>}
            {id === 'rush' && airKey && <>
              <button type="button" ref={airReviewOpener} className="t3-link-btn" style={{ minHeight:44 }}
                data-testid="career-mastery-technique-rush-review-agility" aria-expanded={reviewedAir}
                onClick={()=>setAirReview(reviewedAir ? undefined : airKey)}>
                {t('Review permanent Agility','Вложение в Ловкость')}
              </button>
              {reviewedAir && airChoice && <PointAllocationReview choice={airChoice} t={t}
                detailId={reviewDetails} netRush onKeep={closeAirReview} onInvest={()=>{
                  setAirReview(undefined);
                  airLabel.current?.focus({preventScroll:true});
                  act({type:'allocate',axis:'agility'});
                }} />}
            </>}
            {id === 'angle' && rpg.sets > 0 && rank < 1 && !disabled && !frozen && onTrainAxis &&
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
