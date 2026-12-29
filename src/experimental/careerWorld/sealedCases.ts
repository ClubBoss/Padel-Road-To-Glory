import { useCallback, useEffect, useMemo, useState } from 'react';
import type { ArchiveCase } from '../bplus/archive';
import type { DeltaState } from '../w19/deltaEngine';
import { careerNoteKey } from './careerChoice';

/** Which won cases the player has not opened yet. Only the surprise is kept here: the case and everything in it are already in the save,
 * so losing this note never loses a prize, it only shows the prize without the opening. */
type Note = Readonly<{ /** The career. */ id: string; /** Cases before this place were there before the note. */ from: number; /** Places opened since. */ opened: readonly number[] }>;
const KEY = 'padel_rtg_career_world_sealed_cases_v1';

export function readNote(raw: string | null | undefined, id: string, count: number): Note {
  try {
    const note = JSON.parse(raw ?? 'null') as Note | null;
    if (note?.id === id && Number.isSafeInteger(note.from) && note.from >= 0 && note.from <= count && Array.isArray(note.opened))
      return { id, from: note.from, opened: note.opened.filter(n => Number.isSafeInteger(n) && n < count) };
  } catch { /* An unreadable note is the same as none. */ }
  return { id, from: count, opened: [] };
}
export const openCase = (note: Note, place: number): Note => {
  const opened = [...new Set([...note.opened, place])].sort((a, b) => a - b);
  return { ...note, opened };
};
export const sealedIn = (cases: readonly ArchiveCase[], note: Note): ArchiveCase[] =>
  cases.filter((c, i) => (c.kind === 'earned' || c.kind === 'daily') && i >= note.from && !note.opened.includes(i));

/** The career as the player knows it: a new item inside a closed case is not in the wardrobe yet. Only for screens that show, never for one that saves. */
export function veiled(state: DeltaState, sealed: readonly ArchiveCase[]): DeltaState {
  if (!sealed.length || !state.archive) return state;
  const seen = new Set(state.archive.cases.filter(c => !sealed.includes(c)).flatMap(c => c.draws.map(d => d.id)));
  const worn = new Set(Object.values(state.archive.equipped));
  const hidden = new Set(sealed.flatMap(c => c.draws.filter(d => !d.duplicate && !seen.has(d.id) && !worn.has(d.id)).map(d => d.id)));
  return hidden.size ? { ...state, archive: { ...state.archive, owned: state.archive.owned.filter(id => !hidden.has(id)) } } : state;
}

export function useSealedCases(state: DeltaState, enabled: boolean) {
  const id = String(state.athlete.createdAtMs), cases = state.archive?.cases;
  const [note, setNote] = useState<Note>(() => { let raw: string | null = null; try { raw = localStorage.getItem(careerNoteKey(KEY)); } catch { /* Private mode. */ } return readNote(raw, id, cases?.length ?? 0); });
  // Another career, or an older save put back: what it already holds counts as opened.
  const now = note.id === id && note.from <= (cases?.length ?? 0) ? note : readNote(null, id, cases?.length ?? 0);
  useEffect(() => { if (!enabled) return; if (now !== note) setNote(now); try { localStorage.setItem(careerNoteKey(KEY), JSON.stringify(now)); } catch { /* Shown without the opening next time. */ } }, [enabled, note, now.id, now.from]); // eslint-disable-line react-hooks/exhaustive-deps
  const sealed = useMemo(() => enabled && cases ? sealedIn(cases, now) : [], [enabled, cases, now.id, now.from, now.opened]); // eslint-disable-line react-hooks/exhaustive-deps
  const open = useCallback((one: ArchiveCase) => { const place = cases?.indexOf(one) ?? -1; if (place >= 0) setNote(n => openCase(n, place)); }, [cases]);
  return { sealed, open };
}
