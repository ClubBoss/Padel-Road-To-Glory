import { HOME_DRILLS, perMinute, type LivingAxis } from './rules';

/** One unambiguous exercise for the station. Combined exercises split effort;
 * the selected exercise sheet continues to show each individual split. */
export function trainerPreview(axis: LivingAxis, currentYield:number, nextYield:number | null, compact = false): string {
  const drill=HOME_DRILLS.find(d=>d.axes.length===1 && d.axes[0]===axis)!;
  const rate=(yieldValue:number)=>Number(perMinute(drill,axis,()=>Math.max(1000,yieldValue)/1000).toFixed(5));
  if (compact && nextYield!==null) {
    const before=rate(currentYield), after=rate(nextYield), pct=(after-before)*100/before, rounded=Math.round(pct);
    if (rounded>0) return `${drill.name} · ${Math.abs(pct-rounded)<0.001?'':'~'}+${rounded}% effort`;
  }
  return `${drill.name}: ${rate(currentYield)}${nextYield===null?'':` → ${rate(nextYield)}`} effort/min`;
}
