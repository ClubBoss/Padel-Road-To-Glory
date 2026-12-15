import { ArrowUpRight, Coins, Footprints, Monitor, Mountain, Star, Target, Users, Video, Zap } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import type { EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import { careerLevel, careerXpThreshold, famePermille, isMilestone, nextMilestone, TRACKS, type Track } from './economy';
import {
  allAtTierMax, audienceCentsH, configOf, contentBlocked, moveQuote, quote, sponsorCentsH, trackLevel, trackYield,
  collectable, passiveCapacity, uniqueMilestones, type IncOp, type IncState,
} from './state';
import { tierCap, tierStart } from './economy';
import './incV02.css';

export interface IncrementalProp { inc: IncState; cashCents: number; act: (op: IncOp) => unknown; careerXp?: number; curve?: EffortCurve }
type T = (en: string, ru: string) => string;

export const HOME_NAMES = {
  en: ['Borrowed Room', 'Shared Flat', 'Club Studio', 'Court Loft', 'Coach House', 'Training Villa', 'Academy Wing', 'Champions Estate'],
  ru: ['Снятая комната', 'Комната с соседом', 'Клубная студия', 'Лофт у корта', 'Дом тренера', 'Тренировочная вилла', 'Крыло академии', 'Усадьба чемпиона'],
} as const;

const ICON: Record<Track, typeof Zap> = { power: Zap, agility: Footprints, control: Target, endurance: Mountain, computer: Monitor };
export const mult = (permille: number) => '×' + (permille / 1000).toFixed(2).replace(/\.?0+$/, '');

function trackCopy(t: T, k: Track) {
  return {
    power: [t('Power trainer', 'Тренажёр силы'), t('Power drill effort', 'Усилие в тренировке силы')],
    agility: [t('Agility trainer', 'Тренажёр ловкости'), t('Agility drill effort', 'Усилие в тренировке ловкости')],
    control: [t('Control trainer', 'Тренажёр контроля'), t('Control drill effort', 'Усилие в тренировке контроля')],
    endurance: [t('Endurance trainer', 'Тренажёр выносливости'), t('Endurance session effort', 'Усилие в занятии выносливостью')],
    computer: [t('Computer', 'Компьютер'), t('Fans per clip', 'Фанаты за ролик')],
  }[k];
}

function gainLine(inc: IncState, t: T): string | null {
  const g = inc.last;
  if (!g) return null;
  switch (g.kind) {
    case 'drill': return t(`Drill done: +${g.base} effort, +${g.bonus} from your ${trackCopy(t, g.track)[0].toLowerCase()}`, `Тренировка: +${g.base} усилия и ещё +${g.bonus} от тренажёра`);
    case 'content': return t(`Clip posted: +${g.fans} fans`, `Ролик вышел: +${g.fans} фанатов`);
    case 'match': return t(`Match: +${g.fans} fans`, `Матч: +${g.fans} фанатов`);
    case 'buy': return t(`${trackCopy(t, g.track)[0]} level ${g.level} for ${formatCashCents(g.cost)}`, `${trackCopy(t, g.track)[0]}: уровень ${g.level} за ${formatCashCents(g.cost)}`);
    case 'move': return t(`Moved home. Every trainer keeps its bonus.`, `Переезд готов. Все тренажёры сохранили бонус.`);
    case 'collect': return t(`Collected ${formatCashCents(g.cents)}`, `Собрано ${formatCashCents(g.cents)}`);
    case 'recovered': return g.levelsKept
      ? t('Home gym data was repaired. Your trainers and fans are kept.', 'Данные зала восстановлены. Тренажёры и фанаты сохранены.')
      : g.refundCents > 0
        ? t(`Home gym data was damaged. ${formatCashCents(g.refundCents)} spent on trainers is back in your cash.`, `Данные зала повреждены. ${formatCashCents(g.refundCents)}, потраченные на тренажёры, вернулись в кассу.`)
        : t('Home gym data was damaged and reset. Your career is untouched.', 'Данные зала повреждены и сброшены. Карьера не затронута.');
  }
  return null;
}

export function IncHomePanel({ prop, state, ru, t, disabled }: { prop: IncrementalProp; state: DeltaState; ru: boolean; t: T; disabled: boolean }) {
  const { inc, cashCents, act } = prop;
  const c = configOf(inc);
  const cap = tierCap(c, inc.tier);
  const goal = tierStart(c, inc.tier) + cap + 1; // the level shown on a full trainer in this home
  const names = HOME_NAMES[ru ? 'ru' : 'en'];
  const move = moveQuote(inc);
  const ready = TRACKS.filter(k => inc.local[k] >= cap).length;
  const busy = disabled || Boolean(state.draft);
  const clipBlocked = contentBlocked({ delta: state, inc });
  const aud = audienceCentsH(inc), spon = sponsorCentsH(state);
  const gain = gainLine(inc, t);
  const milestones = uniqueMilestones(state);
  const repeats = inc.reputation?.repeatTitles ?? 0;
  const xp = prop.careerXp;
  const lvl = xp === undefined ? null : careerLevel(c, xp);
  return (
    <section className="inc2" data-testid="inc2-panel" aria-label={t('Home gym', 'Домашний зал')}>
      <header className="inc2-head">
        <div>
          <span className="x2-eyebrow">{t('Home gym', 'Домашний зал')} · {inc.tier + 1}/{c.maxTiers}</span>
          <h2 className="inc2-title">{names[inc.tier] ?? names[0]}</h2>
        </div>
        <button type="button" className="x2-btn is-gold is-small inc2-bank" data-testid="inc2-collect" disabled={busy || collectable(inc, state) < 1}
          onClick={() => act({ op: 'collect' })}
          aria-label={t(`Collect ${formatCashCents(inc.bankCents)} of passive income`, `Собрать ${formatCashCents(inc.bankCents)} пассивного дохода`)}>
          <Coins size={14} aria-hidden="true" /> <span className="x2-num">+{formatCashCents(inc.bankCents)}</span>
        </button>
      </header>
      <p className="inc2-income" data-testid="inc2-income">
        <Users size={14} aria-hidden="true" /> <b className="x2-num">{inc.fans}</b> {t('fans', 'фанатов')}
        <span> · {t('audience', 'аудитория')} {formatCashCents(aud)}/{t('h', 'ч')}</span>
        {spon > 0 && <span> · {t('sponsor', 'спонсор')} {formatCashCents(spon)}/{t('h', 'ч')}</span>}
        <small> · {t('bank holds up to', 'копится до')} {formatCashCents(passiveCapacity(inc, state))} ({c.capHours} {t('h', 'ч')})</small>
      </p>
      <p className="inc2-income" data-testid="inc2-fame">
        <Star size={14} aria-hidden="true" /> {t('Fame', 'Известность')} <b className="x2-num">{mult(famePermille(c, milestones))}</b>
        <small> · {t(`${milestones} career milestones`, `вех карьеры: ${milestones}`)}</small>
        {repeats > 0 && <small> · {t(`${repeats} title defences`, `защит титула: ${repeats}`)}</small>}
        {lvl !== null && xp !== undefined && <small data-testid="inc2-career-level"> · {t(`Career Lv ${lvl}`, `Ур. карьеры ${lvl}`)} <span className="x2-num">{xp}/{careerXpThreshold(c, lvl + 1)} XP</span></small>}
      </p>
      {gain && <p className="inc2-gain" key={JSON.stringify(inc.last)} role="status" data-testid="inc2-gain">{gain}</p>}

      <ul className="inc2-tracks">
        {TRACKS.map(k => {
          const Icon = ICON[k];
          const [name, benefit] = trackCopy(t, k);
          const lvl = trackLevel(inc, k), y = trackYield(inc, k);
          const one = quote(inc, cashCents, k, 1), max = quote(inc, cashCents, k, 'max');
          const full = inc.local[k] >= cap;
          const nextLvl = lvl + 1, ms = nextMilestone(c, lvl);
          const nextY = full ? null : quote(inc, Number.MAX_SAFE_INTEGER, k, 1).afterYield;
          const price = quote(inc, Number.MAX_SAFE_INTEGER, k, 1).cost;
          return (
            <li key={k} className={'inc2-track' + (full ? ' is-full' : '')} data-testid={`inc2-track-${k}`}>
              <div className="inc2-track-top">
                <Icon size={18} aria-hidden="true" />
                <div className="inc2-track-name">
                  <b>{name}</b>
                  <small>{benefit} <span className="x2-num">{mult(y)}</span>{nextY !== null && <> → <span className={'x2-num' + (isMilestone(c, nextLvl) ? ' inc2-ms' : '')}>{mult(nextY)}</span></>}</small>
                </div>
                <span className="inc2-level x2-num" aria-label={t(`Level ${lvl}`, `Уровень ${lvl}`)}>{t('Lv', 'Ур')} {lvl}</span>
              </div>
              <div className="inc2-bar" aria-hidden="true"><span style={{ width: `${Math.round(100 * inc.local[k] / cap)}%` }} /></div>
              <div className="inc2-track-foot">
                <small className="inc2-note">{full ? t('Max for this home', 'Максимум для этого дома')
                  : ms ? <><Star size={11} aria-hidden="true" /> {t(`Level ${ms}: ×1.5 boost`, `Уровень ${ms}: буст ×1.5`)}</> : null}</small>
                {!full && <>
                  <button type="button" className="x2-btn is-small" data-testid={`inc2-buy-${k}`} disabled={busy || one.count < 1}
                    onClick={() => act({ op: 'buy', track: k, count: 1 })}
                    aria-label={t(`Buy ${name} level ${nextLvl} for ${formatCashCents(price)}`, `Купить ${name}, уровень ${nextLvl}, за ${formatCashCents(price)}`)}>
                    <span className="x2-num">{formatCashCents(price)}</span>
                  </button>
                  <button type="button" className="x2-btn is-small is-quiet" data-testid={`inc2-max-${k}`} disabled={busy || max.count < 2}
                    onClick={() => act({ op: 'buy', track: k, count: 'max' })}
                    aria-label={t(`Buy ${max.count} levels of ${name} for ${formatCashCents(max.cost)}`, `Купить ${max.count} ур. «${name}» за ${formatCashCents(max.cost)}`)}>
                    {t('Max', 'Макс')} ×{max.count}
                  </button>
                </>}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="inc2-row">
        {inc.content
          ? <button type="button" className="x2-btn is-small is-quiet" data-testid="inc2-clip-cancel" disabled={busy} onClick={() => act({ op: 'cancel-content' })}>
              <Video size={14} aria-hidden="true" /> {clipBlocked ? t('Clip paused while you train', 'Ролик ждёт конца тренировки') : t(`Recording · ${Math.ceil(inc.content.remainingMs / 1000)} s`, `Запись · ${Math.ceil(inc.content.remainingMs / 1000)} с`)}
            </button>
          : <button type="button" className="x2-btn is-small" data-testid="inc2-clip" disabled={busy || clipBlocked} onClick={() => act({ op: 'content' })}>
              <Video size={14} aria-hidden="true" /> {t('Record a clip · optional', 'Снять ролик · по желанию')}
            </button>}
      </div>

      <div className={'inc2-move' + (move !== null ? ' is-ready' : '')} data-testid="inc2-move-row">
        {move !== null
          ? <button type="button" className="x2-btn is-gold" data-testid="inc2-move" disabled={busy || move > cashCents} onClick={() => act({ op: 'move' })}
              aria-label={t(`Move to ${names[inc.tier + 1]} for ${formatCashCents(move)}`, `Переехать: ${names[inc.tier + 1]} за ${formatCashCents(move)}`)}>
              <ArrowUpRight size={14} aria-hidden="true" /> {names[inc.tier + 1]} · <span className="x2-num">{formatCashCents(move)}</span>
            </button>
          : <small>{inc.tier + 1 >= c.maxTiers ? t('Final home', 'Последний дом')
              : t(`Next home: ${names[inc.tier + 1]}. Bring all five trainers to Lv ${goal} (${ready}/5 ready). Every bonus carries over.`,
                  `Следующий дом: ${names[inc.tier + 1]}. Доведите все пять тренажёров до ур. ${goal} (готово ${ready}/5). Все бонусы сохранятся.`)}</small>}
        {allAtTierMax(inc) && move !== null && <small>{t('Every bonus carries over to the new home.', 'Все бонусы переедут вместе с вами.')}</small>}
      </div>
      <p className="inc2-foot">{t('Endurance uses the existing Endurance session; its effect on matches is unchanged.', 'Выносливость использует прежнее занятие; её влияние на матчи не меняется.')}</p>
    </section>
  );
}
