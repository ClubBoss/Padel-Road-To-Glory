import type { PrimaryAxisId } from '../../core/types';
import { AXES, DEVELOPMENT_CAP, HOME_MS, startCoach, startHomeProgram } from '../v10c/development';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { DELTA_PLANS, postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import { INTEGRATED_RPG_V4, INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { developmentMatchMode } from './developmentMatchReturn';
import { matchIntent, rematchSelection, type MatchChoice, type NextMatch } from './waveX2Model';

export type PreparationTarget = Readonly<{
  career: number; seq: number; frontier: number; rival: string; champion: boolean; plan?: MatchPlan;
  development?: 'live' | 'quick'; side?: 'left' | 'right';
}>;

const key = (namespace: string) => namespace + ':rematch-preparation-v1';

/** A tab-local navigation hint, never a draft or sporting input. */
export function readPreparationTarget(namespace: string, storage?: Pick<Storage, 'getItem'>): PreparationTarget | undefined {
  try {
    const x: unknown = JSON.parse((storage ?? window.sessionStorage).getItem(key(namespace)) ?? 'null');
    if (!x || typeof x !== 'object' || !('career' in x) || !('seq' in x) || !('frontier' in x) ||
        !('rival' in x) || !('champion' in x) || typeof x.career !== 'number' || typeof x.seq !== 'number' ||
        typeof x.frontier !== 'number' || typeof x.rival !== 'string' || typeof x.champion !== 'boolean') return;
    const plan = 'plan' in x ? DELTA_PLANS.find(plan => plan === x.plan) : undefined;
    const development = 'development' in x ? x.development : undefined;
    if (development !== undefined && development !== 'live' && development !== 'quick') return;
    const side = development === 'live' && 'side' in x && (x.side === 'left' || x.side === 'right') ? x.side : undefined;
    return { career: x.career, seq: x.seq, frontier: x.frontier, rival: x.rival, champion: x.champion, ...(plan ? { plan } : {}),
      ...(development ? { development } : {}), ...(side ? { side } : {}) };
  } catch { return; }
}

export function writePreparationTarget(namespace: string, target?: PreparationTarget, storage?: Pick<Storage, 'setItem' | 'removeItem'>) {
  try {
    const store = storage ?? window.sessionStorage;
    if (target) store.setItem(key(namespace), JSON.stringify(target));
    else store.removeItem(key(namespace));
  } catch { /* Keep navigation usable when tab storage is unavailable. */ }
}

export function preparationChoice(state: DeltaState, target?: PreparationTarget, includeDevelopment = false,
  postCrownLive = false): MatchChoice | undefined {
  if (!target || state.draft || target.career !== state.athlete.createdAtMs ||
      target.seq !== state.matchSeq || target.frontier !== state.cleared) return;
  if (!rematchSelection(state, target, true)) return;
  const choice: MatchChoice = target.champion ? { kind: 'title' } : { kind: 'ordinary', name: target.rival };
  const intent = matchIntent(state, choice, postCrownLive);
  if (target.development) {
    const exactMode = developmentMatchMode(state, intent, { clubhouseV2: true, recovery: false }) === target.development;
    const lateLiveChoice = target.development === 'live' && intent?.postCrownOrdinaryLive === true;
    return includeDevelopment && intent?.rivalName === target.rival && (exactMode || lateLiveChoice) ? choice : undefined;
  }
  return intent?.live && intent.rivalName === target.rival ? choice : undefined;
}

/** Snapshot the editable route only, after checking that it is still a legal match. */
export function developmentPreparationTarget(state: DeltaState, rival: { rivalName: string; champion: boolean },
  development: 'live' | 'quick', plan: MatchPlan, side?: 'left' | 'right',
  postCrownLive = false): PreparationTarget | undefined {
  const target = {
    career: state.athlete.createdAtMs, seq: state.matchSeq, frontier: state.cleared,
    rival: rival.rivalName, champion: rival.champion, development, plan,
    ...(development === 'live' && side ? { side } : {}),
  };
  if (preparationChoice(state, target, true, postCrownLive)) return target;
}

/** Capture only a currently editable ordinary pre-Crown Live opponent.
 * An explicit Use Build action can carry that preparation before a draft exists. */
export function ordinaryBuildPreparation(state:DeltaState, intent:NextMatch|null|undefined,
  plan:MatchPlan, side?:'left'|'right'):PreparationTarget|undefined {
  if (!intent?.live || !intent.ordinaryName || intent.ordinaryName!==intent.rivalName ||
      intent.champion || intent.arenaEvent || intent.elite || state.cleared>=FRONTIERS.length ||
      state.draft || state.tour?.active || state.trialPartner) return;
  return developmentPreparationTarget(state,intent,'live',plan,side);
}

/** Review the exact ordinary Live launch. For the post-Crown dual-mode card,
 * require an explicit Live route rather than treating its Quick sibling as Live. */
export function editableOrdinaryLivePreparation(state: DeltaState, intent: NextMatch | null | undefined,
  plan: MatchPlan, side?: 'left' | 'right', explicitPostCrownLive = false): PreparationTarget | undefined {
  if (intent?.postCrownOrdinaryLive !== true) return ordinaryBuildPreparation(state,intent,plan,side);
  if (!explicitPostCrownLive || !intent.ordinaryName || intent.ordinaryName!==intent.rivalName ||
      intent.champion || intent.arenaEvent || intent.elite || state.draft ||
      !postCrownOrdinaryLivePair(state,intent.rivalName)) return;
  return developmentPreparationTarget(state,intent,'live',plan,side,true);
}

/** A separate local preference, never the automatic tab-local detour. */
export function standaloneLivePreparation(state: DeltaState, candidate?: PreparationTarget, explicitChoice?: MatchChoice,
  postCrownLive = false): PreparationTarget | undefined {
  if (!state.development || state.archive?.mode !== 'sport-stable' || !candidate || candidate.development !== 'live' || candidate.champion || !candidate.plan ||
      (explicitChoice && (explicitChoice.kind !== 'ordinary' || explicitChoice.name !== candidate.rival)) ||
      state.trialPartner || state.tour?.active || state.training || state.development?.home || state.development?.coach ||
      (state.cleared >= FRONTIERS.length && (!postCrownLive || !candidate.side || !postCrownOrdinaryLivePair(state, candidate.rival))) ||
      !preparationChoice(state, candidate, true, postCrownLive)) return;
  return candidate;
}

/** Optional training followed by exactly the ordinary Quick set already offered.
 * The preparation is only a navigation hint; this does not start or qualify anything. */
export function crownTrainingPreparation(state: DeltaState, intent: NextMatch | null | undefined,
  plan: MatchPlan): PreparationTarget | undefined {
  if (!intent || state.cleared !== FRONTIERS.length || !state.development || state.training || state.development.home || state.development.coach ||
      state.sportResearch === 'durable-arena' || !AXES.some(axis => state.athlete.axes[axis] < DEVELOPMENT_CAP) ||
      developmentMatchMode(state, intent, { clubhouseV2: true, recovery: false }) !== 'quick') return;
  return developmentPreparationTarget(state, intent, 'quick', plan);
}

type TrainingMode = 'short' | 'focus' | 'coach';

/** Compare the validated plan fields; storage decoding need not keep field order. */
export function sameOrdinaryLivePreparation(request: PreparationTarget, current?: PreparationTarget): boolean {
  return Boolean(current && !request.champion && request.development === 'live' &&
    request.career === current.career && request.seq === current.seq && request.frontier === current.frontier &&
    request.rival === current.rival && request.champion === current.champion && request.development === current.development &&
    request.plan === current.plan && request.side === current.side);
}

/** Retain only an explicit editable set and its exact authoritative new program.
 * A failed/racing write, another set, or a different kind/duration never changes navigation. */
export function committedTrainingCyclePreparation(requested: PreparationTarget | undefined, current: PreparationTarget | undefined,
  before: DeltaState, committed: DeltaState | undefined, axis: PrimaryAxisId, mode: TrainingMode): PreparationTarget | undefined {
  if (!requested || !sameOrdinaryLivePreparation(requested,current) || !committed ||
      !preparationChoice(before,requested,true) || !preparationChoice(committed,requested,true) ||
      !before.development || before.development.home || before.development.coach || before.training ||
      committed.training || !committed.development) return;
  const kind = mode === 'coach' ? 'coach' : 'home';
  const other = kind === 'coach' ? 'home' : 'coach';
  const projected=mode === 'coach' ? startCoach(before,axis) : startHomeProgram(before,axis,mode === 'focus');
  const expected=projected.development?.[kind], actual=committed.development[kind];
  if (!expected || !actual || committed.development[other] || actual.axis !== axis ||
      actual.durationMs !== expected.durationMs || actual.effort !== expected.effort || actual.paused ||
      actual.remainingMs !== expected.durationMs ||
      (kind === 'coach' && committed.development.appointments !== projected.development?.appointments)) return;
  return requested;
}

/** Accept only a committed short drill and the same still-current editable decision. */
export function committedShortDrillPreparation(requested: PreparationTarget | undefined, current: PreparationTarget | undefined,
  committed: DeltaState | undefined, axis: PrimaryAxisId): PreparationTarget | undefined {
  const program = committed?.development?.home;
  if (!requested || !sameOrdinaryLivePreparation(requested,current) || !committed ||
      !program || program.axis !== axis || program.durationMs !== HOME_MS ||
      program.paused || program.remainingMs !== HOME_MS) return;
  if (preparationChoice(committed, requested, true)) return requested;
}

type ResultFact = { source: 'live' | 'canonical'; rival: string; won: boolean; champion?: boolean;
  arenaEvent?: unknown; cashCents: number; scoreLabel: string };
type LiveResultFact = Pick<LiveMatchRecord, 'matchId' | 'setup' | 'outcome' | 'slot' | 'scale'>;

/** Only the exact latest credited ordinary Live outcome, not a title, Cup,
 * other career, imported Quick result or earlier set. The host owns decoding. */
export function exactPostCrownLiveResult(state: DeltaState, result: ResultFact, record?: LiveResultFact, latestCredit?: string): boolean {
  if (result.source !== 'live' || result.champion || result.arenaEvent || state.draft || state.last ||
      !postCrownOrdinaryLivePair(state, result.rival) || !latestCredit || record?.matchId !== latestCredit ||
      record.scale !== CONVERGENCE_SCALE) return false;
  const { setup, outcome, slot } = record;
  const score = outcome.finalScore;
  return setup.champion === false && !setup.bo3Leg &&
    (setup.heroMasteryV1 === INTEGRATED_RPG_V4 || setup.heroMasteryV1 === INTEGRATED_RPG_V5) &&
    setup.frontierIndex === FRONTIERS.length - 1 && setup.seq === state.matchSeq && state.matchSeq > 0 &&
    slot === state.athlete.createdAtMs + ':delta:' + state.matchSeq && setup.seed === slot &&
    setup.rivalName === result.rival && outcome.winner === (result.won ? 'near' : 'far') &&
    score.setsWonPlayer === Number(result.won) && score.setsWonOpponent === Number(!result.won) &&
    result.scoreLabel === `${score.gamesPlayer}–${score.gamesOpponent}`;
}

/** Retain the settled rival as a presentation hint, never as a reserved match. */
export function resultPreparationTarget(
  state: DeltaState,
  result: ResultFact,
  { legacy, quickDevelopment, liveDevelopment, postCrownLive = false }: {
    legacy: boolean; quickDevelopment: boolean; postCrownLive?: boolean;
    liveDevelopment?: { record?: LiveResultFact; latestCredit?: string;
      plan: MatchPlan; side?: 'left' | 'right'; reviewFrozenOpening?: { sideEnabled: boolean } };
  },
): PreparationTarget | undefined {
  if (result.won || result.arenaEvent || !rematchSelection(state, { rival: result.rival, champion: result.champion }, true)) return;
  const target = { career: state.athlete.createdAtMs, seq: state.matchSeq, frontier: state.cleared,
    rival: result.rival, champion: Boolean(result.champion) };
  // Carry current editable preparation through Develop/reload, never copy a prior
  // frozen side over a user's current choice or start a set from the receipt.
  const live = liveDevelopment?.record;
  if (postCrownLive && exactPostCrownLiveResult(state, result, live, liveDevelopment?.latestCredit)) {
    const style = live!.setup.styles.near;
    const plan = style === 'defensive' ? 'patient_defense' : style === 'attacking' ? 'net_pressure' : 'balanced';
    const side = live!.setup.courtSideV1;
    const prep = { ...target, development: 'live', plan, ...(side ? { side } : {}) } as const;
    return preparationChoice(state, prep, true, true) ? prep : undefined;
  }
  const score = live?.outcome.finalScore;
  if (liveDevelopment && result.source === 'live' && !result.champion &&
    live?.matchId && live.matchId === liveDevelopment.latestCredit &&
    live.setup.seq === state.matchSeq && live.setup.rivalName === result.rival &&
    live.outcome.winner === 'far' && score?.setsWonPlayer === 0 && score.setsWonOpponent === 1 &&
    result.scoreLabel === `${score.gamesPlayer}–${score.gamesOpponent}`) {
    // An explicit ordinary review that returns to the rematch can recover
    // opening controls no longer in memory after a cold receipt reopen.
    const openingReview = liveDevelopment.reviewFrozenOpening;
    const slot = `${target.career}:delta:${target.seq}`;
    const opening = openingReview && !state.tour?.active && !state.trialPartner &&
      state.sportResearch !== 'durable-arena' && target.frontier < FRONTIERS.length &&
      live.setup.champion === false && !live.setup.bo3Leg && !('arenaEvent' in live.setup) &&
      live.setup.frontierIndex === target.frontier && live.slot === slot && live.setup.seed === slot
      ? live.setup.styles?.near : undefined;
    const plan = opening === 'attacking' ? 'net_pressure' : opening === 'defensive' ? 'patient_defense'
      : opening === 'balanced' ? 'balanced' : liveDevelopment.plan;
    const frozenSide = live.setup.courtSideV1;
    const side = opening ? openingReview?.sideEnabled && (frozenSide === 'left' || frozenSide === 'right')
      ? frozenSide : undefined : liveDevelopment.side;
    const prep = { ...target, development: 'live' as const, plan, ...(side ? { side } : {}) };
    if (preparationChoice(state, prep, true)) return prep;
  }
  if (legacy && preparationChoice(state, target)) return target;
  const last = state.last;
  if (!quickDevelopment || result.source !== 'canonical' || result.champion || !last ||
    state.sportResearch === 'durable-arena' || last.champion || last.arenaEvent ||
    last.match.opponentName !== result.rival || last.match.winner !== 'opponent_pair' ||
    last.match.seed !== state.athlete.createdAtMs + ':delta:' + state.matchSeq ||
    last.cashCents !== result.cashCents ||
    result.scoreLabel !== `${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`) return;
  const quick = { ...target, development: 'quick' } as const;
  return preparationChoice(state, quick, true) ? quick : undefined;
}
