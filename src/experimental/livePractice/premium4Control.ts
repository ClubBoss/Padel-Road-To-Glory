import {assistedManualTransitionEnabled} from '../athleteMastery9/techniqueMasteryFlag';
import {longTermEnabled,LONG_TERM_FLAG} from '../longTerm/flag';
import {admittedWorldCourtPair} from '../longTerm/worldCourtAdmission';
import type {SportingSetup} from './sportingSetup';

/** Dedicated local successor TEST. Prior marker7 and all other controls remain immutable. */
export function premium4ControlEnabled(path:string,host:string,q:URLSearchParams):boolean{
 return q.getAll('premiumSport41').length===1&&q.get('premiumSport41')==='1'&&
   q.get(LONG_TERM_FLAG)==='7'&&longTermEnabled(q)&&assistedManualTransitionEnabled(path,host,q);
}
/** Generated National/World is a real offline ordinary-style Live setup, not protected Arena or title play.
 * Admit its existing A633 input contract independently of the authored venue renderer. */
export function generatedPremium4ControlCourt(enabled:boolean,profile:boolean,setup:SportingSetup|undefined):boolean{
 return Boolean(enabled&&profile&&setup&&setup.unifiedAlphaV1===1&&setup.primeSportV1===3&&
   admittedWorldCourtPair(setup));
}
