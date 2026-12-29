import type { ShotDrill } from '../livePractice/ShotDrillResult';
import { careerNoteKey } from './careerChoice';

/** Which of the four shots the player has shown with the own hands. A note of this phone for one career: no money, XP, strength or saved field hangs on it. */
export const SHOT_DRILLS = ['glass', 'volley', 'lob', 'smash'] as const satisfies readonly ShotDrill[];
const KEY = 'padel_rtg_career_world_shot_stars_v1';
export function readShotStars(career: number, raw?: string | null): ShotDrill[] {
  try {
    const note = JSON.parse((raw === undefined ? localStorage.getItem(careerNoteKey(KEY)) : raw) ?? 'null') as { id?: unknown; shots?: unknown } | null;
    return note?.id === career && Array.isArray(note.shots) ? SHOT_DRILLS.filter(d => (note.shots as unknown[]).includes(d)) : [];
  } catch { return []; }
}
export function addShotStar(career: number, stars: readonly ShotDrill[], drill: ShotDrill): ShotDrill[] {
  // Another tab may have earned one meanwhile.
  const kept = readShotStars(career), shots = SHOT_DRILLS.filter(d => d === drill || stars.includes(d) || kept.includes(d));
  try { localStorage.setItem(careerNoteKey(KEY), JSON.stringify({ id: career, shots })); } catch { /* Kept for this visit only. */ }
  return shots;
}
