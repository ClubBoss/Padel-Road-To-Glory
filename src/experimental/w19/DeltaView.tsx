import { useEffect, useRef, useState } from 'react';
import { EQUIPMENT_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { DELTA_SAVE_KEY, deserializeDelta, serializeDelta } from './deltaStorage';
import { formatCashCents } from '../../core/economy/ledger';
import { getRivalProfile, diagnoseMatchDefeat } from '../../core/match/rivalProfiles';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { HOME_ART } from '../../game/assets/housingArt';
import { PracticeMatchView } from '../../ui/components/PracticeMatchView';
import { RacketThumbnail } from '../../ui/components/RacketThumbnail';
import { RivalPairPortrait } from '../../ui/components/RivalPairPortrait';
import { NpcPortrait } from '../../ui/components/NpcPortrait';
import {
  advanceDelta, axisCost, buyDeltaGear, cancelDeltaGear, cancelDeltaStudy, canPlayChampion,
  chooseDeltaPerk, collectDelta, createDelta, DELTA_AXES, DELTA_CAP_MS, DELTA_CHAPTERS,
  deltaChapterCount, deltaFrontier, deltaRival, dismissDeltaChapter, effectiveAxes, gearClass,
  gearCost, gearLimit, housingCost, improveDeltaAxis, improveDeltaHome, incomeCapacity,
  incomeRate, nextIncomeRate, pauseDeltaStudy, PERK_NAMES, playDeltaMatch, prepareDeltaMatch,
  settleDeltaMatch, startDeltaStudy, switchDeltaPartner, toggleDeltaManager,
  type DeltaState,
} from './deltaEngine';

const button = 'min-h-[44px] rounded-lg padel-control px-3 py-2 text-sm font-semibold disabled:opacity-45';
const primary = button + ' !bg-[#E8A449] !text-[#14131A]';
const panel = 'rounded-xl padel-panel border p-3 flex flex-col gap-2';
const money = formatCashCents;
const SCENARIOS = [
  'Fresh start', 'Accumulated income', 'First investment', 'Equipment milestone',
  'Parallel projects', 'Strong rival', 'Defeat and preparation', 'Victory and income',
  'Qualitative unlock', 'Partner and story', 'Simulated 8h return',
] as const;

function initial() {
  try {
    const raw = localStorage.getItem(DELTA_SAVE_KEY);
    if (raw) {
      const saved = deserializeDelta(raw);
      if (saved) return { state: saved, error: '', raw };
      return { state: createDelta(Date.now()), error: 'Delta save could not be verified. Existing data was preserved; use a preview or restart explicitly.', raw };
    }
  } catch { return { state: createDelta(Date.now()), error: 'Delta storage unavailable. Preview mode only.', raw: null }; }
  return { state: createDelta(Date.now()), error: '', raw: null };
}
/** Presets are clearly labeled disposable fixtures, never persisted to the career. */
function scenario(index: number, now: number): DeltaState {
  const away = index === 10 ? DELTA_CAP_MS : index === 1 ? 4 * 3600000 : 0;
  const fresh = createDelta(now - away);
  if (index === 0 || index === 2) return fresh;
  // Fixture-only high base stats establish genuine earned sporting history quickly.
  let s: DeltaState = { ...fresh, athlete: { ...fresh.athlete, axes: { power: 30, agility: 30, control: 30 } } };
  const desiredWins = index >= 5 ? 2 : 1;
  for (let i=0; i<24 && s.localWins<desiredWins; i++) s = playDeltaMatch(s,false,'balanced');
  if (index >= 7) {
    for (let i=0; i<24 && !s.cleared && canPlayChampion(s); i++) s = playDeltaMatch(s,true,'balanced');
  }
  s = { ...s, xp: Math.max(130,s.xp),
    athlete: { ...s.athlete, axes: index === 6 ? { power: 3, agility: 3, control: 3 } : { power: 6, agility: 6, control: 6 } } };
  if (index === 6) {
    for (let i=0; i<8 && s.last?.match.winner !== 'opponent_pair'; i++) s = playDeltaMatch(s,false,'balanced');
  }
  if (index === 3 || index === 4) {
    s = buyDeltaGear(s,4);
    if (index === 4) s = startDeltaStudy(buyDeltaGear(s,1));
  }
  if (index === 9) s = { ...s, seenChapters: Math.min(2,deltaChapterCount(s)) };
  if (index === 10) s = startDeltaStudy(s);
  return advanceDelta(s,now);
}
export function DeltaView({ onBack }: { onBack: () => void }) {
  const [boot] = useState(initial);
  const [state, setState] = useState(boot.state);
  const [error, setError] = useState(boot.error);
  const [preview, setPreview] = useState<number | null>(null);
  const [tab, setTab] = useState<'court' | 'workshop' | 'home' | 'athlete'>('court');
  const [plan, setPlan] = useState<MatchPlan>('balanced');
  const [replay, setReplay] = useState(Boolean(boot.state.draft));
  const current = useRef(state);
  const previewRef = useRef<number | null>(null);
  const blocked = useRef(Boolean(boot.error));
  const lastWritten = useRef<string | null>(boot.raw);
  const commit = (next: DeltaState) => {
    if (previewRef.current === null) {
      if (blocked.current) return;
      try {
        const existing = localStorage.getItem(DELTA_SAVE_KEY);
        if (existing !== lastWritten.current) {
          blocked.current = true;
          setError('Delta changed in another tab. Return and reopen to continue safely.');
          return;
        }
        const raw = serializeDelta(next);
        localStorage.setItem(DELTA_SAVE_KEY, raw);
        lastWritten.current = raw;
      } catch {
        blocked.current = true;
        setError('Could not save Delta. Further career changes are blocked.');
        return;
      }
    }
    current.current = next;
    setState(next);
  };
  const action = (fn: (s: DeltaState) => DeltaState) => commit(fn(advanceDelta(current.current, Date.now())));
  useEffect(() => {
    const tick = () => {
      const next = advanceDelta(current.current, Date.now());
      if (next !== current.current && (previewRef.current !== null || !blocked.current)) commit(next);
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    const otherTab = (event: StorageEvent) => {
      if (event.key === DELTA_SAVE_KEY && previewRef.current === null) {
        blocked.current = true; setError('Delta changed in another tab. Reopen to continue safely.');
      }
    };
    window.addEventListener('storage', otherTab);
    return () => { window.clearInterval(timer); window.removeEventListener('storage', otherTab); };
  // All mutable clock, preview and write state is held in refs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const openPreview = (index: number) => {
    previewRef.current = index; setPreview(index);
    setTab(index === 3 || index === 4 || index === 2 ? 'workshop' : index === 9 || index === 8 ? 'athlete' : 'court');
    commit(scenario(index, Date.now()));
    setReplay(false);
  };
  const returnCareer = () => {
    const loaded = initial();
    previewRef.current = null; setPreview(null); blocked.current = Boolean(loaded.error);
    setError(loaded.error); current.current = loaded.state; setState(loaded.state);
    lastWritten.current = loaded.raw;
    setTab('court'); setReplay(Boolean(loaded.state.draft));
  };
  const restart = () => {
    try { localStorage.removeItem(DELTA_SAVE_KEY); } catch { return; }
    lastWritten.current = null;
    blocked.current = false; setError(''); returnCareer();
  };
  const play = (champion: boolean) => {
    action(s => prepareDeltaMatch(s, champion, plan));
    if (current.current.draft) setReplay(true);
  };
  const frontier = deltaFrontier(state);
  const rival = deltaRival(state, canPlayChampion(state));
  const ordinary = deltaRival(state,false);
  const cash = state.athlete.economy.cashCents;
  const axes = effectiveAxes(state);
  const active = preview !== null || !error;
  const chapter = state.seenChapters < deltaChapterCount(state) ? DELTA_CHAPTERS[state.seenChapters] : undefined;
  const roomArt = state.housing < 2 ? HOME_ART.spare_room : state.housing === 2 ? HOME_ART.rental : HOME_ART.loft;
  if (replay && (state.draft || state.last)) {
    const d = state.draft;
    const r = state.last;
    const match = d ? d.choices[d.plan] : r!.match;
    const rivalAxes = d?.rivalAxes ?? r!.rivalAxes;
    const athleteAxes = d?.athleteAxes ?? r!.athleteAxes;
    const champion = d?.champion ?? r!.champion;
    return <div className="min-h-[100dvh] bg-[var(--padel-ink)] text-[var(--padel-paper)] max-w-[460px] mx-auto p-2">
      <p className="text-xs px-3 text-[var(--padel-muted)]">{d ? 'Opening saved. Choose a tactic at the changeover, or use See result.' : 'Delta result saved. Replay never grants duplicate rewards.'}</p>
      <PracticeMatchView match={match} kitStage={Math.min(3, Math.floor(state.gearLevel / 5))}
        fixturePreview={champion ? 'Delta champion challenge' : 'Delta club encounter'}
        reducedMotion={window.matchMedia('(prefers-reduced-motion: reduce)').matches}
        athleteAxes={athleteAxes} rivalAxes={rivalAxes}
        experimentalReceipt={!d && r ? { cashCents:r.cashCents, xp:r.xp,
          detail:r.advanced ? 'New circuit and higher contract unlocked!' :
            r.match.winner === 'player_pair' && state.wins === 1 ? 'Your first continuing club contract is earned!' : 'Rewards saved in your Delta career.' } : undefined}
        rivalProfile={getRivalProfile(match.opponentName, rivalAxes)}
        comebackPlaybook={!d && match.winner !== 'player_pair' ? diagnoseMatchDefeat({...state.athlete,axes:athleteAxes}, match, rivalAxes) : undefined}
        onTactic={d ? choice => {
          const seq = current.current.matchSeq;
          action(s => settleDeltaMatch(s,choice));
          return current.current.matchSeq === seq+1;
        } : undefined}
        onClose={() => { setReplay(false); setTab('court'); }} />
    </div>;
  }
  return <div data-testid="w19-delta" className="min-h-[100dvh] max-w-[460px] mx-auto bg-[var(--padel-ink)] text-[var(--padel-paper)] flex flex-col gap-3 p-3">
    <header className="flex items-center justify-between gap-2">
      <button className={button} onClick={onBack}>Back</button>
      <div className="min-w-0 text-right"><h1 className="font-bold text-lg text-[#F7D496]">Road to Glory: Delta</h1>
        <p className="text-xs text-[var(--padel-muted)]">Experimental career - separate save</p></div>
    </header>
    <div className="flex flex-wrap gap-2 items-center">
      <label className="text-xs" htmlFor="delta-scenario">Owner preview</label>
      <select className={button + ' min-w-0 flex-1'} id="delta-scenario" value={preview ?? -1}
        onChange={e => Number(e.target.value) < 0 ? returnCareer() : openPreview(Number(e.target.value))}>
        <option value={-1}>My Delta career</option>
        {SCENARIOS.map((name, i) => <option key={name} value={i}>{name}</option>)}
      </select>
    </div>
    {preview !== null && <p className="text-xs text-[#E8A449]">Disposable scenario fixture; changes never write to your career.</p>}
    {error && <div role="alert" className={panel}>{error}<button className={button} onClick={restart}>Discard Delta save and start over</button></div>}
    <div className="grid grid-cols-2 gap-2">
      <div className={panel}><span className="text-xs">Cash</span><strong data-testid="delta-cash" className="text-xl text-[#F7D496]">{money(cash)}</strong></div>
      <div className={panel}><span className="text-xs">Development XP</span><strong className="text-xl">{state.xp}</strong></div>
    </div>
    <nav className="grid grid-cols-4 gap-1" aria-label="Delta career">
      {(['court','workshop','home','athlete'] as const).map(t => <button key={t} type="button" aria-pressed={tab === t}
        className={(tab === t ? primary : button) + ' !px-1 !text-xs min-w-0'} onClick={() => setTab(t)}>{t[0]!.toUpperCase() + t.slice(1)}</button>)}
    </nav>
    {tab === 'court' && <section className={panel}>
      <p data-testid="delta-frontier" className="text-xs text-[#62BF94]">{frontier.name} - {state.titles} titles</p>
      <div className="flex gap-3 items-center"><RivalPairPortrait profile={getRivalProfile(rival.name, rival.axes)} size="md" />
        <div className="min-w-0"><h2 className="font-bold">{rival.name}</h2><p className="text-sm">{rival.style}</p></div></div>
      <p className="text-sm">{canPlayChampion(state) ? 'Champion ready. Win to improve your contract and unlock new opportunities.' : 'Win ' + (2-state.localWins) + ' more club sets to challenge the champion.'}</p>
      {state.draft ? <button data-testid="delta-resume-match" className={primary} onClick={() => setReplay(true)}>Resume saved match</button> :
        <>
          {canPlayChampion(state) && <button data-testid="delta-champion" className={primary} disabled={!active} onClick={() => play(true)}>Challenge {rival.name}</button>}
          <button data-testid="delta-play" className={canPlayChampion(state) ? button : primary} disabled={!active} onClick={() => play(false)}>Play club set vs {ordinary.name}</button>
          {!canPlayChampion(state) && <button data-testid="delta-champion" className={button} disabled>Champion locked - earn two wins</button>}
          <details className="rounded-lg padel-inset border p-2">
            <summary className="min-h-[44px] flex items-center cursor-pointer text-sm font-semibold">Game plan: {plan.replaceAll('_',' ')}</summary>
            <label className="sr-only" htmlFor="delta-plan">Game plan</label>
            <select id="delta-plan" className={button + ' w-full'} value={plan} onChange={e => setPlan(e.target.value as MatchPlan)}>
              <option value="balanced">Balanced</option><option value="net_pressure">Press the net</option><option value="patient_defense">Defend deep</option>
            </select>
            <p className="text-xs mt-1">A live tactical choice is available after two games.</p>
          </details>
        </>}
      <p className="text-xs">Every set is deliberate. No energy, food or work requirements.</p>
      {state.last && !state.draft && <button className={button} onClick={() => setReplay(true)}>Replay last {state.last.match.winner === 'player_pair' ? 'win' : 'defeat'}</button>}
    </section>}
    {tab === 'workshop' && <section className={panel}>
      <div className="flex items-center gap-3"><RacketThumbnail size={64} style={EQUIPMENT_CATALOG[state.athlete.equippedItems.racket]?.racketSpecs?.visualStyle ?? 'starter'} />
        <div><h2 data-testid="delta-gear-class" className="font-bold">{gearClass(state.gearLevel)}</h2><p className="text-sm">Investment {state.gearLevel}/{gearLimit(state)}</p></div></div>
      <progress className="w-full" max={gearLimit(state)} value={state.gearLevel} />
      <p className="text-sm">Effective axes: {axes.power.toFixed(2)} P / {axes.agility.toFixed(2)} A / {axes.control.toFixed(2)} C</p>
      {state.pending ? <><p data-testid="delta-pending">Class fitting: {Math.ceil(state.pending.remainingMs / 1000)}s. Your current racket is usable.</p>
        <button className={button} disabled={!active} onClick={() => action(cancelDeltaGear)}>Cancel fitting and refund {money(state.pending.costCents)}</button></> :
        <><p className="text-sm">{state.gearLevel === gearLimit(state) ? 'Win a champion title to extend the workshop.' : 'Next improvement: ' + money(gearCost(state.gearLevel))}</p>
        <div className="grid grid-cols-2 gap-2">{[1,10,100].map(n => <button key={n} data-testid={'delta-upgrade-' + n} className={button}
          disabled={!active || state.gearLevel >= gearLimit(state) || cash < gearCost(state.gearLevel)}
          onClick={() => action(s => buyDeltaGear(s,n))}>{n === 100 ? 'Max affordable' : 'Upgrade x' + n}</button>)}</div>
        <p className="text-xs">Bulk buying stops at class fittings. Each ordinary step improves the racket immediately.</p></>}
    </section>}
    {tab === 'home' && <section className={panel}>
      <h2 className="font-bold">{['Borrowed room','Study corner','Rental studio','Loft'][state.housing]}</h2>
      <img src={roomArt} alt="Your current athlete home" className="w-full rounded-lg [image-rendering:pixelated]" />
      <p className="text-sm">Study support: +{4*state.housing} XP per completed review.</p>
      <button data-testid="delta-improve-home" className={button} disabled={!active || !housingCost(state) || cash < housingCost(state)}
        onClick={() => action(improveDeltaHome)}>{housingCost(state) ? 'Improve home - ' + money(housingCost(state)) : 'Home complete in this slice'}</button>
    </section>}
    {tab === 'athlete' && <section className={panel}>
      <h2 className="font-bold">Your athlete</h2>
      {DELTA_AXES.map(a => <div className="flex items-center justify-between gap-2" key={a}>
        <span className="capitalize">{a}: {state.athlete.axes[a]}</span><button data-testid={'delta-axis-'+a} className={button}
          disabled={!active || state.xp < axisCost(state,a) || state.athlete.axes[a] >= 30}
          onClick={() => action(s => improveDeltaAxis(s,a))}>+1 / {axisCost(state,a)} XP</button></div>)}
      {state.cleared > 0 ? <>
        <h3 className="font-bold">Signature technique</h3>
        {DELTA_AXES.map(a => <button key={a} className={button} disabled={!active || state.equipped === a ||
          state.athlete.axes[a] < (a === 'control' ? 6 : 5) || (!state.learned.includes(a) && state.xp < 30)}
          onClick={() => action(s => chooseDeltaPerk(s,a))}>{PERK_NAMES[a]} - {state.equipped === a ? 'Equipped' : state.learned.includes(a) ? 'Equip free' : 'Learn (30 XP)'}</button>)}
        <h3 className="font-bold">Find your doubles partner</h3>
        {Object.values(PARTNERS_CATALOG).map(p => <button className={button + ' flex items-center gap-2 text-left'} key={p.id}
          disabled={!active || p.id === state.athlete.selectedPartnerId} onClick={() => action(s => switchDeltaPartner(s,p.id))}>
          <NpcPortrait portraitKey={p.portraitKey} alt="" size={36} /><span>{p.name} - {p.nickname}<br /><span className="text-xs">{p.strengths[0]} / Chemistry {state.athlete.partnerChemistry[p.id] ?? p.baseChemistry}</span></span></button>)}
      </> : <p className="text-sm">Beat the municipal champions to discover new techniques and permanent partner options.</p>}
    </section>}
    <section className={panel}>
      <div className="flex justify-between gap-2"><strong>Club contract</strong><span data-testid="delta-rate">{money(incomeRate(state))}/h</span></div>
      <progress className="w-full" max={Math.max(1, incomeCapacity(state))} value={state.bankCents} />
      <p className="text-xs">{incomeRate(state) ? money(state.bankCents) + ' ready / ' + money(incomeCapacity(state)) + ' cap (8h)' : 'Win your first match to earn a continuing stipend.'}</p>
      <button data-testid="delta-collect" className={button} disabled={!active || !state.bankCents} onClick={() => action(collectDelta)}>Collect {money(state.bankCents)}</button>
      <p className="text-xs text-[var(--padel-muted)]">No matches happen while away. Earned contracts survive defeats.</p>
      {nextIncomeRate(state) !== null && <p className="text-xs">Next contract: {money(nextIncomeRate(state)!)}/h after {state.wins ? 'the next champion victory' : 'your first win'}.</p>}
      {state.cleared > 0 && <button className={button} disabled={!active} aria-pressed={state.managerAutoCollect} onClick={() => action(toggleDeltaManager)}>
        Manager auto-collection: {state.managerAutoCollect ? 'On' : 'Off'}</button>}
      {state.managerAutoCollect && <p className="text-xs">Your manager collects on return or when an hour of income is stored. Same 8-hour cap.</p>}
    </section>
    {chapter && <section className={panel + ' border-[#E8A449]/40'}><div className="flex gap-2"><NpcPortrait portraitKey="portrait_npc_clara" alt="Coach Elena" />
      <div><h2 className="font-bold">{chapter.title}</h2><p className="text-sm">{chapter.text}</p></div></div>
      <button className={button} disabled={!active} onClick={() => action(dismissDeltaChapter)}>Continue / skip</button></section>}
    <section className={panel}>
      <strong>Parallel film review</strong><p className="text-xs">Free nonphysical development, even during replay or delivery.</p>
      {state.study ? <><p data-testid="delta-study">{state.study.paused ? 'Paused' : 'Review in progress'} - {Math.ceil(state.study.remainingMs/1000)}s / +{state.study.xp} XP</p>
        <div className="grid grid-cols-2 gap-2"><button className={button} disabled={!active} onClick={() => action(pauseDeltaStudy)}>{state.study.paused ? 'Resume' : 'Pause'}</button>
          <button className={button} disabled={!active} onClick={() => action(cancelDeltaStudy)}>Cancel</button></div></> :
        <button data-testid="delta-start-study" className={button} disabled={!active} onClick={() => action(startDeltaStudy)}>Start free review</button>}
    </section>
    <p className="text-xs text-[var(--padel-muted)]">Slice: four named circuits, recurring arena title challenges, one workshop path. No production changes, no ads.</p>
  </div>;
}
