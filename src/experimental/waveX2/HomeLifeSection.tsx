import {contentBlocksLivingTraining} from '../livingHome/activity';
import { careerView, type CupProgress } from '../careerReputation/model';
import { ReputationCard } from '../careerReputation/ReputationCard';
import { cabinetTitleIds } from '../careerWorld/cabinet';
import { bigBuyReady, DrillQueueCard, drillsOpen, HomeGoals, SpendCard, TitleLog } from '../careerWorld/CareerWorld';
import type { SeasonSources } from '../careerWorld/season';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { DealCard } from '../careerWorld/OffCourt';
import { Deck, type DeckCard } from '../careerWorld/Deck';
import { useHomeCards, type HomeCard } from '../careerWorld/homeCards';
import { dealsOpen } from '../careerWorld/life';
import { MorningWord, morningOf } from '../careerWorld/morning';
import { savingFor } from '../careerWorld/saving';
import { HomeMoment } from '../careerWorld/HomeMoment';
import { careerGoals, chosen } from '../careerWorld/ambition';
import { AXIS_NAME } from '../careerWorld/view';
import type { PrimaryAxisId } from '../../core/types';
import { peakDrillsAllowed } from '../economyPilot/profileMarker';
import { HomeMantel } from '../collectionMastery/HomeMantel';
import { useCollectionMastery } from '../collectionMastery/context';
import { configOf } from '../incrementalV02/state';
import { closeSheets } from '../careerWorld/Sheet';
import { trainingLine, trainingStartCommitted } from '../livingHome/LivingHome';
import { drillOf, LIVING_CAP, livingLevel } from '../livingHome/rules';
import { useLongTerm } from '../longTerm/context';
import { alphaHomeGoals, alphaReturnGoal } from './alphaHomeMotivation';
import { useRoad } from '../careerWorld/roadView';
import { roadOpponent } from '../longTerm/preCrownRoad';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { ClubRevisitProgress, ClubRevisitWin } from '../road8/clubRevisit';
import { Coins, Dumbbell, Layers, Handshake, Target, Trophy } from 'lucide-react';
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { availableSp, permanentRank, type RpgState } from '../../lib/legacies/progression';
import { collectable, type IncOp, type IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { CareerHorizonCard, followGoal, type HorizonRoutes } from './CareerHorizonCard';
import type { HorizonGoal } from './careerHorizonPlan';
import type { ReturnWorkout } from './returnWorkout';
import { ReturnSummaryCard } from './ReturnSummaryCard';
import { beginReturnSession, milestoneTitles, readReturnSnapshot, returnSnapshot, settleAway, writeReturnSnapshot, type ReturnSummary } from './returnSummary';
import { TrophyShelf } from './TrophyShelf';
import type { T } from './waveX2Model';

type Summary = ReturnSummary;
const begun = new Map<string, { at: number; summary: Summary | undefined }>();
const store = () => { try { return typeof localStorage === 'undefined' ? undefined : localStorage; } catch { return undefined; } };

/**
 * Presentation-only session memory for the return summary. Call it from a component that stays mounted for the
 * whole career view. It compares at mount and when the browser tab returns after a long hide.
 */
export function useReturnSummary(enabled: boolean, state: DeltaState, rpg: RpgState | undefined, inc: IncState | undefined, now: () => number = Date.now) {
  const id = String(state.athlete.createdAtMs);
  const latest = useRef({ state, rpg, inc });
  latest.current = { state, rpg, inc };
  /** A new session starts after a long absence: report everything since the last session began, then start a new one. */
  const begin = (): Summary | undefined => {
    if (!enabled) return undefined;
    const at = now(), recent = begun.get(id);
    // A repeated initializer (React Strict Mode) must not swallow the summary it just computed.
    if (recent && at - recent.at < 5_000) return recent.summary;
    const { state: cur, rpg: curRpg, inc: curInc } = latest.current;
    const summary = beginReturnSession(store(), returnSnapshot(id, at, cur, curRpg, curInc), milestoneTitles(cur, curRpg, curInc));
    begun.set(id, { at, summary });
    return summary;
  };
  const [summary, setSummary] = useState<Summary | undefined>(begin);
  useEffect(() => {
    if (enabled) writeReturnSnapshot(store(), returnSnapshot(id, now(), state, rpg, inc), 'seen');
  }, [enabled, id, state, rpg, inc, now]);
  useEffect(() => {
    if (!enabled || typeof document === 'undefined') return;
    const onChange = () => {
      if (document.visibilityState === 'visible') { const next = begin(); if (next) setSummary(next); }
      else writeReturnSnapshot(store(), returnSnapshot(id, now(), latest.current.state, latest.current.rpg, latest.current.inc), 'seen');
    };
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, id]);
  useEffect(() => {
    const ended=state.livingV1?.last;
    if (!summary?.seen) return;
    const snap = returnSnapshot(id,now(),state,rpg,inc), settled = settleAway(summary,state.clockMs,snap,
      ended?.end === 'tired' ? {drill:ended.drill,line:trainingLine(ended)} : undefined);
    if (settled === summary) return;
    // The initial session snapshot is read before the offline clock catches up.
    // Don't pay that night's training another headline on the next visit.
    if (settled.lines.some(line=>line.id==='training')) {
      const cache=store(), session=readReturnSnapshot(cache,id,'session');
      if (session && session.at===summary.at) writeReturnSnapshot(cache,{...session,axes:snap.axes,ranks:snap.ranks,drills:snap.drills},'session');
    }
    setSummary(settled);
  }, [summary, id, state, rpg, inc, now]);
  return { summary, close: () => setSummary(undefined) };
}


/** The return summary for the top of Home. Collect is the existing incremental op; the other button only navigates. */
export function HomeReturnSummary({ cups, state, rpg, inc, act, returning, routes, t, ru, disabled, veteranProgress, rival, courtNoir = false, roomEntry = false, workout, waitingCases = 0 }: {
  workout?: ReturnWorkout;
  /** Unopened earned receipts, not the contents of their draws. Alpha only. */ waitingCases?: number;
  /** Room-first only: voluntary summary entry beside Home activities. */ roomEntry?: boolean;
  /** Career World: the pair of the next set. */ rival?: string; /** Court Noir Home has its own Play and Collect, so the short card serves the whole road to the Crown. */ courtNoir?: boolean;
  state: DeltaState; rpg?: RpgState; inc?: IncState; act?: (op: IncOp) => unknown;
  veteranProgress?: ClubRevisitProgress;
  cups?: CupProgress; returning: ReturnType<typeof useReturnSummary>; routes: HorizonRoutes; t: T; ru: boolean; disabled: boolean;
}) {
  const summary = returning.summary, startingWorkout=useRef(false);
  const caseLed = Boolean(useLongTerm());
  const next: HorizonGoal | undefined = useMemo(() => alphaReturnGoal(state,careerGoals(state, rpg, inc, veteranProgress, caseLed, cups),waitingCases), [state, rpg, inc, veteranProgress, caseLed, cups, waitingCases]);
  const road = useRoad();
  // The next ordinary pair is not the next round of a bracket. Between events there is no known rival yet.
  const run = road?.career.roadV1?.active, returnRival = state.roadV1?.field && state.cleared < FRONTIERS.length
    ? road && run ? roadOpponent(road.career, run, run.wins.length).name : undefined : rival;
  const bank = inc ? collectable(inc, state) : 0;
  const compact = !ru && Boolean(inc?.world) && state.matchSeq > 0 && (state.matchSeq <= 30 || courtNoir && state.cleared < 4);
  if (!summary || (!compact && !summary.lines.length && bank < 100 && !(state.roadV1?.field && waitingCases > 0))) return null;
  const recording=contentBlocksLivingTraining({delta:state,inc});
  const last = state.livingV1 ? undefined : inc?.world?.lastDrill, d = state.development, trained = state.livingV1?.last, again = trained && !recording && !state.livingV1!.now && !state.livingV1!.tired ? drillOf(trained.drill) : undefined;
  const repeat = last && act && d && !d.home && !d.coach && !state.training && (state.athlete.axes[last[0]] < 30 || peakDrillsAllowed(state.archive))
    ? { label: `${AXIS_NAME[last[0]][ru ? 1 : 0]} · ${last[1] ? t('5 min', '5 мин') : t('1 min', '1 мин')}`, run: () => { void act(inc?.world?.singleDrillOnly ? { op: 'world-drill', drill: last } : { op: 'world-queue', queue: [last] }); } } : again && act && again.axes.some(a => livingLevel(state, a) < LIVING_CAP) ? { label: again.name, run: () => { void act({ op: 'home-train', drill: again.id }); } } : undefined;
  const resume = workout&&act&&!recording ? {label:workout.label, detail:workout.detail, run:async()=>{
    if(disabled||startingWorkout.current)return;
    startingWorkout.current=true;
    const op={op:'home-train' as const,drill:workout.drill};
    try{
      const saved=await act(op);
      if(trainingStartCommitted(Boolean(state.livingV1?.now),op,saved)){
        returning.close();
        closeSheets();
      }
    }finally{startingWorkout.current=false;}
  }}:undefined;
  // The promise of the last evening kept: without the money of these hours the next home was still out of reach.
  const saving = inc?.world && summary.earned ? savingFor(state, inc, chosen(inc)) : undefined, home = saving?.kind === 'home' && saving.short === 0 && saving.cash + saving.bank - summary.earned! < saving.left ? saving.name : undefined;
  const word = !ru && inc?.world && morningOf(inc.world, returnRival, summary.awayMs, home) ? <MorningWord state={state} world={inc.world} rival={returnRival} awayMs={summary.awayMs} home={home} /> : undefined;
  // On a quiet return, orient the player with the actual career total, not a
  // made-up new milestone. A closed case still reveals its own contents later.
  const progress = { id:'progress', en: state.cleared > 0
    ? `${state.cleared} club title${state.cleared === 1 ? '' : 's'} earned`
    : state.wins > 0 ? `${state.wins} career win${state.wins === 1 ? '' : 's'} so far`
    : `${state.matchSeq} sets played · your first win is ahead`, ru:'' };
  return <ReturnSummaryCard dedicated={roomEntry} compact={compact} word={word} awayMs={summary.awayMs} lines={compact ? [...summary.lines,progress] : summary.lines}
    collectable={bank} onCollect={act ? () => { void act({ op: 'collect' }); } : undefined}
    next={resume?undefined:next} onNext={!resume&&next ? keyboard => { returning.close(); followGoal(next, routes, keyboard); } : undefined}
    {...(inc?.world && routes.match ? { onPlay: (keyboard: boolean) => { returning.close(); routes.match!(keyboard); } } : {})} {...(resume ? { onRepeat:resume } : repeat && !(compact && state.matchSeq <= 30) ? { onRepeat: repeat } : {})}
    onClose={returning.close} t={t} ru={ru} disabled={disabled} />;
}

/** Secondary records open on request; their saved title count and build are visible before opening. */
export function HomeArchiveFold({ id, label, detail, art, children }: { id: string; label: string; detail: string; art: ReactNode; children: ReactNode }) {
  return <details className="cn-archive-fold" data-testid={id}><summary><span className="cn-archive-art">{art}</span>
    <span><strong>{label}</strong><small>{detail}</small></span></summary>{children}</details>;
}
/** Trophy shelf and career horizon: success shown at home, and goals for this season and the long term. */
export function HomeLifeSection({ courtNoir = false, onLook, onPanels, open = () => true, athlete, gym, more, onAwards, season, record, cups, state, rpg, inc, act, routes, t, ru, disabled, veteranProgress, veteranWins, rival, direction, activeArena = false, clubhouse = false }: {
  /** Court Noir distinguishes queue/development from the room drill action. */ courtNoir?: boolean;
  onPanels?: (ids: readonly string[]) => void;
  /** Career World: a section of Home was opened. */ onLook?: (id: string) => void;
  /** Career World TEST: sections this career has met. */ open?: (section: 'goals' | 'invest') => boolean; /** Career World TEST: opens the awards of this career. */ onAwards?: (keyboard: boolean) => void;
  /** Career World TEST: the ranked season and the last Live set, for the album. */ season?: SeasonSources; record?: LiveMatchRecord;
  /** Career World TEST: the athlete's own next step, and the home gym; each lives in the section it belongs to. */ athlete?: ReactNode; gym?: ReactNode; /** Career World TEST: the shelf, the homes and the notes. */ more?: ReactNode;
  /** Career World TEST: attributes of the chosen build. */ direction?: readonly PrimaryAxisId[];
  /** Career World TEST: the pair of the next set, for the training hint. */ rival?: string;
  state: DeltaState; rpg?: RpgState; inc?: IncState; act?: (op: IncOp) => unknown; veteranProgress?: ClubRevisitProgress; veteranWins?: readonly ClubRevisitWin[]; routes: HorizonRoutes; t: T; ru: boolean; disabled: boolean; activeArena?: boolean; clubhouse?: boolean; cups?: CupProgress;
}) {
  const cm = useCollectionMastery();
  const mantel = clubhouse && cm?.variant === 2;
  const caseLed = Boolean(useLongTerm());
  const career = useMemo(() => alphaHomeGoals(state,careerGoals(state, rpg, inc, veteranProgress, caseLed, cups)), [state, rpg, inc, veteranProgress, caseLed, cups]), goals = career.goals;
  // Career World TEST: play, train, one goal, one place for money and one cabinet. Milestones wait in the fold below.
  const titles = inc?.world ? cabinetTitleIds(state, cups?.titles, inc.world.titles) : [];
  const living = Boolean(state.livingV1);
  const sections: readonly (DeckCard & { id: HomeCard })[] = inc?.world ? [
      { id: 'train', label: t(courtNoir ? 'Development' : 'Train', 'Тренировка'), icon: Dumbbell, off: living || activeArena || !drillsOpen(state) && !athlete, mark: Boolean(rpg && availableSp(rpg) > 0),
        panel: <>{!activeArena && <DrillQueueCard own={rpg && { power: permanentRank(rpg, 'power'), agility: permanentRank(rpg, 'agility'), control: permanentRank(rpg, 'control') }} state={state} inc={inc} act={act} disabled={disabled} rival={rival} direction={direction} t={t} ru={ru} />}{athlete}</> },
      { id: 'goals', label: t('Goals', 'Цели'), icon: Target, off: !open('goals'), mark: !state.roadV1?.field && Boolean(careerView(state, inc)?.choice),
        panel: <><HomeGoals canChoosePersonalGoal={Boolean(act)} noir={courtNoir && !ru} career={career} state={state} inc={inc} routes={activeArena ? {} : routes} t={t} ru={ru} disabled={disabled || activeArena} />
          <ReputationCard homeNoir={courtNoir} onAwards={onAwards} state={state} inc={inc} act={act} disabled={disabled} t={t} ru={ru} /></> },
      { id: 'invest', label: t('Invest', 'Вложить'), icon: Coins, off: !gym && !open('invest'), mark: !activeArena && bigBuyReady(state, inc, direction, chosen(inc)),
        panel: <>{!activeArena && open('invest') && <SpendCard noir={courtNoir && !ru} direction={direction} focus={chosen(inc)} act={act} disabled={disabled} state={state} inc={inc} t={t} ru={ru} routes={disabled ? {} : routes} />}{gym}</> },
      { id: 'deals', label: 'Sponsors', icon: Handshake, off: !open('goals') || !dealsOpen(state), mark: !inc.world.deals?.now || Boolean(inc.world.deals.now.end),
        panel: <DealCard noir={courtNoir && !ru} state={state} inc={inc} act={act} disabled={disabled} /> },
      { id: 'titles', label: t('Titles', 'Титулы'), icon: Trophy, off: titles.length === 0,
        panel: <TitleLog notebook={courtNoir&&!ru} owned={titles} inc={inc} album={{ state, season, record, onNext: disabled || activeArena ? undefined : (goal, keyboard) => followGoal(goal, routes, keyboard) }} t={t} ru={ru} /> },
      { id: 'more', label: t('More', 'Ещё'), icon: Layers, off: !more, panel: living ? <>{athlete}{more}</> : more },
  ] : [];
  const { shown, fresh, look } = useHomeCards(state, inc, sections.filter(c => !c.off).map(c => c.id));
  // All shortcut availability comes from the same actual deck that owns the panels.
  // This covers the veteran guide, earlier titles, the trial and temporarily closed tours.
  const panelKey = sections.filter(c => living ? !c.off : shown.includes(c.id)).map(c=>c.id).join(',');
  useLayoutEffect(() => {
    if (courtNoir && !ru) onPanels?.(panelKey ? panelKey.split(',') : []);
  }, [courtNoir, ru, onPanels, panelKey]);
  useLayoutEffect(() => () => onPanels?.([]), [onPanels]);
  if (inc?.world) return <>
    <HomeMoment inc={inc} t={t} ru={ru} />
    <Deck sheet bare={living || (courtNoir && !ru)} id="cw-home-deck" label={t('Home', 'Дом')} onLook={id => { look(id); onLook?.(id); }}
      cards={sections.map(c => ({ ...c, off: living ? c.off : !shown.includes(c.id), fresh: fresh.includes(c.id) }))} />
    {activeArena && <p className="x2-small" data-testid="arena-home-goals-readonly">{t('Goals reopen after the Arena tour.','Цели снова откроются после тура Арены.')}</p>}
  </>;
  return <>
    <ReputationCard state={state} inc={inc} act={act} disabled={disabled} t={t} ru={ru} />
    {mantel && <HomeMantel state={state} rpg={rpg} inc={inc ? {tier:inc.tier,tiers:configOf(inc).maxTiers} : undefined} t={t} ru={ru} readOnly={disabled || activeArena} />}
    <TrophyShelf mantel={mantel} state={state} rpg={rpg} inc={inc} veteranWins={veteranWins} t={t} ru={ru} />
    {activeArena && <p className="x2-small" data-testid="arena-home-goals-readonly">{t('Your progress and goals stay visible during the Arena tour. Continue or finish the tour before returning to other goals.','Прогресс и цели видны во время тура Арены. Продолжите или завершите тур перед другими целями.')}</p>}
    <CareerHorizonCard goals={goals} routes={activeArena ? {} : routes} t={t} ru={ru} disabled={disabled || activeArena} />
  </>;
}
