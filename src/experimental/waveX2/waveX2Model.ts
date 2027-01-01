import { ordinaryRoster } from '../liveSettlement/threePairRoster';
import { careerWorldPage } from '../careerWorld/flag';
import type { CrownCall } from '../careerWorld/crown';
import type { CallPairV1 } from '../longTerm/callPair';
import { cupBeforeList, type ListRow } from '../careerWorld/ladder';
import type { NpcStyle } from '../longTerm/npcWorld';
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
  deltaEliteUnlocked,
  DELTA_ARENA_EVENTS,
  deltaRival,
  arenaLiveReady,
  deltaTourAllowedPlans,
  besideTour,
  isPostCrownOrdinaryLiveDraft,
  postCrownOrdinaryLivePair,
  deltaTourUnlocked,
  type DeltaArenaEvent,
  type DeltaState,
  CLUB_RATING,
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
/** What a pair of the world is known for, in the words of the pairs of the clubs. */
export const CALL_STYLE_NAME: Readonly<Record<NpcStyle, string>> = { power: 'Power Finishers', agility: 'Glass Retrievers', control: 'Lob Tacticians' };
export function pairStyle(name: string): string | undefined {
  for (const f of FRONTIERS) {
    if (f.champion.name === name) return f.champion.style;
    const r = ordinaryRoster(f.index, true).find(o => o.name === name);
    if (r) return r.style;
  }
  for (const r of Object.values(DELTA_ARENA_RIVALS)) if (r.name === name) return r.style;
  return undefined;
}

export interface MatchSelection {
  readonly champion: boolean;
  readonly arenaEvent?: DeltaArenaEvent;
  readonly elite?: boolean;
  /** Must be passed unchanged to prepare to honor an explicit ordinary rival. */
  readonly ordinaryName?: string;
}

export interface NextMatch extends MatchSelection {
  readonly rivalName: string;
  readonly rivalStyle?: string;
  /** True when the prepared set can be played live (otherwise it settles canonically). */
  readonly live: boolean;
  /** An exact alternative to the current post-Crown ordinary Quick choice. */
  readonly postCrownOrdinaryLive?: true;
  /** Career World TEST: this Arena cup, or this ordinary set during a tour, may also be played on court. Quick stays. */
  readonly lateLive?: true;
  /** Career World TEST: the pair that came for the Crown. Played on court only. */
  readonly call?: CallPairV1;
  /** The pair is the next of the list, not one that came for the Crown: its place in it. */ readonly list?: number;
  /** The caller is an old friend, and the Crown is not at stake. */ readonly guest?: true;
  /** They hold the Crown now. */
  readonly crownTaken?: true;
}

/** The set one tap on Play will prepare. Mirrors the engine defaults; never invents an opponent. */
export function nextMatch(state: DeltaState, postCrownLive = false): NextMatch {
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
    ...(postCrownLive && postCrownOrdinaryLivePair(state, ordinary.name) ? { postCrownOrdinaryLive: true as const } : {}),
  };
}

export type MatchChoice = { readonly kind: 'ordinary'; readonly name: string }
  | { readonly kind: 'title' }
  /** The pair that came for the Crown. */
  | { readonly kind: 'call' }
  | { readonly kind: 'cup'; readonly event: DeltaArenaEvent };

/** The cup a ready final is worth most for: the round the open tour still needs, then a missing medal, then a missing mastery. */
export function neededCup(state: DeltaState): DeltaArenaEvent {
  const tour = state.tour?.active && state.tour;
  return (tour ? DELTA_ARENA_EVENTS.find(e => deltaTourAllowedPlans(tour,e,state.archive?.arenaWinTourTestV1===1).length) : undefined) ?? DELTA_ARENA_EVENTS.find(e => !state.arenaMedals?.includes(e)) ??
    DELTA_ARENA_EVENTS.find(e => !state.arenaMastery?.includes(e)) ?? DELTA_ARENA_EVENTS[state.titles % DELTA_ARENA_EVENTS.length]!;
}

/** Career World: a cup is played on court, by Auto or by hand, with no instant result (owner, 25 Dec 2026). A cup that has no court
 * set, for example with a trial partner, keeps Quick, so that nobody is stuck. */
export const cupNeedsCourt = (next: Pick<NextMatch, 'arenaEvent' | 'lateLive' | 'call'> | null | undefined): boolean => Boolean(next?.call || next?.arenaEvent && next.lateLive);

/** The set against the pair that came for the Crown, when it can be played now. It is offered first, and any other pair can still be chosen. */
export function callIntent(state: DeltaState, call: CrownCall | undefined, postCrownLive: boolean): NextMatch | undefined {
  const tour = Boolean(state.tour?.active), regular = FRONTIERS.at(-1)!.ordinaryRivals[0]!.name;
  if (!call || call.wait > 0 || !postCrownLive || state.draft || !postCrownOrdinaryLivePair(tour ? besideTour(state) : state, regular)) return undefined;
  return { champion: false, rivalName: call.pair.name, rivalStyle: CALL_STYLE_NAME[call.pair.style], ordinaryName: call.pair.name, live: false, call: call.pair, ...(call.guest ? { guest: true as const } : {}), ...(call.taken ? { crownTaken: true as const } : {}), ...(tour ? { lateLive: true as const } : { postCrownOrdinaryLive: true as const }) };
}

/** The next pair of the list (ladder.ts), offered as the ordinary set after the Crown while no pair has come for it. */
export function listIntent(state: DeltaState, row: ListRow | undefined, postCrownLive: boolean): NextMatch | undefined {
  const base = row && matchIntent(state, undefined, postCrownLive);
  if (!row || !base || state.draft || base.champion && cupBeforeList(state)) return undefined;
  const next = callIntent(state, { pair: row.pair, wait: 0 } as CrownCall, postCrownLive);
  return next && { ...next, list: row.no };
}

/** A read-only playtest projection. Never silently substitutes an invalid explicit choice. */
export function matchIntent(state: DeltaState, choice?: MatchChoice, postCrownLive = false): NextMatch | null {
  const { draft } = state;
  const arena = state.cleared >= FRONTIERS.length;
  const live = !arena && !state.tour?.active;
  if (draft) return {
    champion: draft.champion, arenaEvent: draft.arenaEvent,
    rivalName: draft.rivalName, rivalStyle: pairStyle(draft.rivalName),
    live: (live && !draft.arenaEvent) || (postCrownLive && isPostCrownOrdinaryLiveDraft(state)),
    ...(draft.lateLiveV1 === 1 ? { lateLive: true as const } : {}),
  };
  const late = postCrownLive && careerWorldPage();
  const tourSet = (name: string) => late && Boolean(state.tour?.active) && postCrownOrdinaryLivePair(besideTour(state), name);
  if (late && arenaLiveReady(state) && (!choice || choice.kind === 'title')) return matchIntent(state, { kind: 'cup', event: neededCup(state) }, postCrownLive);
  if (!choice) {
    const next = nextMatch(state, postCrownLive);
    return !next.champion && tourSet(next.rivalName) ? { ...next, lateLive: true } : next;
  }
  if (choice.kind === 'ordinary') {
    const rival = deltaFrontier(state).ordinaryRivals.find(r => r.name === choice.name);
    if (!state.world?.functional || !rival) return null;
    return { champion: false, rivalName: rival.name, rivalStyle: rival.style, ordinaryName: rival.name, live, ...(tourSet(rival.name) ? { lateLive: true as const } : {}),
      ...(postCrownLive && postCrownOrdinaryLivePair(state, rival.name) ? { postCrownOrdinaryLive: true as const } : {}) };
  }
  if (choice.kind === 'call' || !canPlayChampion(state)) return null;
  if (choice.kind === 'title') {
    const rival = deltaRival(state, true);
    return { champion: true, rivalName: rival.name, rivalStyle: pairStyle(rival.name), live };
  }
  if (!arena || !DELTA_ARENA_EVENTS.includes(choice.event)) return null;
  const elite = Boolean(state.tour?.active?.elite);
  if (elite && !deltaEliteUnlocked(state)) return null;
  const rival = deltaRival(state, true, 'club', choice.event, elite);
  return { champion: true, arenaEvent: choice.event, elite, rivalName: rival.name, rivalStyle: pairStyle(rival.name), live: false,
    ...(late && arenaLiveReady(state) ? { lateLive: true as const } : {}) };
}

/** Read-only projection of the existing first-win award on a ready ordinary Live route.
 * Settlement itself still decides and applies entitlement; a saved set is not a new offer. */
export function firstWinCaseGoal(state: DeltaState, intent: NextMatch | null | undefined): boolean {
  if (!intent?.live || !intent.ordinaryName || intent.champion || intent.arenaEvent || intent.elite ||
      state.cleared !== 0 || state.wins !== 0 || state.localWins !== 0 || state.draft || state.tour?.active ||
      !state.equipment || !state.world?.functional || state.archive?.mode !== 'sport-stable' ||
      state.archive.eligibility?.length !== state.matchSeq ||
      state.archive.cases.some(c => c.kind === 'earned' && c.milestone === 'milestone:first-win')) return false;
  const actual = matchIntent(state, {kind:'ordinary', name:intent.ordinaryName});
  return Boolean(actual?.live && actual.rivalName === intent.rivalName && actual.ordinaryName === intent.ordinaryName);
}

type TrainingClock = Readonly<{ remainingMs: number; paused?: boolean }>;
export function trainingClock(state: DeltaState, program: TrainingClock, t: T): string {
  if (program.paused) return t('Paused', 'Пауза');
  if (state.draft) return t('Paused for match', 'Пауза на матч');
  if (program === state.development?.home && state.development.coach) return t('Paused for coach', 'Пауза на тренера');
  return Math.ceil(program.remainingMs / 1000) + t('s', ' с');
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
/** Shared availability for the existing Arena selector, not the exhibition Cup. */
export const livingArenaAvailable = (state: DeltaState) =>
  !state.draft && state.cleared >= FRONTIERS.length && canPlayChampion(state);

export type ClubRating = Readonly<{ points: number; open: boolean; of: number }>;
export function titleProgress(state: DeltaState): { wins: number; needed: number; ready: boolean; rating?: ClubRating } {
  const r = state.cleared < FRONTIERS.length ? state.clubRatingV1 : undefined;
  // With a club rating `needed - wins` is still what every line says: how many more wins open the title set.
  if (r) return { wins: r.open ? 2 : 2 - Math.max(1, Math.ceil((CLUB_RATING.open - r.points) / CLUB_RATING.win)), needed: 2, ready: canPlayChampion(state), rating: { points: r.points, open: r.open, of: CLUB_RATING.open } };
  return { wins: Math.min(2, state.localWins), needed: 2, ready: canPlayChampion(state) };
}

/** The equipment case earned by the set that was just settled, if any (receipt values unchanged). */
export function earnedCaseForLastSet(state: DeltaState): ArchiveCase | undefined {
  const cases = state.archive?.cases ?? [];
  // A later purchase can share the settled set's sequence without replacing its award.
  // The archive is ordered by sequence; do not fall back to an older set.
  let earned: ArchiveCase | undefined;
  for (let i = cases.length - 1; i >= 0; i--) {
    const receipt = cases[i]!;
    if (receipt.seq !== state.matchSeq) break;
    if (receipt.kind !== 'earned' && receipt.kind !== 'daily') continue;
    if (earned) return undefined;
    earned = receipt;
  }
  return earned;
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
