import type { RecorderCheckpoint, LiveMatchRecord } from './record';
import { DEFAULT_SCALE, PHYSICAL_EXECUTION, attemptsWithinBudget, LiveMatchRecorder, setupDigestOf } from './record';
import { PracticePoint } from '../livePractice/simulation';
import { PHYSICAL_COORDINATION_SCALE, type ScaleId, type SportingSetup } from '../livePractice/sportingSetup';
import { liveSeed } from './digest';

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
    if (cp.v === 1) {
      const rec = restoreCheckpoint(cp, setup, scale);
      if (rec) return rec;
    }
  } catch { /* discard unreadable progress */ }
  clearCheckpoint(kv);
  return null;
}

export function restoreCheckpoint(cp: RecorderCheckpoint, setup: SportingSetup, scale: ScaleId = DEFAULT_SCALE): LiveMatchRecorder | null {
  try {
    if (cp.slot !== setup.seed || cp.setupDigest !== setupDigestOf(setup, scale) || !Array.isArray(cp.attempts) || !attemptsWithinBudget(cp.attempts, scale === PHYSICAL_COORDINATION_SCALE)) return null;
    const rec = new LiveMatchRecorder(setup, scale);
    for (let i = 0; i < cp.attempts.length; i += 1) {
      const a = cp.attempts[i]!;
      if (rec.finished) return null;
      const n = rec.next();
      if (n.spec.server !== a.spec.server || n.spec.attempt !== a.spec.attempt || n.spec.deuce !== a.spec.deuce) return null;
      const physical = scale === PHYSICAL_COORDINATION_SCALE;
      const point = new PracticePoint('serve', liveSeed(setup.seed, i), n.styles, n.builds, 'near', n.spec, physical ? PHYSICAL_EXECUTION : undefined);
      let idx = 0; let move = null as TickMove; let aim = null as TickAim; let held = false;
      for (let t = 1; t <= a.ticks && !point.result; t += 1) {
        let swing: Parameters<typeof point.step>[1] | undefined;
        if (a.inputs[idx]?.tick === t) { const inp = a.inputs[idx++]!; move = inp.move; aim = inp.aim ?? null; if (inp.racket) { held = inp.racket.held; swing = inp.racket.swing; } }
        point.step(move, aim, physical ? { held, ...(swing === undefined ? {} : { swing }) } : undefined);
      }
      if (!point.result || point.tick !== a.ticks || idx !== a.inputs.length) return null;
      rec.complete(point);
    }
    return rec.finished ? null : rec;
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
