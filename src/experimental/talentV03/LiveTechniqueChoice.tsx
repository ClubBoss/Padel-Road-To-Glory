import { playerWords } from '../careerWorld/plainWords';
import { FlatDrivePilotChoice, type FlatDrivePilotView } from './FlatDrivePilotChoice';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { TalentBranchHeader, TalentBranchRail, TalentNodeCard } from '../rewardExperience/TalentTreePrimitives';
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

export function LiveTechniqueChoice({rpg, ru, disabled, frozen, act, delta, postCapWaterTraining = false, flatDrivePilot}: {
  rpg: RpgState;
  delta?: DeltaState;
  ru: boolean;
  disabled: boolean;
  frozen: boolean;
  act: (action: CandidateAction) => void;
  postCapWaterTraining?: boolean;
  flatDrivePilot?: FlatDrivePilotView;
}) {
  const heading = useId();
  const reviewDetails = useId();
  const [rankReview, setRankReview] = useState<string>();
  const rankReviewOpener = useRef<HTMLButtonElement>(null);
  const techniqueLabels = useRef<Partial<Record<TechniqueId, HTMLElement | null>>>({});
  const t = playerWords((en, local) => ru ? local : en, ru);
  const free = availableSp(rpg);
  const built = options.map(id => ({id, ...liveTechniqueOption(rpg, id)}));
  const names = {angle:t('Soft Angle','Мягкий угол'), rush:t('Net Rush','Атака у сетки')};
  const using = built.filter(option => option.status === 'equipped').map(option => names[option.id]);
  // Ordinary Home and Coach improve the base athlete, not either technique's
  // permanent rank. Allocation is the existing earned action on this screen.
  const eligibleDelta = rpg.sets > 0 && !disabled && !frozen && delta && !delta.draft &&
    !delta.training && !delta.tour?.active && !delta.sportResearch && !delta.trialPartner ? delta : undefined;
  const atCap = level(rpg) === thresholds.length;
  const visualTree = typeof window !== 'undefined' && careerLifeEnabled(window.location);
  const drive = visualTree ? flatDrivePilot : undefined;
  const power = permanentRank(rpg, 'power');
  if (drive?.unlocked && drive.earnedOrdinary && drive.learned && drive.equipped && power >= 2)
    using.push(t('Flat Drive', 'Плоский драйв'));
  function closeRankReview() {
    setRankReview(undefined);
    rankReviewOpener.current?.focus({preventScroll:true});
  }
  const renderOptions = (cards: React.ReactNode) => visualTree
    ? <TalentBranchRail label={t('Available Live techniques', 'Доступные приёмы Live')}>{cards}</TalentBranchRail>
    : <div className="t3-live-choice-grid">{cards}</div>;
  return <section className="t3-live-choice" aria-labelledby={heading} data-testid="career-mastery-live-techniques">
    {visualTree ? <TalentBranchHeader heading={heading} title={t('Your Live techniques', 'Ваши приёмы для Live')}
      freePoints={free} equippedCount={using.length} equippedNames={using} t={t} /> : <>
    <h3 id={heading}>{t('Your Live techniques', 'Ваши приёмы для Live')}</h3>
    <p>{t('Same athlete, different options. Compare them before your next ordinary Live set.',
      'Один спортсмен, разные варианты. Сравните их перед следующим обычным Live-сетом.')}</p>
    <p role="status" className="t3-live-choice-budget">
      {t('Development points free', 'Очки развития: свободно')}: <strong>{free}</strong>
      {' · '}{t('Equipped', 'Оснащены')}: {using.join(' + ') || t('None', 'нет')}
    </p>
    </>}
    {frozen && <p>{t('The prepared set keeps its original loadout. Change techniques between sets.',
      'Подготовленный сет сохраняет прежний набор. Меняйте приёмы между сетами.')}</p>}
    {renderOptions(<>{built.map(({id, rank, tier, nextRank, status, action}) => {
        const axis = id === 'angle' ? t('Control', 'Контроль') : t('Agility', 'Ловкость');
        const element = id === 'angle' ? t('Water', 'Вода') : t('Air', 'Воздух');
        const needsRank = status === 'locked' && rank < 1;
        const rankAxis = techniqueAxis[id];
        const rankChoice = needsRank && eligibleDelta ? pointAllocationPreview(rpg, eligibleDelta, rankAxis) : undefined;
        const rankKey = rankChoice && eligibleDelta ? JSON.stringify([
          id, eligibleDelta.athlete.createdAtMs, eligibleDelta.matchSeq, rankChoice, rpg,
        ]) : undefined;
        const reviewedRank = Boolean(rankKey && rankReview === rankKey);
        const contents = <>
          <header><strong ref={node => { techniqueLabels.current[id] = node; }} tabIndex={-1}>{names[id]}</strong>
            {!visualTree && <small>{element} · {axis} {rank}</small>}</header>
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
              <small>{rpg.learnedAngle && rpg.activeAngle && angleAccess(rpg) && atCap
                // At the point cap the freed point would be spent on Agility, leaving none to equip either technique.
                ? t('All 8 development points are invested. Opening Net Rush would use Soft Angle\'s point, and then neither technique could be equipped. Keeping your current build is the playable choice.',
                    'Все 8 очков развития вложены. Открытие атаки у сетки заберёт очко «Мягкого угла», и тогда ни один приём нельзя будет оснастить. Текущая сборка остаётся играбельным выбором.')
                : rpg.learnedAngle && rpg.activeAngle && angleAccess(rpg)
                ? t('Unequip Soft Angle to free a point, or keep it and play your current build.',
                    'Снимите «Мягкий угол», чтобы освободить очко, или продолжайте с текущей сборкой.')
                : atCap
                  ? t('This build has invested all its development points. You can still play without Net Rush.',
                      'В этой сборке все очки вложены. Можно играть и без атаки у сетки.')
                  : t('Earn a development point through career sets. Home and Coach train your base Agility, not this technique rank.',
                      'Заработайте очко развития в карьерных сетах. Дом и тренер развивают базовую ловкость, не этот ранг приёма.')}</small>}
            {id === 'angle' && needsRank && rpg.sets > 0 && <>
              <small>{t('Home and Coach train your base Control, not the rank Soft Angle needs.',
                'Дом и тренер развивают базовый Контроль, а не ранг, нужный для «Мягкого угла».')}</small>
              {eligibleDelta && free === 0 && <small>{rpg.activeNetRush && rpg.learnedNetRush && netRushAccess(rpg)
                ? atCap
                  ? t('Unequipping Net Rush frees a point for Control. If you invest it, neither technique can be equipped with your remaining points.',
                      'Снятие атаки у сетки освободит очко для Контроля. Если его вложить, оставшихся очков не хватит для оснащения ни одного приёма.')
                  : t('Unequip Net Rush to free a point for Control, or keep it and play your current build.',
                      'Снимите атаку у сетки, чтобы освободить очко для Контроля, или продолжайте с текущей сборкой.')
                : atCap
                  ? t('The points in this build are already invested. You can still play without Soft Angle.',
                      'Очки этой сборки уже вложены. Можно играть и без «Мягкого угла».')
                  : t('Earn a development point through career sets to invest in Control.',
                      'Заработайте очко развития в карьерных сетах и вложите его в Контроль.')}</small>}
              {postCapWaterTraining && atCap && <small>{t(
                'Water training can earn permanent Control at the level cap. Find it under Training → Element training. Equipping still needs a free point.',
                'На предельном уровне тренировка Воды повышает постоянный Контроль: Тренировка → Тренировка стихий. Для оснащения всё равно нужно свободное очко.')}</small>}
            </>}
            {rankKey && <>
              <button type="button" className="t3-link-btn" style={{ minHeight:44 }}
                data-testid={id === 'rush' ? 'career-mastery-technique-rush-review-agility' : 'career-mastery-technique-angle-review-control'}
                aria-expanded={reviewedRank}
                onClick={event=>{
                  rankReviewOpener.current = event.currentTarget;
                  setRankReview(reviewedRank ? undefined : rankKey);
                }}>
                {id === 'rush' ? t('Review permanent Agility','Вложение в Ловкость')
                  : t('Review permanent Control','Вложение в Контроль')}
              </button>
              {reviewedRank && rankChoice && <PointAllocationReview choice={rankChoice} t={t}
                detailId={reviewDetails} netRush={id === 'rush'} onKeep={closeRankReview} onInvest={()=>{
                  setRankReview(undefined);
                  techniqueLabels.current[id]?.focus({preventScroll:true});
                  act({type:'allocate',axis:rankAxis});
                }} />}
            </>}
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
        </>;
        if (!visualTree) return <article key={id} className="t3-live-choice-option" data-testid={`career-mastery-technique-${id}`}
          data-status={status} data-tier={tier}>{contents}</article>;
        const tone = status === 'equipped' ? 'equipped' : status === 'ready-to-learn' || status === 'ready-to-equip' ? 'ready'
          : status === 'needs-point' ? 'needs-point' : 'locked';
        const badge = status === 'equipped' ? t('Equipped', 'Оснащён') : status === 'ready-to-learn' ? t('Ready to learn', 'Можно изучить')
          : status === 'ready-to-equip' ? t('Ready to equip', 'Можно оснастить') : status === 'needs-point' ? t('Needs a point', 'Нужно очко')
          : t('Locked', 'Закрыт');
        return <TalentNodeCard key={id} family={id === 'angle' ? 'control' : 'agility'} status={tone} rawStatus={status} tier={tier}
          elementLabel={element} statLabel={`${axis} ${rank}`} badgeLabel={badge} testId={`career-mastery-technique-${id}`}>{contents}</TalentNodeCard>;
      })}
      {drive && <FlatDrivePilotChoice pilot={drive} power={power} free={free} locked={disabled || frozen} t={t} />}
    </>)}
    <small>{t('Auto only uses a technique when the return gets harder. Manual shot choices are not replaced.',
      'Авто применяет приём только когда ответ усложняется. Выбранные вручную удары не подменяются.')}</small>
  </section>;
}
