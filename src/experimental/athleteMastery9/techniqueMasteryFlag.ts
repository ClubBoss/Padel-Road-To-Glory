import { ECONOMY_CHALLENGER_FLAG, ECONOMY_PILOT_FLAG, INCREMENTAL3_FLAG, LEGACY_ECONOMY_PILOT_FLAG, type EconomyProfile } from '../economyPilot/profileMarker';

export const TECHNIQUE_MASTERY_DB_SUFFIX = '_ordinary_techniques_v1';

export const UNIFIED_ALPHA_FLAG = 'unifiedAlpha1';
export const UNIFIED_ALPHA_DB_SUFFIX = '_unified_alpha_v1';
const exactlyOn = (q:URLSearchParams,k:string) => q.getAll(k).length===1 && q.get(k)==='1';
const localPlaytest = (path:string,host:string) => path==='/playtest' && ['127.0.0.1','localhost','[::1]'].includes(host);
const techniqueRequirements = ['closedAlpha1','career8','world7','staminaCareer1','careerMastery1','techniqueMastery1'];
export const EQUIPMENT_JOURNEY_FLAG='equipmentJourney1';
export const EQUIPMENT_JOURNEY_DB_SUFFIX='_equipment_journey_test_v1';
export const PREMIUM_JOURNEY_FLAG='premiumJourney1';
export const PREMIUM_JOURNEY_DB_SUFFIX='_premium_journey_test_v1';
export const CLUB_REVISIT_FLAG='clubRevisit1';
export const CLUB_REVISIT_DB_SUFFIX='_club_revisit_test_v1';
export const UNIFIED_A633_FLAG = 'unifiedA6331';
export const UNIFIED_A633_V2_FLAG = 'unifiedA6332';
export const UNIFIED_A633_V2_DB_SUFFIX = '_a633_v2_test';
export const CASH_COMMISSION_FLAG='cashCommission1';
export const CASH_COMMISSION_DB_SUFFIX='_cash_commission_test_v1';
export const DUPLICATE_FOCUS_FLAG='duplicateFocus1';
export const DUPLICATE_FOCUS_DB_SUFFIX='_duplicate_focus_test_v1';
export const ASSISTED_MANUAL_FLAG='assistedManual1';
export const ASSISTED_MANUAL_DB_SUFFIX='_assisted_manual_test_v1';
const incompatible = ['flatDrive1','elementTraining1','dualStamina1'];
export function unifiedAlphaEnabled(path:string,host:string,q:URLSearchParams):boolean {
  const masteryJourney=exactlyOn(q,"premiumMasteryJourney1");
  const masteryControl=exactlyOn(q,"premiumControlJourney1");
  const sportingControl=exactlyOn(q,"premiumSportingControl1");
  const visionControl=exactlyOn(q,"premiumVisionControl1");
  const visionJourney=q.getAll(PREMIUM_JOURNEY_FLAG).length===1&&q.get(PREMIUM_JOURNEY_FLAG)==="3";
  const controlJourney=masteryControl||sportingControl||visionControl;
  const sportingJourney=q.getAll(PREMIUM_JOURNEY_FLAG).length===1&&q.get(PREMIUM_JOURNEY_FLAG)==="2";
  return localPlaytest(path,host) && !q.has(LEGACY_ECONOMY_PILOT_FLAG) && !((sportingJourney||visionJourney)&&["partnerIdentity1","partnerIdentity2"].some(k=>q.has(k))) &&
    (!q.has("premiumVisionControl1")||visionControl&&visionJourney&&exactlyOn(q,ASSISTED_MANUAL_FLAG))&&
    (!visionJourney||![CASH_COMMISSION_FLAG,DUPLICATE_FOCUS_FLAG,EQUIPMENT_JOURNEY_FLAG,"premiumMasteryJourney1","specializationRebuild1","premiumControlJourney1","premiumSportingControl1",ECONOMY_CHALLENGER_FLAG].some(k=>q.has(k))&&q.has(ASSISTED_MANUAL_FLAG)===visionControl)&&
    (!q.has("premiumControlJourney1")||masteryControl&&masteryJourney&&exactlyOn(q,ASSISTED_MANUAL_FLAG)&&!q.has("premiumSportingControl1"))&&
    (!q.has("premiumSportingControl1")||sportingControl&&sportingJourney&&exactlyOn(q,ASSISTED_MANUAL_FLAG)&&!["premiumControlJourney1","premiumMasteryJourney1","specializationRebuild1",EQUIPMENT_JOURNEY_FLAG,DUPLICATE_FOCUS_FLAG].some(k=>q.has(k)))&&
    (!q.has("premiumMasteryJourney1")||masteryJourney&&sportingJourney&&[EQUIPMENT_JOURNEY_FLAG,DUPLICATE_FOCUS_FLAG,CASH_COMMISSION_FLAG,"specializationRebuild1"].every(k=>exactlyOn(q,k))) &&
    (!q.has("specializationRebuild1")||exactlyOn(q,"specializationRebuild1")&&(masteryJourney||exactlyOn(q,PREMIUM_JOURNEY_FLAG)&&![UNIFIED_A633_FLAG,UNIFIED_A633_V2_FLAG,EQUIPMENT_JOURNEY_FLAG,"partnerIdentity1","partnerIdentity2"].some(k=>q.has(k)))) &&
    [...techniqueRequirements,UNIFIED_ALPHA_FLAG,'athleteDevelopment1','longAthlete1','equipment-mastery','outfitStyles1','outfitPacing2',
       'finish','beta','living','integrity','legacies','convergence','closure','experience','quickwins','premium2','complete','grand',
      'floors','wave1','continuous','next','follow','journeys','outcomes','inc2','ux6','talent3','lifeB','gearFitting','sessionPace1',
      'living5','careerNotes4','universe4','partnership1','clubGoal1','pastSeriesCase','trialSign1','clubSeries1','clubExhibition1','careerBuild1','rpgLive1','rpgDepth1' ].every(k=>exactlyOn(q,k)) &&
    (!q.has(ECONOMY_PILOT_FLAG) || exactlyOn(q,ECONOMY_PILOT_FLAG) &&
      !((sportingJourney||visionJourney)?['inc2ladder','athletePlan1','liveChangeover1','racketChoice1']:[UNIFIED_A633_FLAG,'a633Career1','inc2ladder','athletePlan1','liveChangeover1','racketChoice1']).some(k=>q.has(k))) &&
    (!q.has(ECONOMY_CHALLENGER_FLAG) || exactlyOn(q,ECONOMY_PILOT_FLAG) && exactlyOn(q,ECONOMY_CHALLENGER_FLAG)) &&
    (!q.has(INCREMENTAL3_FLAG) || exactlyOn(q,ECONOMY_PILOT_FLAG) && exactlyOn(q,INCREMENTAL3_FLAG) && !q.has(ECONOMY_CHALLENGER_FLAG)) &&
    (!q.has(CASH_COMMISSION_FLAG)||exactlyOn(q,CASH_COMMISSION_FLAG)&&exactlyOn(q,INCREMENTAL3_FLAG)&&(!q.has(DUPLICATE_FOCUS_FLAG)||exactlyOn(q,EQUIPMENT_JOURNEY_FLAG))&&(!q.has(ASSISTED_MANUAL_FLAG)||controlJourney)) &&
    (!q.has(DUPLICATE_FOCUS_FLAG) || exactlyOn(q,DUPLICATE_FOCUS_FLAG)&&exactlyOn(q,INCREMENTAL3_FLAG)&&(!q.has(ASSISTED_MANUAL_FLAG)||controlJourney)) &&
    (!q.has(ASSISTED_MANUAL_FLAG) || exactlyOn(q,ASSISTED_MANUAL_FLAG) &&
      (controlJourney||![UNIFIED_A633_FLAG,'a633Career1',ECONOMY_PILOT_FLAG,ECONOMY_CHALLENGER_FLAG,INCREMENTAL3_FLAG,'liveChangeover1','racketChoice1','athletePlan1','inc2ladder'].some(k=>q.has(k)))) &&
    incompatible.every(k=>!q.has(k)) &&
    (!q.has(EQUIPMENT_JOURNEY_FLAG)||exactlyOn(q,EQUIPMENT_JOURNEY_FLAG)&&[DUPLICATE_FOCUS_FLAG,CASH_COMMISSION_FLAG].every(k=>exactlyOn(q,k))&&(masteryJourney||exactlyOn(q,PREMIUM_JOURNEY_FLAG)&&!q.has("specializationRebuild1"))) &&
    (!q.has(PREMIUM_JOURNEY_FLAG)||(exactlyOn(q,PREMIUM_JOURNEY_FLAG)||(sportingJourney||visionJourney)&&[UNIFIED_A633_FLAG,UNIFIED_A633_V2_FLAG,"a633Career1"].every(k=>exactlyOn(q,k)))&&
      [CLUB_REVISIT_FLAG,ECONOMY_PILOT_FLAG,INCREMENTAL3_FLAG,...(visionJourney?[]:[CASH_COMMISSION_FLAG])].every(k=>exactlyOn(q,k))) &&
    (!q.has(CLUB_REVISIT_FLAG)||exactlyOn(q,CLUB_REVISIT_FLAG)&&
      ![...((sportingJourney||visionJourney)?[]:[UNIFIED_A633_FLAG,UNIFIED_A633_V2_FLAG,'a633Career1']),'veteranClub1',ECONOMY_CHALLENGER_FLAG,...(controlJourney?[]:[ASSISTED_MANUAL_FLAG]),'liveChangeover1','racketChoice1','athletePlan1','inc2ladder'].some(k=>q.has(k))&&
      (!q.has(DUPLICATE_FOCUS_FLAG)||exactlyOn(q,EQUIPMENT_JOURNEY_FLAG))&&
      (sportingJourney||visionJourney||exactlyOn(q,PREMIUM_JOURNEY_FLAG)||![ECONOMY_PILOT_FLAG,INCREMENTAL3_FLAG,CASH_COMMISSION_FLAG].some(k=>q.has(k)))) &&
    (!q.has(UNIFIED_A633_V2_FLAG) || exactlyOn(q,UNIFIED_A633_V2_FLAG) && exactlyOn(q,UNIFIED_A633_FLAG) && exactlyOn(q,'a633Career1')) &&
    (!q.has(UNIFIED_A633_FLAG) && !q.has('a633Career1') || exactlyOn(q,UNIFIED_A633_FLAG) && exactlyOn(q,'a633Career1')) && q.getAll('inc2eco').length===1 && q.get('inc2eco')==='v2';
}

export function cashCommissionEnabled(path:string,host:string,q:URLSearchParams):boolean {
  return exactlyOn(q,CASH_COMMISSION_FLAG)&&unifiedAlphaEnabled(path,host,q);
}

export function duplicateFocusEnabled(path:string,host:string,q:URLSearchParams):boolean {
  return exactlyOn(q,DUPLICATE_FOCUS_FLAG)&&unifiedAlphaEnabled(path,host,q);
}

export function assistedManualTransitionEnabled(path:string,host:string,q:URLSearchParams):boolean {
  return exactlyOn(q,ASSISTED_MANUAL_FLAG) && unifiedAlphaEnabled(path,host,q);
}

export function economyPilotEnabled(path:string,host:string,q:URLSearchParams):boolean {
  return exactlyOn(q,ECONOMY_PILOT_FLAG) && unifiedAlphaEnabled(path,host,q);
}

/** The isolated economy profile a Unified URL asks for: the pilot, or its conservative challenger (pilot flag + challenger flag). */
export function economyProfileEnabled(path:string,host:string,q:URLSearchParams):EconomyProfile {
  if (!economyPilotEnabled(path,host,q)) return false;
  return exactlyOn(q,INCREMENTAL3_FLAG) ? 'rpg3' : exactlyOn(q,ECONOMY_CHALLENGER_FLAG) ? 'challenger' : true;
}

export function techniqueMasteryEnabled(path:string, host:string, q:URLSearchParams):boolean {
  if (q.has(UNIFIED_ALPHA_FLAG)) return unifiedAlphaEnabled(path,host,q);
  if (!localPlaytest(path,host) || q.has("premiumVisionControl1") || q.has(EQUIPMENT_JOURNEY_FLAG) || q.has(PREMIUM_JOURNEY_FLAG) || q.has(CLUB_REVISIT_FLAG) || q.has(UNIFIED_A633_V2_FLAG) || q.has(CASH_COMMISSION_FLAG) || q.has(ASSISTED_MANUAL_FLAG) || q.has(UNIFIED_A633_FLAG) || (q.has(ECONOMY_PILOT_FLAG) || q.has(LEGACY_ECONOMY_PILOT_FLAG) || q.has(ECONOMY_CHALLENGER_FLAG) || q.has(INCREMENTAL3_FLAG))) return false;
  const required = ['closedAlpha1','career8','world7','staminaCareer1','careerMastery1','techniqueMastery1'];
  const conflicting = ['flatDrive1','a633Career1','elementTraining1','equipment-mastery','outfitStyles1','outfitPacing2','dualStamina1'];
  return required.every(k => q.getAll(k).length === 1 && q.get(k) === '1') && conflicting.every(k => !q.has(k));
}
