import { pairsOf } from '../liveSettlement/threePairRoster';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import { titleChapter } from '../livingCareerV05/livingV05';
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

export function recordedSets(state: Pick<DeltaState, 'world'>, name: string | undefined): SetRecord | undefined {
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
  /** Only for the same pair’s exact current set, never a guessed Live or older result. */
  answer?: string;
}

export function meeting(state: DeltaState, name: string | undefined, ru: boolean): Meeting | undefined {
  if (!name) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const rec = recordedSets(state, name);
  const label = t('Head-to-head', 'Личные встречи');
  if (!rec) return { tone: 'none', label, text: t('No recorded sets yet', 'Пока нет учтённых сетов') };
  const latest = lastMeeting(state, name);
  const answer = latest && (latest.won ? rec.won > 0 : rec.lost > 0)
    ? latest.won
      ? t(`Last set together · Won ${latest.score}`, `Последний сет с ними · Победа ${latest.score}`)
      : t(`Last set together · Lost ${latest.score}`, `Последний сет с ними · Поражение ${latest.score}`)
    : undefined;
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
  /** Sum of recorded sets against this club's pairs; absent when none are recorded. */
  record?: SetRecord;
}

export function worldBook(state: DeltaState, ru: boolean): WorldClub[] {
  const story = getUniverseStory(ru ? 'ru' : 'en');
  return FRONTIERS.map((club, index) => {
    const status: WorldClub['status'] = index < state.cleared ? 'won' : index === state.cleared ? 'current' : 'locked';
    const id = SCHOOL_IDS[index] ?? 'bedrock';
    const school = story.schools.find(s => s.id === id)!;
    const pairs = status === 'locked' ? [] : [...pairsOf(state, index).map(p => ({ p, champion: false })), { p: club.champion, champion: true }]
      .map(({ p, champion }) => ({ name: p.name, style: styleTail(p.style, ru), champion, record: recordedSets(state, p.name) }));
    return {
      index,
      venue: venueName(club.name, ru),
      school: { id, name: school.name, focus: school.philosophy.split(':')[0]!.trim() },
      status,
      pairs,
      met: pairs.filter(p => p.record).length,
      record: clubRecord(pairs),
    };
  });
}

/** The latest earned title opened the current club; the older receipt may
 * outlive the title result card, but never unlocks or retells a new chapter. */
export function earnedClubArrival(state: DeltaState, club: WorldClub, ru: boolean, live?: LiveMatchRecord): { from: string; chapter: number } | undefined {
  if (club.status !== 'current' || club.index !== state.cleared || club.index < 1 || state.draft || state.tour?.active) return;
  const prior = FRONTIERS[club.index - 1];
  const awards = state.archive?.cases.filter(c => c.kind === 'earned' && c.milestone === `milestone:title:${club.index}`);
  if (!prior || awards?.length !== 1) return;
  const award = awards[0]!;
  if (!Number.isSafeInteger(award.seq) || award.seq < 1 || award.seq > state.matchSeq || award.tier !== club.index) return;
  if (award.seq === state.matchSeq && (titleMoment(state, ru)?.kind === 'won' || liveTitleWinMoment(state, ru, live))) return;
  const chapter = titleChapter(state, club.index - 1);
  if (chapter !== undefined) return { from: venueName(prior.name, ru), chapter };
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

/** Place flavour for a club, from the approved school companion. Only for clubs the career has reached. */
export function clubPlace(index: number, ru: boolean): string | undefined {
  const id = SCHOOL_IDS[index];
  return id ? getUniverseStory(ru ? 'ru' : 'en').schools.find(s => s.id === id)?.artDirection : undefined;
}

export interface LastMeeting { won: boolean; score: string }

/** The saved last receipt, only when it is against this pair and is the current set. */
export function lastMeeting(state: DeltaState, name: string): LastMeeting | undefined {
  const m = state.last?.match;
  if (!m || m.opponentName !== name || m.seed !== `${state.athlete.createdAtMs}:delta:${state.matchSeq}` ||
    (m.winner !== 'player_pair' && m.winner !== 'opponent_pair')) return undefined;
  const f = m.finalScore;
  if (!f || !Number.isSafeInteger(f.gamesPlayer) || !Number.isSafeInteger(f.gamesOpponent) ||
    f.gamesPlayer < 0 || f.gamesOpponent < 0 ||
    (m.winner === 'player_pair' ? f.gamesPlayer <= f.gamesOpponent : f.gamesOpponent <= f.gamesPlayer)) return undefined;
  return { won: m.winner === 'player_pair', score: `${f.gamesPlayer}–${f.gamesOpponent}` };
}

export interface TitleMoment {
  kind: 'won' | 'lost';
  clubIndex: number;
  venue: string;
  opponent: string;
  score: string;
  record?: SetRecord;
  next?: { index: number; venue: string; school: string };
}

function wonTitleMoment(clubIndex: number, opponent: string, score: string, ru: boolean): TitleMoment | undefined {
  const club = FRONTIERS[clubIndex];
  if (!club || club.champion.name !== opponent) return;
  const nextClub = FRONTIERS[clubIndex + 1];
  const nextSchool = nextClub && getUniverseStory(ru ? 'ru' : 'en').schools.find(s => s.id === SCHOOL_IDS[clubIndex + 1]);
  return {
    kind: 'won', clubIndex, venue: venueName(club.name, ru), opponent, score,
    next: nextClub && nextSchool ? { index: clubIndex + 1, venue: venueName(nextClub.name, ru), school: nextSchool.name } : undefined,
  };
}

/**
 * A title-set moment derived from the saved last receipt, with the same guard the
 * season ladder uses for its clincher line. A lost title set says only that this
 * set was lost; it never claims the series or the title is decided.
 */
export function titleMoment(state: DeltaState, ru: boolean): TitleMoment | undefined {
  const last = state.last;
  if (!last || state.draft || last.arenaEvent || !last.champion) return undefined;
  const m = last.match;
  if (m.seed !== state.athlete.createdAtMs + ':delta:' + state.matchSeq) return undefined;
  const score = lastMeeting(state, m.opponentName)?.score;
  if (!score) return undefined;
  if (last.advanced && m.winner === 'player_pair') {
    return wonTitleMoment(state.cleared - 1, m.opponentName, score, ru);
  }
  if (!last.advanced && m.winner === 'opponent_pair') {
    const club = FRONTIERS[state.cleared];
    if (!club || club.champion.name !== m.opponentName) return undefined;
    return { kind: 'lost', clubIndex: state.cleared, venue: venueName(club.name, ru), opponent: m.opponentName, score, record: recordedSets(state, m.opponentName) };
  }
  return undefined;
}

/** Only promote the host's latest committed Live club result when that exact
 * set advanced the frontier and earned the unique existing title milestone.
 * A set win in an unfinished title series is not a title. */
export function liveTitleWinMoment(state: DeltaState, ru: boolean, live: LiveMatchRecord | undefined): TitleMoment | undefined {
  if (!live || !Number.isSafeInteger(state.matchSeq) || state.matchSeq < 1 || state.last || state.draft ||
      state.tour?.active || state.archive?.mode !== 'sport-stable' ||
      live.scale !== CONVERGENCE_SCALE || !live.setup.champion || live.setup.bo3Leg ||
      live.setup.seq !== state.matchSeq || live.setup.frontierIndex + 1 !== state.cleared ||
      live.slot !== state.athlete.createdAtMs + ':delta:' + state.matchSeq || live.setup.seed !== live.slot ||
      live.outcome.winner !== 'near') return;
  const score = live.outcome.finalScore;
  if (!score || score.setsWonPlayer !== 1 || score.setsWonOpponent !== 0 ||
      !Number.isSafeInteger(score.gamesPlayer) || !Number.isSafeInteger(score.gamesOpponent) ||
      score.gamesOpponent < 0 || score.gamesPlayer <= score.gamesOpponent) return;
  const awards = state.archive.cases.filter(c => c.kind === 'earned' && c.milestone === `milestone:title:${state.cleared}`);
  if (awards.length !== 1 || awards[0]!.seq !== state.matchSeq || awards[0]!.tier !== state.cleared) return;
  return wonTitleMoment(live.setup.frontierIndex, live.setup.rivalName, `${score.gamesPlayer}–${score.gamesOpponent}`, ru);
}

/** The active career host already binds this to its committed latest receipt.
 * The Live path intentionally does not populate the canonical state.last.
 */
export function liveTitleLossMoment(state: DeltaState, ru: boolean, live: LiveMatchRecord | undefined): TitleMoment | undefined {
  if (!live || state.matchSeq < 1 || state.last || state.draft || state.tour?.active || state.archive?.mode !== 'sport-stable' ||
      live.scale !== CONVERGENCE_SCALE || !live.setup.champion || live.setup.bo3Leg ||
      live.setup.seq !== state.matchSeq || live.setup.frontierIndex !== state.cleared ||
      live.slot !== state.athlete.createdAtMs + ':delta:' + state.matchSeq || live.setup.seed !== live.slot ||
      live.outcome.winner !== 'far') return;
  const club = FRONTIERS[state.cleared];
  const score = live.outcome.finalScore;
  if (!club || club.champion.name !== live.setup.rivalName ||
      score.setsWonPlayer !== 0 || score.setsWonOpponent !== 1) return;
  return {kind:'lost', clubIndex:state.cleared, venue:venueName(club.name,ru), opponent:club.champion.name,
    score:`${score.gamesPlayer}–${score.gamesOpponent}`, record:recordedSets(state,club.champion.name)};
}

export interface Honours { clubs: boolean[]; cups: Array<{ event: DeltaArenaEvent; won: boolean; mastered: boolean }> }

/** The career at a glance: earned club titles and Arena cups, nothing projected. */
export function honours(state: DeltaState): Honours {
  return {
    clubs: FRONTIERS.map((_, i) => i < state.cleared),
    cups: (DELTA_ARENA_EVENTS as readonly DeltaArenaEvent[]).map(event => ({
      event, won: Boolean(state.arenaMedals?.includes(event)), mastered: Boolean(state.arenaMastery?.includes(event)),
    })),
  };
}

function clubRecord(pairs: WorldPair[]): SetRecord | undefined {
  const rows = pairs.map(p => p.record).filter((r): r is SetRecord => Boolean(r));
  if (!rows.length) return undefined;
  return rows.reduce((a, r) => ({ played: a.played + r.played, won: a.won + r.won, lost: a.lost + r.lost }), { played: 0, won: 0, lost: 0 });
}
