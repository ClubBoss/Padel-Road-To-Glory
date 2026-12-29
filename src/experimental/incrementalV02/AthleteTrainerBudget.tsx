import { formatCashCents } from '../../core/economy/ledger';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';
import type { PrimaryAxisId } from '../../core/types';
import { EARTH_EFFORT } from '../liveSettlement/candidateCareer';
import { AXES, DEVELOPMENT_CAP, HOME_MS, creditEffort, effortProgress, homeCredit } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { EARTH_SESSION_SECONDS, earthTrainingGoal } from '../waveX2/earthTrainingProgress';
import { AXIS, type T } from '../waveX2/waveX2Model';
import { act, configOf, incCurve, incProgression, INC_VERSION_V2, quote, type IncState } from './state';

type TrainingAxis = PrimaryAxisId | 'endurance';

export interface AthleteTrainerBudgetControls {
  inc: IncState;
  buy: (axis: TrainingAxis) => void;
}

/** Existing Home economics where the player chooses a drill. Projection never writes;
 * the only purchase action still goes through the native authority. */
export function AthleteTrainerBudget({
  state, axis, controls, ru, t, disabled, earthRpg, noir = false,
}: {
  state: DeltaState;
  axis: TrainingAxis;
  controls: AthleteTrainerBudgetControls;
  ru: boolean;
  t: T;
  disabled: boolean;
  noir?: boolean;
} & ({ axis: PrimaryAxisId; earthRpg?: never } | { axis: 'endurance'; earthRpg: RpgState })) {
  const { inc, buy } = controls;
  const goal = earthRpg ? earthTrainingGoal(earthRpg.effort.endurance) : undefined;
  if (inc.version !== INC_VERSION_V2 ||
      (axis === 'endurance' ? goal === undefined : state.athlete.axes[axis] >= DEVELOPMENT_CAP) ||
      state.draft || state.training || !state.development || state.development.home || state.development.coach) return null;
  const money = formatCashCents;
  const cash = state.athlete.economy.cashCents;
  const lang = ru ? 'ru' : 'en';
  const term = (a: TrainingAxis) => a === 'endurance' ? t('Endurance','Выносливость') : AXIS[lang][a];
  const trainer = (a: PrimaryAxisId) => ({
    power: t('Power trainer', 'Тренажёр силы'),
    agility: t('Agility trainer', 'Тренажёр ловкости'),
    control: t('Control trainer', 'Тренажёр контроля'),
  })[a];
  const snapshot = { inc, delta: state };
  const one = quote(inc, cash, axis, 1);
  const nextPrice = quote(inc, Number.MAX_SAFE_INTEGER, axis, 1);
  const max = quote(inc, cash, axis, 'max');
  const preview = (count: number) => act(snapshot, { op: 'buy', track: axis, count }, INC_VERSION_V2);
  const buyOne = one.count === 1 ? preview(1) : null;
  // MAX is read-only here. Home still owns the actual bulk purchase.
  const large = max.count > 1 ? preview(max.count) : null;
  const alternatives = AXES.filter(other => other !== axis &&
    state.athlete.axes[other] < DEVELOPMENT_CAP &&
    act(snapshot, { op: 'buy', track: other, count: 1 }, INC_VERSION_V2));
  const postponed = (next: typeof buyOne) => next && alternatives.find(other =>
    !act(next, { op: 'buy', track: other, count: 1 }, INC_VERSION_V2));
  const onePostponed = postponed(buyOne);
  const maxPostponed = postponed(large);
  const seconds = axis === 'endurance' ? EARTH_SESSION_SECONDS : HOME_MS / 1000;
  const projection = (next: typeof snapshot) => {
    const config = configOf(next.inc);
    if (axis === 'endurance' && earthRpg && goal !== undefined) {
      // The native 60s Earth program commits this actual base + trainer bonus once.
      // Projection uses the same native rank reader without claiming any training ID.
      const amount = EARTH_EFFORT + incProgression(config, next.inc).enduranceBonus(EARTH_EFFORT);
      const effort = earthRpg.effort.endurance + amount;
      const projected = { ...earthRpg, effort: { ...earthRpg.effort, endurance: effort } };
      return { amount, effort, base: permanentRank(projected,'endurance'), goal: earthTrainingGoal(effort) ?? 0,
        sessions: Math.ceil((goal - earthRpg.effort.endurance) / amount) };
    }
    if (axis === 'endurance') return null;
    const curve = incCurve(config, next.inc);
    const amount = homeCredit(next.delta, axis, false, curve);
    const before = effortProgress(next.delta, axis, curve);
    const credited = creditEffort(next.delta, axis, amount, curve);
    return { amount, base: credited.athlete.axes[axis], ...effortProgress(credited, axis, curve),
      // Until the first rank change, each identical completed short drill earns the same credit.
      sessions: before.goal > 0 && amount > 0 ? Math.ceil((before.goal - before.effort) / amount) : undefined };
  };
  const kept = projection(snapshot);
  const bought = buyOne && projection(buyOne);
  const bulk = large && maxPostponed ? projection(large) : null;
  if (!kept) return null;
  const freeReachesFinal = axis === 'endurance' && kept.goal === 0;
  const outcome = (x: typeof kept) => axis === 'endurance'
    ? x.goal > 0
      ? t(`Endurance rank ${x.base} · ${x.effort}/${x.goal} total effort`, `Ранг выносливости ${x.base} · всего усилий: ${x.effort}/${x.goal}`)
      : t(`Endurance rank ${x.base} (training max)`, `Ранг выносливости ${x.base} (предел тренировки)`)
    : x.goal > 0
    ? t(`Base rank ${x.base} · ${x.effort}/${x.goal} effort to next rank`,
      `Базовый ранг ${x.base} · усилия к следующему рангу: ${x.effort}/${x.goal}`)
    : t(`Base rank ${x.base} (max)`, `Базовый ранг ${x.base} (макс.)`);
  const summary = t(`${term(axis)} trainer: spend or save`, `Тренажёр · ${term(axis)}: купить или сохранить деньги`);
  const missed = (a: PrimaryAxisId) => t(`${trainer(a)} is affordable now but not after this purchase.`,
    `Сейчас «${trainer(a)}» доступен, но после этой покупки на него не хватит.`);
  const description = `trainer-buy-${axis}-description`;
  if (noir && !ru) {
    const yieldDelta = bought ? bought.amount - kept.amount : 0;
    const summaryPill = freeReachesFinal
      ? 'Not needed'
      : bought && buyOne
        ? `Lv ${one.afterLevel} · ${money(one.cost)}`
        : !nextPrice.count
          ? 'Home max'
          : nextPrice.cost > cash
            ? `Short ${money(nextPrice.cost - cash)}`
            : 'Unavailable';
    return <details className="x2-axis-more cn-trainer-budget" data-noir-trainer-budget="true" data-axis={axis} data-testid={`trainer-budget-${axis}`}>
      <summary style={{ minHeight: 44 }}>
        <span className="cn-tb-summary-copy">
          <strong>{term(axis)} trainer</strong>
          <small>Spend or save · {bought && buyOne ? `+${kept.amount} → +${bought.amount} effort / ${seconds}s` : 'compare Cash'}</small>
        </span>
        <span className={`cn-tb-summary-pill${bought && buyOne && !freeReachesFinal ? ' is-ready' : ''}`}>{summaryPill}</span>
      </summary>
      <div className="cn-tb-body">
        <div className="cn-tb-grid">
          <div className="cn-tb-card is-keep" data-testid="trainer-keep-cash">
            <span className="cn-tb-tag">Keep Cash</span>
            <strong className="x2-num">{money(cash)}</strong>
            <small>No purchase.</small>
            <span className="cn-tb-rate x2-num">+{kept.amount} effort / {seconds}s</span>
            <p className="cn-tb-outcome">{outcome(kept)}</p>
          </div>
          {freeReachesFinal ? <div className="cn-tb-card is-note" data-testid="trainer-earth-no-purchase">
            <span className="cn-tb-tag">Final rank</span>
            <p className="cn-tb-outcome">One free drill reaches the final training rank. No trainer purchase needed for that rank.</p>
          </div> : bought && buyOne ? <div className="cn-tb-card is-buy" id={description}>
            <span className="cn-tb-tag">Trainer Lv {one.afterLevel}</span>
            <strong className="x2-num">{money(buyOne.delta.athlete.economy.cashCents)} left</strong>
            <small>Cash only.</small>
            <span className="cn-tb-rate x2-num">+{bought.amount} effort / {seconds}s{yieldDelta > 0 && <em>+{yieldDelta}</em>}</span>
            <p className="cn-tb-outcome">{outcome(bought)}</p>
            {kept.sessions !== undefined && bought.sessions !== undefined && <p className="cn-tb-verdict">{kept.sessions === bought.sessions
              ? `Next rank: ${kept.sessions} completed drill${kept.sessions === 1 ? '' : 's'} either way at these rates.`
              : `Next rank: ${kept.sessions} completed drills if you keep Cash, ${bought.sessions} if you buy.`}</p>}
            {onePostponed && <p className="cn-tb-warn">{missed(onePostponed)}</p>}
          </div> : <div className="cn-tb-card is-note" data-testid="trainer-purchase-unavailable">
            <span className="cn-tb-tag">Trainer</span>
            <p className="cn-tb-outcome">{!nextPrice.count ? 'Trainer is at this home’s limit.'
              : nextPrice.cost > cash ? `Short by ${money(nextPrice.cost - cash)} Cash`
              : 'Purchase is unavailable. Free drills are still available.'}</p>
          </div>}
        </div>
        {!freeReachesFinal && bought && buyOne && <button type="button" className="x2-btn cn-tb-buy-btn" style={{ minHeight: 44 }}
          data-testid={`trainer-buy-${axis}-1`} disabled={disabled} aria-describedby={description} onClick={() => buy(axis)}>
          Buy trainer Lv {one.afterLevel} for {money(one.cost)}
        </button>}
        {!freeReachesFinal && large && bulk && maxPostponed && maxPostponed !== onePostponed && <p className="cn-tb-foot" data-testid="trainer-max-tradeoff">
          At Home: {max.count} trainer levels for {money(max.cost)} · {money(large.delta.athlete.economy.cashCents)} left. Short drill: +{bulk.amount} effort in {seconds}s. {missed(maxPostponed)}
        </p>}
        {!freeReachesFinal && buyOne && <p className="cn-tb-foot">A purchase does not start a drill or raise your rank.</p>}
      </div>
    </details>;
  }
  return <details className="x2-axis-more" data-testid={`trainer-budget-${axis}`}>
    <summary style={{ minHeight:44 }}>{summary}</summary>
    <div className="x2-list">
      <p className="x2-small" data-testid="trainer-keep-cash">
        <strong>{t(`Keep ${money(cash)}`, `Сохранить ${money(cash)}`)}</strong> · {t('No purchase.', 'Без покупки.')}<br />
        {t(`Free short drill: +${kept.amount} effort in ${seconds}s`, `Бесплатно: +${kept.amount} усилий за ${seconds} с`)}<br />
        {outcome(kept)}
      </p>
      {freeReachesFinal ? <p className="x2-small" data-testid="trainer-earth-no-purchase">
        {t('One free drill reaches the final training rank. No trainer purchase needed for that rank.',
          'Одно бесплатное занятие даст последний ранг тренировки. Для этого ранга покупка не нужна.')}
      </p> : bought && buyOne ? <>
        <div className="x2-small" id={description}>
          <strong>{t(`${money(buyOne.delta.athlete.economy.cashCents)} left`, `Останется ${money(buyOne.delta.athlete.economy.cashCents)}`)}</strong> · {t('Cash only.', 'Только деньги.')}<br />
          {t(`Next short drill: +${bought.amount} effort in ${seconds}s`, `Следующая тренировка: +${bought.amount} усилий за ${seconds} с`)}<br />
          {outcome(bought)}
          {kept.sessions !== undefined && bought.sessions !== undefined && <><br />{kept.sessions === bought.sessions
            ? t(`Next rank: ${kept.sessions} completed drill${kept.sessions === 1 ? '' : 's'} either way at these rates.`,
              `Занятий до следующего ранга в обоих случаях: ${kept.sessions}.`)
            : t(`Next rank: ${kept.sessions} completed drills if you keep Cash, ${bought.sessions} if you buy.`,
              `Занятий до следующего ранга: без покупки ${kept.sessions}, с покупкой ${bought.sessions}.`)}</>}
          {onePostponed && <><br />{missed(onePostponed)}</>}
        </div>
        <button type="button" className="x2-btn is-small is-quiet" style={{ minHeight:44 }}
          data-testid={`trainer-buy-${axis}-1`} disabled={disabled} aria-describedby={description} onClick={() => buy(axis)}>
          {t(`Buy trainer Lv ${one.afterLevel} for ${money(one.cost)}`, `Купить тренажёр ур. ${one.afterLevel} за ${money(one.cost)}`)}
        </button>
      </> : <p className="x2-small" data-testid="trainer-purchase-unavailable">
        {!nextPrice.count ? t('Trainer is at this home’s limit.', 'Тренажёр достиг предела для этого дома.')
          : nextPrice.cost > cash ? t(`Short by ${money(nextPrice.cost - cash)} Cash`, `Не хватает денег: ${money(nextPrice.cost - cash)}`)
          : t('Purchase is unavailable. Free drills are still available.', 'Покупка недоступна. Бесплатные тренировки остаются.')}
      </p>}
      {!freeReachesFinal && large && bulk && maxPostponed && maxPostponed !== onePostponed && <p className="x2-small" data-testid="trainer-max-tradeoff">
        {t(`At Home: ${max.count} trainer levels for ${money(max.cost)} · ${money(large.delta.athlete.economy.cashCents)} left`,
          `Дома: ${max.count} ур. тренажёра за ${money(max.cost)} · останется ${money(large.delta.athlete.economy.cashCents)}`)}<br />
        {t(`Short drill: +${bulk.amount} effort in ${seconds}s. `, `Короткое занятие: +${bulk.amount} усилий за ${seconds} с. `)}
        {missed(maxPostponed)}
      </p>}
      {!freeReachesFinal && buyOne && <p className="x2-small">{t('A purchase does not start a drill or raise your rank.', 'Покупка не запускает занятие и не повышает ранг.')}</p>}
    </div>
  </details>;
}
