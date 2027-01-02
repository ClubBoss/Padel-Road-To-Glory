import { creditTaskPP,deferHomeTaskPP,taskPPEligibleFact } from "../careerWorld/taskPPTest";
import { freshCareerBlock } from '../careerReputation/model';
import { freshWorldBlock, isDrillChoice, isDrillQueue, isGuideNote, rememberSetForm, settledFact } from '../careerWorld/model';
import { freshReturnStreak, recordReturnDay, validReturnStreak } from '../careerWorld/returnStreak';
import { DAILY, dailyDay, freshWeeklyReturn, recordWeeklyDay, validWeeklyReturn } from '../careerWorld/daily';
import { isLivingOp, livingAdvanced, livingSettled } from '../livingHome/hook';
import { freshLiving } from '../livingHome/rules';
import type { EconomyProfile } from '../economyPilot/profileMarker';
import { EARTH_EFFORT, type CandidateExtension } from '../liveSettlement/candidateCareer';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { CandidateSave } from '../liveSettlement/candidateSave';
import { TRACKS } from './economy';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';
import {
  act, afterAdvance, configOf, INC_VERSION, INC_VERSION_V2, incProgression, incompatibleIncHost, ladderConfig, reconcile,
  validInc, type IncHost, type IncLadder, type IncOp, type IncQuarantine, type IncState, type IncVersion,
} from './state';

export type IncSave = CandidateSave & { inc?: IncState; incQuarantine?: IncQuarantine[] };

export function isIncOp(o: unknown): o is IncOp {
  const x = o as IncOp;
  if (!x || typeof x !== 'object') return false;
  if (x.op === 'buy') return (TRACKS as readonly string[]).includes(x.track) && (x.count === 'max' || (Number.isSafeInteger(x.count) && x.count >= 1));
  if (x.op === 'career-perk') return typeof x.id === 'string';
  if (x.op === 'career-project') return Number.isSafeInteger(x.number);
  if (x.op === 'world-lesson' || x.op === 'world-ambition') return x.id === null || typeof x.id === 'string';
  if (x.op === 'world-guide') return isGuideNote(x.note);
  if (x.op === 'world-daily-swap') return typeof x.k === 'string' && Object.hasOwn(DAILY, x.k);
  if (x.op === 'world-drill') return isDrillChoice(x.drill);
  if (x.op === 'world-queue') return isDrillQueue(x.queue);
  if (x.op === 'world-deal') return x.brand === null || typeof x.brand === 'string';
  if (isLivingOp(o)) return true;
  if (x.op === 'world-thing') return typeof x.id === 'string';
  return x.op === 'world-stop' || x.op === 'move' || x.op === 'wing' || x.op === 'content' || x.op === 'cancel-content' || x.op === 'collect';
}

/**
 * The V0.2 layer installed on CandidateCareer only when the inc2 flag is on.
 * - `version = 1` (default): exact 00b7374 behavior ($9.99M legacy cap, v1 linear fan curve).
 * - `version = 2` (opt-in `inc2eco=v2` in isolated v2 DB): expanded $90T v2 ledger + F1_fame_reach.
 * - `career`: Career Reputation TEST. The block is created with a fresh save and required on every later open, so
 *   this profile and every other one reject each other's saves unchanged.
 * - `world`: Career World TEST, the same isolation rule for its own block.
 * - `living`: Living Home TEST on top of the fresh unified Career World. Its block is created with the save and
 *   required on every later open, so an ordinary career never opens here and this one never opens there.
 * - `adoptLiving`: a new ordinary career lives by the same home rules. It is marked as its own, so a trial copy
 *   never opens as a main career, and an ordinary career from before stays without the block and keeps its rules.
 * - `economyPilot`: separately pinned fresh 200-level V2 pilot; archive marker is mandatory.
 */
export function incExtension(ladder: IncLadder, version: IncVersion = INC_VERSION, economyPilot: EconomyProfile = false, career = false, world = false, singleDrillOnly = false, living = false, weeklyActivity = false, returnStreak = false, adoptReturnStreak = false, rivalIdentity = false, adoptRivalIdentity = false, adoptLiving = false): CandidateExtension {
  if (singleDrillOnly && !world) throw new Error('Single home drills require Career World');
  if (((returnStreak || adoptReturnStreak) && !weeklyActivity) || (returnStreak && adoptReturnStreak)) throw new Error('Return streak requires an exclusive ordinary weekly activity profile');
  if (weeklyActivity && (!singleDrillOnly || living)) throw new Error('Weekly activity is ordinary unified Career World only');
  if (living && !singleDrillOnly) throw new Error('Living Home requires the unified Career World');
  if (adoptLiving && (!singleDrillOnly || living || returnStreak || rivalIdentity)) throw new Error('Home rules join only the ordinary unified Career World');
  if (world && !career) throw new Error('Career World requires the Career Reputation TEST');
  if ((rivalIdentity || adoptRivalIdentity) && (!world || !singleDrillOnly || living || returnStreak || (rivalIdentity && adoptRivalIdentity))) throw new Error('Rival identity requires an exclusive ordinary unified Career World profile');
  if (career && (version !== INC_VERSION_V2 || economyPilot !== 'rpg3')) throw new Error('Career Reputation requires the exact RPG3 TEST');
  const config = ladderConfig(ladder, version, economyPilot);
  // Ephemeral authority witness: no old result, reload, canonical receipt or clock tick
  // can create an active day. Only the record just verified by settleLiveAtomic qualifies.
  const verifiedActivity = new WeakSet<LiveMatchRecord>();
  return {
    ...(career?{careerReputationV1:1 as const}:{}),
    ...(singleDrillOnly ? { unifiedCareerWorldV1: 1 as const } : {}),
    prepareInitial: version === INC_VERSION_V2
      ? save => {
        const start = enableExpandedLedgerOnFreshDelta(save.delta);
        const home = living || adoptLiving ? { ...start, livingV1: freshLiving(), ...(adoptLiving ? { livingEnrolledV1: 1 as const } : {}) } : start;
        const ready = reconcile({ ...save, delta: (rivalIdentity || adoptRivalIdentity) ? { ...home, rivalIdentityV1: 1 as const, ...(adoptRivalIdentity ? {rivalIdentityEnrolledV1: 1 as const} : {}) } : home } as IncHost & CandidateSave, ladder, INC_VERSION_V2, economyPilot);
        return career && ready.inc ? { ...ready, inc: { ...ready.inc, career: freshCareerBlock(), ...(world ? { world: { ...freshWorldBlock(ready.delta), ...(singleDrillOnly ? { singleDrillOnly: true as const } : {}), ...(weeklyActivity ? { weeklyActivityV1: freshWeeklyReturn() } : {}), ...(returnStreak || adoptReturnStreak ? {returnStreakV1:freshReturnStreak()} : {}), ...(adoptReturnStreak ? {returnStreakEnrolledV1:1 as const} : {}) } } : {}) } } : ready;
      }
      : undefined,
    incompatible: save => {
      const w = (save as IncSave).inc?.world;
      // The separate, never-promoted TEST profile cannot enter this authority.
      if (w && Object.hasOwn(w, 'weeklyReturnV1')) return true;
      const streakPresent=w?.returnStreakV1!==undefined, enrolled=w?.returnStreakEnrolledV1===1;
      // Enrollment is created only in prepareInitial. Ordinary older careers remain
      // unenrolled; the separate TEST marker cannot be imported as an ordinary one.
      if (returnStreak ? !streakPresent||enrolled : streakPresent ? !adoptReturnStreak||!enrolled : enrolled) return true;
      if (streakPresent && !validReturnStreak(w?.returnStreakV1,w?.seq??0)) return true;
      if (w?.weeklyActivityV1 !== undefined && !validWeeklyReturn(w.weeklyActivityV1, w.seq)) return true;
      // Enrollment occurs only at fresh ordinary creation. Older ordinary records retain their old identity law;
      // the isolated TEST's marked-but-unenrolled saves must never enter the ordinary authority.
      const identityPresent=save.delta.rivalIdentityV1===1, identityEnrolled=save.delta.rivalIdentityEnrolledV1===1;
      if (rivalIdentity ? !identityPresent||identityEnrolled : identityPresent ? !adoptRivalIdentity||!identityEnrolled : identityEnrolled) return true;
      // Home rules: the trial has the block without the mark, a new ordinary career has both, an older one neither.
      const homePresent=save.delta.livingV1!==undefined, homeEnrolled=save.delta.livingEnrolledV1===1;
      if (living ? !homePresent||homeEnrolled : homePresent ? !adoptLiving||!homeEnrolled : homeEnrolled) return true;
      return incompatibleIncHost(save as IncSave, version, economyPilot) || ((save as IncSave).inc?.career !== undefined) !== career || ((save as IncSave).inc?.world !== undefined) !== world ||
      (save as IncSave).inc?.world?.singleDrillOnly !== (singleDrillOnly ? true : undefined) ||
      (singleDrillOnly && (save as IncSave).inc?.world?.queue?.length !== 0);
    },
    progression: save => {
      const inc = (save as IncSave).inc;
      const live = inc && validInc(inc, save.delta, version, economyPilot) ? inc : undefined;
      return incProgression(live ? configOf(live) : config, live);
    },
    advanced: (before, after) => deferHomeTaskPP(before as IncSave,livingAdvanced(before as IncHost & CandidateSave, afterAdvance(before as IncHost & CandidateSave, after as IncHost & CandidateSave, EARTH_EFFORT))),
    ...(world ? { verified: (record, points) => { rememberSetForm(record, points); if (weeklyActivity) verifiedActivity.add(record); } } : {}),
    reconcile: save => {
      const previous = (save as IncSave).inc?.world;
      const record = save.result?.source === 'live' ? save.result.record : undefined;
      const fact = weeklyActivity && record && verifiedActivity.delete(record) ? settledFact(save) : undefined;
      const ready = livingSettled(save as IncHost & CandidateSave, reconcile(save as IncHost & CandidateSave, ladder, version, economyPilot));
      // Legacy state is read unchanged: initialization occurs only here, in the same atomic
      // settlement as the actual future set. The old calendar journal is never backfilled.
      if (!previous || !fact?.live || fact.seq !== previous.seq + 1 || ready.inc?.world?.seq !== fact.seq) return ready;
      const activity = recordWeeklyDay(previous.weeklyActivityV1 ?? freshWeeklyReturn(), dailyDay(ready.delta.clockMs), fact.seq);
      const streak=(returnStreak || (adoptReturnStreak && previous.returnStreakEnrolledV1===1))&&previous.returnStreakV1&&(ready.delta.archive?.comparableEconomyV1?.v!==3||taskPPEligibleFact(fact))?recordReturnDay(previous.returnStreakV1,dailyDay(ready.delta.clockMs),fact.seq,{rival:fact.key??fact.rival,won:fact.won}):undefined;
      const withDays={ ...ready, inc: { ...ready.inc, world: { ...ready.inc.world, weeklyActivityV1: activity, ...(streak?{returnStreakV1:streak}:{}) } } };
      return creditTaskPP(previous,withDays,fact);
    },
    act: (save, op) => (isIncOp(op) && !(singleDrillOnly && op.op === 'world-queue') ? act(save as IncHost & CandidateSave, op, version, economyPilot) : null),
  };
}
