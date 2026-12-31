// Fresh isolated v7 law. Keeps all legacy physical outputs through 20, then
// changes only physical execution using a finite C1, strictly increasing tail.
// The old build remains authoritative for shot choice, miss probabilities and
// learned technique access. All four athletes use the same law.
import type { PrimaryAxes, PrimaryAxisId } from '../../core/types';
export const HIGH_TAIL_V1 = {power:3,agility:2.5,control:1.75} as const;
export type HighCourtMark={readonly highCourtV1?:1};
export type HighCourtBuild={readonly highAxesV1?:Readonly<PrimaryAxes>};
export function highCourtValueV1(raw:number,key:PrimaryAxisId):number{
 const d=Math.max(0,raw-20),r=HIGH_TAIL_V1[key];
 return raw<=20?raw:20+r*d/(r+d);
}
export const highCourtUnitV1=(raw:number,key:PrimaryAxisId):number=>(Math.max(-7.5,highCourtValueV1(raw,key))-5)/5;
/** Up to 24ms shorter ordinary flight on a comfortable, prepared contact.
 * The unchanged legal-flight solver and smash/bandeja pace caps still decide. */
export function highPowerTimeCutV1(build:HighCourtBuild,comfort:number,preparation:number):number{
 const raw=build.highAxesV1?.power;
 return raw===undefined?0:.008*Math.max(0,highCourtValueV1(raw,'power')-20)*comfort*preparation;
}
/** Body endurance through rank 4 is identical. Further ranks save a bounded
 * additional share (total body discount asymptote .50), never add recovery. */
export function bodyEnduranceCostFactorV1(rank:number):number{
 const r=Math.max(0,rank),d=Math.max(0,r-4),extra=.12*d/(.12/.095+d);
 return 1-.38*Math.min(1,r/4)-extra;
}
