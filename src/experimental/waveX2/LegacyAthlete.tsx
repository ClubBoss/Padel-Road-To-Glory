import { Footprints, Mountain, Target, Zap } from 'lucide-react';
import { playerWords } from '../careerWorld/plainWords';
import { gearValue } from './gearCompare';
import { TechniqueMastery } from './techniqueMastery';
import { staminaCareerBenefit } from './staminaCareerCopy';
import { PointPlans, type ControlPlanReview } from './PointPlans';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { useContext, useEffect, useId, useRef, useState } from 'react';
import { hasLongAthlete, LONG_ATHLETE_POINT_LEVELS, LONG_ATHLETE_THRESHOLDS, allocate, angleAccess, availableSp, axes, athleteLevel, nextAthleteXp, nextAthletePointXp, level, netRushAccess, permanentRank, techniqueAccessV1, techniqueEquippedCountV1, techniqueLearnedV1, techniqueProfileSignedOrdinary, thresholds, type Axis, type RpgState } from '../../lib/legacies/progression';
import { TECHNIQUE_ACTIVE_CAP_V1, TECHNIQUE_PROFILE_V1, techniqueCatalogue } from '../athleteMastery9/techniqueRegistryV1';
import { ordinaryTechniqueName, sportingChoiceContactHint } from '../talentV03/ordinaryTechniqueCopy';
import type { CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import { archiveBonus } from '../bplus/archive';
import { attributeReadout, courtShifts } from './attributeReadout';
import { CourtShiftList } from './CourtShiftList';
import { ordinaryAthlete } from '../careerWorld/courtNumbers';
import { AthleteCadenceMeter } from './AthleteCadenceMeter';
import { PointAllocationReview, pointAllocationPreview, pointAllocationReceipt, type PointAllocationMark } from './PointAllocationReview';
import './legacyAthlete.css';
import type { TrainingMatchTarget } from './TrainingMatchHandoff';

const copy = {
  power: ['Fire · Power', 'Огонь · Сила'],
  agility: ['Air · Agility', 'Воздух · Ловкость'],
  control: ['Water · Control', 'Вода · Контроль'],
  endurance: ['Earth · Endurance', 'Земля · Выносливость'],
} as const;

export function LegacyAthlete({ rpg, delta, remaining, disabled, ru, act, cupWithRpg = false, directEarthTraining = false, reviewPermanentAllocation = false, ordinaryQuickPrep = false, preparedReturn, clubhouseCadence = false, comparePointPlans = false, controlPlan, integratedRpg = false, staminaCareer = false, sportingChoice = false, ordinaryPracticeReturn = false, matchReturn }: {
  preparedReturn?: TrainingMatchTarget;
  /** The way back to the next rival after a point is saved, when no exact preparation was recorded. */
  matchReturn?: TrainingMatchTarget;
  /** Decoded current ordinary court law, not inferred from XP, query or learned status. */
  sportingChoice?: boolean;
  /** Existing exact prepared ordinary target, with no active training or protected practice boundary. */
  ordinaryPracticeReturn?: boolean;
  clubhouseCadence?: boolean;
  comparePointPlans?: boolean;
  controlPlan?: ControlPlanReview;
  staminaCareer?: boolean;
  /** Integrated Sporting RPG candidate: a second equal-budget specialization (Air / Net Rush). */
  integratedRpg?: boolean;
  rpg: RpgState; delta: DeltaState; remaining?: number; disabled: boolean; ru: boolean;
  act: (a: CandidateAction) => void; cupWithRpg?: boolean; directEarthTraining?: boolean; reviewPermanentAllocation?: boolean; ordinaryQuickPrep?: boolean;
}) {
  const noir = useContext(NoirDevelopment) && !ru;
  const t = playerWords((en, russian) => ru ? russian : en, ru);
  const free = availableSp(rpg);
  const n = athleteLevel(rpg);
  const nextXp = nextAthleteXp(rpg);
  const nextPoint = nextAthletePointXp(rpg);
  const nextPointLevel = nextPoint === undefined ? undefined
    : nextPoint <= thresholds[thresholds.length - 1]
      ? thresholds.indexOf(nextPoint as typeof thresholds[number]) + 1
      : LONG_ATHLETE_POINT_LEVELS.find(l => LONG_ATHLETE_THRESHOLDS[l - 1] === nextPoint);
  const earthEffort = rpg.effort.endurance;
  const nextEarth = earthEffort < 30 ? 30 : earthEffort < 90 ? 90 : undefined;
  const ordinary = noir && rpg.techniqueProfileV1 === TECHNIQUE_PROFILE_V1;
  const softAngleAccess = (s:RpgState) => ordinary ? techniqueAccessV1(s,'soft_angle') : angleAccess(s);
  const canLearn = softAngleAccess(rpg);
  const rushOpen = ordinary ? techniqueAccessV1(rpg,'net_rush') : netRushAccess(rpg);
  const full = ordinary && techniqueEquippedCountV1(rpg) >= TECHNIQUE_ACTIVE_CAP_V1;
  const signed = !ordinary || techniqueProfileSignedOrdinary(rpg);
  const techniqueLock = (axis: 'Control'|'Agility') => ordinary
    ? (!signed ? 'Locked · finish an ordinary Live set' : `Locked · permanent ${axis} rank 1 needed`)
    : axis==='Control' ? t('Locked · finish 1 set and reach permanent Control rank 1','Закрыт · завершите 1 сет и достигните постоянного ранга Контроля 1')
    : t('Locked · finish 1 set and reach permanent Agility rank 1','Закрыта · завершите 1 сет и достигните постоянного ранга Ловкости 1');
  const mayChangeTechnique = !disabled && !delta.draft && (!ordinary || !delta.tour?.active && !delta.trialPartner && !delta.sportResearch);
  const currentChoice = ordinary && sportingChoice && mayChangeTechnique && signed;
  const angleEquipped = currentChoice && canLearn && rpg.learnedAngle && rpg.activeAngle;
  const rushEquipped = currentChoice && rushOpen && rpg.learnedNetRush && rpg.activeNetRush;
  const practiceNames = [angleEquipped ? 'Soft Angle' : undefined,rushEquipped ? 'Net Rush' : undefined].filter(Boolean);
  const canReturnToPractice = currentChoice && ordinaryPracticeReturn && preparedReturn?.mode==='live' && practiceNames.length>0;
  const pointWait = currentChoice && free === 0 && !full
    ? nextPoint !== undefined ? `${nextPoint - rpg.xp} Athlete XP to your next point.`
      : techniqueEquippedCountV1(rpg)>0 ? 'All points earned. Unequip another technique to recover its point.'
      : 'All earned points are permanently invested.'
    : undefined;
  const angleState = rpg.activeAngle ? t('Equipped · 1 point in use','Оснащён · занято 1 очко')
    : rpg.learnedAngle ? (full ? 'Learned · all 3 slots occupied' : t('Learned · not equipped','Изучен · не оснащён'))
    : canLearn ? t('Ready to learn · free','Можно изучить · бесплатно')
    : techniqueLock('Control');
  const wait = disabled || Boolean(delta.draft);
  const showQuickPrep = ordinaryQuickPrep && !wait;
  const liveStatLegend = useId();
  const gear = archiveBonus(delta.archive?.equipped ?? {});
  const budgetFocus = useRef<HTMLElement>(null);
  const techniqueDetails = useRef<HTMLDetailsElement>(null);
  const techniqueControl = useRef<HTMLButtonElement>(null);
  const rushControl = useRef<HTMLButtonElement>(null);
  const rushHeading = useRef<HTMLElement>(null);
  const [rushReview, setRushReview] = useState<{key:string;axis:Axis;opener:HTMLButtonElement}>();
  const controls = useRef<Partial<Record<Axis, HTMLButtonElement>>>({});
  const [picked, setPicked] = useState<{ axis: Axis; key: string }>();
  const [pendingPoint, setPendingPoint] = useState<PointAllocationMark>();
  const savedPoint = noir && !wait ? pointAllocationReceipt(pendingPoint,rpg,delta) : null;
  const savedLesson = mayChangeTechnique && savedPoint?.lessons.find(id=>id==='soft_angle' || (integratedRpg && id==='net_rush'));
  const savedBase = savedPoint && savedPoint.axis !== 'endurance' ? delta.athlete.axes[savedPoint.axis] : 0;
  const savedShifts = savedPoint && pendingPoint
    ? courtShifts(savedPoint.axis, ordinaryAthlete(delta, pendingPoint.before), ordinaryAthlete(delta, rpg)) : [];
  const court = noir ? attributeReadout(delta, rpg) : undefined;
  const permanentHelp = 'Athlete XP earns skill points. Points and Mastery add ★ ranks to unlock techniques. ' + (delta.livingV1 ? 'Endurance Lv 12 and 18 also grant ★. ' : '') + 'Gear never adds ★. Court numbers are a reference shot.';
  const backToMatch = savedPoint && matchReturn ? preparedReturn ?? matchReturn : undefined;
  // Passive clock ticks are deliberately not part of the key: the reviewed rank,
  // point budget, technique and worn kit stay valid only while these inputs match.
  const key = reviewPermanentAllocation ? JSON.stringify([delta.athlete.createdAtMs,delta.matchSeq,rpg.xp,rpg.sets,
    rpg,delta.athlete.axes,delta.archive?.equipped,Boolean(delta.tour?.active),delta.trialPartner,delta.sportResearch]) : '';
  const selection = reviewPermanentAllocation && !wait && picked?.key === key
    ? pointAllocationPreview(rpg, delta, picked.axis, ordinary) : null;
  // "+" only opens the decision. On a phone it opens under the tab bar, so bring its buttons into view.
  const reviewedAxis = selection?.axis;
  useEffect(() => {
    if (reviewedAxis) document.querySelector('[data-testid="allocate-confirm"]')?.scrollIntoView?.({ block: 'nearest' });
  }, [reviewedAxis]);
  const reviewingRush = integratedRpg && selection?.rushCompetes && rushReview?.key === key &&
    rushReview.axis === selection.axis ? rushReview : undefined;
  function reviewNetRush(opener: HTMLButtonElement) {
    if (!integratedRpg || !selection?.rushCompetes || wait || !techniqueDetails.current) return;
    setRushReview({key,axis:selection.axis,opener});
    techniqueDetails.current.open = true;
    rushHeading.current?.focus();
  }
  function review(axis: Axis) {
    setRushReview(undefined);
    if (noir) setPendingPoint(undefined);
    if (reviewPermanentAllocation) {
      if (!wait && free > 0) setPicked({ axis, key });
    } else act({type:'allocate',axis});
  }
  function invest() {
    if (!selection || wait || free <= 0) return;
    if (noir) setPendingPoint({before:rpg,axis:selection.axis,career:delta.athlete.createdAtMs,set:delta.matchSeq});
    setPicked(undefined);
    budgetFocus.current?.focus({preventScroll:true});
    act({type:'allocate',axis:selection.axis});
  }

  function openTechniqueSection() {
    const details = techniqueDetails.current;
    const action = techniqueControl.current;
    if (!details) return;
    setPicked(undefined);
    details.open = true;
    if (action && !action.disabled && !wait) action.focus();
  }
  const nearCap = !hasLongAthlete(rpg) && level(rpg) >= thresholds.length - 1;
  const specializationCue = mayChangeTechnique && reviewPermanentAllocation && !selection && !savedPoint ? (
    canLearn && !rpg.learnedAngle
      ? {
          kind: 'learn-free' as const,
          text: t('Soft Angle is unlocked to learn for free (0 points).', '«Мягкий угол» можно изучить бесплатно (0 очков).'),
          action: t('Review Soft Angle', 'Открыть «Мягкий угол»'),
        }
      : free === 1 && !full && canLearn && rpg.learnedAngle && !rpg.activeAngle
        ? {
            kind: 'tradeoff' as const,
            text: t('1 point available: invest permanently in an attribute or equip Soft Angle for Live.', 'Доступно 1 очко: вложите его в характеристику навсегда или оснастите «Мягкий угол» для Live.'),
            action: t('Review Soft Angle', 'Открыть «Мягкий угол»'),
          }
      : free === 1 && nearCap && !canLearn && !rpg.activeAngle && softAngleAccess(allocate(rpg, 'control'))
        ? {
            kind: 'near-cap-control' as const,
            text: t('Near cap: investing a point in Control also unlocks free Soft Angle learning.', 'Близко к лимиту: вложение очка в Контроль также откроет бесплатное изучение «Мягкого угла».'),
            action: undefined,
          }
        : undefined
  ) : undefined;

  return <section className="legacy-athlete" data-testid="convergence-athlete" data-r8-attributes={noir || undefined} aria-label={t('Four Legacies athlete','Атлет четырёх школ')}>
    <div className="legacy-athlete-header"><strong>{noir ? 'Athlete XP' : <>{t('Athlete','Атлет')} · {t('Level','Ур.')} {n}</>}</strong><b data-ready={free > 0 && !wait ? 'true' : undefined} data-testid="convergence-budget" ref={budgetFocus} tabIndex={reviewPermanentAllocation ? -1 : undefined}>{noir ? (free > 0 && !wait ? `${free} ${free === 1 ? 'point' : 'points'} to spend` : 'No points free') : <>{free > 0 && !wait ? t('Allocate: ', 'Вложить: ') : t('Points: ', 'Очки: ')}{free}</>}</b></div>
    {!noir && hasLongAthlete(rpg) && nextPoint!==undefined && rpg.xp>=160 && <small>{t("Next skill point at","Следующее очко развития при")} {nextPoint} XP</small>}
    {!noir && hasLongAthlete(rpg) && nextPoint===undefined && <small>{t("All skill points earned. Further levels mark career experience.","Все очки развития получены. Дальнейшие уровни отражают опыт карьеры.")}</small>}
    {savedPoint && <div role="status" className="road13-saved-point" data-testid="road13-point-saved">
      <strong>{copy[savedPoint.axis][0].split(' · ')[1]}{savedPoint.axis === 'endurance' ? ' ★' : ''} {savedBase + savedPoint.rankBefore} → {savedBase + savedPoint.rankAfter} saved</strong>
      <CourtShiftList shifts={savedShifts} testId="saved-court-shift"/>
      <small>{savedPoint.remaining} {savedPoint.remaining===1?'skill point':'skill points'} left. No Cash or XP spent.</small>
      {savedPoint.lessons.length > 0 && <small>
        {savedPoint.lessons.map(id=>ordinaryTechniqueName(id,false)).join(' and ')} ready to learn for free.
        {savedPoint.remaining === 0 && ' Equip still needs a point.'}
      </small>}
      {savedLesson && <button type="button" className="x2-btn is-quiet" data-testid="road13-review-saved-lesson"
        onClick={()=>{
          if (!techniqueDetails.current) return;
          techniqueDetails.current.open=true;
          const action = savedLesson==='soft_angle' ? techniqueControl.current : rushControl.current;
          action?.focus();
        }}>Review {ordinaryTechniqueName(savedLesson,false)}</button>}
      {backToMatch && <button type="button" className={savedPoint.remaining === 0 ? 'x2-cta road13-back-to-match' : 'x2-btn is-quiet road13-back-to-match'}
        data-testid="attributes-back-to-match" onClick={event => backToMatch.open(event.detail === 0)}>
        Match setup · {backToMatch.rival}</button>}
    </div>}
    <div className="legacy-cadence" data-testid="convergence-cadence">
      {nextXp ? <>
        {clubhouseCadence
          ? <AthleteCadenceMeter label={hasLongAthlete(rpg)?t('XP toward next level','Опыт до следующего уровня'):t('XP toward next point','Опыт до следующего очка')} xp={rpg.xp} target={nextXp} />
          : <progress aria-label={hasLongAthlete(rpg)?t('XP toward next level','Опыт до следующего уровня'):t('XP toward next point','Опыт до следующего очка')} value={rpg.xp} max={nextXp} />}
        {noir ? <>
          <small className="cn-xp-line"><span>Level {n} → {n + 1} · {rpg.xp}/{nextXp} XP</span><span>Win +12 · loss +10</span></small>
          {hasLongAthlete(rpg) && nextPoint !== undefined && nextPoint !== nextXp && (
            <small className="cn-xp-point-milestone" data-testid="cn-next-point-milestone">
              Next skill point: {nextPointLevel ? `Level ${nextPointLevel} (${nextPoint} XP)` : `${nextPoint} XP`}
            </small>
          )}
          {hasLongAthlete(rpg) && nextPoint === undefined && (
            <small className="cn-xp-point-milestone" data-testid="cn-next-point-milestone">
              All skill points earned · athlete level still rises
            </small>
          )}
        </> : <small>{t('Athlete XP','XP атлета')} {rpg.xp}/{nextXp} · {t('Win +12 XP, loss +10 XP', 'Победа +12 XP, поражение +10 XP')}</small>}
      </> : <small>{hasLongAthlete(rpg)?t('All skill points earned. Sets still advance career goals.', 'Все очки развития получены. Сеты продолжают двигать карьеру.'):t('All 8 points earned. Sets still advance career goals; XP no longer grants points.', 'Все 8 очков получены. Сеты двигают карьеру, но опыт больше не даёт очков.')}</small>}
    </div>
    {showQuickPrep && <p className="x2-small" data-testid="convergence-quick-prep"><strong>{t(
      `Quick base ranks: Power ${delta.athlete.axes.power} · Agility ${delta.athlete.axes.agility} · Control ${delta.athlete.axes.control}`,
      `Базовые ранги для быстрых сетов: Сила ${delta.athlete.axes.power} · Ловкость ${delta.athlete.axes.agility} · Контроль ${delta.athlete.axes.control}`,
    )}</strong><br />{t(
      'These points and Soft Angle do not affect Quick sets. Train Power, Agility or Control to build toward a base rank that Quick uses.',
      'Эти очки и «Мягкий угол» не влияют на быстрые сеты. Тренируйте силу, ловкость или контроль, чтобы приблизиться к базовому рангу, который учитывается в быстром сете.',
    )}</p>}
    {showQuickPrep && !noir && <small id={liveStatLegend}>{t('Live stats below include development ranks and equipped kit.', 'Ниже характеристики для Live с учётом развития и экипировки.')}</small>}
    {noir && <p className="r8-kicker">Your athlete stats · gear adds on court</p>}
    <div className="legacy-axes">
      {axes.map(axis => {
        // Living Home trains Endurance as its own level; the court reads its ★ rank, shown on the card's court line.
        const core = court && axis === 'endurance' ? court.endurance.value
          : (axis === 'endurance' ? 0 : delta.athlete.axes[axis]) + permanentRank(rpg, axis);
        const kit = axis === 'endurance' ? 0 : gear[axis];
        const [element, name] = copy[axis][ru ? 1 : 0].split(' · ');
        // Court Noir shows the number the athlete tiles show, and says how much of it came from points.
        const fromPoints = noir ? rpg.ranks[axis] : 0;
        const fromTraining = noir ? permanentRank(rpg,axis) - fromPoints : 0;
        const developmentSource = fromPoints && fromTraining
          ? `+${fromPoints} ${fromPoints === 1 ? 'point' : 'points'} · +${fromTraining} training`
          : fromTraining ? `+${fromTraining} from training`
          : fromPoints ? `+${fromPoints} from ${fromPoints === 1 ? 'a point' : 'points'}` : undefined;
        const rank = noir ? String(core) : core + (kit ? ' +' + gearValue(kit) : '');
        const ready = !wait && free > 0;
        const reviewRpg = ready && rpg.techniqueProfileV1 === 'ordinary-techniques-v1' &&
          !delta.tour?.active && !delta.trialPartner && !delta.sportResearch ? allocate(rpg,axis) : undefined;
        const unlock = reviewRpg && techniqueCatalogue(rpg)
          .filter(id => !techniqueLearnedV1(rpg,id) && !techniqueAccessV1(rpg,id) && techniqueAccessV1(reviewRpg,id))
          .map(id=>ordinaryTechniqueName(id,ru)).join(' · ');
        return <button type="button" data-axis={axis} key={axis} data-testid={'convergence-allocate-' + axis}
          ref={node => { if (node) controls.current[axis]=node; else delete controls.current[axis]; }}
          disabled={wait || free === 0 || (reviewPermanentAllocation && free < 0)} onClick={() => review(axis)}
          aria-pressed={reviewPermanentAllocation ? selection?.axis === axis : undefined}
          aria-describedby={[showQuickPrep && !noir && liveStatLegend, selection?.axis === axis && 'allocate-review-detail'].filter(Boolean).join(' ') || undefined}
          aria-label={(ready ? reviewPermanentAllocation ? t('Review permanent point: ', 'Проверить вложение очка: ')
            : t('Invest a point: ', 'Вложить очко: ') : '') + copy[axis][ru ? 1 : 0] + ' ' + rank + (unlock ? t('. Opens: ', '. Откроет: ') + unlock : '')}>
          <span>{noir ? <span className="cn-attr-axis-label">{axis === 'power' ? <Zap size={14} aria-hidden="true" /> : axis === 'agility' ? <Footprints size={14} aria-hidden="true" /> : axis === 'control' ? <Target size={14} aria-hidden="true" /> : <Mountain size={14} aria-hidden="true" />}{{power:'Drive',agility:'Movement',control:'Accuracy',endurance:'Stamina'}[axis]}</span> : element}</span>{' '}<strong>{rank}</strong>{' '}
          <b>{name}</b>{ready && <i aria-hidden="true">+</i>}
          {developmentSource && <small className="road13-from-points" data-testid={'road13-from-points-'+axis}>★ {developmentSource}</small>}
          {court && <em className="cn-attr-court x2-num" data-testid={'attr-court-'+axis}>{court[axis].court}{axis === 'endurance' && ' tiring'}
            {court[axis].gear && <small data-testid={'attr-gear-'+axis}>{court[axis].gear} from gear</small>}</em>}
          {unlock && <small className="am9-axis-unlock-hint" data-testid={'am9-axis-unlock-'+axis}>→ {unlock}</small>}
        </button>;
      })}
    </div>
    {selection && <PointAllocationReview compact={noir} sportingChoice={currentChoice} choice={selection} t={t} onInvest={invest}
      onReviewTechnique={ordinary && sportingChoice && !mayChangeTechnique ? undefined : openTechniqueSection} netRush={integratedRpg} onReviewNetRush={ordinary && sportingChoice && !mayChangeTechnique ? undefined : reviewNetRush}
      onKeep={() => {
        setRushReview(undefined);
        setPicked(undefined);
        controls.current[selection.axis]?.focus({preventScroll:true});
      }} />}
    {comparePointPlans &&
      <PointPlans rpg={rpg} createdAtMs={delta.athlete.createdAtMs} matchSeq={delta.matchSeq} controlPlan={controlPlan} hidden={wait || Boolean(delta.tour?.active || selection)} t={t} act={action => { budgetFocus.current?.focus({preventScroll:true}); act(action); }} />}
    {specializationCue && <div className="legacy-specialization-cue" data-testid="legacy-specialization-cue" data-kind={specializationCue.kind}>
      <small>{specializationCue.text}</small>
      {specializationCue.action && <button type="button" className="x2-btn is-small is-quiet" data-testid="legacy-open-soft-angle"
        onClick={openTechniqueSection}>{specializationCue.action}</button>}
    </div>}
    {!wait && preparedReturn && (!backToMatch || canReturnToPractice) && <div className="x2-row" data-testid="wx-attributes-prepared-return">
      <small>{t(`Prepared rival: ${preparedReturn.rival}`, `Выбранный соперник: ${preparedReturn.rival}`)}</small>
      <button type="button" className="x2-btn is-small" style={{minHeight:44}}
        onClick={event => preparedReturn.open(event.detail === 0)}>
        {preparedReturn.mode === 'quick'
          ? t('Back to Quick setup', 'К подготовке быстрого сета')
          : canReturnToPractice ? 'Match setup · practice or play' : t('Back to Live setup', 'К подготовке Live')}
      </button>
      {canReturnToPractice && <small data-testid="road15-focus-practice-route">Match preparation → Tactics &amp; match notes → {practiceNames.map(name=>'Focus on '+name).join(' / ')} when offered. No match starts here.</small>}
    </div>}
    <small className={noir ? 'cn-attr-footnote' : undefined}>{noir ? permanentHelp : <>{!showQuickPrep && t('Base + kit. ', 'База + экипировка. ')}{t('Athlete XP earns points; Career XP is separate. Drills cost no points.', 'Очки даёт XP атлета, не XP карьеры. Тренировки очков не тратят.')}</>}</small>
    <div className="legacy-athlete-help">
    {directEarthTraining && <details>
      <summary>{noir ? 'How stats & gear work' : t('What changes on court?', 'Что меняется на корте?')}</summary>
      {noir && <p data-testid="cn-attr-readout-help">Home drills raise base Power, Agility and Control. {permanentHelp}</p>}
      <dl className="max-legacy-effects">
        <div><dt>{t('Power','Сила')}</dt><dd>{t('Pace on harder shots.','Скорость сильных ударов.')}</dd></div>
        <div><dt>{t('Agility','Ловкость')}</dt><dd>{t('Movement and reach.','Движение и радиус.')}</dd></div>
        <div><dt>{t('Control','Контроль')}</dt><dd>{t('Less shot scatter.','Меньше разброс ударов.')}</dd></div>
        <div><dt>{t('Endurance','Выносливость')}</dt><dd>{staminaCareer ? staminaCareerBenefit(t) : t('May steady some difficult returns after sustained movement. No speed or reach bonus.','Может снизить разброс на некоторых сложных возвратах после долгого движения. Скорость и радиус не меняются.')}</dd></div>
      </dl>
    </details>}
    <details ref={techniqueDetails}>
      <summary>{integratedRpg ? t('Techniques · Soft Angle, Net Rush','Приёмы · «Мягкий угол», атака у сетки') : directEarthTraining ? t('Soft Angle technique','Приём «Мягкий угол»') : t('Endurance and techniques', 'Выносливость и приёмы')}</summary>
      {currentChoice ? <p>For ordinary Live sets: learn free, equip with one refundable point. The court uses the technique only in a suitable situation, not every rally.</p>
        : <p>{cupWithRpg ? t('Live career and the exhibition Cup use your ranks and active technique. Cup preparation is frozen at entry. Quick uses classic rules.', 'Матчи Live и выставочный кубок учитывают ранги и активный приём. В кубке подготовка фиксируется при входе. Быстрый режим использует классические правила.') : t('New ranks and Soft Angle affect on-court career sets, including Auto and Finish. Quick and the Cup use classic rules.', 'Новые ранги и Мягкий угол действуют в матчах карьеры на корте, включая Авто и Доиграть. Быстрый режим и Кубок используют классические правила.')}</p>}
      {!directEarthTraining && <>
      <p>{staminaCareer ? staminaCareerBenefit(t) : t('Earth may steady some demanding returns. Speed and reach stay the same.', 'Земля может уменьшить разброс при некоторых сложных возвратах. Скорость и радиус не меняются.')}</p>
      <p data-testid="earth-effort">{t('Earth effort','Усилие Земли')}: {nextEarth ? earthEffort + ' / ' + nextEarth : t('Both drill ranks earned','Оба ранга тренировки получены')}
        {remaining !== undefined && ' · ' + Math.ceil(remaining/1000) + t(' s left',' с осталось')}</p>
      <button type="button" data-testid="convergence-earth" disabled={wait || (remaining === undefined && (rpg.effort.endurance >= 90 || Boolean(delta.development?.home || delta.development?.coach || delta.training)))} onClick={() => act({type:remaining === undefined ? 'train-earth' : 'cancel-earth'})}>
        {remaining === undefined ? t('Train Earth · +15 effort · 1 min', 'Тренировать Землю · +15 усилия · 1 мин') : t('Cancel Earth drill', 'Отменить тренировку Земли')}
      </button>
      </>}
      <div className="legacy-technique">
      <strong>{t('Soft Angle','Мягкий угол')}</strong>
      <small data-testid="convergence-angle-state">{angleState}</small>
      <p>{currentChoice ? 'On a suitable ball: '+sportingChoiceContactHint('soft_angle',false) : t('A prepared short diagonal volley aims closer. It can still miss or be returned.', 'Подготовленный короткий удар с лёта по диагонали целится ближе. Возможны ошибка или ответ соперника.')}</p>
      {currentChoice && canLearn && rpg.learnedAngle && !rpg.activeAngle && pointWait && <small data-testid="road15-angle-next-point">{pointWait} Learning is retained.</small>}
      <button type="button" ref={techniqueControl} data-testid="convergence-angle" disabled={!mayChangeTechnique || (!rpg.learnedAngle ? !canLearn : !rpg.activeAngle && (free===0 || full || ordinary && !canLearn))}
        onClick={() => act({type:rpg.learnedAngle ? 'toggle-angle' : 'learn-angle'})}>
        {rpg.activeAngle ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко') : rpg.learnedAngle ? (full ? 'Free an equipped slot first' : t('Equip · use 1 point', 'Оснастить · занять 1 очко')) : ordinary && !canLearn ? 'Locked' : t('Learn Soft Angle · free', 'Изучить Мягкий угол · бесплатно')}
      </button>
      {integratedRpg && <TechniqueMastery rpg={rpg} technique="angle" t={t} />}
      </div>
      {integratedRpg && <div className="legacy-technique" data-testid="convergence-net-rush-block">
      <strong tabIndex={-1} ref={rushHeading}>{t('Net Rush','Атака у сетки · Воздух')}</strong>
      {reviewingRush && <button type="button" data-testid="allocate-back-from-net-rush" style={{minHeight:44}}
        onClick={()=>{
          setRushReview(undefined);
          reviewingRush.opener.focus();
        }}>{t('Back to point decision','К выбору вложения')}</button>}
      <small data-testid="convergence-net-rush-state">{rpg.activeNetRush ? t('Equipped · 1 point in use','Оснащена · занято 1 очко')
        : rpg.learnedNetRush ? (full ? 'Learned · all 3 slots occupied' : t('Learned · not equipped','Изучена · не оснащена'))
        : rushOpen ? t('Ready to learn · free','Можно изучить · бесплатно')
        : techniqueLock('Agility')}</small>
      <p>{currentChoice ? sportingChoiceContactHint('net_rush',false) : staminaCareer ? t('In Auto, an unhurried volley at the net can go to the short front corner when the court read says the return gets harder. Net Rush does not replace your Manual shot choice. Ordinary Live sets only.',
        'В Авто спокойный удар с лёта у сетки может уйти в короткий передний угол, если соперникам будет труднее ответить. Атака у сетки не меняет ваш выбор удара в ручном режиме. Только обычные Live-сеты.')
        : t('In Auto, an unhurried volley at the net goes to the short front corner when the court read says the return gets harder. Same cost as Soft Angle; Manual shots are never changed. Ordinary Live sets only.',
        'В Авто спокойный удар с лёта у сетки идёт в короткий передний угол, если по расположению соперникам будет труднее ответить. Цена как у «Мягкого угла»; ручные удары не меняются. Только обычные Live-сеты.')}</p>
      {currentChoice && rushOpen && rpg.learnedNetRush && !rpg.activeNetRush && pointWait && <small data-testid="road15-rush-next-point">{pointWait} Learning is retained.</small>}
      <button type="button" ref={rushControl} data-testid="convergence-net-rush" disabled={!mayChangeTechnique || (!rpg.learnedNetRush ? !rushOpen : !rpg.activeNetRush && (free===0 || full || ordinary && !rushOpen))}
        onClick={() => act({type:rpg.learnedNetRush ? 'toggle-net-rush' : 'learn-net-rush'})}>
        {rpg.activeNetRush ? t('Unequip · return 1 point', 'Снять · вернуть 1 очко') : rpg.learnedNetRush ? (full ? 'Free an equipped slot first' : t('Equip · use 1 point', 'Оснастить · занять 1 очко')) : ordinary && !rushOpen ? 'Locked' : t('Learn Net Rush · free', 'Изучить атаку у сетки · бесплатно')}
      </button>
      <TechniqueMastery rpg={rpg} technique="rush" t={t} />
      </div>}
    </details>
    </div>
  </section>;
}
