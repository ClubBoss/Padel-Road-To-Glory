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
