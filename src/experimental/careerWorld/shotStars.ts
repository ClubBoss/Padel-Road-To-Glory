import type { ShotDrill } from '../livePractice/ShotDrillResult';
import { careerNoteKey } from './careerChoice';

/** Which of the four shots the player has shown with the own hands. A note of this phone for one career: no money, XP, strength or saved field hangs on it. */
export const SHOT_DRILLS = ['glass', 'volley', 'lob', 'smash'] as const satisfies readonly ShotDrill[];
const KEY = 'padel_rtg_career_world_shot_stars_v1';
type StarNote={shots:ShotDrill[];after:Partial<Record<ShotDrill,number>>};
export function readShotProgress(career:number,raw?:string|null):StarNote {
  try {
    const note=JSON.parse((raw===undefined?localStorage.getItem(careerNoteKey(KEY)):raw)??'null') as {id?:unknown;shots?:unknown;after?:Record<string,unknown>}|null;
    if(note?.id!==career||!Array.isArray(note.shots))return {shots:[],after:{}};
    const shots=SHOT_DRILLS.filter(d=>(note.shots as unknown[]).includes(d));
    const after:StarNote['after']={};
    for(const d of shots){const n=note.after?.[d];if(typeof n==='number'&&Number.isSafeInteger(n)&&n>=0)after[d]=n;}
    return {shots,after};
  } catch {return {shots:[],after:{}};}
}
export function readShotStars(career:number,raw?:string|null):ShotDrill[]{return readShotProgress(career,raw).shots;}
export function addShotStar(career:number,stars:readonly ShotDrill[],drill:ShotDrill,afterSet?:number):ShotDrill[]{
  // One existing local note: optional observed lesson sequence never changes
  // the saved career or settlement. Old notes still read without chronology.
  const kept=readShotProgress(career),shots=SHOT_DRILLS.filter(d=>d===drill||stars.includes(d)||kept.shots.includes(d));
  const after={...kept.after};
  if(typeof afterSet==='number'&&Number.isSafeInteger(afterSet)&&afterSet>=0&&(after[drill]===undefined||after[drill]!>afterSet))after[drill]=afterSet;
  try{localStorage.setItem(careerNoteKey(KEY),JSON.stringify({id:career,shots,...(Object.keys(after).length?{after}:{})}));}catch{/* Kept for this visit only. */}
  return shots;
}
