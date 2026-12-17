import { CupPreviousSeries } from './CupPreviousSeries';
import { COMPLETION_CUP_DB, PREMIUM_EXPERIENCE_CUP_DB, QUICK_WINS_CUP_DB } from '../experienceQuickWins';
import { useEffect, useMemo, useRef, useState } from 'react';
import { LivePractice, type DisposableLiveSet } from '../livePractice/LivePractice';
import { HELD_FAMILY_V2 } from '../livePractice/joystick';
import { setupBuilds } from '../livePractice/sportingSetup';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { cupAuthority, CupQualificationError, type CupEntryBlock, CUP_DB, CLOSURE_CUP_DB, EXPERIENCE_CUP_DB, CUP_PLANS } from './legaciesCup';
import { IdbAuthority } from '../liveSettlement/authority';
import { LiveMatchRecorder } from '../liveSettlement/record';
import { finishCareer } from '../liveSettlement/finishCareer';
import { cupEditionRunway, cupPlayDescription, cupRoad, cupTacticLockNote } from './cupRoad';
import { CupSeriesSets } from './CupSeriesSets';
import { cupEntryUnavailableCopy, cupReceiptCopy } from './cupReceiptCopy';

type Cup = Awaited<ReturnType<typeof cupAuthority>>;
type View = Awaited<ReturnType<Cup['open']>>;
export function LegacyCourt({ sourceDb, closure = false, experience = false, quickWins = false, premium2 = false, complete = false, continuous = false, journeyCupReturn = false, explicitCupOutcome = false, isolatedCupDb, returnUrl = "/playtest?finish=1&beta=1&living=1&convergence=1" }: { sourceDb: string; closure?: boolean; experience?: boolean; quickWins?: boolean; premium2?: boolean; complete?: boolean; continuous?: boolean; journeyCupReturn?: boolean; explicitCupOutcome?: boolean; isolatedCupDb?: string; returnUrl?: string }) {
  const query = new URLSearchParams(location.search);
  const ru = query.get('lang') === 'ru';
  const roadEnabled = experience && query.get('cupRoad5') === '1';
  const t = (en: string, r: string) => ru ? r : en;
  const [cup, setCup] = useState<Cup>();
  const [view, show] = useState<View>();
  const [court, play] = useState<DisposableLiveSet>();
  const [plan, setPlan] = useState<typeof CUP_PLANS[number]>('balanced');
  const [error, fail] = useState<boolean | { qualification?: CupEntryBlock }>(false);
  const lock = useRef(false);
  const returnFocus = useRef(false);
  const nextAction = useRef<HTMLButtonElement>(null);
  const knownRow = useRef<{ rev: number; payload?: string }>({rev:0});
  const [pending, setPending] = useState(false);
  useEffect(() => {
    if (journeyCupReturn && returnFocus.current && !court && !error && !pending && nextAction.current) {
      returnFocus.current = false;
      nextAction.current.focus();
    }
  }, [journeyCupReturn, court, error, pending]);
  const cupDb = isolatedCupDb ?? (complete ? COMPLETION_CUP_DB : premium2 ? PREMIUM_EXPERIENCE_CUP_DB : quickWins ? QUICK_WINS_CUP_DB : experience ? EXPERIENCE_CUP_DB : closure ? CLOSURE_CUP_DB : CUP_DB);
  const stores = useMemo(() => ({ cup: new IdbAuthority(cupDb), source: new IdbAuthority(sourceDb) }), [cupDb, sourceDb]);
  const problem = (err: unknown) => closure && err instanceof Error && err.message === 'qualification'
    ? { qualification: roadEnabled && err instanceof CupQualificationError ? err.reason : undefined }
    : true;
  const load = async () => {
    const authority = await cupAuthority(stores.cup, stores.source, closure, experience);
    return { authority, head: await authority.open() };
  };
  const showHead = (head: View) => { knownRow.current = head.row; show(head); };
  const readLobby = (authority: Cup) => roadEnabled ? authority.reopenSaved(knownRow.current) : authority.open();
  const reopen = async () => { showHead(await readLobby(cup!)); play(undefined); setPlan('balanced'); };
  useEffect(() => {
    let mounted = true;
    void load().then(({ authority, head }) => {
      if (mounted) { setCup(authority); showHead(head); fail(false); }
    }).catch((err: unknown) => { if (mounted) fail(problem(err)); });
    return () => { mounted = false; };
  }, [stores, closure, experience]);
  const retry = async (keyboard: boolean) => {
    if (!continuous && !(roadEnabled && cup)) { location.reload(); return; }
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    try {
      // Read from both current authority stores again. Never retry the failed
      // action, trust a prior eligibility result, or reset the last good save.
      const { authority, head } = roadEnabled && cup
        ? { authority: cup, head: await readLobby(cup) }
        : await load();
      setCup(authority);
      showHead(head);
      play(undefined);
      setPlan('balanced');
      returnFocus.current = journeyCupReturn && keyboard;
      fail(false);
    } catch (err) { fail(problem(err)); }
    finally { lock.current = false; setPending(false); }
  };
  const back = <a className="inline-flex min-h-11 w-fit items-center rounded-md px-2 text-teal-200 underline underline-offset-4 focus-visible:outline focus-visible:outline-offset-2" href={returnUrl}>{t('Back to career','Назад в карьеру')}</a>;
  if (typeof error === 'object') {
    const unavailable = cupEntryUnavailableCopy(t, error.qualification);
    return <main lang={ru ? 'ru' : 'en'} className="min-h-dvh p-5 text-white bg-slate-950">
      <h1>{unavailable.title}</h1>
      <p>{unavailable.detail}</p>
      {back}
    </main>;
  }
  if (error) return <main lang={ru ? 'ru' : 'en'} className="min-h-dvh p-5 text-white bg-slate-950">
    <section className="mx-auto max-w-md grid gap-4">
      {back}
      <p role="alert">{t('The Cup save changed or is unavailable.', 'Сохранение кубка изменилось или недоступно.')}</p>
      <button type="button" className="min-h-11 rounded-xl p-3 font-bold bg-amber-300 text-slate-950" disabled={pending} aria-busy={pending} onClick={event => void retry(event.detail === 0)}>{pending ? t('Opening Cup…', 'Открываем кубок…') : (continuous || (roadEnabled && cup)) ? t('Reopen Cup', 'Открыть кубок заново') : t('Reload Cup', 'Перезагрузить кубок')}</button>
    </section>
  </main>;
  if (court) return <LivePractice disposable={{...court, premium2}}/>;
  if (!view || !cup) return <p>…</p>;
  const { opened, previous, entry: { cp, season, round, titles, last, openingPlan } } = view;
  const mayChoose = experience && !openingPlan && !cp.active && !cp.completed.length;
  const planLabel = (p: typeof CUP_PLANS[number]) => p === 'net_pressure' ? t('Net pressure', 'Давление у сетки')
    : p === 'patient_defense' ? t('Patient defense', 'Терпеливая защита') : t('Balanced', 'Баланс');
  const live = opened instanceof LiveMatchRecorder;
  const near = cp.completed.filter(r => r.outcome.winner === 'near').length;
  const showResumeNote = journeyCupReturn && live && Boolean(cp.active?.attempts.length);
  const actionDescription = cupPlayDescription(roadEnabled, live, mayChoose, showResumeNote);
  const tacticLockNote = cupTacticLockNote(roadEnabled && live && mayChoose, t);
  const fresh = live && !cp.active && !cp.completed.length;
  const edition = roadEnabled ? cupEditionRunway({ season, round, titles, terminal: live ? undefined : opened.winner, previous: last?.winner, fresh }, t) : undefined;
  const road = roadEnabled
    ? cupRoad(round, last?.sets, cp.completed.length, Boolean(cp.active), live ? undefined : opened.winner, t)
    : undefined;
  const receipt = explicitCupOutcome && last ? cupReceiptCopy(last.winner, round, fresh, t) : undefined;
  // A new-edition guide already supplies this cue; keep only the prior outcome.
  const receiptNext = !(edition && fresh && round === 'glass') ? receipt?.next : undefined;
  const start = async (keyboard: boolean) => {
    if (lock.current) return;
    lock.current = true;
    setPending(true);
    try {
      if (!live) {
        const settled = await cup.settle(view);
        if (settled.status !== 'applied') throw Error('stale');
        // Settlement returns only the revision; bind exact bytes once read back.
        knownRow.current = {rev:settled.rev};
        await reopen();
        returnFocus.current = journeyCupReturn && keyboard;
        return;
      }
      const current = roadEnabled ? await cup.currentCourt(view) : view;
      let head = mayChoose ? await cup.choose(current, plan) : current;
      knownRow.current = head.row;
      const selected = head.opened;
      if (!(selected instanceof LiveMatchRecorder)) throw Error('closed');
      let queue = Promise.resolve(true);
      const save: Required<DisposableLiveSet>['onAttempt'] = (checkpoint, record) => {
        queue = queue.then(async ok => {
          if (!ok) return false;
          head = await cup.append(head, checkpoint, record);
          knownRow.current = head.row;
          if (record) {
            // The verified leg closes the Court, including the focused control.
            // Restore focus to the lobby's next action just as on explicit Back.
            returnFocus.current = journeyCupReturn;
            show(head);
            play(undefined);
          }
          return true;
        }).catch(() => { fail(true); return false; });
        return queue;
      };
      const setup = selected.setup;
      play({ loaded: { setup, builds: setupBuilds(setup, selected.scale), source: 'career', equipment: mapNativeArchiveToEquipmentLoadout(cup.equipment) },
        checkpoint: head.entry.cp.active, physical: true, physicalScale: selected.scale, fastForward: true,
        returnSurface: journeyCupReturn ? 'cup' : undefined,
        visualMode: 'premium-v1', aimVersion: HELD_FAMILY_V2, unified: true, playtest: true, ...{ experience }, notice: '',
        onAttempt: save,
        onFinish: async (rec, active) => {
          if (!await queue) return 'failed';
          return finishCareer(rec, active, head.entry.cp.active, async (c, r) => Boolean(await save(c, r)));
        },
        onBack: () => {
          returnFocus.current = journeyCupReturn;
          void queue.then(reopen).catch(err => { returnFocus.current = false; fail(roadEnabled ? problem(err) : true); });
        },
      });
    } catch (err) { fail(roadEnabled ? problem(err) : true); } finally { lock.current = false; setPending(false); }
  };
  return <main lang={ru ? 'ru' : 'en'} className="min-h-dvh p-5 text-white bg-slate-950">
    <section className="mx-auto max-w-md grid gap-5">
      {back}
      <header className={roadEnabled ? "flex flex-wrap justify-between gap-x-3 text-amber-200" : "flex justify-between text-amber-200"}>
        <b>{roadEnabled ? t('Cup edition', 'Розыгрыш кубка') + ' ' + season : <>LEGACIES · {season}</>}</b>
        <span>{roadEnabled ? t('Cup trophies', 'Трофеи кубка') : t('Titles','Титулы')} {titles}</span>
      </header>
      {road ? <ol data-testid="cup-road" aria-label={t('Path to the trophy', 'Путь к кубку')} className="grid grid-cols-2 gap-2 text-sm">
        {road.map((status, i) => {
          const current = i === (round === 'glass' ? 0 : 1);
          return <li key={i} aria-current={current ? 'step' : undefined}
            className={'border-t-4 pt-2 ' + (current ? 'border-teal-300 text-teal-200' : 'border-slate-600 text-slate-300')}>
            <strong className="block">{i ? t('Overhead · Final','Смэш · Финал') : t('Glass · Semifinal','Стекло · Полуфинал')}</strong>
            {status}
          </li>;
        })}
      </ol> : <div className="flex gap-2" aria-hidden>{[0,1].map(i => <div key={i} className={'h-1 flex-1 ' + (!i || round === 'overhead' ? 'bg-teal-300' : 'bg-slate-600')}/>)}</div>}
      <div>{!road && <p className="text-teal-200">{round === 'glass' ? t('Glass · Semifinal','Стекло · Полуфинал') : t('Overhead · Final','Смэш · Финал')}</p>}
      <h1 className="text-2xl font-bold">{cp.fixture.rivalName}</h1></div>
      <div className="rounded-2xl bg-slate-800 p-4 text-center">
        <p>{t('Your pair · First to two sets','Ваша пара · До двух побед')}</p>
        <strong role="status" data-testid="score" className="text-5xl">{near} : {cp.completed.length-near}</strong>
        {roadEnabled ? <CupSeriesSets completed={cp.completed} live={live} active={Boolean(cp.active)} round={round} t={t}/> :
          <p>{cp.completed.map(r => r.outcome.winner === 'near' ? t('Win','Победа') : t('Loss','Поражение')).join('  ·  ')}</p>}
      </div>
      {mayChoose ? <fieldset className="grid grid-cols-3 gap-2">
        <legend className="mb-2 text-sm">{t('Tactic for this series','Тактика на серию')}</legend>
        {CUP_PLANS.map(p => <button type="button" key={p} data-testid={'cup-plan-'+p} aria-pressed={plan === p}
          className={'min-h-11 rounded-lg p-1 text-sm ' + (plan === p ? 'bg-teal-300 text-slate-950' : 'bg-slate-800')}
          onClick={() => setPlan(p)}>{planLabel(p)}</button>)}
      </fieldset> : experience && <p className="text-sm">{t('Series tactic: ','Тактика серии: ')}{planLabel(openingPlan ?? 'balanced')}</p>}
      {tacticLockNote && <p id="cup-tactic-lock-note" className="text-sm text-slate-300">{tacticLockNote}</p>}
      <button ref={nextAction} data-testid={live ? 'start' : 'claim'} disabled={pending} aria-busy={pending} aria-describedby={actionDescription} className="p-4 rounded-xl font-bold bg-amber-300 text-slate-950" onClick={event => void start(event.detail === 0)}>
        {pending ? t('Loading…', 'Загрузка…') : live ? cp.active ? t('Resume set','Продолжить сет') : t('Play set ','Сыграть сет ') + (cp.completed.length+1)
          : opened.winner === 'far' ? t('Defeat · Next cup','Поражение · Новый кубок') : round === 'glass' ? t('Win · To final','Победа · В финал') : t('Claim trophy','Получить кубок')}
      </button>
      {edition && <p className="text-sm text-slate-300" data-testid="cup-edition-runway">
        <strong className="block text-teal-200">{edition.stage}</strong>{edition.detail}
      </p>}
      {showResumeNote && <p id={roadEnabled ? 'cup-resume-note' : undefined} className="text-sm text-slate-300" data-testid="cup-resume-note">
        {t('Saved points stay. The current rally restarts.', 'Сыгранные очки сохранены. Текущий розыгрыш начнётся заново.')}
      </p>}
      {roadEnabled && previous ? <CupPreviousSeries last={previous.result} season={previous.season} round={previous.round} next={receiptNext} t={t}/> : last && <p data-testid="receipt">
        {receipt ? <><strong className="block">{receipt.result}{receiptNext && ' · ' + receiptNext}</strong>{last.fixture.rivalName} · {last.sets.near}:{last.sets.far}</>
          : <>{t('Last series','Прошлая серия')} · {last.fixture.rivalName} · {last.sets.near}:{last.sets.far}</>}
      </p>}
      <p className="text-sm text-amber-200">{closure ? t('Exhibition · RPG build frozen on entry', 'Выставочный кубок · RPG-подготовка зафиксирована при входе') : t('Exhibition rules · RPG bonuses off', 'Выставочные правила · Без бонусов RPG')}</p>
      <small className="text-slate-300">{t('Exhibition · Career build at entry · Trophies only','Выставочный кубок · Состав при входе · Только трофеи')}</small>
    </section>
  </main>;
}
