import type { ArchiveProgress } from '../bplus/archive';
import { gearValue, signedGear } from './gearCompare';

/** 1 v4 integer gear point = .5 prior kit units. This is display-only; never
 * feed these values into the court, save, eligibility or comparison math. */
export const statPoints=(value:number):number=>Math.round(value*2)||0;
export const integerGearDisplay=(archive?:Pick<ArchiveProgress,'rarityPoolV1'>):boolean=>(archive?.rarityPoolV1===4||(archive?.rarityPoolV1===5||(archive?.rarityPoolV1===6||archive?.rarityPoolV1===7)));
export const displayGearPoints=(value:number,archive?:Pick<ArchiveProgress,'rarityPoolV1'>):number=>integerGearDisplay(archive)?statPoints(value):gearValue(value);
export const signedGearPoints=(value:number,archive?:Pick<ArchiveProgress,'rarityPoolV1'>):string=>signedGear(displayGearPoints(value,archive));
