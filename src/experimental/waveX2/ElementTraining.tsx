import { Play } from 'lucide-react';
import {
  angleAccess, canTrainElementAtCap, effortRank, elementSessionAxis, ELEMENT_TRAINING_AXES, masteryTier, netRushAccess, permanentRank,
  type ElementTrainingAxis, type RpgState, type TechniqueId,
} from '../../lib/legacies/progression';
import { EARTH_EFFORT, type CandidateAction } from '../liveSettlement/candidateCareer';
import type { DeltaState } from '../w19/deltaEngine';
import { earthTrainingGoal, EARTH_SESSION_SECONDS } from './earthTrainingProgress';
import type { T } from './waveX2Model';

const NAME: Record<ElementTrainingAxis, [string, string, string, string]> = {
  power: ['Fire', 'Огонь', 'Power', 'Сила'],
  agility: ['Air', 'Воздух', 'Agility', 'Ловкость'],
  control: ['Water', 'Вода', 'Control', 'Контроль'],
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

/**
 * Element training CHALLENGER (Long-Term Progression 2.0; isolated save, flag elementTraining1). The existing
 * free Earth session length and effort, aimed at Power, Agility or Control: the existing rank-from-effort rule
 * (+1 at 30, +2 at 90 effort) then applies to that element. No currency, purchase, timer gate or XP change; at most
 * two training ranks per element. Only available after the existing level cap.
 */
export function ElementTraining({ rpg, state, runningId, remaining, disabled, act, t, integrated = true }: {
  rpg: RpgState; state: DeltaState; runningId?: string; remaining?: number; disabled: boolean;
  act: (action: CandidateAction) => void; t: T; integrated?: boolean;
}) {
  if (!canTrainElementAtCap(rpg)) return null;
  const running = elementSessionAxis(runningId);
  const busy = remaining !== undefined || Boolean(!state.development || state.development.home || state.development.coach || state.training || state.draft || state.tour?.active || state.trialPartner || state.sportResearch);
  return <section className="x2-card x2-small" data-testid="wx-element-training" aria-label={t('Element training', 'Тренировка стихий')}>
    <strong>{t('Element training · deepen a build without new points', 'Тренировка стихий · развитие сборки без новых очков')}</strong>
    <p>{t(`Each free ${EARTH_SESSION_SECONDS}s session adds ${EARTH_EFFORT} effort to one element. At 30 and 90 effort it gains a permanent rank, at most two per element.`,
      `Каждое бесплатное занятие (${EARTH_SESSION_SECONDS} с) добавляет ${EARTH_EFFORT} усилий одной стихии. На 30 и 90 усилиях она получает постоянный ранг, не больше двух на стихию.`)}</p>
    <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: 12 }}>{ELEMENT_TRAINING_AXES.map(axis => {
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
        <span><b>{label}.</b> {next}</span>
        {running === axis && remaining !== undefined
          ? <><strong role="status">{state.draft ? t('Paused during match', 'Пауза на время матча') : t('Training', 'Тренировка')} · {Math.ceil(remaining / 1000)}{t('s', ' с')}</strong>
            <button type="button" className="x2-btn is-small is-quiet" style={{minHeight:44}} data-testid="wx-element-stop"
              disabled={disabled || Boolean(state.draft)} onClick={() => act({type:'cancel-earth'})}>{t('Stop unfinished session','Остановить занятие')}</button></>
          : n.goal !== undefined && <button type="button" className="x2-btn is-small" style={{ minHeight: 44 }} data-testid={`wx-element-${axis}-train`}
            disabled={disabled || busy} onClick={() => act({ type: 'train-element', axis })}>
            <Play size={14} aria-hidden="true" /> {t(`Train ${name} ${EARTH_SESSION_SECONDS}s · free`, `${nameRu}: ${EARTH_SESSION_SECONDS} с · бесплатно`)}
          </button>}
      </li>;
    })}</ul>
  </section>;
}
