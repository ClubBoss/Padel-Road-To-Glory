import type { MatchPlan } from '../../core/match/rallyTrace';
import { level, thresholds, type TechniqueId } from '../../lib/legacies/progression';
import { appliedNetRush, appliedSoftAngle } from '../livePractice/clubhouseLiveCue';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { INTEGRATED_RPG_V5 } from '../livePractice/heroMasteryV1';
import type { LivePoint } from '../livePractice/liveObjectives';
import { CONVERGENCE_SCALE, styleForPlan } from '../livePractice/sportingSetup';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { D23_STAMINA_CAREER_KERNEL, LIMITS, type LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_PLANS } from '../w19/deltaEngine';
import { CROWN_SERIES_RIVALS } from './postCrownSeries';

export type CrownDisciplineProof = Readonly<{
  technique: TechniqueId; rival: string; matchId: string; seq: number;
  plan: MatchPlan; side?: 'left' | 'right'; tier: 2 | 3; point: number;
}>;

const disciplines: readonly TechniqueId[] = ['angle','rush'];

/** Award once per discipline after an actual playable application, not on equip,
 * a raw input cue, an opponent error, or a set result. A legal volley by the
 * opponents can occur before a floor bounce; everything else fails closed. */
export function legalDisciplinePoint(points: readonly LivePoint[], technique: TechniqueId): number | undefined {
  for (let index = 0; index < points.length; index++) {
    let inFlight = false;
    for (const event of points[index]!.events) {
      if (event.kind === 'stroke') {
        if (inFlight && (event.actor === 'mia' || event.actor === 'leo')) return index + 1;
        inFlight = event.incoming > 0 && (technique === 'angle' ? appliedSoftAngle(event) : appliedNetRush(event));
      } else if (event.kind === 'surface' && inFlight) {
        if (event.surface === 'floor' && event.team === 'far') return index + 1;
        inFlight = false;
      } else if (event.kind === 'point' || event.kind === 'serve') inFlight = false;
    }
  }
}

function loadoutFact(save: CandidateSave, record: LiveMatchRecord, technique: TechniqueId) {
  const { setup } = record;
  if (save.result?.source !== 'live' || save.result.record !== record || !save.result.preparationRpg ||
      level(save.result.preparationRpg) < thresholds.length ||
      save.delta.cleared !== FRONTIERS.length || !CROWN_SERIES_RIVALS.includes(setup.rivalName) ||
      record.kernelVersion !== D23_STAMINA_CAREER_KERNEL || record.scale !== CONVERGENCE_SCALE ||
      setup.heroMasteryV1 !== INTEGRATED_RPG_V5 || setup.staminaCareerV1 !== 1 ||
      setup.champion || setup.bo3Leg || setup.frontierIndex !== FRONTIERS.length - 1 ||
      setup.seq !== save.delta.matchSeq || setup.seed !== `${save.identity}:delta:${setup.seq}` ||
      record.slot !== setup.seed || save.rpg?.earnedSets[setup.seq - 1] !== record.matchId) return;
  const policy=d23RivalPolicyForOrdinaryLive(setup,true);
  if (!policy || setup.opponentPolicyV1?.far[0] !== policy.far[0] || setup.opponentPolicyV1.far[1] !== policy.far[1]) return;
  const p=setup.progression;
  const tier=p?.mastery?.[technique];
  const plan=DELTA_PLANS.find(choice => styleForPlan(choice) === setup.styles.near);
  if ((tier !== 2 && tier !== 3) || !plan ||
      !(technique === 'angle' ? p?.angle === true : p?.tendency === 'net_attacker')) return;
  return {technique,rival:setup.rivalName,matchId:record.matchId,seq:setup.seq,plan,
    ...(setup.courtSideV1 === undefined ? {} : {side:setup.courtSideV1}),tier};
}

/** Consume the point trace already replayed by atomic settlement; never start
 * another record or influence simulation, rewards, or qualification. */
export function earnedCrownDisciplines(save: CandidateSave, record: LiveMatchRecord, points: readonly LivePoint[]) {
  const book=save.crownMastery;
  if (book?.rounds.length !== 2 || book.career !== save.identity || book.rounds[1]!.seq > save.delta.matchSeq) return;
  const proofs=[...(book.disciplines ?? [])];
  for (const technique of disciplines) {
    if (proofs.some(proof => proof.technique === technique)) continue;
    const frozen=loadoutFact(save, record, technique);
    if (!frozen) continue;
    const point=legalDisciplinePoint(points, technique);
    if (point !== undefined) proofs.push({...frozen,point});
  }
  return proofs.length > (book.disciplines?.length ?? 0) ? proofs : undefined;
}

export function readCrownDisciplines(value: unknown, save: CandidateSave, crownCompletedAt: number) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 2) return;
  const accepted: CrownDisciplineProof[] = [];
  for (const raw of value) {
    if (!raw || typeof raw !== 'object') return;
    const {technique,rival,matchId,seq,plan,side,tier,point}=raw as CrownDisciplineProof;
    if (!disciplines.includes(technique) || accepted.some(proof=>proof.technique===technique) ||
        !CROWN_SERIES_RIVALS.includes(rival) || typeof matchId !== 'string' || !/^[0-9a-f]{14}$/.test(matchId) ||
        !Number.isSafeInteger(seq) || seq < crownCompletedAt || seq > save.delta.matchSeq ||
        save.rpg?.earnedSets[seq-1] !== matchId || !save.delta.world?.rivals[rival]?.played ||
        !DELTA_PLANS.includes(plan) || (side !== undefined && side !== 'left' && side !== 'right') ||
        (tier !== 2 && tier !== 3) || !Number.isSafeInteger(point) || point < 1 || point > LIMITS.maxAttempts ||
        (accepted.at(-1)?.seq ?? crownCompletedAt) > seq) return;
    const proof={technique,rival,matchId,seq,plan,...(side===undefined?{}:{side}),tier,point};
    if (seq === save.delta.matchSeq) {
      if (save.result?.source !== 'live' || point > save.result.record.outcome.scoredPoints) return;
      const current=loadoutFact(save,save.result.record,technique);
      // Freeze the exact sporting preparation. Event details were admitted at
      // write time; portable readback never makes browser event floats a save gate.
      if (!current || JSON.stringify({...current,point}) !== JSON.stringify(proof)) return;
    }
    accepted.push(proof);
  }
  return accepted;
}
