import { axes, permanentRank, type Axis, type RpgState } from '../../lib/legacies/progression';
import { courtValue } from '../careerWorld/CourtEffect';
import { formOf, ordinaryAthlete, type CourtAthlete, type CourtForm } from '../careerWorld/courtNumbers';
import { livingLevel } from '../livingHome/rules';
import type { DeltaState } from '../w19/deltaEngine';

/**
 * What each athlete attribute does on court, read from the same reference shot the match law uses (courtNumbers.ts).
 * Three different things stay apart: the trained level, the permanent ★ rank (the only thing techniques read)
 * and equipment, which adds on court and never raises a level or a rank. Presentation only.
 */
type Row = 'shot' | 'run' | 'spread' | 'saved';
export const COURT_ROW: Readonly<Record<Axis, Row>> = { power: 'shot', agility: 'run', control: 'spread', endurance: 'saved' };
/** `plus`: how one value of this row reads in a sentence. */
const ROW: Readonly<Record<Row, { name: string; unit: string; scale: number; digits: number }>> = {
  shot: { name: 'Drive', unit: ' m/s', scale: 1, digits: 1 },
  run: { name: 'Running', unit: ' m/s', scale: 1, digits: 2 },
  spread: { name: 'Scatter', unit: ' cm', scale: 100, digits: 0 },
  saved: { name: 'Tiring', unit: '%', scale: -100, digits: 0 },
};

/** One court quality as the player reads it: "22.4 m/s", "±31 cm", "−9%" tiring. */
export function courtText(axis: Axis, form: CourtForm, other?: CourtForm): string {
  const row = COURT_ROW[axis], value = courtValue(row, form[row], false, other?.[row]);
  return value.replace('-', '−') + ROW[row].unit;
}

export type CourtShift = Readonly<{ axis: Axis; name: string; from: string; to: string; better: boolean }>;
/** The visible change of one court quality between two athletes, or nothing when the court would not notice. */
export function courtShift(axis: Axis, before: CourtAthlete, after: CourtAthlete): CourtShift | undefined {
  const a = formOf(before), b = formOf(after), row = COURT_ROW[axis], change = b[row] - a[row];
  if (Math.abs(change) < 1e-9) return undefined;
  const from = courtText(axis, a, b), to = courtText(axis, b, a);
  // Below the last shown digit there is nothing a player could check, so nothing is claimed.
  return from === to ? undefined : { axis, name: ROW[row].name, from, to, better: row === 'spread' ? change < 0 : change > 0 };
}
/** Everything the court notices, the chosen attribute first. A skill point also leans the other qualities a little
 * (depthLaw.ts `talentLean`), so what goes down is told next to what goes up. */
export const courtShifts = (first: Axis, before: CourtAthlete, after: CourtAthlete): readonly CourtShift[] =>
  [first, ...axes.filter(a => a !== first)].flatMap(a => courtShift(a, before, after) ?? []);
/** "Scatter ±35 → ±33 cm": the unit is said once; a percentage keeps both signs readable. */
export const shiftLine = (s: CourtShift) => `${s.name} ${s.from.replace(/ (m\/s|cm)$/, '')} → ${s.to}`;

/** What the worn equipment alone adds to one court quality, e.g. "+0.4 m/s". */
export function gearShare(axis: Axis, bare: CourtForm, worn: CourtForm): string | undefined {
  const row = COURT_ROW[axis], { scale, digits, unit } = ROW[row], raw = (worn[row] - bare[row]) * scale;
  if (Math.abs(raw) < 1e-9) return undefined;
  let d = digits; while (d < 3 && !Number(Math.abs(raw).toFixed(d))) d++;
  return Number(Math.abs(raw).toFixed(d)) ? `${raw > 0 ? '+' : '−'}${Math.abs(raw).toFixed(d)}${unit}` : undefined;
}

export type AttributeReadout = Readonly<{
  axis: Axis;
  /** The number the athlete cards show: trained level plus ★ rank; for Living Endurance, its trained level. */
  value: number;
  /** The trained level alone: what training raises, exercise cards show and titles ask for. */
  level: number;
  /** ★ permanent rank: skill points plus mastery training (and, for Living Endurance, skipping rope). */
  rank: number;
  court: string;
  gear?: string;
}>;
/** The four attributes of the athlete who plays the next set. */
export function attributeReadout(state: DeltaState, rpg: RpgState): Readonly<Record<Axis, AttributeReadout>> {
  const worn = formOf(ordinaryAthlete(state, rpg)), bare = formOf(ordinaryAthlete(state, rpg, {}));
  return Object.fromEntries(axes.map(axis => {
    const rank = permanentRank(rpg, axis), gear = gearShare(axis, bare, worn);
    const level = axis !== 'endurance' ? state.athlete.axes[axis] : state.livingV1 ? livingLevel(state, axis) : 0;
    const value = axis !== 'endurance' ? level + rank : state.livingV1 ? level : rank;
    return [axis, { axis, value, level, rank, court: courtText(axis, worn), ...(gear ? { gear } : {}) }];
  })) as Record<Axis, AttributeReadout>;
}

/** The athlete with other trained levels of Power, Agility or Control; kit and ranks as today. */
export function atLevels(state: DeltaState, rpg: RpgState, levels: Partial<Record<Exclude<Axis, 'endurance'>, number>>): CourtAthlete {
  return ordinaryAthlete({ ...state, athlete: { ...state.athlete, axes: { ...state.athlete.axes, ...levels } } }, rpg);
}
