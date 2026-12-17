import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, deltaFrontier, deltaTourUnlocked, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import { getUniverseStory } from '../livingUniverse/universeStory';
import { ARENA_NAMES, livingArenaAvailable, rematchSelection, styleTail, venueName } from '../waveX2/waveX2Model';

/**
 * Living World (world7) is a read-only lens on facts the career already saved.
 * CareerWorld only tracks sets after import, so a missing row means "no recorded
 * sets", never "never met" and never a loss. Nothing here unlocks, rewards or
 * decides eligibility.
 */
export function livingWorldEnabled(search: string): boolean {
  return new URLSearchParams(search).get('world7') === '1';
}

export interface SetRecord { played: number; won: number; lost: number }

export function recordedSets(state: DeltaState, name: string | undefined): SetRecord | undefined {
  const rivals = state.world?.rivals;
  if (!name || !rivals || !Object.hasOwn(rivals, name)) return undefined;
  const row = rivals[name];
  if (!row || !Number.isSafeInteger(row.played) || !Number.isSafeInteger(row.won) ||
    row.played < 1 || row.won < 0 || row.won > row.played) return undefined;
  return { played: row.played, won: row.won, lost: row.played - row.won };
}

export type MeetingTone = 'none' | 'lead' | 'trail' | 'level';

export interface Meeting {
  tone: MeetingTone;
  label: string;
  text: string;
  /** Only when the saved last receipt shows this pair won the player's most recent set. */
  answer?: string;
}

export function meeting(state: DeltaState, name: string | undefined, ru: boolean): Meeting | undefined {
  if (!name) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const rec = recordedSets(state, name);
  const last = state.last?.match;
  const answer = last && last.opponentName === name && last.winner === 'opponent_pair'
    ? t('They took your last set', 'Они взяли ваш последний сет') : undefined;
  if (!rec) return { tone: 'none', label: t('Head-to-head', 'Личные встречи'), text: t('No recorded sets yet', 'Пока нет учтённых сетов'), answer };
  const label = t('Rematch', 'Реванш');
  if (rec.won > rec.lost) return { tone: 'lead', label, text: t(`You lead ${rec.won}–${rec.lost} in recorded sets`, `Вы ведёте ${rec.won}–${rec.lost} по учтённым сетам`), answer };
  if (rec.won < rec.lost) return { tone: 'trail', label, text: t(`They lead ${rec.lost}–${rec.won} in recorded sets`, `Они ведут ${rec.lost}–${rec.won} по учтённым сетам`), answer };
  return { tone: 'level', label, text: t(`Level at ${rec.won}–${rec.lost} in recorded sets`, `Счёт равный: ${rec.won}–${rec.lost} по учтённым сетам`), answer };
}

const SCHOOL_IDS = ['tide', 'slipstream', 'kiln', 'bedrock'] as const;
export type SchoolId = typeof SCHOOL_IDS[number];

export interface WorldPair { name: string; style?: string; champion: boolean; record?: SetRecord }
export interface WorldClub {
  index: number;
  venue: string;
  school: { id: SchoolId; name: string; focus: string };
  status: 'won' | 'current' | 'locked';
  /** Locked clubs keep their pairs unseen until the career reaches them. */
  pairs: WorldPair[];
  met: number;
}

export function worldBook(state: DeltaState, ru: boolean): WorldClub[] {
  const story = getUniverseStory(ru ? 'ru' : 'en');
  return FRONTIERS.map((club, index) => {
    const status: WorldClub['status'] = index < state.cleared ? 'won' : index === state.cleared ? 'current' : 'locked';
    const id = SCHOOL_IDS[index] ?? 'bedrock';
    const school = story.schools.find(s => s.id === id)!;
    const pairs = status === 'locked' ? [] : [...club.ordinaryRivals.map(p => ({ p, champion: false })), { p: club.champion, champion: true }]
      .map(({ p, champion }) => ({ name: p.name, style: styleTail(p.style, ru), champion, record: recordedSets(state, p.name) }));
    return {
      index,
      venue: venueName(club.name, ru),
      school: { id, name: school.name, focus: school.philosophy.split(':')[0]!.trim() },
      status,
      pairs,
      met: pairs.filter(p => p.record).length,
    };
  });
}

export interface AfterCrownItem {
  id: string;
  kind: 'rival' | 'cup' | 'tour';
  done: boolean;
  title: string;
  detail: string;
}

/** P06: optional goals drawn only from saved history after all four club titles. */
export function afterCrown(state: DeltaState, ru: boolean): AfterCrownItem[] | undefined {
  if (state.cleared !== FRONTIERS.length) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const names = ARENA_NAMES[ru ? 'ru' : 'en'];
  const items: AfterCrownItem[] = [];
  // Older opponents remain in the World Book, not a promised rematch.
  const club = deltaFrontier(state);
  const trailing = club.ordinaryRivals.flatMap(p => {
    const rec = recordedSets(state, p.name);
    return rec && rec.lost > rec.won && rematchSelection(state, { rival: p.name }, true)
      ? [{ name: p.name, venue: venueName(club.name, ru), rec }] : [];
  }).sort((a, b) => (b.rec.lost - b.rec.won) - (a.rec.lost - a.rec.won)).slice(0, 3);
  for (const row of trailing) items.push({
    id: `rival:${row.name}`, kind: 'rival', done: false,
    title: t(`Even the score with ${row.name}`, `Сравнять счёт с ${row.name}`),
    detail: t(`${row.venue} · recorded sets ${row.rec.won}–${row.rec.lost}`, `${row.venue} · учтённые сеты ${row.rec.won}–${row.rec.lost}`),
  });
  const arenaOpen = livingArenaAvailable(state);
  for (const event of DELTA_ARENA_EVENTS as readonly DeltaArenaEvent[]) {
    const medal = Boolean(state.arenaMedals?.includes(event));
    const mastered = Boolean(state.arenaMastery?.includes(event));
    items.push({
      id: `cup:${event}`, kind: 'cup', done: mastered,
      title: names[event],
      detail: mastered ? t('Won · objective earned', 'Взят · цель выполнена')
        : !arenaOpen
          ? medal ? t('Won · Arena entry unavailable', 'Взят · вход на Арену недоступен')
            : t('Locked · Arena entry unavailable', 'Закрыт · вход на Арену недоступен')
          : medal ? t('Won · optional objective still open', 'Взят · необязательная цель ещё открыта')
            : t('Not won yet', 'Ещё не взят'),
    });
  }
  if (deltaTourUnlocked(state)) {
    const done = state.tour?.completed ?? { styles: 0, mastery: 0 };
    const tours: Array<['styles' | 'mastery', string]> = [['styles', t('Styles tour', 'Тур стилей')], ['mastery', t('Mastery tour', 'Тур мастерства')]];
    for (const [format, title] of tours) items.push({
      id: `tour:${format}`, kind: 'tour', done: done[format] > 0, title,
      detail: done[format] > 0 ? t(`Completed ${done[format]}×`, `Пройден ${done[format]}×`) : t('Not completed yet', 'Ещё не пройден'),
    });
  }
  return items;
}
