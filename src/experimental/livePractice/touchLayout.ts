// The larger zone steers movement. Only decide ownership on pointer-down;
// each captured thumb and every screen-space direction keep their existing semantics.
export const MOVE_FRACTION = .6;
export function movementZone(fractionX:number, aimOnLeft:boolean):boolean {
  return aimOnLeft ? fractionX > 1-MOVE_FRACTION : fractionX < MOVE_FRACTION;
}

const KEY = 'padel_rtg_ordinary_premium_aim_on_left_v1';
export function readAimOnLeft(storage?:Pick<Storage,'getItem'>):boolean {
  try { return (storage ?? window.localStorage).getItem(KEY) === '1'; }
  catch { return false; }
}
export function writeAimOnLeft(value:boolean,storage?:Pick<Storage,'setItem'|'removeItem'>):void {
  try {
    const prefs=storage ?? window.localStorage;
    if(value) prefs.setItem(KEY,'1'); else prefs.removeItem(KEY);
  } catch { /* Unavailable preference storage does not interrupt this match. */ }
}

/** Standalone skill drills rehearse the device's ordinary aim side; older
 * unrelated practice profiles keep their original layout. */
export function practiceUsesAimPreference(sportingPractice:boolean, version:number|undefined, drill:'glass'|'volley'|'lob'|'smash'|undefined):boolean {
  return Boolean(drill || (sportingPractice && (version===5 || version===6)));
}
