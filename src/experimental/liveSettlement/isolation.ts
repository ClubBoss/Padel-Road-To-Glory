import { hasEconomyPilotMark, matchesEconomyPilotMark } from '../economyPilot/profileMarker';
import { hasHeroMasteryMark, isCombinedRpgMark, isHeroMasteryValue, isIntegratedRpgMark, matchesHeroMasteryMark } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark, matchesOpponentPolicyMark, readOpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import { validChangeover } from './liveChangeover';
import { setupForHistoricalDigest } from './setupCompatibility';
import { canonicalJson } from './digest';
import type { RecorderCheckpoint, LiveMatchRecord } from './record';
import { DEFAULT_SCALE, LIMITS_V4, attemptsWithinBudget, LiveMatchRecorder, setupDigestOf } from './record';
import {phaseContactEvidence} from '../livePractice/sportingAgency';
import type { PracticePoint } from '../livePractice/simulation';
import { isPhysicalScale, validHeroMasterySetup, validStaminaCareerSetup, validLiveRacketVariantSetup, validOpponentPolicySetup, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';

/**
 * Interrupted-match isolation and quarantine. Everything here lives under its own keys and never reads or writes a
 * career save key. An in-progress live match is NEVER placed in the career `draft` slot: one unreadable draft there
 * makes the whole career save fail to load.
 */
export const KEYS = {
  inProgress: 'padel_road_to_glory_live_settlement_v1_inprogress',
  quarantine: 'padel_road_to_glory_live_settlement_v1_quarantine',
} as const;
export type KV = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const QUARANTINE_MAX = 5;
export const QUARANTINE_MAX_CHARS = 200_000;

/** Never throws: a full or blocked storage must not break the career. Returns false when the write did not happen. */
function safeSet(kv: KV, key: string, value: string): boolean { try { kv.setItem(key, value); return true; } catch { return false; } }
function safeGet(kv: KV, key: string): string | null { try { return kv.getItem(key); } catch { return null; } }

export function saveCheckpoint(kv: KV, cp: RecorderCheckpoint): boolean {
  if ((hasOpponentPolicyMark(cp) && (!readOpponentPolicyV1(cp.opponentPolicyV1) || (hasHeroMasteryMark(cp) && !isIntegratedRpgMark(cp.heroMasteryV1)) ||
      (!isCombinedRpgMark(cp.heroMasteryV1) && Object.hasOwn(cp,'changeover')) || !Array.isArray(cp.attempts))) ||
      (hasHeroMasteryMark(cp) && (!isHeroMasteryValue(cp.heroMasteryV1) || (cp.heroMasteryV1 === 2 && Object.hasOwn(cp,'changeover'))))) return false;
  if (hasEconomyPilotMark(cp) && cp.economyPilotV1!==1) return false;
  const prior = safeGet(kv, KEYS.inProgress);
  try {
    const stored = prior && JSON.parse(prior) as RecorderCheckpoint;
    if (stored && (hasOpponentPolicyMark(stored) || hasOpponentPolicyMark(cp)) &&
        (!matchesOpponentPolicyMark(stored,cp) || stored.slot !== cp.slot || stored.setupDigest !== cp.setupDigest ||
          !Array.isArray(stored.attempts) || canonicalJson(stored.attempts) !== canonicalJson(cp.attempts.slice(0,stored.attempts.length)))) return false;
    if (stored && !matchesEconomyPilotMark(stored,cp)) return false;
    if (stored && hasHeroMasteryMark(stored) && !matchesHeroMasteryMark(stored,cp)) return false;
  }
  catch { /* Preserve existing replacement of unreadable legacy progress. */ }
  const text = JSON.stringify({ v: 1, ...cp });
  return text.length <= 400_000 && safeSet(kv, KEYS.inProgress, text);
}
export const clearCheckpoint = (kv: KV) => { try { kv.removeItem(KEYS.inProgress); } catch { /* ignore */ } };

/**
 * Resume by replaying the completed serve attempts. The interrupted point itself is discarded and replayed fresh
 * (no penalty). Any mismatch (other setup, bad data, version change) discards the checkpoint instead of guessing.
 */
export function resumeRecorder(kv: KV, setup: SportingSetup, scale: ScaleId = DEFAULT_SCALE): LiveMatchRecorder | null {
  const raw = safeGet(kv, KEYS.inProgress);
  if (!raw) return null;
  try {
    const cp = JSON.parse(raw) as RecorderCheckpoint & { v: number };
    if (!matchesEconomyPilotMark(setup,cp) || !matchesOpponentPolicyMark(setup,cp)) return null;
    if (cp.v === 1) {
      const rec = restoreCheckpoint(cp, setup, scale);
      if (rec) return rec;
    }
    if (hasHeroMasteryMark(setup) || hasHeroMasteryMark(cp) || hasOpponentPolicyMark(setup) || hasOpponentPolicyMark(cp)) return null;
  } catch { /* discard unreadable progress */ }
  clearCheckpoint(kv);
  return null;
}

type RestoreObservation = {
  /** Transient readout only. No extra replay and no changes to the saved checkpoint. */
  observeFirstGamePoint: (point: PracticePoint) => void;
  /** Exact first completed, contact-bearing rally after the persisted plan change. */
  observeFirstChangedContact?: (point:PracticePoint)=>void;
  /** Every tick of every replayed rally, and each finished rally with the recorder as it stood before it. */
  observeTick?: (point: PracticePoint) => void;
  observeRally?: (rec: LiveMatchRecorder, point: PracticePoint) => void;
};
export function restoreCheckpoint(cp: RecorderCheckpoint, setup: SportingSetup, scale: ScaleId = DEFAULT_SCALE,
  observation?: RestoreObservation, club4Test=false): LiveMatchRecorder | null {
  if (!matchesEconomyPilotMark(setup,cp) || !matchesOpponentPolicyMark(setup,cp) || !validOpponentPolicySetup(setup,scale) || !validLiveRacketVariantSetup(setup,scale) || !validHeroMasterySetup(setup,scale) || !validStaminaCareerSetup(setup,scale)) return null;
  const exact=setupForHistoricalDigest(setup,scale,cp.setupDigest);
  return exact ? extendCheckpoint(cp, new LiveMatchRecorder(exact, scale, undefined, club4Test || cp.changeover?.version===2), observation) : null;
}

/** Consumes a private replay cursor. Discard it even on failure: an invalid suffix
 * can follow verified attempts. Never point this at the actual playing recorder. */
export function extendCheckpoint(cp: RecorderCheckpoint, rec: LiveMatchRecorder,
  observation?: RestoreObservation): LiveMatchRecorder | null {
  try {
    const { setup, scale } = rec;
    if (!matchesEconomyPilotMark(setup,cp) || !matchesOpponentPolicyMark(setup,cp) || (!isCombinedRpgMark(setup.heroMasteryV1) && hasOpponentPolicyMark(setup) && Object.hasOwn(cp,'changeover')) || !matchesHeroMasteryMark(setup,cp) || cp.slot !== setup.seed || cp.setupDigest !== setupDigestOf(setup, scale) || !Array.isArray(cp.attempts) || !attemptsWithinBudget(cp.attempts, isPhysicalScale(scale), LIMITS_V4)) return null;
    const chosen = rec.checkpoint().changeover;
    if (Object.hasOwn(cp,'changeover') && !validChangeover(cp.changeover,setup,scale,cp.attempts.length)) return null;
    if (chosen && (!cp.changeover || canonicalJson(cp.changeover) !== canonicalJson(chosen))) return null;
    const offset = rec.attempts.length;
    if (!chosen && cp.changeover && cp.changeover.afterAttempt < offset) return null;
    const applyAt = (i: number) => Boolean(chosen || cp.changeover?.afterAttempt !== i || rec.chooseChangeover(cp.changeover.plan));
    if (offset && canonicalJson(rec.attempts) !== canonicalJson(cp.attempts.slice(0, offset))) return null;
    const observed: PracticePoint[] | undefined = observation ? [] : undefined;
    let firstChangedContact:PracticePoint|undefined;
    for (let i = offset; i < cp.attempts.length; i += 1) {
      const a = cp.attempts[i]!;
      if (rec.finished || !applyAt(i)) return null;
      const n = rec.next();
      if (n.spec.server !== a.spec.server || n.spec.attempt !== a.spec.attempt || n.spec.deuce !== a.spec.deuce) return null;
      const point = rec.newPoint();
      let idx = 0; let move = null as TickMove; let aim = null as TickAim; let held = false; let kept = false;
      for (let t = 1; t <= a.ticks && !point.result; t += 1) {
        let swing: Parameters<typeof point.step>[1] | undefined;
        if (a.inputs[idx]?.tick === t) { const inp = a.inputs[idx++]!; move = inp.move; aim = inp.aim ?? null; if (inp.racket) { held = inp.racket.held; kept = Boolean(inp.racket.kept); swing = inp.racket.swing; } }
        point.step(move, aim, point.racketVersion ? { held, ...(kept ? { kept: true as const } : {}), ...(swing === undefined ? {} : { swing }) } : undefined);
        observation?.observeTick?.(point);
      }
      if (!point.result || point.tick !== a.ticks || idx !== a.inputs.length) return null;
      if (observed && rec.set.games.near + rec.set.games.far === 0 && point.result.reason !== 'service_fault')
        observed.push(point);
      observation?.observeRally?.(rec, point);
      if(observation?.observeFirstChangedContact&&!firstChangedContact&&rec.changeover&&point.result.reason!=='service_fault'&&phaseContactEvidence([point]).contacts>0)firstChangedContact=point;
      rec.complete(point);
    }
    if (rec.finished || !applyAt(cp.attempts.length) || canonicalJson(rec.changeover??null)!==canonicalJson(cp.changeover??null)) return null;
    if (observation && observed) for (const point of observed) observation.observeFirstGamePoint(point);
    if(firstChangedContact)observation?.observeFirstChangedContact?.(firstChangedContact);
    return rec;
  } catch { return null; }
}
type TickMove = Parameters<PracticePoint['step']>[0];
type TickAim = Parameters<PracticePoint['step']>[1];

export interface QuarantineEntry { at: number; reason: string; slot?: string; matchId?: string; superseded?: boolean; record: LiveMatchRecord | string }

/** Invalid, superseded or unsupported live records are kept for inspection or later migration; the career save is never touched. */
export function quarantine(kv: KV, entry: QuarantineEntry): boolean {
  let list: QuarantineEntry[] = [];
  try { list = JSON.parse(safeGet(kv, KEYS.quarantine) ?? '[]') as QuarantineEntry[]; if (!Array.isArray(list)) list = []; } catch { list = []; }
  list.push(entry);
  while (list.length > QUARANTINE_MAX) list.shift();
  let text = JSON.stringify(list);
  while (text.length > QUARANTINE_MAX_CHARS && list.length > 1) { list.shift(); text = JSON.stringify(list); }
  return safeSet(kv, KEYS.quarantine, text);
}
export function readQuarantine(kv: KV): QuarantineEntry[] {
  try { const v = JSON.parse(safeGet(kv, KEYS.quarantine) ?? '[]'); return Array.isArray(v) ? v : []; } catch { return []; }
}
