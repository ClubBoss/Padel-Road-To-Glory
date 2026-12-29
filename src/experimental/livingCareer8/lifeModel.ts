import { pairsOf } from '../liveSettlement/threePairRoster';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { recordedSets, type SetRecord } from '../livingWorld7/worldModel';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, type DeltaState } from '../w19/deltaEngine';
import { livingArenaAvailable, titleProgress, venueName } from '../waveX2/waveX2Model';

/**
 * Living Career 8 (career8): one athlete's career told from facts the save already holds.
 * Read only. No rewards, currency, XP, caps, eligibility or new story canon: status names are
 * the earned club titles and Arena cups, milestones are counts of settled sets, and every
 * rival line is the recorded head-to-head. Default off; dedicated loopback Closed Alpha only.
 */
type CareerLifeLocation = Pick<Location, 'pathname' | 'hostname' | 'search'>;

export function careerLifeEnabled(location: CareerLifeLocation): boolean {
  if (location.pathname !== '/playtest' || !['localhost', '127.0.0.1', '[::1]'].includes(location.hostname)) return false;
  const q = new URLSearchParams(location.search);
  return ['closedAlpha1', 'career8', 'world7'].every(flag => {
    const values = q.getAll(flag);
    return values.length === 1 && values[0] === '1';
  });
}

type Tr = (en: string, ru: string) => string;
const tr = (ru: boolean): Tr => (en, r) => ru ? r : en;
const venue = (index: number, ru: boolean) => FRONTIERS[index] ? venueName(FRONTIERS[index]!.name, ru) : '';
const cupsWon = (state: DeltaState) => DELTA_ARENA_EVENTS.filter(event => state.arenaMedals?.includes(event)).length;

export type StatusId = 'newcomer' | 'member' | 'champion' | 'crown' | 'legend';
export interface AthleteStatus {
  id: StatusId;
  title: string;
  next?: { title: string; detail: string; progress?: { value: number; max: number } };
}

/** The athlete's sporting status is the highest honour they have actually earned. */
export function athleteStatus(state: DeltaState, ru: boolean): AthleteStatus | undefined {
  const t = tr(ru);
  const cleared = state.cleared;
  if (!Number.isInteger(cleared) || cleared < 0 || cleared > FRONTIERS.length ||
      !Number.isSafeInteger(state.wins) || state.wins < 0) return undefined;
  const titleNext = (index: number) => {
    const p = titleProgress(state);
    return {
      title: t(`${venue(index, ru)} title`, `Титул: ${venue(index, ru)}`),
      detail: p.ready ? t('Title set is open', 'Титульный сет открыт')
        : t(`Club wins to the title set ${p.wins}/${p.needed}`, `Победы до титульного сета ${p.wins}/${p.needed}`),
      progress: p.ready ? undefined : { value: p.wins, max: p.needed },
    };
  };
  if (cleared === FRONTIERS.length) {
    const cups = cupsWon(state);
    if (cups >= 3) return { id: 'legend', title: t('Arena legend · all three cups', 'Легенда Арены · все три кубка'), next: careerMilestoneNext(state, ru) };
    return {
      id: 'crown', title: t(`${venue(FRONTIERS.length - 1, ru)} title holder`, `Обладатель титула: ${venue(FRONTIERS.length - 1, ru)}`),
      next: livingArenaAvailable(state)
        ? { title: t('Arena legend', 'Легенда Арены'), detail: t(`Arena cups won ${cups}/3`, `Взято кубков Арены ${cups}/3`), progress: { value: cups, max: 3 } }
        : careerMilestoneNext(state, ru),
    };
  }
  if (cleared > 0) return { id: 'champion', title: t(`${venue(cleared - 1, ru)} champion`, `Чемпион: ${venue(cleared - 1, ru)}`), next: titleNext(cleared) };
  if (state.wins > 0) return { id: 'member', title: t(`Club member · ${venue(0, ru)}`, `Игрок клуба · ${venue(0, ru)}`), next: titleNext(0) };
  return {
    id: 'newcomer', title: t('Name on the club noticeboard', 'Имя на доске клуба'),
    next: { title: t('First win', 'Первая победа'), detail: t('Any club set counts', 'Подойдёт любой клубный сет') },
  };
}

export const SET_RUNGS = [10, 25, 50, 100, 250, 500, 1000] as const;
export const WIN_RUNGS = [5, 10, 25, 50, 100, 250, 500] as const;
export const PAIR_WIN_RUNGS = [1, 3, 5, 10, 25, 50, 100] as const;
export const winsWord = (n: number, ru: boolean) => !ru ? (n === 1 ? 'win' : 'wins')
  : n % 10 === 1 && n % 100 !== 11 ? 'победа' : [2, 3, 4].includes(n % 10) && ![12, 13, 14].includes(n % 100) ? 'победы' : 'побед';
const nextRung = (rungs: readonly number[], value: number) => rungs.find(r => r > value);

export interface Milestone { id: 'sets' | 'wins'; title: string; value: number; target?: number; reached: number }

/** Counts of settled sets only. A rung is recognition, never a reward. */
export function careerMilestones(state: DeltaState, ru: boolean): Milestone[] {
  const t = tr(ru);
  const sets = Number.isSafeInteger(state.matchSeq) && state.matchSeq > 0 ? state.matchSeq : 0;
  const wins = Math.min(sets, Number.isSafeInteger(state.wins) && state.wins > 0 ? state.wins : 0);
  const reached = (rungs: readonly number[], v: number) => rungs.filter(r => r <= v).length;
  return [
    { id: 'sets', title: t('Career sets', 'Сетов в карьере'), value: sets, target: nextRung(SET_RUNGS, sets), reached: reached(SET_RUNGS, sets) },
    { id: 'wins', title: t('Career wins', 'Побед в карьере'), value: wins, target: nextRung(WIN_RUNGS, wins), reached: reached(WIN_RUNGS, wins) },
  ];
}

function careerMilestoneNext(state: DeltaState, ru: boolean): AthleteStatus['next'] {
  const t = tr(ru);
  const sets = careerMilestones(state, ru)[0]!;
  if (!sets.target) return undefined;
  return { title: t(`${sets.target} career sets`, `${sets.target} сетов в карьере`), detail: t(`Played ${sets.value}/${sets.target}`, `Сыграно ${sets.value}/${sets.target}`),
    progress: { value: sets.value, max: sets.target } };
}

export interface PartnerLine { name: string; played: number; wins: number }

/** The selected partner and the sets this pair has really played together. */
export function partnerLine(state: DeltaState): PartnerLine | undefined {
  const id = state.athlete?.selectedPartnerId;
  const partner = id ? PARTNERS_CATALOG[id] : undefined;
  if (!id || !partner) return undefined;
  const row = state.athlete.story?.pairHistory?.[id];
  const ok = row && [row.played, row.wins].every(n => Number.isSafeInteger(n) && n >= 0) && row.wins <= row.played;
  return { name: partner.name, played: ok ? row!.played : 0, wins: ok ? row!.wins : 0 };
}

export interface RivalSignature { name: string; record: SetRecord }

/** Best and toughest recorded rivalries, across every club the career reached. */
export function rivalSignatures(state: DeltaState): { best?: RivalSignature; toughest?: RivalSignature } {
  const rows: RivalSignature[] = [];
  for (const club of FRONTIERS.slice(0, Math.min(FRONTIERS.length, state.cleared + 1))) {
    for (const p of [...pairsOf(state, club.index), club.champion]) {
      const record = recordedSets(state, p.name);
      if (record) rows.push({ name: p.name, record });
    }
  }
  const best = rows.filter(r => r.record.won > 0 && r.record.won >= r.record.lost)
    .sort((a, b) => (b.record.won - b.record.lost) - (a.record.won - a.record.lost) || b.record.won - a.record.won)[0];
  const toughest = rows.filter(r => r.record.lost > r.record.won)
    .sort((a, b) => (b.record.lost - b.record.won) - (a.record.lost - a.record.won) || b.record.lost - a.record.lost)[0];
  return { best, toughest };
}

export type HistoryKind = 'first' | 'breakthrough' | 'lead' | 'level' | 'trail' | 'streak' | 'nemesis' | 'record';
export interface ResultHistory { kind: HistoryKind; text: string; milestone?: string }

const losses = (n: number, ru: boolean) => ru
  ? `${n} ${n % 10 === 1 && n % 100 !== 11 ? 'поражения' : 'поражений'}`
  : `${n} ${n === 1 ? 'loss' : 'losses'}`;

/**
 * What the saved set changed between the athlete and this pair, from the post-settlement
 * head-to-head. `won` must be the settled result; the record already includes this set.
 */
export function resultHistory(state: DeltaState, rival: string, won: boolean, ru: boolean): ResultHistory | undefined {
  const r = recordedSets(state, rival);
  if (!r || (won ? r.won < 1 : r.lost < 1)) return undefined;
  const t = tr(ru);
  const milestone = resultMilestone(state, won, ru, rival);
  if (r.played === 1) return { kind: 'first', milestone, text: won
    ? t('First recorded meeting, and the set is yours.', 'Первая учтённая встреча, и сет ваш.')
    : t('First recorded meeting. The head-to-head starts here.', 'Первая учтённая встреча. Счёт личных встреч только начался.') };
  if (won && r.won === 1) return { kind: 'breakthrough', milestone,
    text: t(`First win over them after ${losses(r.lost, false)}.`, `Первая победа над ними после ${losses(r.lost, true)}.`) };
  if (won && r.lost === 0) return { kind: 'streak', milestone,
    text: t(`${r.won} wins from ${r.won} recorded sets against them.`, `${r.won} побед в ${r.won} учтённых сетах против них.`) };
  if (!won && r.won === 0) return { kind: 'nemesis', milestone,
    text: t(`They have won all ${r.lost} recorded sets. Your answer is still open.`, `Все учтённые сеты (${r.lost}) за ними. Ответ ещё впереди.`) };
  if (won && r.won === r.lost + 1) return { kind: 'lead', milestone,
    text: t(`You take the lead in the head-to-head, ${r.won}–${r.lost}.`, `Вы выходите вперёд в личных встречах: ${r.won}–${r.lost}.`) };
  if (!won && r.won === r.lost) return { kind: 'level', milestone,
    text: t(`They pull level, ${r.won}–${r.lost}.`, `Они сравнивают счёт: ${r.won}–${r.lost}.`) };
  if (!won && r.lost === r.won + 1) return { kind: 'trail', milestone,
    text: t(`They edge ahead, ${r.lost}–${r.won}.`, `Они выходят вперёд: ${r.lost}–${r.won}.`) };
  return { kind: 'record', milestone, text: r.won > r.lost
    ? t(`Head-to-head: you lead ${r.won}–${r.lost}.`, `Личные встречи: вы ведёте ${r.won}–${r.lost}.`)
    : t(`Head-to-head: they lead ${r.lost}–${r.won}.`, `Личные встречи: они ведут ${r.lost}–${r.won}.`) };
}

/** A rung reached by exactly this set; nothing is projected. */
export function resultMilestone(state: DeltaState, won: boolean, ru: boolean, rival?: string): string | undefined {
  const t = tr(ru);
  const sets = state.matchSeq;
  if (won && (WIN_RUNGS as readonly number[]).includes(state.wins)) return t(`Career win ${state.wins}`, `Победа №${state.wins} в карьере`);
  // Cosmetic rivalry rung: reached by exactly this win, from the recorded head-to-head (rung 1 is the first-win line).
  const pair = won && rival ? recordedSets(state, rival) : undefined;
  if (pair && pair.won >= 3 && (PAIR_WIN_RUNGS as readonly number[]).includes(pair.won))
    return t(`Rivalry rung: ${pair.won} wins over ${rival}`, `Ступень соперничества: ${pair.won} ${winsWord(pair.won, true)} над ${rival}`);
  if ((SET_RUNGS as readonly number[]).includes(sets)) return t(`Career set ${sets}`, `Сет №${sets} в карьере`);
  const partner = partnerLine(state);
  if (partner && (PARTNER_SET_RUNGS as readonly number[]).includes(partner.played))
    return t(`${partner.played} sets with ${partner.name}`, `${partner.played} сетов с напарником ${partner.name}`);
  return undefined;
}
export const PARTNER_SET_RUNGS = [5, 15, 30, 75, 150, 300] as const;

export interface LegacyRival { name: string; champion: boolean; record?: SetRecord; target: number }

/**
 * After the Crown: two optional long paths on the same athlete, both read from the
 * save. Rivalries at the Crown club measure wins against each pair; the career ladder
 * counts sets and wins. Neither resets, rewards or unlocks anything.
 */
export function legacyPaths(state: DeltaState, ru: boolean): { rivals: LegacyRival[]; milestones: Milestone[]; cups: number; mastered: number } | undefined {
  if (state.cleared !== FRONTIERS.length) return undefined;
  const club = FRONTIERS[FRONTIERS.length - 1]!;
  const rivals = [...club.ordinaryRivals.map(p => ({ name: p.name, champion: false })), { name: club.champion.name, champion: true }]
    .map(p => {
      const record = recordedSets(state, p.name);
      return { ...p, record, target: nextRung(PAIR_WIN_RUNGS, record?.won ?? 0) ?? PAIR_WIN_RUNGS.at(-1)! };
    });
  return { rivals, milestones: careerMilestones(state, ru), cups: cupsWon(state), mastered: state.arenaMastery?.length ?? 0 };
}

/** Exact first-chapter lines of the approved Unfinished Final, for a fresh career only. */
export function openingHook(state: DeltaState, ru: boolean): { line: string; cta: string } | undefined {
  if (state.matchSeq !== 0 || state.wins !== 0 || state.draft || state.tour?.active) return undefined;
  const t = tr(ru);
  return {
    line: t('Elena pins your name beside an old doubles photo with a blank final score.',
      'Елена прикрепляет твоё имя рядом со старым фото пары, где пустует клетка финального счёта.'),
    cta: t('Read', 'Читать'),
  };
}

/** The approved rival quote table keys one Masters pair in the opposite order. */
export const REACTION_ALIASES: Readonly<Record<string, string>> = { 'Valeria & Tomas': 'Tomas & Valeria' };
