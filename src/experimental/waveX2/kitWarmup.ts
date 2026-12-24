import type { RpgState } from '../../lib/legacies/progression';
import { BASE_RACKET_V1 } from '../bplus/racketChoiceV1';
import { sportingWarmup, sportingWarmupPoint, servedSportingWarmup } from '../livePractice/sportingWarmup';
import { ownWarmup } from '../livePractice/ownWarmup';
import type { DeltaState } from '../w19/deltaEngine';
import { applyKitFitting, kitFittingPreview, type KitFitting } from './kitFitting';

/** No equip command: borrow a verified fitting only as an in-memory warm-up input. */
export function kitWarmup(state: DeltaState, rpg: RpgState, rival: string, fitting: KitFitting) {
  const preview = kitFittingPreview(state, fitting);
  const archive = state.archive;
  if (!preview || !archive || state.trialPartner || state.sportResearch) return;
  const selected = archive.racketChoiceV1?.selected;
  // The current physical drill does not run ordinary Live's versioned racket tuning.
  if (selected && selected !== BASE_RACKET_V1 &&
      (archive.equipped.racket === BASE_RACKET_V1 || preview.after.racket === BASE_RACKET_V1)) return;
  const worn = ownWarmup(state, rpg, rival);
  const proposed = ownWarmup({...state, archive: {...archive, equipped: preview.after}}, rpg, rival);
  const wornAlex = worn?.builds.alex, proposedAlex = proposed?.builds.alex;
  if (!worn || !proposed || !wornAlex || !proposedAlex || (['power', 'agility', 'control'] as const)
    .every(axis => wornAlex[axis] === proposedAlex[axis])) return;
  return { worn, proposed };
}


/** The actual Matchday adapter, not a separate calibration model. Preview uses
 * the existing equip reducer in memory only; the authority is never called. */
export function sportingKitWarmup(state:DeltaState,rpg:RpgState,target:Parameters<typeof sportingWarmup>[2],
    plan:Parameters<typeof sportingWarmup>[3],side:Parameters<typeof sportingWarmup>[4],fitting:KitFitting,variant:'a633'|'a633-v2'='a633',combinedA633:boolean|3=false,premiumSportingProjection=false,manualServiceCareerV1?:5|6) {
  if (!kitFittingPreview(state,fitting)) return;
  const alternate=applyKitFitting(state,fitting);
  if(alternate===state)return;
  const worn=sportingWarmup(state,rpg,target,plan,side,variant,combinedA633,premiumSportingProjection,manualServiceCareerV1);
  const proposed=sportingWarmup(alternate,rpg,target,plan,side,variant,combinedA633,premiumSportingProjection,manualServiceCareerV1);
  if(!worn||!proposed||JSON.stringify(worn.builds.alex)===JSON.stringify(proposed.builds.alex))return;
  const feed=servedSportingWarmup(worn.setup)?'reach' as const:'coverage' as const;
  return {worn:{...worn,sportingWarmupInitialFeed:feed},proposed:{...proposed,sportingWarmupInitialFeed:feed}};
}

/** Same fixed feed (served in V5), seed, no player input and no settlement.
 * Only report an actual first contact when the engine reaches one. */
export function compareSportingKitContacts(pair:NonNullable<ReturnType<typeof sportingKitWarmup>>) {
  const run=(load:typeof pair.worn)=>{
    const point=sportingWarmupPoint(load,load.sportingWarmupInitialFeed);
    while(!point.result && point.tick<1200 && !point.events.some(e=>e.kind==='stroke'&&e.actor==='alex'))point.step(null);
    const contact=point.events.find(e=>e.kind==='stroke'&&e.actor==='alex');
    return contact?.kind==='stroke'?{speed:contact.speed,tick:contact.tick,action:contact.action,preparation:contact.preparation,
      technique:contact.technique,offGlass:contact.offGlass,x:contact.x,y:contact.y,z:contact.z,incoming:contact.incoming}:undefined;
  };
  return {worn:run(pair.worn),proposed:run(pair.proposed)};
}
