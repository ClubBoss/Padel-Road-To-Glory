import type { LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { matchIntent, nextMatch, venueName, type NextMatch } from '../waveX2/waveX2Model';
import { clubLegacy, seasonView } from './seasonModel';
import { objectivePreference, type ObjectiveRead, type ObjectiveWrite } from './objectivePreference';

export type ClubGoalPin = Readonly<{ career: number; club: number; enrolledSeq: number }>;
const SUFFIX = 'follow-club-goal-v1';
function decodeClubPin(raw: unknown): ClubGoalPin | undefined {
  if (!raw || typeof raw !== 'object') return;
  const value = raw as ClubGoalPin;
  if (Number.isSafeInteger(value.career) && value.career >= 0 && Number.isSafeInteger(value.club) &&
      value.club >= 0 && value.club < FRONTIERS.length - 1 && Number.isSafeInteger(value.enrolledSeq) && value.enrolledSeq >= 0) {
    return { career: value.career, club: value.club, enrolledSeq: value.enrolledSeq };
  }
}

const preferences = objectivePreference(SUFFIX,decodeClubPin);
export function readClubGoalPin(namespace: string, storage?: ObjectiveRead) {
  try { return preferences.read(namespace,storage ?? sessionStorage); } catch { /* compatibility fallback */ }
}
export function writeClubGoalPin(namespace: string, pin?: ClubGoalPin, storage?: ObjectiveWrite) {
  try { preferences.write(namespace,pin,storage ?? sessionStorage); } catch { /* compatibility fallback */ }
}

export const clubGoalPreference = {
  read(namespace: string, local?: ObjectiveRead, legacy?: ObjectiveRead) {
    return preferences.read(namespace,local) ?? readClubGoalPin(namespace,legacy);
  },
  write(namespace: string, pin: ClubGoalPin | undefined, local?: ObjectiveWrite, legacy?: ObjectiveWrite) {
    preferences.write(namespace,pin,local);
    // Only explicit preference edits remove the prior fallback; never copy it
    // on read and never let an explicit unfollow resurrect the older choice.
    writeClubGoalPin(namespace,undefined,legacy);
  },
};

function canFollow(state: DeltaState) {
  return Number.isSafeInteger(state.cleared) && state.cleared >= 0 && state.cleared < FRONTIERS.length - 1 &&
    state.archive?.mode === 'sport-stable' && state.world?.functional && !state.draft && !state.tour?.active &&
    state.sportResearch !== 'durable-arena';
}

export function startClubGoalPin(state: DeltaState): ClubGoalPin | undefined {
  if (!canFollow(state) || !seasonView(state, false)?.goals.some(goal => goal.id === 'beat' && !goal.done && goal.pick)) return;
  return { career: state.athlete.createdAtMs, club: state.cleared, enrolledSeq: state.matchSeq };
}

export function currentClubGoal(state: DeltaState, pin: ClubGoalPin | undefined, ru: boolean) {
  if (!pin || !canFollow(state) || pin.career !== state.athlete.createdAtMs || pin.club !== state.cleared || pin.enrolledSeq > state.matchSeq) return;
  const season = seasonView(state, ru);
  const goal = season?.goals.find(candidate => candidate.id === 'beat');
  if (season && goal?.progress) return { venue: season.venue, ...goal, progress: goal.progress };
}

export function matchesClubGoal(intent: NextMatch | null | undefined, goal: ReturnType<typeof currentClubGoal>) {
  return Boolean(goal?.pick && intent?.live && !intent.arenaEvent && intent.rivalName === goal.pickName &&
    (goal.pick.kind === 'title' ? intent.champion : goal.pick.kind === 'ordinary' && !intent.champion && intent.ordinaryName === goal.pick.name));
}

/** Note reflects the exact committed Live receipt and actual saved head-to-head, not the selected choice. */
export function clubGoalResultNote(state: DeltaState, pin: ClubGoalPin | undefined, reward: WaveXRewardInfo | undefined,
  record: LiveMatchRecord | undefined, ru: boolean) {
  if (!pin || pin.career !== state.athlete.createdAtMs || pin.enrolledSeq >= state.matchSeq ||
      !state.world?.functional || state.archive?.mode !== 'sport-stable' || state.draft || state.tour?.active ||
      state.sportResearch === 'durable-arena' || reward?.source !== 'live' || reward.arenaEvent || !record ||
      record.setup.frontierIndex !== pin.club || record.setup.seq !== state.matchSeq ||
      record.setup.seed !== `${pin.career}:delta:${state.matchSeq}` ||
      record.setup.rivalName !== reward.rival || record.setup.champion !== Boolean(reward.champion) ||
      (record.outcome.winner === 'near') !== reward.won) return;
  const score = record.outcome.finalScore;
  if (reward.scoreLabel !== `${score.gamesPlayer}–${score.gamesOpponent}`) return;
  const goal = currentClubGoal(state, pin, ru);
  if (goal) {
    const { value, max } = goal.progress;
    const next = goal.pick && matchIntent(state, goal.pick);
    return { text: (ru ? `Цель клуба: ${goal.venue} · обыграно пар ${value}/${max}` : `Club goal: ${goal.venue} · pairs beaten ${value}/${max}`) +
      (next?.live ? (ru ? ` · далее: ${next.rivalName}` : ` · next: ${next.rivalName}`) : ''), closed: false };
  }
  if (!reward.champion || !reward.won || state.cleared !== pin.club + 1 || pin.club >= FRONTIERS.length - 1) return;
  const club = FRONTIERS[pin.club];
  const legacy = clubLegacy(state, pin.club);
  if (!club || !legacy) return;
  const venue = venueName(club.name, ru);
  return { closed: true, text: legacy.beaten === legacy.total
    ? ru ? `${venue}: цель выполнена · обыграны все пары ${legacy.total}/${legacy.total}`
      : `${venue}: goal complete · every pair beaten ${legacy.total}/${legacy.total}`
    : ru ? `${venue}: цель закрыта с титулом · обыграно пар ${legacy.beaten}/${legacy.total}`
      : `${venue}: goal closed with the title · pairs beaten ${legacy.beaten}/${legacy.total}` };
}

/** A followed goal may only replace a fresh, rotating ordinary match. */
export function clubGoalOrdinaryTarget(state: DeltaState, goal: ReturnType<typeof currentClubGoal>) {
  const pick = goal?.pick;
  if (pick?.kind !== 'ordinary' || !canFollow(state) || state.trialPartner || nextMatch(state).champion) return;
  const intent = matchIntent(state, pick);
  if (intent?.live && intent.ordinaryName === pick.name) return {pick, intent};
}

export function clubGoalHomeLine(goal: ReturnType<typeof currentClubGoal>, shown: NextMatch | null | undefined, ru: boolean) {
  if (!goal) return;
  const { value, max } = goal.progress;
  const next = matchesClubGoal(shown, goal) && !shown?.champion ? goal.pickName : undefined;
  return (ru ? `Цель клуба · обыграно пар ${value}/${max}` : `Club goal · ${value}/${max} pairs beaten`) +
    (next ? (ru ? ` · далее: ${next}` : ` · next: ${next}`) : '');
}
