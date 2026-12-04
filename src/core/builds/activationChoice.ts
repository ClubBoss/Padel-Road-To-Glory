import { PERKS_CATALOG } from '../../content/catalogs/gameCatalog';
import type { AthleteState, PrimaryAxes } from '../types';
import type { RallyContext, RallyPair } from '../match/rallyTrace';
import { techniqueAdvantage } from './techniqueEffects';

const candidates: Readonly<Record<RallyContext, readonly string[]>> = {
  serve:['perk_return_placement'], lob:['perk_precision_lob'], bandeja:['perk_patient_bandeja'],
  vibora:['perk_vibora_bite'], volley:['perk_net_poach'], chiquita:['perk_chiquita_setup','perk_low_ball_counter'],
  smash:['perk_overhead_placement'], glass_return:['perk_glass_retriever','perk_split_step_burst'],
};
/** One activation per point. Unavailable techniques cannot suppress another ready option. */
export function selectTechniqueActivation(state: AthleteState, context: RallyContext, serving: RallyPair,
  index:number, last:ReadonlyMap<string,number>, rivals:Readonly<PrimaryAxes>, fatigue:number) {
  if(context==='serve' && serving!=='opponent_pair') return undefined;
  const ready=candidates[context].flatMap(id=>{
    const perk=PERKS_CATALOG[id];
    if(!perk || !state.loadout.equippedPerkIds.includes(id) || (state.perkMastery[id]?.level??0)<1
      || index-(last.get(id)??-100)<perk.cooldownPoints) return [];
    return [{id,effect:techniqueAdvantage(id,state.perkMastery[id]!.level,rivals,fatigue),last:last.get(id)??-100}];
  });
  ready.sort((a,b)=>b.effect-a.effect||a.last-b.last||a.id.localeCompare(b.id));
  return ready[0];
}
