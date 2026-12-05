import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { computeChecksum, validateAthleteState } from '../../adapters/storage/saveStorage';
import { DELTA_AXES, deltaChapterCount, gearCost, gearLimit, incomeCapacity, type DeltaState } from './deltaEngine';
export const DELTA_SAVE_KEY = 'padel_road_to_glory_experiment_delta_v1';
export function serializeDelta(state: DeltaState): string {
  const payload = JSON.stringify(state);
  return JSON.stringify({ payload, checksum: computeChecksum(payload) });
}
export function deserializeDelta(raw: string): DeltaState | null {
  try {
    const envelope = JSON.parse(raw) as { payload?: string; checksum?: string };
    if (typeof envelope.payload !== 'string' || computeChecksum(envelope.payload) !== envelope.checksum) return null;
    const s = JSON.parse(envelope.payload) as DeltaState;
    // Delta pair history belongs to its own match ledger, not the canonical league.
    const { pairHistory, ...story } = s.athlete.story;
    if (!validateAthleteState({ ...s.athlete, story }) || s.version !== 1) return null;
    const ints = [s.clockMs, s.txSeq, s.matchSeq, s.wins, s.localWins, s.cleared, s.titles, s.bankCents,
      s.incomeRemainder, s.xp, s.gearLevel, s.housing, s.seenChapters];
    if (!ints.every(n => Number.isSafeInteger(n) && n >= 0) || s.wins > s.matchSeq ||
      s.cleared > 4 || s.titles > s.wins || s.cleared > s.titles || s.localWins > s.wins ||
      s.bankCents > incomeCapacity(s) || s.incomeRemainder >= 3600000 || s.gearLevel > gearLimit(s) ||
      s.xp > 1000000 || s.housing > 3 || s.seenChapters > deltaChapterCount(s) ||
      !Array.isArray(s.learned) || !s.learned.every(a => DELTA_AXES.includes(a)) ||
      (s.equipped !== null && !s.learned.includes(s.equipped)) ||
      (s.pending !== null && (s.pending.level !== s.gearLevel + 1 || s.pending.level > gearLimit(s) ||
        s.pending.costCents !== gearCost(s.gearLevel) || !Number.isSafeInteger(s.pending.remainingMs) ||
        s.pending.remainingMs <= 0 || s.pending.remainingMs > 30000)) ||
      (s.study !== null && (!Number.isSafeInteger(s.study.remainingMs) || s.study.remainingMs <= 0 ||
        s.study.remainingMs > 150000 || !Number.isSafeInteger(s.study.xp) || s.study.xp < 12 ||
        s.study.xp > 40 || typeof s.study.paused !== 'boolean'))) return null;
    let played = 0, wins = 0;
    for (const [id, p] of Object.entries(pairHistory ?? {})) {
      if (!PARTNERS_CATALOG[id] || ![p.played, p.wins, p.sessions].every(n => Number.isSafeInteger(n) && n >= 0) || p.wins > p.played) return null;
      played += p.played; wins += p.wins;
    }
    if (played !== s.matchSeq || wins !== s.wins || !PARTNERS_CATALOG[s.athlete.selectedPartnerId]) return null;
    return s;
  } catch { return null; }
}
