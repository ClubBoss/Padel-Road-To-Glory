import { ordinaryRoster, pairsOf } from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { canPlayChampion, type DeltaState } from '../w19/deltaEngine';
import { AXIS, matchIntent, venueName, type MatchChoice } from '../waveX2/waveX2Model';
import { lastMeeting, recordedSets, type SetRecord } from './worldModel';

/**
 * Living World 5: the player's season, read only from saved career facts.
 * Goals here are optional, add no rewards, and never decide eligibility: every
 * action is offered only when the existing match intent already says it is live.
 */
type Axis = 'power' | 'agility' | 'control';
const AXES: readonly Axis[] = ['power', 'agility', 'control'];

export type BondKind = 'first' | 'upper' | 'nemesis' | 'rivalry';
export interface RivalBond { kind: BondKind; label: string; line: string }

/** How the saved head-to-head reads as a relationship. Absent without recorded sets. */
export function rivalBond(state: DeltaState, name: string, ru: boolean): RivalBond | undefined {
  const r = recordedSets(state, name);
  if (!r) return undefined;
  const t = (en: string, russian: string) => ru ? russian : en;
  if (r.played === 1) return {
    kind: 'first', label: t('First recorded meeting', 'Первая учтённая встреча'),
    line: r.won ? t('You took the only recorded set.', 'Единственный учтённый сет за вами.')
      : t('They took the only recorded set.', 'Единственный учтённый сет за ними.'),
  };
  if (r.won === 0) return {
    kind: 'nemesis', label: t('They have your number', 'Неудобный соперник'),
    line: t(`They have won all ${r.lost} recorded sets.`, `Все учтённые сеты (${r.lost}) за ними.`),
  };
  if (r.lost === 0) return {
    kind: 'upper', label: t('You have their number', 'Вы их раскусили'),
    line: t(`You have won all ${r.won} recorded sets.`, `Все учтённые сеты (${r.won}) за вами.`),
  };
  // 3.0 TEST: a lopsided long record is not "a real rivalry" (e.g. 296–4 after the Crown).
  if (state.archive?.incremental3V1 === 1 && r.played >= 10 && Math.max(r.won, r.lost) >= 4 * Math.min(r.won, r.lost)) return r.won > r.lost
    ? { kind: 'upper', label: t('You dominate this pairing', 'Вы доминируете в этой паре'), line: t(`You lead ${r.won}–${r.lost} in recorded sets.`, `Вы ведёте ${r.won}–${r.lost} по учтённым сетам.`) }
    : { kind: 'nemesis', label: t('They dominate this pairing', 'Они доминируют в этой паре'), line: t(`They lead ${r.lost}–${r.won} in recorded sets.`, `Они ведут ${r.lost}–${r.won} по учтённым сетам.`) };
  return {
    kind: 'rivalry', label: t('A real rivalry', 'Настоящее соперничество'),
    line: r.won > r.lost ? t(`Both sides have won sets; you lead ${r.won}–${r.lost}.`, `Сеты брали обе стороны; вы ведёте ${r.won}–${r.lost}.`)
      : r.won < r.lost ? t(`Both sides have won sets; they lead ${r.lost}–${r.won}.`, `Сеты брали обе стороны; они ведут ${r.lost}–${r.won}.`)
        : t(`Both sides have won sets; level at ${r.won}–${r.lost}.`, `Сеты брали обе стороны; счёт равный ${r.won}–${r.lost}.`),
  };
}

export type TwistKind = 'breakthrough' | 'lead' | 'level' | 'streak';
export interface Twist { kind: TwistKind; name: string; text: string }

/** What the set you just saved changed between you and that pair. Only the current
 * receipt counts; club titles keep their own title moment. */
export function latestTwist(state: DeltaState, ru: boolean): Twist | undefined {
  const name = state.last?.match?.opponentName;
  if (!name || state.draft || FRONTIERS.some(f => f.champion.name === name)) return undefined;
  const last = lastMeeting(state, name);
  const r = recordedSets(state, name);
  if (!last || !r) return undefined;
  const t = (en: string, russian: string) => ru ? russian : en;
  if (last.won && r.won === 1 && r.lost >= 1) return { kind: 'breakthrough', name,
    text: t(`First recorded win over ${name} · prior recorded losses: ${r.lost}`, `Первая учтённая победа над ${name} · учтено поражений: ${r.lost}`) };
  if (last.won && r.lost >= 1 && r.won === r.lost + 1) return { kind: 'lead', name,
    text: t(`You took the lead against ${name}, ${r.won}–${r.lost}`, `Вы вышли вперёд против ${name}: ${r.won}–${r.lost}`) };
  if (!last.won && r.won >= 1 && r.won === r.lost) return { kind: 'level', name,
    text: t(`${name} pulled level, ${r.won}–${r.lost}`, `${name} сравняли счёт: ${r.won}–${r.lost}`) };
  if (last.won && r.won >= 3 && r.lost === 0) return { kind: 'streak', name,
    text: t(`${r.won} wins from ${r.won} recorded sets against ${name}`, `${r.won} побед в ${r.won} учтённых сетах против ${name}`) };
  return undefined;
}

/** A pair's sporting identity from the circuit's own ratings: its strongest side. */
export function rivalStrength(name: string, ru: boolean): string | undefined {
  for (const club of FRONTIERS) {
    const pair = [...ordinaryRoster(club.index, true), club.champion].find(p => p.name === name);
    if (!pair) continue;
    const axes = pair.axes as Partial<Record<Axis, number>>;
    const values = AXES.map(a => axes[a]).filter((v): v is number => Number.isFinite(v));
    if (values.length !== AXES.length) return undefined;
    const top = Math.max(...values);
    return AXES.filter(a => axes[a] === top).map(a => AXIS[ru ? 'ru' : 'en'][a]).join(' / ');
  }
  return undefined;
}

/** Every pair of a reached club has a recorded set won against it. A third pair leaves with the title: unbeaten then, it cannot be met again and does not count. */
export function cleanSweep(state: DeltaState, index: number): boolean {
  const club = FRONTIERS[index];
  if (!club || index > state.cleared) return false;
  return [...(index === state.cleared ? pairsOf(state, index) : club.ordinaryRivals), club.champion].every(p => (recordedSets(state, p.name)?.won ?? 0) > 0);
}

/** What a closed club remembers: the pairs you beat and any that stayed unbeaten. */
export function clubLegacy(state: DeltaState, index: number): { beaten: number; total: number; unbeaten: string[] } | undefined {
  const club = FRONTIERS[index];
  if (!club || index >= state.cleared) return undefined;
  const pairs = [...pairsOf(state, index), club.champion].map(p => p.name);
  const unbeaten = pairs.filter(name => !((recordedSets(state, name)?.won ?? 0) > 0));
  return { beaten: pairs.length - unbeaten.length, total: pairs.length, unbeaten };
}

export type GoalId = 'meet' | 'beat' | 'answer';
export interface SeasonGoal {
  id: GoalId;
  title: string;
  detail: string;
  done: boolean;
  progress?: { value: number; max: number };
  /** Only a choice the current match intent already reports as live. */
  pick?: MatchChoice;
  pickName?: string;
}

export interface SeasonView {
  venue: string;
  clubIndex: number;
  goals: SeasonGoal[];
  twist?: Twist;
}

const live = (state: DeltaState, pick: MatchChoice) =>
  !state.draft && !state.tour?.active && matchIntent(state, pick)?.live === true;

function ordinaryPick(state: DeltaState, name: string): MatchChoice | undefined {
  const pick: MatchChoice = { kind: 'ordinary', name };
  return live(state, pick) ? pick : undefined;
}

function titlePick(state: DeltaState): MatchChoice | undefined {
  const pick: MatchChoice = { kind: 'title' };
  return canPlayChampion(state) && live(state, pick) ? pick : undefined;
}

export function seasonView(state: DeltaState, ru: boolean): SeasonView | undefined {
  if (!Number.isInteger(state.cleared) || state.cleared < 0 || state.cleared >= FRONTIERS.length) return undefined;
  const t = (en: string, r: string) => ru ? r : en;
  const club = FRONTIERS[state.cleared]!;
  const venue = venueName(club.name, ru);
  const pairs = [...pairsOf(state, state.cleared).map(p => ({ name: p.name, champion: false })), { name: club.champion.name, champion: true }]
    .map(p => ({ ...p, rec: recordedSets(state, p.name) as SetRecord | undefined }));
  const title = titlePick(state);
  const pickFor = (p: { name: string; champion: boolean }) => p.champion ? title : ordinaryPick(state, p.name);
  const first = <T,>(rows: T[], fn: (row: T) => MatchChoice | undefined) => {
    for (const row of rows) { const pick = fn(row); if (pick) return { row, pick }; }
    return undefined;
  };

  const goals: SeasonGoal[] = [];
  const met = pairs.filter(p => p.rec).length;
  const meet = first(pairs.filter(p => !p.rec), pickFor);
  const onlyChampions = met === pairs.length - 1 && !pairs.at(-1)!.rec;
  goals.push({
    id: 'meet', done: met === pairs.length,
    title: t(`Play every pair at ${venue}`, `Сыграть со всеми парами: ${venue}`),
    detail: t(`Pairs with recorded sets ${met}/${pairs.length}`, `Пар с учтёнными сетами ${met}/${pairs.length}`) +
      (onlyChampions ? t(' · the champions play only the title set', ' · чемпионы играют только титульный сет') : ''),
    progress: { value: met, max: pairs.length },
    pick: meet?.pick, pickName: meet?.row.name,
  });

  const beaten = pairs.filter(p => (p.rec?.won ?? 0) > 0).length;
  // Prefer the pair that has beaten you: the answer is the point of the goal.
  const toBeat = pairs.filter(p => !(p.rec?.won ?? 0)).sort((a, b) => (b.rec?.lost ?? 0) - (a.rec?.lost ?? 0));
  const beat = first(toBeat, pickFor);
  goals.push({
    id: 'beat', done: beaten === pairs.length,
    title: t('Win a set against every pair here', 'Выиграть сет у каждой пары клуба'),
    detail: beaten === pairs.length ? t('Clean sweep · the World Book keeps it', 'Все пары обыграны · это останется в книге мира')
      : t(`Pairs beaten ${beaten}/${pairs.length} · closes when you take the title`, `Обыграно пар ${beaten}/${pairs.length} · цель закроется с титулом`),
    progress: { value: beaten, max: pairs.length },
    pick: beat?.pick, pickName: beat?.row.name,
  });

  const behind = pairs.filter(p => p.rec && p.rec.lost > p.rec.won)
    .sort((a, b) => (b.rec!.lost - b.rec!.won) - (a.rec!.lost - a.rec!.won));
  if (behind.length) {
    const answer = first(behind, pickFor);
    const worst = answer?.row ?? behind[0]!;
    goals.push({
      id: 'answer', done: false,
      title: t(`Even the score with ${worst.name}`, `Сравнять счёт с ${worst.name}`),
      detail: t(`They lead ${worst.rec!.lost}–${worst.rec!.won} in recorded sets`, `Они ведут ${worst.rec!.lost}–${worst.rec!.won} по учтённым сетам`),
      pick: answer?.pick, pickName: answer?.row.name,
    });
  }

  return { venue, clubIndex: state.cleared, goals, twist: latestTwist(state, ru) };
}
