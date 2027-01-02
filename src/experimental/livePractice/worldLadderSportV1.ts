/** Owner-only fixed strength TEST for actual generated world cards. No athlete, match-count, results or rating feedback. */
import {ELO_PER_X,LAW_SPAN,ratingOf,strengthOf} from './playerFormula';
import type {DepthLawV1} from './depthLaw';
import type {WorldCourtProfileV1} from '../longTerm/worldCourtProfile';
import type {RankedCupMark} from '../longTerm/rankedCupMark';
export type WorldLadderSportMark={readonly worldLadderSportV1?:1};
const UNIT=100/LAW_SPAN*ELO_PER_X;
/** Physical target units of playerFormula's hidden court rating, NOT the player's cumulative career rating. */
export const fixedWorldLadderTarget=(p:WorldCourtProfileV1,cup:boolean)=>1720+7.5*(p.rating-60)+(cup?80:0);
/** One fixed non-negative rise; same authored card/role always has the exact same sporting gain. */
export const fixedWorldLadderRise=(p:WorldCourtProfileV1,cup:boolean)=>Math.round(Math.min(20,Math.max(0,(fixedWorldLadderTarget(p,cup)-ratingOf(strengthOf(p.axes)))/UNIT))*1000)/1000;
type Marked=WorldLadderSportMark&Readonly<{worldLadderV1?:1;worldCourtV1?:WorldCourtProfileV1;rankedCupEventV1?:RankedCupMark;depthLawV1?:DepthLawV1;champion?:boolean}>;
/** Accept early setup projection before depth is attached, but require exact frozen rise for a record. */
export function validWorldLadderSportMark(setup:Marked,requireDepth=false):boolean{
 if(!Object.hasOwn(setup,'worldLadderSportV1'))return true;
 const cup=setup.rankedCupEventV1?.format==='cup-national-v1'||setup.rankedCupEventV1?.format==='cup-world-v1';
 return setup.worldLadderSportV1===1&&Boolean(setup.worldCourtV1)&&setup.champion===false&&
  (setup.worldLadderV1===1?!setup.rankedCupEventV1:cup)&&
  (!setup.depthLawV1?!requireDepth:setup.depthLawV1.rise===fixedWorldLadderRise(setup.worldCourtV1!,Boolean(cup)));
}
