import { groundOf } from '../careerWorld/grounds';
import { careerWorldPage } from '../careerWorld/flag';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CourtSide } from '../../core/types';
import type { RpgState } from '../../lib/legacies/progression';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { eligiblePartnerGrowthDraft, veteranPartnerGrowth } from '../longTerm/partnerVeteranGrowth';
import { deltaFrontier, lockDeltaTactic, prepareDeltaMatch, postCrownOrdinaryLivePair, type DeltaState } from '../w19/deltaEngine';
import type { LoadedSetup } from './careerSetup';
import { d23RivalPolicyForOrdinaryLive } from './d23RivalAdapter';
import { INTEGRATED_RPG_V5 } from './heroMasteryV1';
import { CONVERGENCE_SCALE, executionForSetup, setupBuilds, validStaminaCareerSetup, type SportingSetup } from './sportingSetup';
import { PracticePoint, RACKET_SPORTING_CHOICE_CAREER_V1, RACKET_MANUAL_CATALOGUE_CAREER_V1, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_D23_STAMINA_A633_TECHNIQUES, RACKET_D23_STAMINA_TECHNIQUES, type PracticeEvent, type Scenario } from './simulation';
import { type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { fullStamina } from './unifiedStamina';
import { partnerWarmupReturn, partnerWarmupServe,type PartnerServeContext,type PartnerWarmupRole } from './partnerWarmup';

export type SportingWarmupFeed = Scenario | 'chase' | 'volley';

/** Existing no-reward feeds chosen for the situation an equipped technique uses.
 * The engine still decides whether contact qualifies and chooses the technique. */
const techniqueFeeds: Partial<Record<TechniqueIdV1,SportingWarmupFeed>>={
  flat_drive:'chase',glass_counter:'glass',overhead_finish:'coverage',net_rush:'volley',soft_angle:'volley',
};
/** Ordinary learning uses actual first/second serve and pair positions, not synthetic
 * feeds or forced activation. Keep the known Soft Angle return as its baseline.
 * Cover exercises place Alex in the complementary net position while the partner receives. */
const techniqueServeContexts:Partial<Record<TechniqueIdV1,PartnerServeContext&{role:PartnerWarmupRole}>>={
  flat_drive:{server:'mia',attempt:2,role:'return'},
  glass_counter:{server:'leo',attempt:1,role:'return'},
  overhead_finish:{server:'leo',attempt:1,role:'cover'},
  net_rush:{server:'mia',attempt:2,role:'cover'},
  soft_angle:{server:'mia',attempt:1,role:'return'},
  patient_bandeja:{server:'leo',attempt:1,role:'cover'},
  reset_lob:{server:'leo',attempt:1,role:'return'},
};
/** Versioned Manual catalogue practice is deliberately bound to legal served points, not synthetic A633 feeds. */
export const servedSportingWarmup = (setup:Pick<SportingSetup,"a633CareerV1"|"manualServiceCareerV1">) => !setup.a633CareerV1 || setup.manualServiceCareerV1===5 || setup.manualServiceCareerV1===6;

export function ordinaryTechniqueContext(load:LoadedSetup){
  const context=load.sportingWarmupServeContext;
  if(!servedSportingWarmup(load.setup)||!context||!load.sportingWarmupRole)return;
  return {...context,role:load.sportingWarmupRole,
    serverName:load.setup.rivalName.split(' & ')[context.server==='mia'?0:1] || load.setup.rivalName};
}
export function sportingTechniqueDrills(load:LoadedSetup) {
  if(!load.sportingWarmup)return [];
  return (load.setup.techniqueLoadoutV1?.active??[]).flatMap(({id,tier})=> {
    const a633=!servedSportingWarmup(load.setup);
    const context=techniqueServeContexts[id];
    const feed=a633 ? techniqueFeeds[id] : 'reach' as const;
    return feed&&(a633||context)?[{id,tier,feed,loaded:{...load,sportingWarmupInitialFeed:feed,sportingWarmupFocus:id,
      ...(!a633&&context?{sportingWarmupRole:context.role,sportingWarmupServeContext:{server:context.server,attempt:context.attempt}}:{})}}]:[];
  });
}

type Target = {rivalName:string;ordinaryName?:string;champion:boolean;live:boolean;postCrownOrdinaryLive?:true;arenaEvent?:unknown;elite?:boolean};

/** Read-only projected preparation. The ordinary adapter resolves the owned kit,
 * actual Merge/outfit bonus, permanent ranks and eligible equipped techniques.
 * Do not reserve a match, invoke any settlement, or carry a pending prepared boost. */
export function sportingWarmup(state:DeltaState,rpg:RpgState,target:Target,plan:MatchPlan,side?:CourtSide,variant:'a633'|'a633-v2'|'ordinary'='a633',combinedA633:boolean|3=false,premiumSportingProjection=false,manualServiceCareerV1?:5|6):LoadedSetup|undefined {
  // The decoded V5 career marker (not a query or an equipment ID) authorizes
  // the same Prime + veteran projection used by the ordinary reservation.
  if(manualServiceCareerV1!==undefined) {
    if(manualServiceCareerV1===6 && state.archive?.racketRolesV1!==1)return;
    if(combinedA633!==3 || variant!=='a633-v2')return;
    premiumSportingProjection=true;
  }
  if (rpg.athleteDevelopmentV1!==3 || rpg.sets!==state.matchSeq || !state.world?.functional ||
      state.archive?.mode!=='sport-stable' || state.archive.equipmentMastery!==1 ||
      state.archive.outfitStyles!==1 || state.archive.outfitPacing!==2 || !state.development ||
      state.draft || state.training || state.development.home || state.development.coach ||
      state.tour?.active || state.trialPartner || state.sportResearch ||
      target.champion || target.arenaEvent || target.elite || target.ordinaryName!==target.rivalName ||
      (!target.live && !(target.postCrownOrdinaryLive && postCrownOrdinaryLivePair(state,target.rivalName))) ||
      !deltaFrontier(state).ordinaryRivals.some(r=>r.name===target.rivalName)) return;
  // A633 + economy is only the explicitly admitted Sporting/Mastery/Control
  // Journey. The caller supplies this from its decoded candidate save; an
  // ordinary RPG3 archive alone cannot authorize the combined rehearsal.
  if(combinedA633 && (variant!=='a633-v2'||state.archive.economyPilotV1!==1||
    state.archive.incremental3V1!==1||(combinedA633===3?Object.hasOwn(state.archive,"cashCommissionV1")||Object.hasOwn(state.archive,"duplicateFocusV1")||Object.hasOwn(state.archive,"equipmentJourneyV1"):state.archive.cashCommissionV1!==1)))return;
  if(variant==='a633-v2' && state.archive.economyPilotV1===1 && !combinedA633)return;
  // Only the exact separately enabled Premium Sporting 4 visual TEST may
  // project the current Prime + veteran authority in existing rehearsal.
  // Merely owning an economy archive never authorizes those sporting marks.
  if(premiumSportingProjection && (combinedA633!==3 || variant!=='a633-v2'))return;
  const stable={...state,preparedAxis:undefined};
  const locked=lockDeltaTactic(prepareDeltaMatch(stable,false,plan,undefined,false,target.rivalName),plan);
  if(!locked.draft)return;
  const policy=d23RivalPolicyForOrdinaryLive(locked.draft,true);
  if(!policy)return;
  const ground=careerWorldPage()?groundOf(state,{rival:target.rivalName}):undefined;
  let draft={...locked.draft,...(premiumSportingProjection?{primeSportV1:3 as const}:{}),...(combinedA633?{premiumJourneyV1:combinedA633===3?3 as const:2 as const}:{}),heroMasteryV1:INTEGRATED_RPG_V5,opponentPolicyV1:policy,staminaCareerV1:1 as const,...(careerWorldPage()?{courtLawV1:1 as const,partnerMannerV1:1 as const,shotSkillV1:1 as const,chargeLawV1:1 as const,placeLawV1:1 as const,stepLawV1:1 as const,titleEaseV1:1 as const,rallyLawV1:1 as const,...(ground===undefined?{}:{groundV1:ground}),...(state.archive.rarityOverlapV1===1?{kitLawV1:1 as const,depthLawV1:1 as const}:{})}:{}),
    ...(variant!=='ordinary'?{a633CareerV1:variant==='a633-v2'?2 as const:1 as const}:{}),...(side?{courtSideV1:side}:{}),
    ...(manualServiceCareerV1!==undefined?{manualServiceCareerV1}:{})};
  if(premiumSportingProjection && eligiblePartnerGrowthDraft({...locked,draft})){
    const profile=veteranPartnerGrowth(locked,draft.partnerId);
    if(profile)draft={...draft,partnerGrowthV1:profile};
  }
  const setup=preparedLiveSetup({...locked,draft},rpg);
  if(!setup || setup.unifiedAlphaV1!==1 || executionForSetup(setup,CONVERGENCE_SCALE)!==(manualServiceCareerV1===6?RACKET_SPORTING_CHOICE_CAREER_V1:manualServiceCareerV1===5?RACKET_MANUAL_CATALOGUE_CAREER_V1:variant==='a633-v2'?RACKET_D23_STAMINA_A633_TECHNIQUES_V2:variant==='a633'?RACKET_D23_STAMINA_A633_TECHNIQUES:RACKET_D23_STAMINA_TECHNIQUES) ||
    !validStaminaCareerSetup(setup,CONVERGENCE_SCALE))return;
  return {setup,builds:setupBuilds(setup,CONVERGENCE_SCALE),source:'career',sportingWarmup:true,
    equipment:mapNativeArchiveToEquipmentLoadout(state.archive.equipped,setup.unifiedKitV1)};
}

/** Ordinary rehearsals remain served points. Extra unscored incoming feeds stay
 * in the existing opt-in A633 branch. Neither branch owns a set recorder. */
/** Session-only progression. Repeat keeps ordinal, and Next advances one step.
 * No outcome-driven reroll. Focused drills retain the intended receiving/cover
 * position and first/second serve kind; generic serve practice cycles both.
 * Seed and exact ServeSpec already belong to PracticePoint's replay identity. */
export const MAX_PRACTICE_RALLY_ORDINAL=0xffffffff;
export function sportingWarmupRally(load:LoadedSetup,choice:SportingWarmupFeed='reach',ordinal=0) {
  if(!Number.isSafeInteger(ordinal)||ordinal<0||ordinal>MAX_PRACTICE_RALLY_ORDINAL)throw new Error('Invalid practice rally');
  const seed=(16+Math.imul(ordinal,7))>>>0 || 1;
  if(choice!=='reach')return {ordinal,seed};
  const context=servedSportingWarmup(load.setup)?load.sportingWarmupServeContext:undefined;
  const base=context?.server??'mia';
  const server=ordinal%2===0?base:base==='mia'?'leo':'mia';
  const attempt=context?.attempt??(Math.floor(ordinal/2)%2===0?1:2);
  const serve=partnerWarmupServe(load.sportingWarmupRole??'return',load.setup.courtSideV1,{server,attempt});
  return {ordinal,seed,serve,serverName:load.setup.rivalName.split(' & ')[server==='mia'?0:1] || load.setup.rivalName};
}

export function sportingWarmupPoint(load:LoadedSetup,choice:SportingWarmupFeed='reach',ordinal=0):PracticePoint {
  const execution=executionForSetup(load.setup,CONVERGENCE_SCALE);
  if (!load.sportingWarmup || (execution!==RACKET_SPORTING_CHOICE_CAREER_V1 && execution!==RACKET_MANUAL_CATALOGUE_CAREER_V1 && execution!==RACKET_D23_STAMINA_A633_TECHNIQUES_V2 && execution!==RACKET_D23_STAMINA_A633_TECHNIQUES && execution!==RACKET_D23_STAMINA_TECHNIQUES))
    throw new Error('Sporting warm-up requires validated technique setup');
  if(servedSportingWarmup(load.setup) && choice!=='reach')
    throw new Error('Ordinary technique rehearsal requires a legal served point');
  const feed=choice==='glass'?'glass':choice==='coverage'?'prep_attack':choice==='chase'?'reach':choice==='volley'?'prep_volley':'serve';
  const rally=sportingWarmupRally(load,choice,ordinal);
  return new PracticePoint(feed,rally.seed,load.setup.styles,load.builds,'near',rally.serve,
    execution,undefined,load.setup.opponentPolicyV1,fullStamina());
}

/** Post-point evidence from actual Alex contacts; not predicted eligibility. */
export function sportingWarmupSummary(events:readonly PracticeEvent[]) {
  const own=events.filter((e):e is Extract<PracticeEvent,{kind:'stroke'}>=>e.kind==='stroke'&&e.actor==='alex');
  const first=own[0];
  return {contacts:own.length,partnerContacts:events.filter(e=>e.kind==='stroke'&&e.actor==='mateo').length,
    firstReturner:partnerWarmupReturn(events), firstContact:first && {stretch:first.stretch, preparation:first.preparation},
    lastSpeed:own.at(-1)?.speed,techniques:[...new Set(own.flatMap(e=>e.technique?[e.technique]:[]))]};
}
