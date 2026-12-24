import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaTourUnlocked, type DeltaState } from '../w19/deltaEngine';
import { archiveModelsFor, archiveTier } from '../bplus/archive';
import { ARENA_NAMES, titleProgress, venueName, type NextMatch, type T } from './waveX2Model';

/** The real next action, not a new schedule. Cup actions still open the Matchday picker. */
export function livingDestination(state: DeltaState, ru: boolean, t: T, intent: NextMatch | null | undefined) {
  const club = FRONTIERS[state.cleared];
  const draft = state.draft;
  const lang = ru ? 'ru' : 'en';
  const nextName = draft?.rivalName ?? intent?.rivalName;
  const { wins, needed, ready } = titleProgress(state);
  const tour = state.tour?.active;
  const wonCups = DELTA_ARENA_EVENTS.filter((c) => state.arenaMedals?.includes(c)).length;
  const title = club
    ? venueName(club.name, ru)
    : tour?.format === 'styles'
      ? t('Styles tour', 'Тур стилей')
      : tour?.format === 'mastery'
        ? t('Mastery tour', 'Тур мастерства')
        : t('Champions Arena', 'Арена чемпионов');
  const titleTrack = club
    ? ready
      ? t('Title set unlocked', 'Титульный сет открыт')
      : t('Club wins to unlock title set', 'Победы до титульного сета')
    : !ready
      ? t('Arena wins to unlock cups', 'Победы до кубков арены')
      : tour
        ? t('Tour rounds won', 'Выиграно раундов тура')
        : t('Arena cups won', 'Выиграно кубков арены');
  const count = club || !ready ? (ready ? needed : wins) : tour ? tour.rounds.length : wonCups;
  const goal = club || !ready ? needed : DELTA_ARENA_EVENTS.length;
  const destination = draft
    ? draft.rivalName
    : club || !ready
      ? intent === null
        ? undefined
        : (nextName ?? (ready ? club?.champion.name : undefined))
      : intent?.arenaEvent
        ? ARENA_NAMES[lang][intent.arenaEvent]
        : undefined;
  const action = draft
    ? t('Open match', 'Открыть матч')
    : !club && ready
      ? tour
        ? t('Continue tour', 'Продолжить тур')
        : intent?.arenaEvent
          ? t('Open cup match', 'Открыть матч кубка')
          : deltaTourUnlocked(state)
            ? t('Choose cup or tour', 'Выбрать кубок или тур')
            : t('Choose cup', 'Выбрать кубок')
      : intent === null
        ? t('Choose opponent', 'Выбрать соперника')
        : !club
          ? t('Open matchday', 'К матчу')
          : (intent?.champion ?? ready)
            ? t('Play title set', 'Играть за титул')
            : t('Play club set', 'Играть клубный сет');
  return { club, title, titleTrack, count, goal, destination, action, draft: Boolean(draft) };
}

/** The ordinary-win gate for the existing Arena picker; not the separate exhibition Cup. */
export function arenaCupWinGoal(state: DeltaState, ru: boolean, t: T): string | undefined {
  if (state.cleared !== FRONTIERS.length || state.draft || state.tour?.active || titleProgress(state).ready) return undefined;
  const { titleTrack, count, goal } = livingDestination(state, ru, t, undefined);
  return `${titleTrack} · ${count}/${goal}`;
}

/** Only the current tier is offered by the player-facing Gear purchase and earned-case routes. */
export function currentSeries(state: DeltaState) {
  const tier = archiveTier(state.cleared);
  const owned = new Set(state.archive?.owned);
  const models = archiveModelsFor(state.archive).filter((m) => m.tier === tier);
  return { tier, available: models.length, owned: models.filter((m) => owned.has(m.id)).length };
}
