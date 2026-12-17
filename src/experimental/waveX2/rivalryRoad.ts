import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaTourUnlocked, type DeltaState } from '../w19/deltaEngine';
import { ARENA_NAMES, titleProgress, venueName, type T } from './waveX2Model';

type Landmark = { label: string; name: string };

/** The roadmap summarizes saved achievements and existing eligibility, never a second gate. */
export function rivalryRoad(state: DeltaState, ru: boolean, t: T): {
  earned?: Landmark;
  payoff?: Landmark;
} {
  const names = ARENA_NAMES[ru ? 'ru' : 'en'];
  const club = FRONTIERS[state.cleared];
  const arena = t('Champions Arena', 'Арена чемпионов');
  const prior = FRONTIERS[state.cleared - 1];
  const priorTitle = prior && { label: t('Title won', 'Титул взят'), name: venueName(prior.name, ru) };
  if (club) {
    const next = FRONTIERS[state.cleared + 1];
    return {
      earned: priorTitle,
      payoff: { label: t('After this club title', 'После титула в этом клубе'), name: next ? venueName(next.name, ru) : arena },
    };
  }
  if (state.cleared !== FRONTIERS.length) return {};
  const won = DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event));
  const earned = won.length
    ? { label: t('Arena cups won', 'Выигранные кубки арены'), name: won.map(event => names[event]).join(' · ') }
    : priorTitle;
  const tour = state.tour?.active;
  if (tour) {
    const remaining = DELTA_ARENA_EVENTS.filter(event => !tour.rounds.some(round => round.event === event));
    return { earned, payoff: remaining.length ? { label: t('Rounds still to win in this tour', 'Ещё не выигранные раунды тура'), name: remaining.map(event => names[event]).join(' · ') } : undefined };
  }
  if (!titleProgress(state).ready) return {
    earned, payoff: { label: t('Opens after Arena qualification', 'После отбора на Арене'), name: t('Arena cups', 'Кубки арены') },
  };
  if (!deltaTourUnlocked(state)) return {
    earned, payoff: { label: t('Win the remaining cups to unlock tours', 'Осталось выиграть для допуска в туры'), name: DELTA_ARENA_EVENTS.filter(event => !won.includes(event)).map(event => names[event]).join(' · ') },
  };
  return { earned, payoff: { label: t('Optional next challenge', 'Следующее испытание по желанию'), name: t('Styles or Mastery tour', 'Тур стилей или мастерства') } };
}
