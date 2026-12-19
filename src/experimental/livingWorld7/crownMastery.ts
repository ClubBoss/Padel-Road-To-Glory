import type { MatchPlan } from '../../core/match/rallyTrace';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import { CONVERGENCE_SCALE, styleForPlan } from '../livePractice/sportingSetup';
import { staminaCareerEnabled } from '../livePractice/unifiedStamina';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS, postCrownOrdinaryLivePair } from '../w19/deltaEngine';
import { readCrownDisciplines, type CrownDisciplineProof } from './crownDisciplines';
import { CROWN_SERIES_RIVALS } from './postCrownSeries';

export const CROWN_MASTERY_FLAG = 'careerMastery1';
export function crownMasteryEnabled(path: string, host: string, query: URLSearchParams) {
  return staminaCareerEnabled(path, host, query) && query.getAll(CROWN_MASTERY_FLAG).length === 1 &&
    query.get(CROWN_MASTERY_FLAG) === '1' &&
    !['offline','localoffline','entry','proof','seed','savekey','mode'].some(key => query.has(key));
}

export type CrownMasteryRound = Readonly<{
  rival: string; matchId: string; seq: number; plan: MatchPlan; side?: 'left' | 'right';
  angle: 0 | 1 | 2 | 3; rush: 0 | 1 | 2 | 3;
}>;
export type CrownMastery = Readonly<{
  version: 1; career: string; startedAfter: number; rounds: readonly CrownMasteryRound[];
  disciplines?: readonly CrownDisciplineProof[];
}>;

export function suggestedCrownPlan(rival: string, used?: MatchPlan): MatchPlan {
  const preferred = rival === CROWN_SERIES_RIVALS[0] ? 'patient_defense' : 'net_pressure';
  return used === preferred ? 'balanced' : preferred;
}

export function canOpenCrownMastery(save: Pick<CandidateSave, 'delta' | 'crownSeries' | 'interrupted'>) {
  return !save.delta.draft && !save.interrupted && !save.crownSeries?.active &&
    CROWN_SERIES_RIVALS.length === 2 && CROWN_SERIES_RIVALS.every(rival => postCrownOrdinaryLivePair(save.delta, rival));
}

export function beginCrownMastery(save: CandidateSave): CrownMastery | undefined {
  if (!save.rpg || save.crownMastery || !canOpenCrownMastery(save)) return;
  return { version: 1, career: save.identity, startedAfter: save.delta.matchSeq, rounds: [] };
}

function fromWinningRecord(save: CandidateSave, record: LiveMatchRecord): CrownMasteryRound | undefined {
  const { setup } = record;
  if (save.delta.cleared !== FRONTIERS.length || !CROWN_SERIES_RIVALS.includes(setup.rivalName) ||
      record.scale !== CONVERGENCE_SCALE || setup.heroMasteryV1 !== INTEGRATED_RPG_V5 ||
      setup.staminaCareerV1 !== 1 || setup.champion || setup.bo3Leg || setup.frontierIndex !== FRONTIERS.length - 1 ||
      setup.seq !== save.delta.matchSeq || setup.seed !== `${save.identity}:delta:${setup.seq}` ||
      record.slot !== setup.seed || record.outcome.winner !== 'near' || record.outcome.finalScore.setsWonPlayer !== 1 ||
      record.outcome.finalScore.setsWonOpponent !== 0 || save.rpg?.earnedSets[setup.seq - 1] !== record.matchId) return;
  const policy = d23RivalPolicyForOrdinaryLive(setup, true);
  if (!policy || setup.opponentPolicyV1?.far[0] !== policy.far[0] || setup.opponentPolicyV1.far[1] !== policy.far[1]) return;
  const plan = DELTA_PLANS.find(choice => styleForPlan(choice) === setup.styles.near);
  const side = setup.courtSideV1;
  if (!plan || (side !== undefined && side !== 'left' && side !== 'right')) return;
  const p = setup.progression;
  return {
    rival: setup.rivalName, matchId: record.matchId, seq: setup.seq, plan, ...(side === undefined ? {} : { side }),
    angle: p?.angle ? p.mastery?.angle ?? 1 : 0, rush: p?.tendency === 'net_attacker' ? p.mastery?.rush ?? 1 : 0,
  };
}

/** Only reached after an authenticated settlement. This optional progress compares
 * two opening plans; it has no influence on physics, replay, awards or admission. */
export function advanceCrownMastery(save: CandidateSave, record: LiveMatchRecord): CrownMastery | undefined {
  const book = save.crownMastery;
  if (!book || book.career !== save.identity || book.rounds.length >= 2 || !canOpenCrownMastery(save) ||
      save.result?.source !== 'live' || save.result.record !== record) return book;
  const round = fromWinningRecord(save, record);
  if (!round || round.seq <= (book.rounds.at(-1)?.seq ?? book.startedAfter) ||
      book.rounds.some(previous => previous.rival === round.rival || previous.plan === round.plan)) return book;
  return {...book, rounds: [...book.rounds, round]};
}

function parseRound(value: unknown): CrownMasteryRound | undefined {
  if (!value || typeof value !== 'object') return;
  const { rival, matchId, seq, plan, side, angle, rush } = value as CrownMasteryRound;
  if (!CROWN_SERIES_RIVALS.includes(rival) || typeof matchId !== 'string' || !/^[0-9a-f]{14}$/.test(matchId) ||
      !Number.isSafeInteger(seq) || !DELTA_PLANS.includes(plan) || (side !== undefined && side !== 'left' && side !== 'right') ||
      ![0,1,2,3].includes(angle) || ![0,1,2,3].includes(rush)) return;
  return { rival, matchId, seq, plan, ...(side === undefined ? {} : { side }), angle, rush };
}

export function readCrownMastery(value: unknown, save: CandidateSave): CrownMastery | undefined {
  if (!value || typeof value !== 'object' || !save.rpg || save.delta.cleared !== FRONTIERS.length) return;
  const { version, career, startedAfter, rounds, disciplines } = value as CrownMastery;
  if (version !== 1 || career !== save.identity || !Number.isSafeInteger(startedAfter) || startedAfter < FRONTIERS.length ||
      startedAfter > save.delta.matchSeq || !Array.isArray(rounds) || rounds.length > 2) return;
  const accepted: CrownMasteryRound[] = [];
  for (const raw of rounds) {
    const round = parseRound(raw);
    if (!round || round.seq <= (accepted.at(-1)?.seq ?? startedAfter) || round.seq > save.delta.matchSeq ||
        accepted.some(previous => previous.rival === round.rival || previous.plan === round.plan) ||
        save.rpg.earnedSets[round.seq - 1] !== round.matchId ||
        !save.delta.world?.rivals[round.rival]?.won) return;
    if (round.seq === save.delta.matchSeq) {
      if (save.result?.source !== 'live') return;
      // The existing decoder already verified this exact latest receipt.
      const exact = fromWinningRecord(save, save.result.record);
      if (!exact || JSON.stringify(exact) !== JSON.stringify(round)) return;
    }
    accepted.push(round);
  }
  const proved = disciplines === undefined || accepted.length !== 2 ? undefined
    : readCrownDisciplines(disciplines, save, accepted[1]!.seq);
  if (disciplines !== undefined && !proved) return;
  return {version, career, startedAfter, rounds: accepted,...(proved ? {disciplines:proved} : {})};
}
