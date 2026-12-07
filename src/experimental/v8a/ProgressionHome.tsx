import { AttributeTiles, ReviewBatchButton } from '../v10a/SunnyUi';
import { useState, type ReactNode } from 'react';
import { formatCashCents } from '../../core/economy/ledger';
import { improveDeltaHome, startDeltaStudy, queueDeltaReviews, DELTA_REVIEW_BATCH, pauseDeltaStudy, cancelDeltaStudy, type DeltaState } from '../w19/deltaEngine';
import { applyGuided, FOCUSES, guidedQuote, homeQuote, parseFocus, V8A_FOCUS_KEY, type Focus } from './progression';

type Props = { state: DeltaState; active: boolean; russian: boolean; action: (fn: (s: DeltaState) => DeltaState, origin?: string) => void; feedback?: ReactNode };
const card = 'rounded-xl padel-inset p-3 flex flex-col gap-2 min-w-0';
const btn = 'min-h-[44px] rounded-lg padel-control px-2 py-2 text-sm font-semibold disabled:opacity-45';
const main = btn + ' !bg-[#E8A449] !text-[#14131A]';
const labels = { balanced: ['Balanced','Баланс'], power:['Power','Сила'], agility:['Agility','Ловкость'], control:['Control','Контроль'] } as const;
const explanations = { balanced:['Improve the weakest attribute first.','Сначала развивайте слабейшую характеристику.'], power:['Build overhead finishing and net pressure.','Развивайте завершение сверху и давление у сетки.'], agility:['Build recovery and court coverage.','Развивайте возврат от стекла и движение.'], control:['Build placement, lobs and error control.','Развивайте точность, свечи и контроль ошибок.'] } as const;

export function GuidedDevelopment({state,active,russian,action,feedback,suggestedFocus,visual,focusKey = V8A_FOCUS_KEY}: Props & { focusKey?: string; suggestedFocus?: Focus; visual?: boolean }) {
  const t = (en:string,ru:string) => russian ? ru : en;
  const l = russian ? 1 : 0;
  const [chosenFocus,setFocus] = useState<Focus | null>(() => {
    try {
      const stored = localStorage.getItem(focusKey);
      return stored === null ? null : parseFocus(stored);
    } catch { return null; }
  });
  const focus = chosenFocus ?? (suggestedFocus && guidedQuote(state, suggestedFocus) ? suggestedFocus : 'balanced');
  const select = (value:Focus) => {
    setFocus(value);
    try { localStorage.setItem(focusKey,value); } catch { /* preference only */ }
  };
  const quote = guidedQuote(state,focus);
  return <section data-testid="v8a-guided" className={card}>
    <h3 className="font-bold text-[#F7D496]">{visual ? t('Train your athlete','Подготовка спортсмена') : t('Your next improvement','Следующее улучшение')}</h3>
    {visual && <AttributeTiles values={state.athlete.axes} t={t}/>}
    <div className={visual ? "grid grid-cols-2 gap-1 sunny-focus" : "grid grid-cols-2 gap-1"} role="group" aria-label={t('Development focus','Направление развития')}>
      {FOCUSES.map(f => <button key={f} type="button" data-testid={'v8a-focus-'+f} aria-pressed={focus===f} className={focus===f ? main : btn} onClick={()=>select(f)}>{labels[f][l]}</button>)}
    </div>
    {suggestedFocus && focus !== suggestedFocus && <p className="text-xs text-[#F7D496]">
      {t('Next-set preparation suggests','Для следующего сета рекомендуется')} {labels[suggestedFocus][l]}. {t('Your chosen development focus is','Выбранное вами направление')} {labels[focus][l]}.
    </p>}
    <p className="text-xs">{explanations[focus][l]} {!visual && t('Change freely. Nothing is spent automatically.','Меняйте свободно. Автоматических расходов нет.')}</p>
    {quote ? <>
      <p className="text-sm"><strong>{labels[quote.axis][l]} {quote.current} → {quote.next}</strong> · {quote.cost} XP</p>
      <progress className="w-full h-2" aria-label={t('Development toward upgrade','Опыт для улучшения')} max={quote.cost} value={Math.min(state.xp,quote.cost)} />
      <button type="button" data-testid="v8a-apply" className={visual ? btn+' sunny-primary' : main} disabled={!active || !quote.available} onClick={()=>action(s=>applyGuided(s,focus),'guided')}>{visual && russian ? 'Улучшить ' + ({power:'силу',agility:'ловкость',control:'контроль'}[quote.axis]) : t('Improve','Улучшить') + ' ' + labels[quote.axis][l]} · {quote.cost} XP</button>
      {state.xp<quote.cost && <p className="text-xs">{t('Earn more XP in matches or free film review at home.','Получите опыт в матчах или бесплатном домашнем разборе.')}</p>}
    </> : <p className="text-sm">{t('Focus complete. Choose another focus or keep playing.','Направление завершено. Выберите другое или продолжайте играть.')}</p>}
    {feedback}
  </section>;
}

export function LivingHome({state,active,russian,action,feedback,preparation = false,visual,guardUpgrade = false}: Props & { preparation?: boolean; visual?: boolean; guardUpgrade?: boolean }) {
  const t = (en:string,ru:string) => russian ? ru : en;
  const quote = homeQuote(state);
  const names = [t('Video-review desk','Место для видеоразбора'),t('Dedicated review space','Отдельное место для разбора'),t('Complete review workspace','Полностью оборудованное место')];
  const queued = state.queuedReviews ?? 0;
  return <section data-testid="v8a-home" className={card}>
    <h3 className="font-bold text-[#F7D496]">{visual ? t('Film room','Видеоразбор') : t('Your preparation base','Ваша база подготовки')}</h3>
    <p className="text-sm">{t('Film review','Разбор матчей')} · <strong data-testid="v8a-review-yield">+{quote.current} XP</strong> / {quote.durationSeconds} {t('sec','с')}</p>
    {state.study ? <>
      <p data-testid="delta-study" className="text-xs">{state.study.paused ? t('Paused','Пауза') : t('In progress','В процессе')} · {Math.ceil(state.study.remainingMs/1000)} {t('sec','с')} · +{state.study.xp} XP</p>
      {preparation && <progress aria-label={t('Current review time remaining','Осталось времени на разбор')} className="h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-[#332A34] [&::-webkit-progress-value]:bg-[#E8A449] [&::-moz-progress-bar]:bg-[#E8A449]"
        max={quote.durationSeconds * 1000} value={state.study.remainingMs} />}
      {queued > 0 && <p className="text-xs" data-testid="v9a-queued-reviews">
        {t('Additional reviews queued','Разборов в очереди')} {queued} · +{queued * quote.current} XP
      </p>}
      <div className="grid grid-cols-2 gap-1"><button className={btn} disabled={!active} onClick={()=>action(pauseDeltaStudy)}>{state.study.paused?t('Resume','Продолжить'):t('Pause','Пауза')}</button><button className={btn} disabled={!active} onClick={()=>action(cancelDeltaStudy)}>{queued ? t('Stop all reviews','Остановить все разборы') : t('Cancel','Отменить')}</button></div>
    </> : <>
      <button data-testid="delta-start-study" className={visual ? btn : main} disabled={!active} onClick={()=>action(startDeltaStudy)}>{t('Start free review','Начать бесплатный разбор')}</button>
      {preparation && (visual ? <ReviewBatchButton yieldXp={quote.current*DELTA_REVIEW_BATCH} seconds={quote.durationSeconds*DELTA_REVIEW_BATCH}
        t={t} disabled={!active} onClick={()=>action(queueDeltaReviews)}/> : <button type="button" className={btn} data-testid="v9a-review-batch" disabled={!active} onClick={()=>action(queueDeltaReviews)}>
        {t('Queue 3 free reviews','Поставить 3 разбора в очередь')} · +{quote.current * DELTA_REVIEW_BATCH} XP
        <span className="block text-xs">{quote.durationSeconds * DELTA_REVIEW_BATCH} {t('sec total','с всего')} · {t('Stops after this batch','Остановится после этой серии')}</span>
      </button>)}
    </>}
    {quote.cost>0 ? <div className="border-t border-white/15 pt-2 flex flex-col gap-2">
      <strong>{names[state.housing]}</strong>
      <p className="text-xs">{t('Future reviews','Будущие разборы')}: +{quote.current} → +{quote.next} XP. {t('Review length depends on your circuit.','Длительность разбора зависит от уровня соревнований.')}</p>
      <button data-testid="delta-improve-home" className={btn} disabled={!active || !quote.available} onClick={()=>action(guardUpgrade ? s => s.housing === state.housing ? improveDeltaHome(s) : s : improveDeltaHome,'home')}>{t('Install now','Установить сейчас')} · {formatCashCents(quote.cost)}</button>
      {state.study && <p className="text-xs">{t('Your current review keeps its original reward.','Текущий разбор сохраняет исходную награду.')}</p>}
    </div> : <p className="text-xs">{t('All review improvements installed.','Все улучшения места для разбора установлены.')}</p>}
    {feedback}
  </section>;
}
