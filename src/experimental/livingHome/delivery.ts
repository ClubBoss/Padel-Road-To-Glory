import { useCallback, useEffect, useMemo, useState } from 'react';
import { careerNoteKey } from '../careerWorld/careerChoice';
import { configOf, trackLevel, type IncState } from '../incrementalV02/state';
import { yieldAt } from '../incrementalV02/economy';
import type { DeltaState } from '../w19/deltaEngine';
import { LIVING_AXES, type LivingAxis } from './rules';

/** The levels of a trainer at which its thing in the room is another one, painted in public/assets/career-art/gym. */
export const STAGE_LEVEL = [1, 10, 50, 100] as const;
export type Stage = 0 | 1 | 2 | 3;
/** The look of a trainer follows its level: from second-hand to a champion's. */
export const equipmentStage = (level: number): Stage => level >= STAGE_LEVEL[3] ? 3 : level >= STAGE_LEVEL[2] ? 2 : level >= STAGE_LEVEL[1] ? 1 : 0;
export const THING: Readonly<Record<LivingAxis, readonly [string, string, string, string]>> = {
  power: ['Old dumbbells', 'Hex weights', 'Dumbbell rack', 'Champion rack'], agility: ['Old cones', 'Agility ladder', 'Speed hurdles', 'Reaction lights'],
  control: ['Ball basket', 'Wire ball cart', 'Rebound set', 'Ball machine'], endurance: ['Old rope', 'Speed rope', 'Rope stand', 'Champion ropes'],
};

/** What stands in the room, one place per axis; -1 is a place still empty. */
export type Shown = Readonly<Record<LivingAxis, Stage | -1>>;
/** Only the surprise is kept here. The trainer and its strength are in the save from the moment it is bought, so losing this note
 * never loses anything: the room simply shows the new thing without the box. */
type Note = Readonly<{ /** The career. */ id: string; shown: Shown }>;
const KEY = 'padel_rtg_living_delivery_v1';
const each = <T,>(f: (axis: LivingAxis) => T) => Object.fromEntries(LIVING_AXES.map(a => [a, f(a)])) as Record<LivingAxis, T>;
export const EMPTY: Shown = each(() => -1);
export const stagesOf = (inc: IncState): Readonly<Record<LivingAxis, Stage>> => each(a => equipmentStage(trackLevel(inc, a)));

/** Without a note of this career a new one gets its first box and one already played shows what it has. */
export function readShown(raw: string | null | undefined, id: string, now: Readonly<Record<LivingAxis, Stage>>, fresh: boolean): Shown {
  try {
    const note = JSON.parse(raw ?? 'null') as Note | null;
    if (note?.id === id && note.shown && LIVING_AXES.every(a => Number.isInteger(note.shown[a]) && note.shown[a] >= -1 && note.shown[a] <= 3))
      // An older save put back holds less than the note remembers.
      return each(a => Math.min(note.shown[a], now[a]) as Stage | -1);
  } catch { /* An unreadable note is the same as none. */ }
  return fresh ? EMPTY : now;
}
export type Swap = Readonly<{ axis: LivingAxis; from: Stage | -1; to: Stage }>;
export const waitingSwaps = (shown: Shown, now: Readonly<Record<LivingAxis, Stage>>): readonly Swap[] =>
  LIVING_AXES.flatMap(axis => now[axis] > shown[axis] ? [{ axis, from: shown[axis], to: now[axis] }] : []);

/** The line that stays after the box: what came and what training is worth since the last thing stood here. */
export function swapLine(swaps: readonly Swap[], inc: IncState): readonly [title: string, note: string] {
  const c = configOf(inc), worth = (s: Stage) => `×${+(yieldAt(c, STAGE_LEVEL[s] - 1) / 1000).toFixed(2)}`, one = swaps[0]!;
  if (swaps.every(s => s.from < 0)) return ['Starter kit', 'Free · ready to train'];
  const same = swaps.every(s => s.from === one.from && s.to === one.to);
  return [swaps.length > 1 ? `${swaps.length} new stations` : THING[one.axis][one.to],
    same && one.from >= 0 ? `Lv ${STAGE_LEVEL[one.to]} · effort ${worth(one.from as Stage)} → ${worth(one.to)}` : 'Better training at home'];
}

export type Delivery = Readonly<{ shown: Shown; /** In the closed box. */ waiting: readonly Swap[]; /** On its way out of the box now. */ opening?: readonly Swap[]; open: () => void; done: () => void }>;
export function useDelivery(state: DeltaState, inc: IncState | undefined): Delivery | undefined {
  const id = String(state.athlete.createdAtMs), levels = inc && LIVING_AXES.map(a => equipmentStage(trackLevel(inc, a))).join('');
  const now = useMemo(() => levels === undefined ? undefined : each(a => Number(levels[LIVING_AXES.indexOf(a)]) as Stage), [levels]);
  const fresh = state.matchSeq === 0 && levels === '0000';
  const load = () => { let raw: string | null = null; try { raw = localStorage.getItem(careerNoteKey(KEY)); } catch { /* Private mode. */ } return raw; };
  const [note, setNote] = useState<Note | undefined>(() => now && { id, shown: readShown(load(), id, now, fresh) });
  const [opening, setOpening] = useState<readonly Swap[]>();
  // Another career or an older save put back is read again; the ordinary career has no note at all.
  const shown = useMemo(() => !now ? undefined : readShown(note ? JSON.stringify(note) : load(), id, now, fresh), [note, id, now, fresh]);
  const text = shown && JSON.stringify({ id, shown });
  useEffect(() => { if (text) try { localStorage.setItem(careerNoteKey(KEY), text); } catch { /* The box comes once more next time. */ } }, [text]);
  const waiting = useMemo(() => shown && now ? waitingSwaps(shown, now) : [], [shown, now]);
  const open = useCallback(() => { if (!now || !waiting.length) return; setOpening(waiting); setNote({ id, shown: now }); }, [now, waiting, id]);
  const done = useCallback(() => setOpening(undefined), []);
  return shown && { shown, waiting: opening ? [] : waiting, opening, open, done };
}
