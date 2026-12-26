import { careerNoteKey } from './careerChoice';

/** The half of the court the player chose on the partner page. Every set starts from it; a lesson may ask for the other one for its own set. */
export type Side = 'left' | 'right';
const KEY = 'padel_rtg_career_world_side_v1';
export function readOwnSide(career: number, raw?: string | null): Side | undefined {
  try {
    const note = JSON.parse((raw === undefined ? localStorage.getItem(careerNoteKey(KEY)) : raw) ?? 'null') as { id?: unknown; side?: unknown } | null;
    return note?.id === career && (note.side === 'left' || note.side === 'right') ? note.side : undefined;
  } catch { return undefined; }
}
export function keepOwnSide(career: number, side: Side) { try { localStorage.setItem(careerNoteKey(KEY), JSON.stringify({ id: career, side })); } catch { /* Then the last set decides, as before. */ } }
