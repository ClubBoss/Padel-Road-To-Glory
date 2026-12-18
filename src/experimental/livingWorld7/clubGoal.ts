import type { LiveMatchRecord } from '../liveSettlement/record';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { matchIntent, venueName, type NextMatch } from '../waveX2/waveX2Model';
import { clubLegacy, seasonView } from './seasonModel';

export type ClubGoalPin = Readonly<{ career: number; club: number; enrolledSeq: number }>;
const key = (namespace: string) => namespace + ':follow-club-goal-v1';

export function readClubGoalPin(namespace: string, storage?: Pick<Storage, 'getItem'>): ClubGoalPin | undefined {
  try {
    const value = JSON.parse((storage ?? sessionStorage).getItem(key(namespace)) ?? 'null') as ClubGoalPin | null;
    if (value && Number.isSafeInteger(value.career) && value.career >= 0 && Number.isSafeInteger(value.club) &&
        value.club >= 0 && value.club < FRONTIERS.length - 1 && Number.isSafeInteger(value.enrolledSeq) && value.enrolledSeq >= 0) {
      return { career: value.career, club: value.club, enrolledSeq: value.enrolledSeq };
    }
  } catch { /* Optional preference only. */ }
}

export function writeClubGoalPin(namespace: string, pin?: ClubGoalPin, storage?: Pick<Storage, 'setItem' | 'removeItem'>) {
  try {
    const target = storage ?? sessionStorage;
    if (pin) target.setItem(key(namespace), JSON.stringify(pin));
    else target.removeItem(key(namespace));
  } catch { /* Never block any sporting action. */ }
}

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
