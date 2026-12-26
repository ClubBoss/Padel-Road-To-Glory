import { useCallback, useEffect, useState } from 'react';
import type { IncState } from '../incrementalV02/state';
import type { DeltaState } from '../w19/deltaEngine';
import { careerNoteKey } from './careerChoice';

/** Home opens one picture at a time. The rules of a section stay its own; this only spreads out the ones a first title would bring all at once. */
export type HomeCard = 'train' | 'goals' | 'invest' | 'deals' | 'titles' | 'more';
const FROM_SET: Readonly<Record<HomeCard, number>> = { train: 0, invest: 0, more: 5, goals: 6, titles: 7, deals: 9 };
export const homeCardDue = (state: DeltaState, inc: IncState, id: HomeCard) =>
  state.matchSeq >= FROM_SET[id] || Boolean(inc.world?.guide?.all) || id === 'deals' && Boolean(inc.world?.deals?.now);

type Note = Readonly<{ id: string; known: readonly string[] }>;
const KEY = 'padel_rtg_career_world_home_cards_v1';
/** A career that was already under way has met everything it can see; a new one starts with an empty list. */
export function readHomeNote(raw: string | null | undefined, id: string, matchSeq: number, available: readonly HomeCard[]): Note {
  try {
    const note = JSON.parse(raw ?? 'null') as Note | null;
    if (note?.id === id && Array.isArray(note.known)) return { id, known: note.known.filter(k => Object.hasOwn(FROM_SET, k)) };
  } catch { /* An unreadable note is the same as none. */ }
  return { id, known: matchSeq > 3 ? [...available] : [] };
}

/** `available`: what the career has opened by its own rules. Returns what Home shows and what of it has not been looked at yet. */
export function useHomeCards(state: DeltaState, inc: IncState | undefined, available: readonly HomeCard[]) {
  const id = String(state.athlete.createdAtMs);
  const [kept, setNote] = useState<Note>(() => { let raw: string | null = null; try { raw = localStorage.getItem(careerNoteKey(KEY)); } catch { /* Private mode. */ } return readHomeNote(raw, id, state.matchSeq, available); });
  const note = kept.id === id ? kept : readHomeNote(null, id, state.matchSeq, available);
  useEffect(() => { if (!inc?.world) return; if (note !== kept) setNote(note); try { localStorage.setItem(careerNoteKey(KEY), JSON.stringify(note)); } catch { /* The mark comes back next time. */ } }, [Boolean(inc?.world), kept, note.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = available.filter(card => note.known.includes(card) || inc && homeCardDue(state, inc, card));
  const look = useCallback((card: string) => setNote(n => n.id !== id || n.known.includes(card) ? n : { id, known: [...n.known, card] }), [id]);
  return { shown, fresh: shown.filter(card => !note.known.includes(card)), look };
}
