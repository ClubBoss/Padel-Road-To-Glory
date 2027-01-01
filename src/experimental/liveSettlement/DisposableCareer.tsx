import { useEffect, useRef, useState } from 'react';
import { archiveModelName } from '../bplus/archiveLabels';
import { archiveModel, archivePurchaseAllowed, archiveTier } from '../bplus/archive';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { LivePractice } from '../livePractice/LivePractice';
import { setupBuilds } from '../livePractice/sportingSetup';
import { canPlayChampion, DELTA_ARENA_EVENTS, DELTA_AXES, DELTA_PLANS, deltaTourUnlocked, type DeltaArenaEvent } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { CandidateCareer, type CandidateAction, type CandidateSnapshot, type CandidateWrite } from './candidateCareer';
import { AthleteEquipmentPreview } from './AthleteEquipmentPreview';
import { IdbAuthority } from './authority';
import { CANDIDATE_DB } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { restoreCheckpoint } from './isolation';
import { PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE } from '../livePractice/sportingSetup';
import type { LiveMatchRecord, RecorderCheckpoint } from './record';
import './disposableCareer.css';

export function DisposableCareer() {
  const [career] = useState(() => new CandidateCareer(new IdbAuthority(CANDIDATE_DB)));
  const [snapshot, setSnapshot] = useState<CandidateSnapshot>();
  const latest = useRef<CandidateSnapshot | undefined>(undefined);
  const queue = useRef(Promise.resolve());
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [cup, setCup] = useState<DeltaArenaEvent>(DELTA_ARENA_EVENTS[0]);
  const [playing, setPlaying] = useState(false);
  const [busy, setBusy] = useState(true);
  const [notice, setNotice] = useState<CandidateWrite | 'corrupt' | 'saved' | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const ru = new URLSearchParams(location.search).get('lang') === 'ru';
  // Execution is opt-in independently of the two unchanged projections.
  const query = new URLSearchParams(location.search);
  const physicalParam = query.get('physical');
  const physical = physicalParam === '1' || physicalParam === '2';
  const power = physical && query.get('execution') === 'power-v1';
  const visualParam = query.get('visual');
  const visualMode: 'feedback-v1' | 'premium-v1' | undefined = power && (visualParam === 'feedback-v1' || visualParam === 'premium-v1') ? visualParam : undefined;
  const physicalScale = physicalParam === '2'
    ? (power ? PHYSICAL_POWER_V2_SCALE : PHYSICAL_PROGRESSION_SCALE)
    : (power ? PHYSICAL_POWER_V1_SCALE : PHYSICAL_COORDINATION_SCALE);
  const t = (en: string, translated: string) => ru ? translated : en;

  async function refresh() {
    try {
      const next = await career.open();
      latest.current = next;
      setSnapshot(next);
    } catch {
      latest.current = undefined;
      setSnapshot(undefined);
      setNotice('corrupt');
    } finally { setBusy(false); }
  }

  useEffect(() => { void refresh(); }, [career]);
  useEffect(() => {
    document.documentElement.lang = ru ? 'ru' : 'en';
    document.title = ru ? 'Тестовая живая карьера · Padel' : 'Disposable live career · Padel';
  }, [ru, playing]);

  async function run(operation: (s: CandidateSnapshot) => Promise<CandidateWrite>) {
    const current = latest.current;
    if (!current || busy) return;
    setBusy(true);
    setNotice(await operation(current));
    await refresh();
  }

  function write(action: CandidateAction) {
    return run(s => career.write(s, action));
  }

  function recordAttempt(checkpoint: RecorderCheckpoint, finished?: LiveMatchRecord) {
    queue.current = queue.current.then(async () => {
      const current = latest.current;
      if (!current?.save.reservation) return;
      const status = await career.write(current, { type: 'checkpoint', checkpoint, finished });
      if (status !== 'applied') {
        latest.current = undefined;
        setNotice(status);
        return;
      }
      const updated = await career.open();
      if (updated.save.reservation !== current.save.reservation) {
        latest.current = undefined;
        setNotice('stale');
        return;
      }
      latest.current = updated;
      if (finished) {
        const result = await career.settle(finished, current.save.reservation);
        setNotice(result.status === 'applied' || (result.status === 'duplicate' && result.applied) ? 'saved' : 'unavailable');
        await refresh();
      }
    }).catch(() => { latest.current = undefined; setNotice('unavailable'); });
  }

  const save = snapshot?.save;
  // Keep the court mounted after settlement during result presentation.
  const court = useRef<{ snapshot: CandidateSnapshot; setup: NonNullable<ReturnType<typeof preparedLiveSetup>> } | null>(null);
  const noticeText = notice === 'saved' ? t('Result saved. Return to the test career.', 'Результат сохранён. Вернитесь в тестовую карьеру.') :
    notice === 'stale' ? t('Career changed elsewhere. Reopen to continue.', 'Карьера изменена в другой вкладке. Откройте её заново.') :
    notice === 'corrupt' || notice === 'unavailable' ? t('Career data could not be accessed or verified.', 'Не удалось прочитать или проверить данные карьеры.') :
    notice === 'rejected' ? t('This action is unavailable in the current career.', 'Действие пока недоступно в этой карьере.') : '';
  if (playing && court.current) {
    const current = court.current;
    return <LivePractice disposable={{
      loaded: { setup: current.setup, builds: setupBuilds(current.setup, physical ? physicalScale : undefined), source: 'career',
        equipment: mapNativeArchiveToEquipmentLoadout(current.snapshot.save.delta.draft?.archiveLoadout,current.setup.unifiedKitV1) },
      checkpoint: current.snapshot.save.interrupted?.checkpoint, physical, physicalScale, fastForward: power, visualMode, onAttempt: recordAttempt, notice: noticeText,
      onBack: () => { setPlaying(false); setBusy(true); void queue.current.then(refresh); },
    }} />;
  }

  const s = save?.delta;
  const setup = s && preparedLiveSetup(s);
  const finished = save?.interrupted?.finished;
  const result = save?.result?.source === 'live' ? save.result : undefined;
  const score = result?.record.outcome.finalScore ?? s?.last?.match.finalScore;
  const draft = s?.draft;
  const pending = save?.interrupted?.checkpoint;
  const hasCheckpoint = Boolean(pending?.attempts.length);
  const archive = s?.archive;
  const champion = s ? canPlayChampion(s) : false;
  const endgame = champion && (s?.cleared ?? 0) >= 4;
  const planNames = { balanced: t('Balanced', 'Баланс'), net_pressure: t('Net Pressure', 'Давление у сетки'), patient_defense: t('Patient Defense', 'Терпеливая защита') };
  const axisNames = { power: t('Power', 'Сила'), agility: t('Agility', 'Ловкость'), control: t('Control', 'Контроль') };
  const cupNames = { glass: t('Glass', 'Стекло'), overhead: t('Overhead', 'Верхние удары'), precision: t('Precision', 'Точность') };
  const back = ru ? '/?lang=ru' : '/';
  return <main className="disposable-career" lang={ru ? 'ru' : 'en'} data-visual={visualMode}>
    <a href={back}>{t('Back to career', 'Назад в карьеру')}</a>
    <h1>{t('Disposable live career', 'Тестовая живая карьера')}</h1>
    <p>{t('This career has its own save. Play live or settle a canonical set with the same earned rewards.',
      'У этой карьеры отдельное сохранение. Сыграйте живой или обычный сет с теми же правилами наград.')}</p>
    {noticeText && <p role="status">{noticeText}</p>}
    {busy && <p role="status">{t('Reading career…', 'Загрузка карьеры…')}</p>}
    {s && <fieldset disabled={busy}>
      <legend>{t('Career progress', 'Прогресс карьеры')}</legend>
      {visualMode === 'premium-v1' && (
        <AthleteEquipmentPreview
          state={s}
          loadoutSource={draft?.archiveLoadout ?? archive?.equipped}
          ru={ru}
          t={t}
          rivalName={draft?.rivalName}
          planLabel={draft ? planNames[draft.selected ?? draft.plan] : undefined}
        />
      )}
      <dl><dt>{t('Sets', 'Сеты')}</dt><dd data-testid="candidate-seq">{s.matchSeq}</dd>
        <dt>{t('Wins', 'Победы')}</dt><dd>{s.wins}</dd><dt>{t('Titles', 'Титулы')}</dt><dd>{s.titles}</dd>
        <dt>{t('Cash', 'Деньги')}</dt><dd>{(s.athlete.economy.cashCents / 100).toFixed(2)}</dd>
        <dt>XP</dt><dd>{s.xp}</dd><dt>PP</dt><dd>{(archive?.ppHalf ?? 0) / 2}</dd></dl>
      {score && <p data-testid="candidate-result">{t('Latest set', 'Последний сет')} · {score.gamesPlayer}–{score.gamesOpponent} ·
        {' '}{result ? t('Live', 'Живой') : t('Canonical', 'Обычный')} ·
        {' '}{result?.receipt.xp ?? s.last?.xp} XP</p>}
      {!draft ? <>
        <label>{t('Tactic', 'Тактика')} <select value={plan} onChange={e => setPlan(e.target.value as MatchPlan)}>
          {DELTA_PLANS.map(id => <option key={id} value={id}>{planNames[id]}</option>)}</select></label>
        {endgame && <label>{t('Cup', 'Кубок')} <select value={cup} onChange={e => setCup(e.target.value as DeltaArenaEvent)}>
          {DELTA_ARENA_EVENTS.map(id => <option key={id} value={id}>{cupNames[id]}</option>)}</select></label>}
        {endgame && deltaTourUnlocked(s) && (s.tour?.active
          ? <button type="button" onClick={() => void write({ type: 'cancelTour' })}>{t('Leave tour', 'Покинуть тур')}</button>
          : <><button type="button" onClick={() => void write({ type: 'startTour', format: 'styles' })}>{t('Start Styles Tour', 'Начать тур стилей')}</button>
            <button type="button" onClick={() => void write({ type: 'startTour', format: 'mastery' })}>{t('Start Mastery Tour', 'Начать тур мастерства')}</button></>)}
        <button type="button" onClick={() => void write({ type: 'prepare', args: [champion, plan, endgame ? cup : undefined] })}>
          {champion ? t('Prepare champion set', 'Подготовить сет с чемпионом') : t('Prepare club set', 'Подготовить клубный сет')}</button>
      </> : <>
        <p>{draft.rivalName} · {planNames[draft.selected ?? draft.plan]}</p>
        {setup && !finished && <button type="button" onClick={() => {
          if (!snapshot) return;
          if (pending && !restoreCheckpoint(pending, setup, physical ? physicalScale : undefined)) { setNotice('unavailable'); return; }
          court.current = { snapshot, setup };
          setNotice(null);
          setPlaying(true);
        }}>{hasCheckpoint ? t('Resume live set', 'Продолжить живой сет') : t('Play this set live', 'Сыграть этот сет вживую')}</button>}
        {finished && save?.reservation !== null && <button type="button" onClick={() => void run(async current => {
          const status = await career.settle(finished, current.save.reservation!);
          return status.status === 'applied' || (status.status === 'duplicate' && status.applied) ? 'applied' : 'rejected';
        })}>{t('Recover live result', 'Восстановить результат')}</button>}
        <button type="button" disabled={Boolean(finished)} onClick={() => void write({ type: 'canonical' })}>{t('See canonical result', 'Посмотреть обычный результат')}</button>
        <button type="button" onClick={() => void write({ type: 'discard' })}>{t('Discard preparation', 'Отменить подготовку')}</button>
      </>}
      {!draft && <details><summary>{t('Training and equipment', 'Тренировки и экипировка')}</summary>
        {DELTA_AXES.map(axis => <button key={axis} type="button" onClick={() => void write({ type: 'train', axis })}>{axisNames[axis]}</button>)}
        <button type="button" onClick={() => void write({ type: 'advance', now: Date.now() })}>{t('Update training', 'Обновить тренировку')}</button>
        <button type="button" disabled={!archive || !archivePurchaseAllowed(s, archiveTier(s.cleared), { kind: 'sport' }, archive.revision)}
          onClick={() => void write({ type: 'buy' })}>{t('Buy Sport Case', 'Купить спортивный кейс')}</button>
        {archive?.owned.map(model => {
          const isEquipped = archive.equipped[archiveModel(model).slot] === model;
          return <button key={model} type="button" disabled={isEquipped} data-owned-model={model} data-equipped={isEquipped ? 'true' : undefined}
            onClick={() => void write({ type: 'equip', model })}>{archiveModelName(t, model, true)}{visualMode === 'premium-v1' && isEquipped ? ` · ${t('Equipped', 'Надето')}` : ''}</button>;
        })}
      </details>}
    </fieldset>}
    {!busy && <button type="button" onClick={() => {
      if (!confirmReset) { setConfirmReset(true); return; }
      setConfirmReset(false);
      if (snapshot) void run(current => career.reset(current.row.rev));
      else {
        setBusy(true);
        void career.recoverCorrupt().then(setNotice).then(refresh);
      }
    }}>{confirmReset ? t('Confirm disposable reset', 'Подтвердить сброс теста') : t('Reset test career', 'Сбросить тестовую карьеру')}</button>}
  </main>;
}
