import { formatCashCents } from '../../core/economy/ledger';
import type { PrimaryAxisId } from '../../core/types';
import { AXES, DEVELOPMENT_CAP, HOME_MS, creditEffort, effortProgress, homeCredit } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { AXIS, type T } from '../waveX2/waveX2Model';
import { act, configOf, incCurve, INC_VERSION_V2, quote, type IncState } from './state';

export interface AthleteTrainerBudgetControls {
  inc: IncState;
  buy: (axis: PrimaryAxisId) => void;
}

/** Existing Home economics where the player chooses a drill. Projection never writes;
 * the only purchase action still goes through the native authority. */
export function AthleteTrainerBudget({
  state, axis, controls, ru, t, disabled,
}: {
  state: DeltaState;
  axis: PrimaryAxisId;
  controls: AthleteTrainerBudgetControls;
  ru: boolean;
  t: T;
  disabled: boolean;
}) {
  const { inc, buy } = controls;
  if (inc.version !== INC_VERSION_V2 || state.athlete.axes[axis] >= DEVELOPMENT_CAP ||
      state.draft || state.training || !state.development || state.development.home || state.development.coach) return null;
  const money = formatCashCents;
  const cash = state.athlete.economy.cashCents;
  const lang = ru ? 'ru' : 'en';
  const term = (a: PrimaryAxisId) => AXIS[lang][a];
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
  const seconds = HOME_MS / 1000;
  const projection = (next: typeof snapshot) => {
    const curve = incCurve(configOf(next.inc), next.inc);
    const amount = homeCredit(next.delta, axis, false, curve);
    const credited = creditEffort(next.delta, axis, amount, curve);
    return { amount, base: credited.athlete.axes[axis], ...effortProgress(credited, axis, curve) };
  };
  const kept = projection(snapshot);
  const bought = buyOne && projection(buyOne);
  const bulk = large && maxPostponed ? projection(large) : null;
  const outcome = (x: typeof kept) => x.goal > 0
    ? t(`Base rank ${x.base} · ${x.effort}/${x.goal} effort to next rank`,
      `Базовый ранг ${x.base} · усилия к следующему рангу: ${x.effort}/${x.goal}`)
    : t(`Base rank ${x.base} (max)`, `Базовый ранг ${x.base} (макс.)`);
  const summary = t(`${term(axis)} trainer: spend or save`, `Тренажёр · ${term(axis)}: купить или сохранить деньги`);
  const missed = (a: PrimaryAxisId) => t(`${trainer(a)} is affordable now but not after this purchase.`,
    `Сейчас «${trainer(a)}» доступен, но после этой покупки на него не хватит.`);
  const description = `trainer-buy-${axis}-description`;
  return <details className="x2-axis-more" data-testid={`trainer-budget-${axis}`}>
    <summary style={{ minHeight:44 }}>{summary}</summary>
    <div className="x2-list">
      <p className="x2-small" data-testid="trainer-keep-cash">
        <strong>{t(`Keep ${money(cash)}`, `Сохранить ${money(cash)}`)}</strong> · {t('No purchase.', 'Без покупки.')}<br />
        {t(`Free short drill: +${kept.amount} effort in ${seconds}s`, `Бесплатно: +${kept.amount} усилий за ${seconds} с`)}<br />
        {outcome(kept)}
      </p>
      {bought && buyOne ? <>
        <div className="x2-small" id={description}>
          <strong>{t(`${money(buyOne.delta.athlete.economy.cashCents)} left`, `Останется ${money(buyOne.delta.athlete.economy.cashCents)}`)}</strong> · {t('Cash only.', 'Только деньги.')}<br />
          {t(`Next short drill: +${bought.amount} effort in ${seconds}s`, `Следующая тренировка: +${bought.amount} усилий за ${seconds} с`)}<br />
          {outcome(bought)}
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
      {large && bulk && maxPostponed && maxPostponed !== onePostponed && <p className="x2-small" data-testid="trainer-max-tradeoff">
        {t(`At Home: ${max.count} trainer levels for ${money(max.cost)} · ${money(large.delta.athlete.economy.cashCents)} left`,
          `Дома: ${max.count} ур. тренажёра за ${money(max.cost)} · останется ${money(large.delta.athlete.economy.cashCents)}`)}<br />
        {t(`Short drill: +${bulk.amount} effort in ${seconds}s. `, `Короткое занятие: +${bulk.amount} усилий за ${seconds} с. `)}
        {missed(maxPostponed)}
      </p>}
      {buyOne && <p className="x2-small">{t('A purchase does not start a drill or raise your rank.', 'Покупка не запускает занятие и не повышает ранг.')}</p>}
    </div>
  </details>;
}
