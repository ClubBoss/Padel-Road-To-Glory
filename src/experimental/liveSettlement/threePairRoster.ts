import { FRONTIERS, type FrontierRivalDef } from '../w181/idleBattlerEngine';
import type { OpponentPolicyV1 } from '../livePractice/opponentPolicyV1';

/** A third ordinary pair in every club, for careers that began with one. The canonical
 * frontier list stays as it is: it also seeds the permanent generated-world identities. */
export const THREE_PAIR_CARDS = [
  {name:'Gala & Ivo',style:'Net Finishers',axes:{power:7,agility:5,control:5},far:['net_attacker','power_finisher']},
  {name:'Eva & Pablo',style:'Patient All-rounders',axes:{power:8,agility:8,control:8},far:['all_rounder','control_player']},
  {name:'Lara & Teo',style:'Overhead Attackers',axes:{power:13,agility:9,control:10},far:['power_finisher','net_attacker']},
  {name:'Irene & Omar',style:'Glass and Lob Defenders',axes:{power:12,agility:16,control:14},far:['defensive_retriever','lob_specialist']},
] as const satisfies readonly (FrontierRivalDef & {far:OpponentPolicyV1['far']})[];
/** The mark a career carries from its first day; it is never inferred or added later. */
export const hasThirdPairs=(s:{clubRatingV1?:{pairs?:3}}):boolean=>s.clubRatingV1?.pairs===3;
export function ordinaryRoster(club:number,third3=false):readonly FrontierRivalDef[]{
  const canonical=FRONTIERS[club]?.ordinaryRivals??[];
  const third=THREE_PAIR_CARDS[club];
  return third3&&third?[...canonical,{name:third.name,style:third.style,axes:third.axes}]:canonical;
}
/** The ordinary pairs this career meets in a club. */
export const pairsOf=(s:{clubRatingV1?:{pairs?:3}},club:number)=>ordinaryRoster(club,hasThirdPairs(s));
/** The ordinary pair behind a set of a club, whichever career it came from. */
export const isClubPair=(club:number,name:string|undefined):boolean=>ordinaryRoster(club,true).some(r=>r.name===name);
export function threePairCard(club:number,name:string){
  const card=THREE_PAIR_CARDS[club];
  return card?.name===name?card:undefined;
}
export function markedThirdPair(value:{frontierIndex:number;rivalName:string;thirdPairV1?:1;champion?:boolean;bo3Leg?:unknown}){
  return value.thirdPairV1===1&&value.champion===false&&value.bo3Leg===undefined&&Boolean(threePairCard(value.frontierIndex,value.rivalName));
}
/** The third pairs have no drawn actors of their own: the court gives them the cast of their game, the same people every time. */
export const thirdPairCast=(setup:{thirdPairV1?:1;styles:{far:string}}):{generatedCast?:Readonly<{style:'power'|'agility'|'control'}>}=>
  setup.thirdPairV1===1?{generatedCast:{style:setup.styles.far==='attacking'?'power':setup.styles.far==='defensive'?'agility':'control'}}:{};
