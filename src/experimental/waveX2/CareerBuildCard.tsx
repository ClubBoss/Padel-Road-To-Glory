import { useContext } from 'react';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { ChevronDown, Zap, Footprints, Target, Mountain } from 'lucide-react';
import type { PrimaryAxisId } from '../../core/types';
import { staminaCareerBenefit } from './staminaCareerCopy';
import { availableSp, type Axis, type RpgState } from '../../lib/legacies/progression';
import type { DeltaState } from '../w19/deltaEngine';
import { AthleteTrainerBudget, type AthleteTrainerBudgetControls } from '../incrementalV02/AthleteTrainerBudget';
import { buildPracticeHref, BUILD_SITUATIONS } from './buildChoice';
import { BUILD_MASTERY_TARGET, CAREER_BUILDS, buildAngleAccess, buildLiveAxes, buildProgress, buildSteps, enduranceProgress, isHybridBuild, type CareerBuild } from './careerBuild';
import { AXIS, type T } from './waveX2Model';

const FEED: Record<'overhead' | 'glass' | 'volley', [string, string]> = {
  overhead: ['high ball', 'высокий мяч'], glass: ['glass rebound', 'отскок от стекла'], volley: ['volley', 'удар с лёта'],
};

/** Axis label including Endurance, which the shared AXIS table (three match axes) does not carry. */
export const axisLabel = (axis: Axis, ru: boolean) => axis === 'endurance' ? (ru ? 'Выносливость' : 'Endurance') : AXIS[ru ? 'ru' : 'en'][axis];

export function buildName(build: CareerBuild, ru: boolean): string {
  return buildLiveAxes(build).map(a => axisLabel(a, ru)).join(' + ');
}

/**
 * Choose what the athlete becomes, then take the next real step toward it. Every button is an existing
 * authorized action (free drill, live point, Soft Angle learn/review, trainer purchase with its own spend-or-save
 * quote, owned-kit fitting review). The choice itself is a local preference and changes nothing on court.
 */
export function CareerBuildCard({ state, rpg, build, onChoose, onTrain, onAllocate, onReviewPoint, onLearnAngle, onReviewAngle, onEarth, onFitKit, trainerBudget, disabled, ru, t, staminaCareer = false }: {
  staminaCareer?: boolean;
  state: DeltaState;
  rpg?: RpgState;
  build?: CareerBuild;
  onChoose: (build: CareerBuild | undefined) => void;
  onTrain?: (axis: PrimaryAxisId) => void;
  onAllocate?: (axis: Axis) => void;
  onReviewPoint?: (axis: Axis) => void;
  onLearnAngle?: () => void;
  onReviewAngle?: () => void;
  /** Existing train-earth action: the 60s Earth (Endurance) program. */
  onEarth?: () => void;
  onFitKit?: (axis: PrimaryAxisId) => void;
  trainerBudget?: AthleteTrainerBudgetControls;
  disabled: boolean;
  ru: boolean;
  t: T;
}) {
  const endurance = build === 'endurance' ? enduranceProgress(rpg) : undefined;
  const lang = ru ? 'ru' : 'en';
  const steps = build ? buildSteps(state, rpg, build) : undefined;
  const progress = build ? buildProgress(state, rpg, build) : [];
  const target = build ? BUILD_MASTERY_TARGET[build] : undefined;
  const free = rpg ? availableSp(rpg) : 0;
  const pure = (['power', 'agility', 'control', 'endurance'] as const);
  const hybrid = CAREER_BUILDS.filter(isHybridBuild);
  const compact = rpg?.athleteDevelopmentV1 === 3;
  const noir = useContext(NoirDevelopment) && !ru;
  const flatNoir = compact && noir;
  const focusRoles = {power:['Harder shots',Zap],agility:['Reach the ball',Footprints],control:['Shot placement',Target],endurance:['Last longer',Mountain]} as const;
  const chip = (id: CareerBuild) => <button key={id} type="button" className={`x2-btn is-small ${build === id ? '' : 'is-quiet'}`}
    style={{ minHeight: 44 }} aria-pressed={build === id} data-testid={`wx-career-build-${id}`} disabled={disabled}
    onClick={() => onChoose(build === id ? undefined : id)}>{flatNoir && !isHybridBuild(id) ? (()=>{const [role,Icon]=focusRoles[id as keyof typeof focusRoles];return <span className="cn-plan-focus-card"><Icon size={19} aria-hidden="true"/><strong>{buildName(id,ru)}</strong><small>{role}</small></span>})():buildName(id, ru)}</button>;
  const hybrids = <div role="group" aria-label={t('Two-axis build', 'Две оси')} style={{ display: 'grid', gridTemplateColumns: 'repeat(3,minmax(0,1fr))', gap: 6, marginTop: 6 }}>{hybrid.map(chip)}</div>;
  const choices = <><div role="group" aria-label={t('Single focus', 'Одна ось')} style={{ display: 'grid', gridTemplateColumns: 'repeat(2,minmax(0,1fr))', gap: 6 }}>
      {pure.map(chip)}
    </div>
    {flatNoir ? <details className="r8-fold" data-testid="cn-plan-hybrids"><summary>Combine two attributes</summary>{hybrids}</details> : hybrids}</>;
  const Surface = compact && !flatNoir ? 'details' : 'section';
  const drillAction = steps?.drillAxis && onTrain && <button type="button" className={`x2-btn is-small${flatNoir?' cn-plan-primary':''}`} style={{ minHeight: 44 }} disabled={disabled}
    data-testid="wx-career-build-drill" onClick={() => onTrain(steps.drillAxis!)}>{t(`Free ${AXIS.en[steps.drillAxis]} drill`, `Бесплатная тренировка · ${AXIS.ru[steps.drillAxis]}`)}</button>;
  const future = target && <p className="x2-small" data-testid="wx-career-build-target">
    {t(`Mastery direction: ${target.en} (${target.id}). Its court option is not released yet; your ranks already count toward it.`,
      `Направление мастерства: ${target.ru} (${target.id}). Игровая опция ещё не выпущена; ранги уже идут в зачёт.`)}
    </p>;
  return <Surface className={compact && !flatNoir ? "x2-card ad-build-drawer" : "x2-card"} data-testid="wx-career-build" data-build={build ?? 'none'} data-noir-build={noir || undefined} lang={lang} open={compact && !flatNoir && Boolean(build) || undefined}>
    {!flatNoir && (compact ? <summary className="ad-ledger-summary">
      <span className="x2-eyebrow">{t('Your build', 'Ваш билд')}</span>
      <span className="ad-ledger-chips">
        <span className={`ad-ledger-chip${build ? ' is-gold' : ''}`}>
          {build ? buildName(build, ru) : t('Choose focus', 'Выбрать фокус')}
        </span>
        <ChevronDown className="ad-ledger-chevron" size={15} aria-hidden="true" />
      </span>
    </summary> : <p className="x2-eyebrow">{t('Your build', 'Ваш билд')}</p>)}
    <div className="ad-build-body">
    {flatNoir ? !build && <><p className="x2-small cn-plan-note">Choose a training focus. Nothing already earned changes.</p>{choices}</> :
      noir && build ? <details className="r8-fold"><summary>Change focus</summary>{choices}</details> : choices}
    {!build && !flatNoir && <p className="x2-small">{t('Pick one axis to specialise, or two to combine. Drills, points, trainers and owned kit then follow the build you choose. You can change it any time; nothing already earned is lost.',
      'Выберите одну ось для специализации или две для сочетания. Тренировки, очки, тренажёры и комплект будут следовать билду. Билд можно сменить в любой момент, заработанное сохраняется.')}</p>}
    {build && steps && <div className="x2-list" style={{ marginTop: 8 }}>
      <ul className="x2-small" data-testid="wx-career-build-progress" style={{ margin: 0, paddingLeft: 18 }}>
        {progress.map(p => <li key={p.axis} data-axis={p.axis}>
          {t(`${AXIS.en[p.axis]}: base ${p.base}/${p.cap} · live rank +${p.live}`, `${AXIS.ru[p.axis]}: база ${p.base}/${p.cap} · живой ранг +${p.live}`)}
        </li>)}
        {endurance && <li data-axis="endurance">{endurance.goal
          ? t(`Endurance: live rank +${endurance.live} · Earth effort ${endurance.effort}/${endurance.goal}`, `Выносливость: живой ранг +${endurance.live} · усилия «Земли» ${endurance.effort}/${endurance.goal}`)
          : t(`Endurance: live rank +${endurance.live} · Earth training complete`, `Выносливость: живой ранг +${endurance.live} · тренировка «Земли» завершена`)}</li>}
      </ul>
      {build === 'endurance' && <p className="x2-small" data-testid="wx-career-build-endurance-effect">
        {staminaCareer ? staminaCareerBenefit(t) : t('In career Live sets, Endurance can steady hard stretched or off-glass returns after a long run in the same point. It adds no speed or reach. Its effect is still under evaluation.',
          'В живых сетах карьеры выносливость может снизить разброс трудных возвратов в растяжке или от стекла после долгого бега в розыгрыше. Скорости и радиуса не добавляет. Эффект ещё оценивается.')}</p>}
      {!ru && steps.needsLiveSet && <p className="x2-small" data-testid="wx-build-live-witness">Soft Angle requires an ordinary Live set and permanent Control rank 1. Quick sets do not qualify.</p>}
      {!flatNoir && future}
      <div className={flatNoir?'cn-plan-actions':undefined} style={flatNoir?undefined:{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {flatNoir && drillAction}
        {steps.pointAxis && steps.pointNeedsTechniqueReview && onReviewPoint && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-review-point" onClick={() => onReviewPoint(steps.pointAxis!)}>
          {t('Review last free point', 'Выбрать, как использовать последнее свободное очко')}</button>}
        {steps.pointAxis && !steps.pointNeedsTechniqueReview && onAllocate && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-point" onClick={() => onAllocate(steps.pointAxis!)}>
          {t(`Place 1 of ${free} free points in ${axisLabel(steps.pointAxis, false)}`, `Вложить 1 из ${free} очков в «${axisLabel(steps.pointAxis, true)}»`)}</button>}
        {steps.earthDrill && onEarth && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-earth" onClick={onEarth}>{t('Free Earth training · 60s', 'Бесплатная тренировка «Земли» · 60 с')}</button>}
        {steps.learnAngle && onLearnAngle && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-angle" onClick={onLearnAngle}>{t('Learn Soft Angle · free', 'Изучить «Мягкий угол» · бесплатно')}</button>}
        {steps.angleReview && onReviewAngle && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-review-angle" data-angle={steps.angleReview} onClick={onReviewAngle}>
          {steps.angleReview === 'equip' ? t('Review Soft Angle for Live', 'Посмотреть «Мягкий угол» для Live')
            : !ru && steps.angleReview==='needs-slot' ? 'Soft Angle · free an equipped slot' : steps.angleReview === 'equipped' ? t('Review equipped Soft Angle', 'Посмотреть оснащённый «Мягкий угол»')
            : t('Soft Angle · learned', '«Мягкий угол» · изучен')}</button>}
        {!flatNoir && drillAction}
        {steps.kitAxis && onFitKit && <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} disabled={disabled}
          data-testid="wx-career-build-kit" onClick={() => onFitKit(steps.kitAxis!)}>
          {t(`Review owned kit for ${AXIS.en[steps.kitAxis]}`, `Свой комплект под «${AXIS.ru[steps.kitAxis]}»`)}</button>}
      </div>
      {!steps.pointAxis && !steps.learnAngle && !steps.angleReview && !steps.earthDrill && !steps.drillAxis && !steps.kitAxis &&
        <p className="x2-small" data-testid="wx-career-build-waiting">{steps.earthFullyInvested
          ? t('Another Endurance point will not reduce stamina use or increase Prime recovery. Save it for a technique or choose another attribute.',
            'Ещё одно очко выносливости не снизит расход сил и не ускорит восстановление Prime. Оставьте его для приёма или выберите другую характеристику.')
          : t('No build step is open right now. Play a set to earn the next point or finish the current program.',
          'Сейчас шагов по билду нет. Сыграйте сет, чтобы заработать очко, или завершите текущее занятие.')}</p>}
      {flatNoir && <details className="r8-fold"><summary>Change focus</summary>{choices}</details>}
      {flatNoir && future && <details className="r8-fold"><summary>Future mastery</summary>{future}</details>}
      {steps.drillAxis && trainerBudget && <AthleteTrainerBudget state={state} axis={steps.drillAxis} controls={trainerBudget} ru={ru} t={t} disabled={disabled}/>}
      {build === 'endurance' && !steps.earthFullyInvested && rpg && trainerBudget && <AthleteTrainerBudget state={state} axis="endurance" earthRpg={rpg} controls={trainerBudget} ru={ru} t={t} disabled={disabled}/>}
      {(build === 'power' || build === 'agility') && <p className="x2-small" data-testid="wx-career-build-practice">
        {t('Feel it first: ', 'Сначала попробуйте: ')}
        <a href={buildPracticeHref(build, 'helps', lang)} target="_blank" rel="noopener noreferrer">{FEED[BUILD_SITUATIONS[build].helps][ru ? 1 : 0]}</a>
        {' · '}{t('counter-case: ', 'контрпример: ')}
        <a href={buildPracticeHref(build, 'notBetter', lang)} target="_blank" rel="noopener noreferrer">{FEED[BUILD_SITUATIONS[build].notBetter][ru ? 1 : 0]}</a>
        {t(' (separate practice tab, not your save).', ' (отдельная тренировка, не ваше сохранение).')}
      </p>}
    </div>}
    </div>
  </Surface>;
}

/**
 * Home's single build step: the same existing actions as the Training card, one at a time, so the day's
 * choice (place a point, drill, or just play; Home already offers Soft Angle review) follows the athlete the player is building.
 */
export function HomeBuildStrip({ state, rpg, build, onTrain, onAllocate, onEarth, onOpen, disabled, ru, t }: {
  state: DeltaState;
  rpg?: RpgState;
  build?: CareerBuild;
  onTrain?: (axis: PrimaryAxisId) => void;
  onAllocate?: (axis: Axis) => void;
  onEarth?: () => void;
  onOpen: (keyboard: boolean) => void;
  disabled: boolean;
  ru: boolean;
  t: T;
}) {
  const lang = ru ? 'ru' : 'en';
  if (!build) return <div className="x2-card" data-testid="wx-home-build" data-build="none" style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
    <small>{t('No build chosen. Drills and points stay free to use as you like.', 'Билд не выбран. Тренировки и очки можно распределять свободно.')}</small>
    <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} disabled={disabled}
      data-testid="wx-home-build-open" onClick={event => onOpen(event.detail === 0)}>{t('Choose a build', 'Выбрать билд')}</button>
  </div>;
  const steps = buildSteps(state, rpg, build);
  const step = steps.pointNeedsTechniqueReview
    ? { id: 'review', label: t('Review point options', 'К вариантам вложения'), run: onOpen }
    : steps.angleReview === 'equip'
      ? { id: 'angle', label: t('Review Soft Angle for Live', 'Посмотреть «Мягкий угол» для Live'), run: onOpen }
    : steps.pointAxis && onAllocate
      ? { id: 'point', label: t(`Place a point in ${axisLabel(steps.pointAxis, false)}`, `Очко в «${axisLabel(steps.pointAxis, true)}»`), run: () => onAllocate(steps.pointAxis!) }
    : steps.earthDrill && onEarth ? { id: 'earth', label: t('Free Earth training · 60s', 'Тренировка «Земли» · 60 с'), run: onEarth }
    : steps.drillAxis && onTrain ? { id: 'drill', label: t(`Free ${AXIS.en[steps.drillAxis]} drill`, `Тренировка · ${AXIS.ru[steps.drillAxis]}`), run: () => onTrain(steps.drillAxis!) }
    : undefined;
  return <div className="x2-card" data-testid="wx-home-build" data-build={build} data-step={step?.id ?? 'none'} lang={lang}
    style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
    <small className="x2-eyebrow" style={{ flex: '1 1 100%' }}>{t(`Build: ${buildName(build, false)}`, `Билд: ${buildName(build, true)}`)}</small>
    {step && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} disabled={disabled}
      data-testid={`wx-home-build-${step.id}`} onClick={event => step.run(event.detail === 0)}>{step.label}</button>}
    {step?.id !== 'review' && step?.id !== 'angle' &&
      <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} disabled={disabled}
        data-testid="wx-home-build-open" onClick={event => onOpen(event.detail === 0)}>{t('Build options', 'Варианты билда')}</button>}
  </div>;
}

/** Result → build: names the exact next build step this result made possible and opens it. No write here. */
export function ResultBuildStep({ state, rpg, build, onOpen, ru, t }: {
  state: DeltaState;
  rpg?: RpgState;
  build: CareerBuild;
  onOpen: (keyboard: boolean) => void;
  ru: boolean;
  t: T;
}) {
  const steps = buildSteps(state, rpg, build);
  const next = steps.pointNeedsTechniqueReview
    ? rpg && buildAngleAccess(rpg) ? t('review the skill point or Soft Angle', 'выбрать вложение очка или «Мягкий угол»')
      : t('review what investing unlocks', 'посмотреть, что откроет вложение очка')
    : steps.angleReview === 'equip' ? t('review Soft Angle for Live', 'посмотреть «Мягкий угол» для Live')
    : steps.pointAxis ? t(`place a point in ${axisLabel(steps.pointAxis, false)}`, `вложить очко в «${axisLabel(steps.pointAxis, true)}»`)
    : steps.learnAngle ? t('learn Soft Angle for free', 'бесплатно изучить «Мягкий угол»')
    : steps.earthDrill ? t('free Earth training', 'бесплатная тренировка «Земли»')
    : steps.drillAxis ? t(`free ${AXIS.en[steps.drillAxis]} drill`, `бесплатная тренировка · ${AXIS.ru[steps.drillAxis]}`)
    : undefined;
  if (!next) return null;
  return <p className="living-result-note" data-testid="result-build-step" data-build={build} lang={ru ? 'ru' : 'en'}>
    {t(`Build ${buildName(build, false)}: next, ${next}.`, `Билд ${buildName(build, true)}: дальше — ${next}.`)}{' '}
    <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight: 44 }} data-testid="result-build-open"
      onClick={event => onOpen(event.detail === 0)}>{t('Open build', 'Открыть билд')}</button>
  </p>;
}
