import { createContext, useContext, useMemo } from 'react';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { readEconomyPilotCredits } from '../economyPilot/rewards';
import { teamRating } from './playerRating';
import { recordWorld, simulateWorld, WEEK_SETS, type WorldJournal, type WorldState, type WorldEvidence } from './worldAscent';

export type LongTermView = Readonly<{ active: true; world?: WorldState; worldUnavailable?: true; rating: number; crowned: boolean; weekSets: number; effort?: Readonly<Record<string, number>> }>;
const Ctx = createContext<LongTermView | undefined>(undefined);
export const LongTermProvider = Ctx.Provider;
export const useLongTerm = () => useContext(Ctx);

const journalKey = (db: string) => db + ':world-journal';
/** null means absent; undefined means unreadable/malformed, which must not initialize a journal. */
function readJournal(db: string): unknown {
  try { const raw=localStorage.getItem(journalKey(db)); return raw===null?null:JSON.parse(raw)??undefined; } catch { return undefined; }
}
export function worldEvidence(save: CandidateSave): WorldEvidence | undefined {
  const d=save.delta, archive=d.archive;
  if (d.cleared < FRONTIERS.length || !archive?.economyPilotHistory || !readEconomyPilotCredits(d)) return;
  const crown=archive.cases.filter(c=>c.kind==='earned'&&c.milestone===`milestone:title:${FRONTIERS.length}`);
  if (crown.length!==1) return;
  return { identity:save.identity,crownSeq:crown[0]!.seq,matchSeq:d.matchSeq,wins:archive.economyPilotHistory.wins };
}
/** A local-only, non-rewarding projection cache. Missing/raced data stays unavailable, never re-mints a week. */
export function useLongTermWorld(enabled: boolean, db: string, save: CandidateSave | undefined): LongTermView | undefined {
  const d = save?.delta, rpg = save?.rpg, inc = (save as { inc?: { bonusEffort?: Record<string, number> } } | undefined)?.inc;
  const rating = d ? teamRating(d, rpg, inc?.bonusEffort, true) : 0;
  const crowned=!!d&&d.cleared>=FRONTIERS.length;
  const journal = useMemo(():WorldJournal|undefined => {
    if (!enabled || !save || !crowned) return;
    const evidence=worldEvidence(save);
    if (!evidence) return;
    const before = readJournal(db);
    const next = recordWorld(before,evidence,rating);
    if (!next) return;
    try { if (next!==before) localStorage.setItem(journalKey(db), JSON.stringify(next)); } catch { return; }
    return next;
  }, [enabled, db, save, crowned, rating]);
  const world = useMemo(() => journal && journal.weeks.length ? simulateWorld(journal) : undefined, [journal?.identity, journal?.weeks.length]);
  return enabled ? { active: true, rating, ...(inc?.bonusEffort ? { effort: inc.bonusEffort } : {}), crowned,
    ...(crowned&&!journal?{worldUnavailable:true as const}:{}),
    weekSets: journal && d ? (d.matchSeq - journal.startSeq) % WEEK_SETS : 0, ...(world ? { world } : {}) } : undefined;
}
