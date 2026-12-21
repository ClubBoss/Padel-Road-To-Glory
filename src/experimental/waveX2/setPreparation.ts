import type { PrimaryAxisId } from '../../core/types';
import { advanceDevelopment, cancelHomeProgram, effortProgress, startCoach, startHomeProgram, type EffortCurve } from '../v10c/development';
import type { DeltaState } from '../w19/deltaEngine';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { permanentRank, type RpgState } from '../../lib/legacies/progression';

/**
 * Play now, or prepare differently first. Both preparations are the career's existing development actions
 * (a Coach session that uses one of the recharging appointments, or the free short Home drill). Each is
 * previewed by running the same development rule on a copy of the saved state, so "changes this set" is
 * only claimed when finishing it actually raises a base attribute before the ordinary Live set is prepared.
 * Nothing here starts, spends or equips anything.
 */
const AXES: readonly PrimaryAxisId[] = ['control', 'agility', 'power'];
export type PreparationKind = 'coach' | 'home';
export type PreparationPreview = Readonly<{
  kind: PreparationKind;
  axis: PrimaryAxisId;
  durationMs: number;
  from: number;
  to: number;
  effortAfter: number;
  goal: number;
  /** Coach appointments available before starting (the Home drill uses none). */
  appointments?: number;
}>;
export const changesThisSet = (p: PreparationPreview) => p.to > p.from;

export function previewPreparation(state: DeltaState, kind: PreparationKind, axis: PrimaryAxisId, curve?: EffortCurve): PreparationPreview | undefined {
  const started = kind === 'coach' ? startCoach(state, axis) : startHomeProgram(state, axis, false);
  const program = started.development?.[kind];
  if (started === state || !program) return;
  const done = advanceDevelopment(started, program.remainingMs, false, curve);
  if (done.development?.[kind]) return;
  const after = effortProgress(done, axis, curve);
  return { kind, axis, durationMs: program.durationMs, from: state.athlete.axes[axis], to: done.athlete.axes[axis],
    effortAfter: after.effort, goal: after.goal, ...(kind === 'coach' ? { appointments: state.development!.appointments } : {}) };
}

/** One axis, both ways to prepare it: the first axis where either preparation changes this set, otherwise the
 * axis closest to its next point (so the honest "only later" case is the one nearest to paying off). */
export function preparationChoices(state: DeltaState, curve?: EffortCurve): { coach?: PreparationPreview; home?: PreparationPreview } | undefined {
  if (state.draft || state.training || state.development?.home || state.development?.coach || state.tour?.active) return;
  const options = AXES.map(axis => ({ axis, coach: previewPreparation(state, 'coach', axis, curve), home: previewPreparation(state, 'home', axis, curve) }))
    .filter(o => o.coach || o.home);
  if (!options.length) return;
  const progress = (axis: PrimaryAxisId) => { const p = effortProgress(state, axis, curve); return p.goal ? p.effort / p.goal : 0; };
  const pick = options.find(o => o.home && changesThisSet(o.home)) ?? options.find(o => o.coach && changesThisSet(o.coach)) ??
    [...options].sort((a, b) => progress(b.axis) - progress(a.axis))[0]!;
  return { ...(pick.coach ? { coach: pick.coach } : {}), ...(pick.home ? { home: pick.home } : {}) };
}

/** A tab-local note of the preparation the player started from the Matchday, carried across a return. */
export type PreparationMark = Readonly<{ career: number; seq: number; rival: string; kind: PreparationKind; axis: PrimaryAxisId; from: number; to: number;
  /** Optional navigation evidence: the exact effort before choosing the option and its projected endpoint. */
  position?: { before: number; after: number };
}>;
export const PREPARATION_MARK_SUFFIX = ':set-preparation-v1';

export function readPreparationMark(namespace: string, storage: Pick<Storage, 'getItem'> | undefined = globalThis.sessionStorage): PreparationMark | undefined {
  try {
    const x = JSON.parse(storage?.getItem(namespace + PREPARATION_MARK_SUFFIX) ?? 'null') as PreparationMark | null;
    if (!x || typeof x !== 'object' || !Number.isSafeInteger(x.career) || !Number.isSafeInteger(x.seq) || typeof x.rival !== 'string' ||
        (x.kind !== 'coach' && x.kind !== 'home') || !AXES.includes(x.axis) || !Number.isFinite(x.from) || !Number.isFinite(x.to) ||
        (x.position !== undefined && (!x.position || ![x.position.before, x.position.after].every(n => Number.isSafeInteger(n) && n >= 0)))) return;
    return x;
  } catch { return; }
}
export function writePreparationMark(namespace: string, mark: PreparationMark | undefined,
  storage: Pick<Storage, 'setItem' | 'removeItem'> | undefined = globalThis.sessionStorage) {
  try {
    if (mark) storage?.setItem(namespace + PREPARATION_MARK_SUFFIX, JSON.stringify(mark));
    else storage?.removeItem(namespace + PREPARATION_MARK_SUFFIX);
  } catch { /* storage unavailable: the choice stays visible only in this view */ }
}

function atPreparationStart(state: DeltaState, mark: PreparationMark, curve?: EffortCurve) {
  return state.athlete.axes[mark.axis] === mark.from && (!mark.position ||
    effortProgress(state, mark.axis, curve).effort === mark.position.before);
}

/** Both Stop controls use the same committed action. Forget its navigation-only note only
 * when the authority actually removed the matching saved drill, never on a rejected
 * write or a timer that had genuinely finished before Stop was applied. */
export async function cancelPreparedHomeDrill(namespace: string | undefined,
  develop: (change: (state: DeltaState) => DeltaState) => Promise<DeltaState | undefined>,
  storage?: Pick<Storage, 'getItem' | 'removeItem'>, curve?: EffortCurve): Promise<boolean> {
  // Presentation storage failure must never block a real Stop.
  let prefs = storage;
  if (namespace && !prefs) {
    try { prefs = globalThis.sessionStorage; } catch { /* no saved preparation hint */ }
  }
  let cancelled: PreparationMark | undefined;
  const after = await develop(before => {
    const next = cancelHomeProgram(before);
    if (next !== before && namespace && prefs) {
      const mark = readPreparationMark(namespace, prefs);
      if (mark?.kind === 'home' && mark.career === before.athlete.createdAtMs &&
          mark.seq === before.matchSeq && mark.axis === before.development?.home?.axis &&
          atPreparationStart(before, mark, curve)) cancelled = mark;
    }
    return next;
  });
  if (!after || !namespace || !prefs || !cancelled || after.development?.home ||
      after.athlete.createdAtMs !== cancelled.career || after.matchSeq !== cancelled.seq ||
      JSON.stringify(readPreparationMark(namespace, prefs)) !== JSON.stringify(cancelled)) return false;
  try {
    prefs.removeItem(namespace + PREPARATION_MARK_SUFFIX);
    return true;
  } catch { return false; }
}

export type PreparationOutcome = Readonly<
  | { phase: 'running'; mark: PreparationMark }
  | { phase: 'ready'; mark: PreparationMark; base: number }
  | { phase: 'played'; mark: PreparationMark; base: number; won: boolean; score: string; rival: string }>;

/**
 * Current progress against the saved preparation positions, not proof of which activity caused the credit.
 * Before the set: in progress, or report the current base the set will freeze. After exactly one more ordinary Live set: the permanent
 * value that set's verified record froze (minus the permanent development rank, to compare with the base
 * attribute the training raised), with its recorded score. Anything else is no longer this journey.
 */
export function preparationOutcome(state: DeltaState, mark: PreparationMark | undefined,
  record?: Pick<LiveMatchRecord, 'setup' | 'slot' | 'outcome'>, rpg?: RpgState, selectedRival?: string, curve?: EffortCurve): PreparationOutcome | undefined {
  if (!mark?.position || mark.career !== state.athlete.createdAtMs) return;
  if (state.matchSeq === mark.seq && !state.draft) {
    if (selectedRival !== undefined && selectedRival !== mark.rival) return;
    const base = state.athlete.axes[mark.axis];
    if (atPreparationStart(state, mark, curve)) {
      return state.development?.[mark.kind]?.axis === mark.axis ? { phase: 'running', mark } : undefined;
    }
    return base === mark.to && effortProgress(state, mark.axis, curve).effort === mark.position.after
      ? { phase: 'ready', mark, base } : undefined;
  }
  const hero = record?.setup.athletes.find(a => a.id === 'hero');
  const slot = state.athlete.createdAtMs + ':delta:' + state.matchSeq;
  if (state.matchSeq !== mark.seq + 1 || state.draft || !record || record.setup.seq !== state.matchSeq ||
      record.slot !== slot || record.setup.seed !== slot || record.setup.rivalName !== mark.rival ||
      record.setup.champion || record.setup.bo3Leg || !hero?.permanent) return;
  const base = Math.round((hero.permanent[mark.axis] - (rpg ? permanentRank(rpg, mark.axis) : 0)) * 100) / 100;
  if (base !== mark.to) return; // No attribution from a different or unfinished preparation.
  const f = record.outcome.finalScore;
  return { phase: 'played', mark, base, won: record.outcome.winner === 'near',
    score: `${f.gamesPlayer}–${f.gamesOpponent}`, rival: record.setup.rivalName };
}
