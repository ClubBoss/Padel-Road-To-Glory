import { arenaCopy } from '../careerWorld/alphaArenaLabels';
import { Footprints, Play, Star, Target, Zap } from 'lucide-react';
import { NoirDevelopment } from '../athleteMastery9/noirDevelopmentContext';
import { useContext, useState } from 'react';
import { usePremiumVisualPilot } from '../premiumVisualPilot/flag';
import '../athleteMastery9/athleteMastery9.css';
import {
  angleAccess, canTrainElementAtCap, effortRank, elementSessionAxis, ELEMENT_TRAINING_AXES, masteryTier, netRushAccess, permanentRank, techniqueAccessV1, techniqueLearnedV1,
  type ElementTrainingAxis, type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';
import { EARTH_EFFORT, type CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import { earthTrainingGoal, EARTH_SESSION_SECONDS } from './earthTrainingProgress';
import { developmentBlock } from '../../lib/legacies/progression';
import { advancedGoal, developmentStatus } from '../athleteMastery9/development';
import { TECHNIQUE_PROFILE_V1, techniqueCatalogue } from '../athleteMastery9/techniqueRegistryV1';
import { techniqueStand, useBodyLevels, type Body } from '../livingHome/body';
import { ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';

const AXIS_NAME = { power: ['Power', 'Сила'], agility: ['Agility', 'Ловкость'], control: ['Control', 'Контроль'], endurance: ['Endurance', 'Выносливость'] } as const;

/** Athlete Development challenger: the shared training budget, sessions earned by play and the advanced mastery goal. */
function DevelopmentSummary({ rpg, crowned, t, compact = false }: { rpg: RpgState; crowned: boolean; t: T; compact?: boolean }) {
  const st = developmentStatus(rpg, crowned);
  const noir = useContext(NoirDevelopment) && t('en', 'ru') !== 'ru';
  const goal = advancedGoal(rpg, crowned);
  const ru = t('en', 'ru') === 'ru';
  const goalName = goal ? ordinaryTechniqueName(goal.id, ru) : '';
  const needs = goal ? goal.needs.map(n => `${AXIS_NAME[n.axis][ru ? 1 : 0]} ${n.need} (${t('now', 'сейчас')} ${n.have})`).join(' · ') : '';
  const details = <>
    <small>{t('Ranks are permanent, shared by Power, Agility and Control, and never refunded. Gear never counts toward them.',
      'Ранги постоянные, общие для Силы, Ловкости и Контроля, и не возвращаются. Экипировка в них не входит.')}</small>
    <p data-testid="wx-dev-goal" data-technique={goal?.id ?? 'none'} data-to={goal?.to ?? 0}>
      <b>{t('Advanced mastery goal', 'Цель мастерства')}:</b>{' '}
      {goal ? t(arenaCopy(`${goalName} ${goal.to}/3 needs ${needs}: ${goal.ranks} training ${goal.ranks === 1 ? 'rank' : 'ranks'}, about ${goal.sessions} ${goal.sessions === 1 ? 'session' : 'sessions'}${goal.afterCrown ? ', after the Crown' : ''}.`),
          `${goalName} ${goal.to}/3: нужно ${needs}; рангов от тренировок ${goal.ranks}, около ${goal.sessions} занятий${goal.afterCrown ? ', после Короны' : ''}.`)
        : t('No learned technique can grow further with training. Learn another technique to set a new goal.',
          'Ни один изученный приём не вырастет от тренировок. Изучите ещё один приём, чтобы поставить новую цель.')}
    </p>
  </>;
  return <div style={{ display: 'grid', gap: 6 }}>
    <p data-testid="wx-dev-status" data-used={st.used} data-budget={st.budget} data-open={st.open}>
      {noir ? <>Club rank limit: {st.used} of {st.budget} · {ELEMENT_TRAINING_AXES.some(axis => !developmentBlock(rpg,axis,crowned)) ? `${st.open} free ${st.open === 1 ? 'session' : 'sessions'} ready` : st.used >= st.budget ? 'Club rank limit reached' : 'Play a set for more sessions'}</> : compact ? t(`Ranks ${st.used}/${st.budget} · Sessions ready: ${st.open}`,
        `Ранги ${st.used}/${st.budget} · Занятий доступно: ${st.open}`) : t(arenaCopy(`Training ranks ${st.used}/${st.budget}${crowned ? '' : ' · 4 after the Crown'}. Each 10 XP after level 8 opens one session: ${st.open} open now.`),
        `Ранги от тренировок ${st.used}/${st.budget}${crowned ? '' : ' · после Короны 4'}. Каждые 10 XP после 8 уровня открывают одно занятие: сейчас открыто ${st.open}.`)}
    </p>
    {compact ? <details className="am9-pv-training-rule pv-disclosure">
      <summary>{t('Mastery goal','Цель мастерства')}</summary>
      {details}
    </details> : details}
  </div>;
}
import type { T } from './waveX2Model';

const EXERCISE_ART: Record<ElementTrainingAxis, string> = { power: 'pushups', agility: 'footwork', control: 'wall' };
const AXIS_ICON = { power: Zap, agility: Footprints, control: Target } as const;
const NAME: Record<ElementTrainingAxis, [string, string, string, string]> = {
  power: ['Power', 'Огонь', 'Power', 'Сила'],
  agility: ['Agility', 'Воздух', 'Agility', 'Ловкость'],
  control: ['Control', 'Вода', 'Control', 'Контроль'],
};
const TECHNIQUE: Partial<Record<ElementTrainingAxis, [TechniqueId, string, string]>> = {
  control: ['angle', 'Soft Angle', '«Мягкий угол»'],
  agility: ['rush', 'Net Rush', 'атака у сетки'],
};

const sessionsEn = (n: number) => n === 1 ? 'one more session' : `about ${n} sessions`;
const sessionsRu = (n: number) => n === 1 ? 'ещё одно занятие' : `около ${n} ${n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'занятия' : 'занятий'}`;

/** What the next training rank on this element changes, read from the same rules the Live setup freezes. */
export function elementNextRank(rpg: RpgState, axis: ElementTrainingAxis, integrated = true) {
  const goal = earthTrainingGoal(rpg.effort[axis]);
  if (goal === undefined) return { axis, goal, trainingRank: effortRank(rpg, axis), rank: permanentRank(rpg, axis) } as const;
  const next: RpgState = { ...rpg, effort: { ...rpg.effort, [axis]: goal } };
  const technique = TECHNIQUE[axis]?.[0];
  const opens = technique === 'angle' ? !angleAccess(rpg) && angleAccess(next)
    : technique === 'rush' && integrated ? !netRushAccess(rpg) && netRushAccess(next) : false;
  const tierFrom = masteryTier(permanentRank(rpg, axis)), tierTo = masteryTier(permanentRank(next, axis));
  return { axis, goal, effort: rpg.effort[axis], trainingRank: effortRank(rpg, axis), rank: permanentRank(rpg, axis),
    rankAfter: permanentRank(next, axis), sessions: Math.ceil((goal - rpg.effort[axis]) / EARTH_EFFORT), technique, opens,
    tier: technique && tierTo > tierFrom && permanentRank(rpg, axis) >= 1 ? { from: tierFrom, to: tierTo } : undefined } as const;
}

const tierLabel = (n:number) => ['','I','II','III'][n] ?? String(n);

/** Use the same registry and Living body tier as Talents. The extra effort here
 * only previews the next attained rank; no session starts or points are spent. */
export function elementCourtConsequence(rpg: RpgState, axis: ElementTrainingAxis, integrated: boolean, body?:Body) {
  const next = elementNextRank(rpg,axis,integrated);
  if (next.goal === undefined) return 'Both training ranks earned';
  if (rpg.techniqueProfileV1 === TECHNIQUE_PROFILE_V1) {
    const projected = {...rpg,effort:{...rpg.effort,[axis]:next.goal}};
    const catalogue = techniqueCatalogue(rpg);
    const lesson = catalogue.find(id=>!techniqueLearnedV1(rpg,id) && !techniqueAccessV1(rpg,id) && techniqueAccessV1(projected,id));
    if (lesson) return `Opens ${ordinaryTechniqueName(lesson,false)} to learn for free`;
    for (const id of catalogue) {
      if (!techniqueLearnedV1(rpg,id) || !techniqueAccessV1(projected,id)) continue;
      const before = techniqueStand(rpg,id,body), after = techniqueStand(projected,id,body);
      if (before.tier && after.tier && after.tier > before.tier) {
        return `${ordinaryTechniqueName(id,false)} tier ${tierLabel(before.tier)} → ${tierLabel(after.tier)}`;
      }
      if (after.held && before.held?.tier !== after.held.tier) {
        const missing = after.held.needs.map(n=>`${AXIS_NAME[n.axis][0]} ${n.need}`).join(' + ');
        return `Also needs training level ${missing} for ${ordinaryTechniqueName(id,false)} tier ${tierLabel(after.held.tier)}`;
      }
    }
  } else {
    const technique = TECHNIQUE[axis];
    if (next.opens && technique) return `Unlocks ${technique[1]} at rank ${next.rankAfter}`;
    if (next.tier && technique) return `${technique[1]} tier ${next.tier.from} → ${next.tier.to}`;
  }
  return `+1 ${NAME[axis][2]} in Live sets`;
}

/**
 * Element training CHALLENGER (Long-Term Progression 2.0; isolated save, flag elementTraining1). The existing
 * free Earth session length and effort, aimed at Power, Agility or Control: the existing rank-from-effort rule
 * (+1 at 30, +2 at 90 effort) then applies to that element. No currency, purchase, timer gate or XP change; at most
 * two training ranks per element. Only available after the existing level cap.
 */
export function ElementTraining({ rpg, state, runningId, remaining, disabled, act, t, integrated = true, development }: {
  rpg: RpgState; state: DeltaState; runningId?: string; remaining?: number; disabled: boolean;
  act: (action: CandidateAction) => void; t: T; integrated?: boolean;
  /** Athlete Development challenger only: bounded, earned post-cap training. */
  development?: { crowned: boolean };
}) {
  const visualPilot = usePremiumVisualPilot();
  const noir = useContext(NoirDevelopment) && t('en', 'ru') !== 'ru';
  const body = useBodyLevels();
  const [selected, setSelected] = useState<ElementTrainingAxis>();
  if (!canTrainElementAtCap(rpg)) return null;
  const running = elementSessionAxis(runningId);
  const busy = remaining !== undefined || Boolean(!state.development || state.development.home || state.development.coach || state.training || state.draft || state.tour?.active || state.trialPartner || state.sportResearch);
  const selectable = ELEMENT_TRAINING_AXES.find(axis => elementNextRank(rpg, axis, integrated).goal !== undefined &&
    (!development || !developmentBlock(rpg, axis, development.crowned)));
  const shown = running ?? selected ?? selectable ?? ELEMENT_TRAINING_AXES[0];
  const explanation = <p>{t(`Each free ${EARTH_SESSION_SECONDS}s session adds ${EARTH_EFFORT} effort to one element. At 30 and 90 effort it gains a permanent rank, at most two per element.`,
      `Каждое бесплатное занятие (${EARTH_SESSION_SECONDS} с) добавляет ${EARTH_EFFORT} усилий одной стихии. На 30 и 90 усилиях она получает постоянный ранг, не больше двух на стихию.`)}</p>;
  return <section className={`x2-card x2-small${visualPilot ? ' am9-pv-element pv-panel' : ''}`} data-testid="wx-element-training" data-noir-mastery={noir || undefined} aria-label={t('Element training', 'Тренировка стихий')}>
    <strong>{noir ? 'Mastery training' : visualPilot ? t('Element training','Тренировка стихий') : development ? t('After level 8 · earned training deepens your build', 'После 8 уровня · заработанные тренировки углубляют сборку')
      : t('Element training · deepen a build without new points', 'Тренировка стихий · развитие сборки без новых очков')}</strong>
    {development && !noir && <DevelopmentSummary rpg={rpg} crowned={development.crowned} t={t} compact={visualPilot} />}
    {visualPilot ? <div className="am9-pv-element-picker" role="group" aria-label={t('Choose an attribute to train','Выберите стихию для тренировки')}
      data-testid="am9-pv-element-picker">
      {ELEMENT_TRAINING_AXES.map(axis => {
        const Icon = AXIS_ICON[axis];
        const total = state.athlete.axes[axis] + permanentRank(rpg, axis);
        return <button key={axis} type="button" data-axis={axis} aria-pressed={shown === axis}
          className="x2-btn is-small is-quiet" disabled={Boolean(running && running !== axis)}
          onClick={() => setSelected(axis)}>{noir ? <><span className="cn-mastery-pick-head"><Icon size={14} aria-hidden="true" />{NAME[axis][2]}</span><strong className="x2-num">{total}</strong></> : t(NAME[axis][0], NAME[axis][1])}</button>;
      })}
    </div> : explanation}
    {noir && (() => {
      const consequence = elementCourtConsequence(rpg,shown,integrated,body);
      return <div className="r8-element-hero" data-axis={shown}>
        <span className="tc-exercise-art" data-axis={shown} aria-hidden="true">
          <img src={`/assets/career-art/home/${EXERCISE_ART[shown]}.webp`} alt="" width="320" height="320" />
        </span>
        <div>
          <small>Permanent mastery</small>
          <strong>{NAME[shown][2]} mastery</strong>
          <span className="cn-mastery-effect" data-testid="cn-mastery-consequence">{consequence}</span>
        </div>
      </div>;
    })()}
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>{(visualPilot ? [shown] : ELEMENT_TRAINING_AXES).map(axis => {
      const n = elementNextRank(rpg, axis, integrated);
      const [el, elRu, name, nameRu] = NAME[axis];
      const tech = TECHNIQUE[axis];
      const label = t(`${el} · ${name} rank ${n.rank} (training ${n.trainingRank}/2)`, `${elRu} · ${nameRu}: ранг ${n.rank} (от тренировки ${n.trainingRank}/2)`);
      const next = n.goal === undefined ? t('Both training ranks earned.', 'Оба ранга от тренировки получены.')
        : n.opens && tech ? t(`Next rank (${n.effort}/${n.goal} effort, ${sessionsEn(n.sessions)}) opens ${tech[1]} to learn.`,
          `Следующий ранг (${n.effort}/${n.goal}, ${sessionsRu(n.sessions)}) открывает приём ${tech[2]}.`)
        : n.tier && tech ? t(`Next rank (${n.effort}/${n.goal} effort, ${sessionsEn(n.sessions)}) raises ${tech[1]} mastery ${n.tier.from} → ${n.tier.to}.`,
          `Следующий ранг (${n.effort}/${n.goal}, ${sessionsRu(n.sessions)}) повышает мастерство: ${tech[2]} ${n.tier.from} → ${n.tier.to}.`)
        : t(`Next rank (${n.effort}/${n.goal} effort, ${sessionsEn(n.sessions)}): ${name} +1 for ordinary Live.`,
          `Следующий ранг (${n.effort}/${n.goal}, ${sessionsRu(n.sessions)}): ${nameRu} +1 в обычных Live-сетах.`);
      return <li key={axis} style={{ display: 'grid', gap: 6, justifyItems: 'start' }} data-testid={`wx-element-${axis}`} data-opens={n.opens ? 'technique' : n.tier ? 'mastery' : 'attribute'}>
        {visualPilot ? <div className="am9-pv-training-meter">
          <div className="cn-mastery-rank-line">
            <strong>{noir && n.goal !== undefined ? `Rank ${n.rank} → ${n.rankAfter}` : t(`${name} · Rank ${n.rank}`, `${nameRu} · Ранг ${n.rank}`)}</strong>
            {noir && <span className="cn-rank-pips" aria-hidden="true">{Array.from({ length: Math.max(3, n.rankAfter ?? n.rank) }, (_, i) => (
              <Star key={i} size={10} fill={i < n.rank ? 'currentColor' : 'none'} strokeWidth={2.2} data-filled={i < n.rank || undefined} />
            ))}</span>}
          </div>
          {n.goal !== undefined && <progress value={n.effort} max={n.goal}
            aria-label={t('Effort toward next rank','Усилия до следующего ранга')} />}
          <small>{noir && n.goal !== undefined ? `${n.effort}/${n.goal} effort · ${n.sessions} ${n.sessions===1?'session':'sessions'}` : next}</small>
        </div> : <span><b>{label}.</b> {next}</span>}
        {running === axis && remaining !== undefined
          ? <div className={noir ? 'cn-element-running' : undefined}>
              <strong role="status">{state.draft ? t('Paused during match', 'Пауза на время матча') : noir ? `Training ${name}` : t('Training', 'Тренировка')} · {Math.ceil(remaining / 1000)}{t('s', ' с')}</strong>
              <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-element-stop"
                disabled={disabled || Boolean(state.draft)} onClick={() => act({type:'cancel-earth'})}>{t('Stop unfinished session','Остановить занятие')}</button>
            </div>
          : n.goal !== undefined && development && developmentBlock(rpg, axis, development.crowned) === 'budget'
            ? <small data-testid={`wx-element-${axis}-blocked`} data-block="budget">{development.crowned
              ? t('The shared training budget is full. Your ranks stay as they are.', 'Общий запас рангов от тренировок исчерпан. Ваши ранги остаются.')
              : t(arenaCopy('The shared training budget is full until the Crown raises it to 4.'), 'Общий запас рангов от тренировок исчерпан до Короны, после неё он вырастет до 4.')}</small>
          : n.goal !== undefined && development && developmentBlock(rpg, axis, development.crowned) === 'earn'
            ? <small data-testid={`wx-element-${axis}-blocked`} data-block="earn">{t('Finish a set to earn the next session.', 'Сыграйте сет, чтобы заработать следующее занятие.')}</small>
          : n.goal !== undefined && <button type="button" className={`x2-btn is-small${visualPilot ? ' pv-primary' : ''}`} style={{ minHeight: 44 }} data-testid={`wx-element-${axis}-train`}
            disabled={disabled || busy} onClick={() => act({ type: 'train-element', axis })}>
            <Play size={14} aria-hidden="true" /> {t(`Train ${name} ${EARTH_SESSION_SECONDS}s · free`, `${nameRu}: ${EARTH_SESSION_SECONDS} с · бесплатно`)}
          </button>}
      </li>;
    })}</ul>
    {development && noir && <DevelopmentSummary rpg={rpg} crowned={development.crowned} t={t} compact/>}
    {visualPilot && <details className="am9-pv-training-rule pv-disclosure">
      <summary>{t('How training works','Как работает тренировка')}</summary>
      {explanation}
    </details>}
  </section>;
}
