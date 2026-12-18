import { ARCHIVE_SLOTS, archiveModel } from '../bplus/archive';
import { AXES, DEVELOPMENT_CAP, effortProgress, homeEffort, type EffortCurve } from '../v10c/development';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';

export type JourneyPhase = 'early' | 'intermediate' | 'advanced';
export type JourneyObjective = Readonly<{
  id: string;
  kind: 'attribute' | 'kit' | 'career';
  have: number;
  need: number;
  /** Attribute goals: free Home drills to reach the next rank at the base (unpaid) yield. */
  axis?: Axis;
  drills?: number;
  en: string;
  ru: string;
}>;
type Axis = typeof AXES[number];

const LADDER = [3, 6, 10, 15, 20, DEVELOPMENT_CAP] as const;
const NAME: Record<'en' | 'ru', Record<Axis, string>> = {
  en: { power: 'Power', agility: 'Agility', control: 'Control' },
  ru: { power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
};
const stepFor = (rank: number) => LADDER.find(step => step > rank) ?? DEVELOPMENT_CAP;
const GRADED = new Set(['rare', 'epic', 'legendary']);

/** Where the athlete is, from persisted career records only. Display-only: nothing here grants or unlocks. */
export function journeyPhase(state: DeltaState): JourneyPhase {
  if (state.cleared >= FRONTIERS.length || state.titles > 0) return 'advanced';
  return state.cleared >= 1 ? 'intermediate' : 'early';
}

/**
 * Up to three open objectives that differ by phase, each backed by an existing record
 * (axis ranks, owned/worn archive items, cleared frontiers, titles). Completed ones drop out.
 */
export function developmentJourney(state: DeltaState, curve?: EffortCurve): { phase: JourneyPhase; objectives: JourneyObjective[] } {
  const phase = journeyPhase(state);
  const ranks = AXES.map(axis => ({ axis, rank: state.athlete.axes[axis] }));
  const weakest = [...ranks].sort((a, b) => a.rank - b.rank || AXES.indexOf(a.axis) - AXES.indexOf(b.axis))[0]!;
  const strongest = [...ranks].sort((a, b) => b.rank - a.rank || AXES.indexOf(a.axis) - AXES.indexOf(b.axis))[0]!;
  const archive = state.archive;
  const worn = archive ? ARCHIVE_SLOTS.filter(slot => archive.equipped[slot]).length : 0;
  const gradedWorn = archive ? ARCHIVE_SLOTS.filter(slot => {
    const id = archive.equipped[slot];
    return id && GRADED.has(archiveModel(id).grade);
  }).length : 0;
  const spareOwned = archive ? archive.owned.filter(id => archive.equipped[archiveModel(id).slot] !== id).length : 0;
  const list: JourneyObjective[] = [];
  const raise = (id: string, row: { axis: Axis; rank: number }, kind: string): JourneyObjective => {
    const need = stepFor(row.rank);
    let drills: number | undefined;
    if (state.development && row.rank < DEVELOPMENT_CAP) {
      const { effort, goal } = effortProgress(state, row.axis, curve), base = homeEffort(state, row.axis);
      if (goal > effort && base > 0) drills = Math.ceil((goal - effort) / base);
    }
    return { id, kind: 'attribute', axis: row.axis, ...(drills ? { drills } : {}), have: row.rank, need,
      en: `${kind} ${NAME.en[row.axis]} to rank ${need}`, ru: `${kind === 'Raise' ? 'Поднять' : 'Углубить'}: ${NAME.ru[row.axis]} до ранга ${need}` };
  };
  if (phase === 'early') {
    list.push({ id: 'first-win', kind: 'career', have: Math.min(1, state.wins), need: 1,
      en: 'Win your first set', ru: 'Выиграть первый сет' });
    list.push(raise('lift-weakest', weakest, 'Raise'));
    if (archive) list.push({ id: 'second-item', kind: 'kit', have: Math.min(1, spareOwned), need: 1,
      en: 'Own one spare item you could switch to', ru: 'Получить запасную вещь для смены' });
  } else if (phase === 'intermediate') {
    // Two lawful directions at once: deepen the strength or shore up the gap.
    list.push(raise('deepen-strongest', strongest, 'Deepen'));
    if (weakest.axis !== strongest.axis) list.push(raise('lift-weakest', weakest, 'Raise'));
    list.push({ id: 'next-frontier', kind: 'career', have: state.cleared, need: Math.min(FRONTIERS.length, state.cleared + 1),
      en: 'Clear the next club frontier', ru: 'Пройти следующую ступень клуба' });
    if (archive) list.push({ id: 'full-kit', kind: 'kit', have: worn, need: ARCHIVE_SLOTS.length,
      en: 'Wear gear in all six slots', ru: 'Надеть вещи во всех шести слотах' });
  } else {
    if (archive) list.push({ id: 'graded-kit', kind: 'kit', have: gradedWorn, need: ARCHIVE_SLOTS.length,
      en: 'Wear rare-or-better gear in every slot', ru: 'Надеть редкие и лучше вещи во всех слотах' });
    list.push(raise('deepen-strongest', strongest, 'Deepen'));
    const total = ranks.reduce((s, r) => s + r.rank, 0);
    list.push({ id: 'all-capped', kind: 'attribute', have: total, need: DEVELOPMENT_CAP * AXES.length,
      en: 'Develop every axis to the cap', ru: 'Довести все оси до предела' });
    list.push({ id: 'titles', kind: 'career', have: state.titles, need: state.titles + 1,
      en: 'Win another title', ru: 'Выиграть ещё один титул' });
  }
  return { phase, objectives: list.filter(o => o.have < o.need).slice(0, 3) };
}
