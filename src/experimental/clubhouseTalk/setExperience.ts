import type { MatchPlan } from '../../core/match/rallyTrace';
import { summarizeLivePoints, type LiveSetReadout } from '../livePractice/liveMatchReadout';
import { opponentResponse } from '../livePractice/sportingAgency';
import { styleForPlan } from '../livePractice/sportingSetup';
import type { Style } from '../livePractice/simulation';
import { verifyLiveRecord, type LiveMatchRecord } from '../liveSettlement/record';
import type { DeltaState } from '../w19/deltaEngine';
import { rematchScoutingRecord } from '../waveX2/RematchScouting';

export interface ActorSet { contacts: number; glass: number; smashes: number; bandejas: number; lobs: number; winners: number }
/** What actually happened in the latest credited ordinary Live set, from its verified replay. */
export interface SetExperience {
  matchId: string;
  rival: string;
  partnerId: string;
  won: boolean;
  score: string;
  hero: ActorSet;
  mate: ActorSet;
  readout: LiveSetReadout;
  /** The style the pair finished the set with (after any changeover). */
  played: Style;
  /** The existing counter-plan rule applied to this set, when it suggests a change. */
  counter?: MatchPlan;
  /** What in the set the existing counter rule reacted to. */
  counterKind?: 'mixed' | 'lobs' | 'short' | 'glass';
}

const empty = (): ActorSet => ({ contacts: 0, glass: 0, smashes: 0, bandejas: 0, lobs: 0, winners: 0 });
const cache = new Map<string, SetExperience | null>();

/**
 * Authenticated by the same rule as rematch scouting: the latest settled,
 * credited, ordinary unified Live set of this career. Verification replays the
 * stored inputs; nothing is simulated, saved or settled here.
 */
export function verifiedSetExperience(state: DeltaState, record: LiveMatchRecord | undefined, credit: string | undefined): SetExperience | undefined {
  if (!record || !rematchScoutingRecord(state, record.setup.rivalName, record, credit)) return;
  if (cache.has(record.matchId)) return cache.get(record.matchId) ?? undefined;
  const replay = verifyLiveRecord(record);
  if (!replay.ok || !replay.points.length) { cache.set(record.matchId, null); return; }
  const own = { alex: empty(), mateo: empty() };
  for (const { events } of replay.points) for (const event of events) {
    if (event.kind === 'point') {
      const actor = event.terminal?.kind === 'winner' && event.terminal.team === 'near' ? event.terminal.actor : undefined;
      if (actor === 'alex' || actor === 'mateo') own[actor].winners++;
      continue;
    }
    if (event.kind !== 'stroke' || event.incoming <= 0 || (event.actor !== 'alex' && event.actor !== 'mateo')) continue;
    const row = own[event.actor];
    row.contacts++;
    if (event.offGlass) row.glass++;
    if (event.action === 'smash') row.smashes++;
    else if (event.action === 'bandeja') row.bandejas++;
    else if (event.action === 'lob') row.lobs++;
  }
  const readout = summarizeLivePoints(replay.points);
  const { gamesPlayer, gamesOpponent } = record.outcome.finalScore;
  const played = record.changeover?.plan ? styleForPlan(record.changeover.plan) : record.setup.styles.near;
  const response = opponentResponse(readout, played);
  const experience: SetExperience = {
    matchId: record.matchId, rival: record.setup.rivalName, partnerId: record.setup.partnerId,
    won: record.outcome.winner === 'near', score: `${gamesPlayer}–${gamesOpponent}`,
    hero: own.alex, mate: own.mateo, readout,
    played, counter: response?.plan, counterKind: response?.kind,
  };
  if (cache.size > 8) cache.clear();
  cache.set(record.matchId, experience);
  return experience;
}
