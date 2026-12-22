import { archiveTier, type ArchiveCase } from '../bplus/archive';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaArenaRival, deltaCupObjective, deltaEliteUnlocked,
  type DeltaArenaEvent, type DeltaState, type DeltaTourFormat } from '../w19/deltaEngine';
import type { LiveMatchRecord } from '../liveSettlement/record';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { firstServes } from '../waveX3/playtestFeedback';
import type { T } from './waveX2Model';

/** One observed fact after a loss. Never diagnose tactics from the final score. */
export function firstDefeatNote(reward: WaveXRewardInfo, record: LiveMatchRecord | undefined, t: T): string | undefined {
  if (reward.won) return;
  if (reward.source === 'live' && record?.outcome.winner === 'far' && record.setup.rivalName === reward.rival) {
    const { gamesPlayer, gamesOpponent } = record.outcome.finalScore;
    if (reward.scoreLabel === `${gamesPlayer}–${gamesOpponent}`) {
      const serves = firstServes(record);
      if (serves?.ours.total && serves.ours.in >= 0 && serves.ours.in <= serves.ours.total) {
        const { in: landed, total } = serves.ours;
        return t(`Your first serves in: ${landed}/${total}.`, `Попадания с первой подачи: ${landed}/${total}.`);
      }
    }
  }
  const score = /^([0-9]+)–([0-9]+)$/.exec(reward.scoreLabel);
  const games = score && Number(score[1]);
  if (games === 0) return t('Your pair did not win a game.', 'Ваша пара не выиграла ни гейма.');
  if (typeof games !== 'number') return;
  return games === 1 ? t('Your pair won one game.', 'Ваша пара взяла один гейм.')
    : t(`Your pair won ${games} games.`, `Геймы вашей пары: ${games}.`);
}


type ArenaRecognition =
  | { kind: 'arena-medal' | 'arena-mastery'; event: DeltaArenaEvent }
  | { kind: 'elite-tour'; event: DeltaArenaEvent; format: DeltaTourFormat; ordinal: number; masteryEarned: boolean };

/** Read the exact settled canonical receipt, not total medals/tours or guessed
 * history. The existing Elite completion case identifies a completed circuit
 * until its normal entitlement cap; without that case, don't infer a final. */
export function arenaResultRecognition(state: DeltaState, reward: WaveXRewardInfo,
  earned: ArchiveCase | undefined): ArenaRecognition | undefined {
  const event = reward.arenaEvent, last = state.last;
  if (state.draft || state.cleared !== FRONTIERS.length || !last || !event ||
      !DELTA_ARENA_EVENTS.includes(event) || reward.source !== 'canonical' || !reward.won || !reward.champion ||
      !last.champion || last.advanced || last.arenaEvent !== event || !state.arenaMedals?.includes(event) ||
      last.match.seed !== `${state.athlete.createdAtMs}:delta:${state.matchSeq}` ||
      last.match.winner !== 'player_pair' || last.match.opponentName !== reward.rival ||
      deltaArenaRival(event,Boolean(last.arenaElite),state.eliteCalibration).name !== reward.rival ||
      last.cashCents !== reward.cashCents || last.xp !== reward.xp ||
      reward.scoreLabel !== `${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`) return;
  const masteryEarned = last.arenaMastered === true && Boolean(state.arenaMastery?.includes(event)) &&
    deltaCupObjective(event,last.match,last.arenaObjectiveVersion ?? 1).achieved;
  const caseBound = earned?.kind === 'earned' && state.archive?.mode === 'sport-stable' &&
    earned.seq === state.matchSeq && earned.tier === archiveTier(state.cleared) &&
    state.archive.cases.filter(c=>c.kind==='earned'&&c.milestone===earned.milestone).length===1;
  if (last.arenaElite && caseBound && !state.tour?.active && deltaEliteUnlocked(state)) {
    for (const format of ['styles','mastery'] as const) {
      const ordinal = state.tour?.eliteCompleted?.[format];
      if (ordinal && Number.isSafeInteger(ordinal) && ordinal>0 &&
          earned.milestone===`milestone:elite:${format}:${ordinal}`)
        return {kind:'elite-tour',event,format,ordinal,masteryEarned};
    }
  }
  if (masteryEarned) return {kind:'arena-mastery',event};
  if (!last.arenaElite && caseBound && earned.milestone===`milestone:cup:${event}`)
    return {kind:'arena-medal',event};
}
