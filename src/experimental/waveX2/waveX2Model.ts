import type { PrimaryAxisId } from '../../core/types';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { ArchiveCase } from '../bplus/archive';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {
  canPlayChampion,
  DELTA_ARENA_RIVALS,
  DELTA_CHAPTERS,
  deltaChapterCount,
  deltaFrontier,
  deltaRival,
  deltaTourUnlocked,
  type DeltaArenaEvent,
  type DeltaState,
} from '../w19/deltaEngine';

export type T = (en: string, ru: string) => string;

const VENUE_RU: Record<string, string> = {
  'Municipal Club': 'Муниципальный клуб',
  'Regional Clay Circuit': 'Региональный грунт',
  'Coastal Masters': 'Прибрежные мастера',
  'Champions Arena': 'Арена чемпионов',
};

export function venueName(frontierName: string, ru: boolean): string {
  const venue = frontierName.split('·').slice(1).join('·').trim() || frontierName;
  return ru ? VENUE_RU[venue] ?? venue : venue;
}

export function stageLabel(index: number, t: T): string {
  return t(`Stage ${index + 1}`, `Этап ${index + 1}`);
}

/** Style line for any named pair the engine can field. */
export function pairStyle(name: string): string | undefined {
  for (const f of FRONTIERS) {
    if (f.champion.name === name) return f.champion.style;
    const r = f.ordinaryRivals.find(o => o.name === name);
    if (r) return r.style;
  }
  for (const r of Object.values(DELTA_ARENA_RIVALS)) if (r.name === name) return r.style;
  return undefined;
}

export interface NextMatch {
  readonly champion: boolean;
  readonly rivalName: string;
  readonly rivalStyle?: string;
  /** Ordinary rival name to pass to prepare, so the ticket and the prepared set always match. */
  readonly ordinaryName?: string;
  /** True when the prepared set can be played live (otherwise it settles canonically). */
  readonly live: boolean;
}

/** The set one tap on Play will prepare. Mirrors the engine defaults; never invents an opponent. */
export function nextMatch(state: DeltaState): NextMatch {
  const championReady = canPlayChampion(state);
  const allCleared = state.cleared >= FRONTIERS.length;
  if (championReady) {
    const rival = deltaRival(state, true);
    return { champion: true, rivalName: rival.name, rivalStyle: pairStyle(rival.name), live: !allCleared && !state.tour?.active };
  }
  const frontier = deltaFrontier(state);
  const ordinary = frontier.ordinaryRivals[state.matchSeq % frontier.ordinaryRivals.length]!;
  return {
    champion: false,
    rivalName: ordinary.name,
    rivalStyle: ordinary.style,
    ordinaryName: state.world?.functional ? ordinary.name : undefined,
    live: !allCleared && !state.tour?.active,
  };
}

export function rematchSelection(state: DeltaState, result: { rival: string; champion?: boolean; arenaEvent?: DeltaArenaEvent }, playtest: boolean) {
  if (result.arenaEvent || (playtest && state.draft)) return;
  if (result.champion) {
    if (!canPlayChampion(state) || (playtest && deltaRival(state, true).name !== result.rival)) return;
    return { champion: true };
  }
  if (!deltaFrontier(state).ordinaryRivals.some(r => r.name === result.rival)) return;
  const ordinaryName = state.world?.functional ? result.rival : undefined;
  if (playtest && !ordinaryName && deltaRival(state, false).name !== result.rival) return;
  return { champion: false, ordinaryName };
}

export function activePartner(state: DeltaState, title = canPlayChampion(state)) {
  const base = PARTNERS_CATALOG[state.athlete.selectedPartnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  if (state.draft) return PARTNERS_CATALOG[state.draft.partnerId] ?? base;
  if (!title && state.trialPartner) return PARTNERS_CATALOG[state.trialPartner] ?? base;
  return base;
}

/** Current career objective, taken from the story's own "next" line. */
export function currentObjective(state: DeltaState, ru: boolean): string {
  const count = Math.max(1, Math.min(DELTA_CHAPTERS.length, deltaChapterCount(state)));
  const chapter = DELTA_CHAPTERS[count - 1]!;
  return ru ? chapter.ruNext : chapter.next;
}

/** Wins toward the current title shot (the engine opens the title set after 2 local wins). */
export function titleProgress(state: DeltaState): { wins: number; needed: number; ready: boolean } {
  return { wins: Math.min(2, state.localWins), needed: 2, ready: canPlayChampion(state) };
}

/** The equipment case earned by the set that was just settled, if any (receipt values unchanged). */
export function earnedCaseForLastSet(state: DeltaState): ArchiveCase | undefined {
  const cases = state.archive?.cases ?? [];
  const last = cases[cases.length - 1];
  return last && last.kind === 'earned' && last.seq === state.matchSeq ? last : undefined;
}

export const ARENA_NAMES: Record<'en' | 'ru', Record<DeltaArenaEvent, string>> = {
  en: { glass: 'Glass Cup', overhead: 'Overhead Cup', precision: 'Precision Cup' },
  ru: { glass: 'Кубок стекла', overhead: 'Кубок смэша', precision: 'Кубок точности' },
};

const STYLE_RU: Record<string, string> = {
  'Club Regulars': 'Завсегдатаи клуба', 'Glass Retrievers': 'Игра от стекла', 'Power Finishers': 'Силовой добивающий удар',
  'Net Pressers': 'Давление у сетки', 'Lob Tacticians': 'Тактики свечи', 'Net Tacticians': 'Тактики у сетки',
  'All-Court Tempo': 'Темп по всему корту', 'Wall Specialists': 'Мастера стенок', 'Counter-Punchers': 'Контратакующие',
  'Arena Strikers': 'Ударники арены', 'Precision Veterans': 'Ветераны точности', 'Complete Masters': 'Универсалы',
  'Counterattack specialists': 'Мастера контратаки', 'Net pressure specialists': 'Мастера давления у сетки',
  'Placement specialists': 'Мастера размещения',
};
/** The short play-style line shown under a pair, translated for RU; undefined stays undefined. */
export function styleTail(style: string | undefined, ru: boolean): string | undefined {
  const tail = style?.split('·').pop()?.trim();
  if (!tail) return undefined;
  return ru ? STYLE_RU[tail] ?? tail : tail;
}

export const AXIS: Record<'en' | 'ru', Record<PrimaryAxisId, string>> = {
  en: { power: 'Power', agility: 'Agility', control: 'Control' },
  ru: { power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
};

/** Sporting goal for the private Home ticket and Career header. */
export function sportingGoal(state: DeltaState, ru: boolean, t: T) {
  const club = FRONTIERS[state.cleared];
  if (!club) {
    const touring = deltaTourUnlocked(state);
    return {
      venue: touring ? t('Tours', 'Туры') : t('Arena cups', 'Кубки арены'),
      goal: state.tour?.active ? t('Continue your tour', 'Продолжите тур')
        : touring ? t('Choose a cup or tour', 'Выберите кубок или тур') : t('Choose an arena cup', 'Выберите кубок арены'),
    };
  }
  const { ready, wins, needed } = titleProgress(state);
  return {
    venue: venueName(club.name, ru),
    goal: ready ? t('Title set', 'Титульный сет') + ' · ' + club.champion.name
      : t(`Club wins for title set · ${wins}/${needed}`, `Победы до титульного сета · ${wins}/${needed}`),
  };
}
