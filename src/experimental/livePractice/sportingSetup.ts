import {validFrozenSkillWeb,ownedTechniques,type FrozenSkillWebV1} from '../skillWeb/careerPlan';
import { compatibleSmoothKitPoints } from '../bplus/smoothKitCompatibility';
import {markedThirdPair,threePairCard} from '../liveSettlement/threePairRoster';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { hasPartnerGrowthMark, validPartnerGrowthProfile, type PartnerGrowthV1 } from '../longTerm/partnerVeteranGrowth';
import { canonicalJson } from '../liveSettlement/digest';
import {validComparableCourt} from '../longTerm/comparableRating';
import {validWorldLadderSportMark} from './worldLadderSportV1';
import {hasWorldCourtMark,admittedSportingPair,worldCourtStyleKind} from '../longTerm/worldCourtAdmission';
import {callKind,type CallPairV1} from '../longTerm/callPair';
import type {WorldCourtProfileV1} from '../longTerm/worldCourtProfile';
import {validRankedCupShape,type RankedCupMark} from '../longTerm/rankedCupMark';
import {validRankedMatchShape,type RankedEventMark} from '../longTerm/rankedEventMark';
import {validPrimeRecovery} from '../longTerm/primeEndurance';
import { integerPoolPointsV7,rawKitPointsV7,rawKitPointsBalance } from '../bplus/integerRarityPoolV7';
import { integerPoolPointsV6,rawKitPointsV6 } from '../bplus/integerRarityPoolV6';
import { integerPoolEndurancePoints,integerPoolPointsV5 } from '../bplus/integerRarityPoolV5';
import { rarityPoolModel } from '../bplus/rarityPool';
import { ARCHIVE_SLOTS, archiveModel, racketRoleOf, type ModelId } from '../bplus/archive';
import { validTechniqueLoadoutV1, type TechniqueLoadoutV1 } from '../athleteMastery9/techniqueRegistryV1';
import { hasClubRevisitMark, hasPremiumJourneyMark, validClubRevisitAxes, type ClubRevisitV1 } from '../road8/clubRevisit';
import { hasA633CareerMark } from './a633Career';
import { hasStaminaCareerMark } from './unifiedStamina';
import { POWER_RACKET_V2, CONTROL_RACKET_V2, hasLiveRacketVariantV1, isLiveRacketVariantV1, type LiveRacketVariantV1 } from '../bplus/racketChoiceV1';
import { getRivalProfile } from '../../core/match/rivalProfiles';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { rpgMatchInput } from '../v10i/rpg';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { getPartnerGrowth } from '../../core/progression/partnerGrowth';
import type { PrimaryAxes } from '../../core/types';
import { canPlayChampion, prepareDeltaMatch, type DeltaArenaEvent, type DeltaState } from '../w19/deltaEngine';
import type { RoadFoe } from '../longTerm/preCrownRoad';
import { CONTEXTUAL_SCALE, contextualBuild } from './contextualV1';
import { physicalBuildsV1, physicalBuildsV2 } from './physicalV1';
import { isCourtLaw, courtLawBuilds, LAW_STYLES } from './courtLaw';
import { validKitLaw,type KitLawV1 } from './kitLaw';
import { kitPoints } from '../bplus/kitPoints';
import type { DepthLawV1 } from './depthLaw';
import { hasOpponentPolicyMark, readOpponentPolicyV1, type OpponentPolicyV1 } from './opponentPolicyV1';
import { hasHeroMasteryMark, INTEGRATED_RPG_V1, INTEGRATED_RPG_V2, INTEGRATED_RPG_V3, INTEGRATED_RPG_V4, INTEGRATED_RPG_V5, isMasteredRpgMark, isCombinedRpgMark, isIntegratedRpgMark, type HeroMasteryV1 } from './heroMasteryV1';
import { isHeroTendency } from './d23RivalAdapter';
import { hasWholeCourtMark, isEventSet, isWholeCourt, onCurrentCourt } from './wholeCourt';
import { matchesLegacyTechniqueBindings, RACKET_MANUAL_SERVICE_CAREER_V1, RACKET_SERVICE_FENCE_CAREER_V2, RACKET_SPORTING_CHOICE_CAREER_V1, RACKET_MANUAL_CATALOGUE_CAREER_V1, RACKET_MANUAL_GLASS_CAREER_V1, RACKET_SERVICE_RULES_CAREER_V3, RACKET_D23_STAMINA_A633_TECHNIQUES_V2, RACKET_D23_STAMINA_A633_TECHNIQUES, RACKET_D23_STAMINA_A633_CAREER, RACKET_D23_STAMINA_FLAT_DRIVE, RACKET_D23_STAMINA_TECHNIQUES, RACKET_D23_STAMINA_CAREER, RACKET_D23_RPG_V5, RACKET_D23_RPG_V4, RACKET_D23_RPG_V3, RACKET_D23_RPG_V2, RACKET_D23_RPG_V1, RACKET_D23_RIVAL_PLACEMENT_V1, RACKET_D23_HERO_SOFT_ANGLE_V1, RACKET_CONVERGENCE_V1, RACKET_COORDINATION_V1, RACKET_POWER_V1, type Build, type Builds, type Style, type Styles } from './simulation';

/**
 * Frozen sporting setup derived, read-only, from an existing career (B+ architecture):
 * permanent Power/Agility/Control, one additive effective triple that already contains all six equipment slots,
 * the existing partner and rival contracts, and talent eligibility from permanent attributes alone.
 * No career state is changed: the projection is the same disposable draft the Auto match path builds.
 */
export const SPORTING_SETUP_VERSION = 1 as const;

/** Wave IV.B: actor-local absolute physical projection (effective axes incl. equipment) executed under racket-coordination-v1. Disposable career only. */
export const PHYSICAL_COORDINATION_SCALE = 'physical-coordination-v1' as const;
/** Wave V.A: same physical execution and kernel as physical-coordination-v1, with the bounded linear earned-to-build map (physical-progression-v2). Disposable career only. */
export const PHYSICAL_PROGRESSION_SCALE = 'physical-progression-v2' as const;
/** Wave V.B execution selectors reuse the two existing projection functions. */
export const PHYSICAL_POWER_V1_SCALE = 'physical-v1-power-v1' as const;
export const PHYSICAL_POWER_V2_SCALE = 'physical-progression-v2-power-v1' as const;
export const PHYSICAL_SCALES = [PHYSICAL_COORDINATION_SCALE, PHYSICAL_PROGRESSION_SCALE, PHYSICAL_POWER_V1_SCALE, PHYSICAL_POWER_V2_SCALE] as const;
export const CONVERGENCE_SCALE='physical-v1-convergence-v1' as const;
type PhysicalScale = typeof CONVERGENCE_SCALE | (typeof PHYSICAL_SCALES)[number];
export type ScaleId = 'raw-clamp' | 'field-relative' | 'field-steep' | 'rival-anchored' | 'pair-relative' | typeof CONTEXTUAL_SCALE | PhysicalScale;
export const isPhysicalScale = (scale: ScaleId | undefined): scale is PhysicalScale => scale === CONVERGENCE_SCALE || PHYSICAL_SCALES.some(value => value === scale);
export const physicalExecutionOf = (scale: ScaleId | undefined) => {
  if (scale === CONVERGENCE_SCALE) return RACKET_CONVERGENCE_V1;
  if (scale === PHYSICAL_POWER_V1_SCALE || scale === PHYSICAL_POWER_V2_SCALE) return RACKET_POWER_V1;
  if (isPhysicalScale(scale)) return RACKET_COORDINATION_V1;
};
/** The core Auto engine weights the hero 0.6 and the partner 0.4 in a pair's strength (practiceMatch heroShare). */
export const HERO_SHARE = 0.6;
/** Gap (career axis points) that maps to about 76% of the kernel range; larger is gentler. */
export const PAIR_GAIN = 10;
export interface SetupAthlete {
  readonly id: 'hero' | 'partner' | 'rival_a' | 'rival_b';
  readonly name: string;
  /** Permanent athlete axes. Alone decide talent eligibility. */
  readonly permanent: Readonly<PrimaryAxes>;
  /** Permanent plus additive gear, one triple. Never add slot bonuses again. */
  readonly effective: Readonly<PrimaryAxes>;
}
import { isGround, type Ground } from './ground';
import { hasEconomyPilotMark } from "../economyPilot/profileMarker";

export interface SportingSetup {
  readonly thirdPairV1?:1;
  readonly partnerGrowthV1?:PartnerGrowthV1;
  readonly clubRevisitV1?:ClubRevisitV1;
  readonly premiumJourneyV1?:1|2|3;
  readonly manualServiceCareerV1?:1|2|3|4|5|6;
  /** Career World TEST court law: attribute strength, plan fit and match length. */ readonly courtLawV1?:1|2; /** League, cup and club sets with every hand control, see wholeCourt.ts. */ readonly wholeCourtV1?:1; /** The partner plays their own shots. */ readonly partnerMannerV1?:1; /** Every shot has its own chance to miss. */ readonly shotSkillV1?:1; /** A held stroke charges slowly: stronger and slower as it fills. */ readonly chargeLawV1?:1; /** A drive aimed by hand past the rivals reaches them late. */ readonly placeLawV1?:1; /** Only the thumb moves the player while it is down, see stepLaw.ts. */ readonly stepLawV1?:1; /** The second club's title pair plays a little below its card, see titleEase.ts. */ readonly titleEaseV1?:1; /** Longer rallies at the first three clubs, see rallyLaw.ts. */ readonly rallyLawV1?:1; /** After the Crown: the club court the set is played on, see ground.ts. */ readonly groundV1?:Ground; /** Equipment after the growth curve and a partner of the athlete's level. */ readonly kitLawV1?:KitLawV1; /** Talent points shape the athlete, techniques look for their moment, the tour develops. */ readonly depthLawV1?:DepthLawV1;
  /** Frozen, earned XP form; versioned separately from existing athlete rank contract. */
  readonly primeSportV1?:1|2|3;
  readonly primeRecoveryV1?:number;
  readonly rankedEventV1?:RankedEventMark;
  readonly rankedCupEventV1?:RankedCupMark;
  readonly worldCourtV1?:WorldCourtProfileV1; readonly worldLadderV1?:1; readonly worldLadderSportV1?:1; readonly comparableRatingV1?:1; readonly comparableRankedV1?:1; readonly comparableEconomyV1?:1|2|3; /** A pair of the world that came for the Crown. */ readonly callV1?:CallPairV1; /** Road to the Crown TEST: the pair of a bracket set that is not a club regular. */ readonly roadFoeV1?:RoadFoe;
  readonly primeFormV1?:Readonly<PrimaryAxes>;
  readonly economyPilotV1?: 1;
  readonly equipmentJourneyV1?:1;
  readonly premiumMasteryJourneyV1?:1;
  readonly courtSideV1?: 'left' | 'right';
  readonly racketVariantV1?: LiveRacketVariantV1;
  readonly staminaCareerV1?: 1;
  readonly a633CareerV1?: 1 | 2;
  readonly flatDrivePilotV1?: 1;
  readonly unifiedAlphaV1?: 1;
  /** Distinguishes the exact-model catalogue from prior frozen family IDs; no new execution law. */
  readonly racketRolesV1?: 1;
  readonly rarityOverlapV1?: 1;
  readonly gearEnduranceV1?:number;
  /** v6: raw gear endurance, with smooth whole-kit curve, independent of v5 signed replays. */
  readonly gearEnduranceV2?:number;
  /** Physical execution law v7, old profiles/records have no such mark. */
  readonly highCourtV1?:1;
  readonly equipmentBalanceV1?:1;
  /** Both independently authorized TESTs, frozen only for their dedicated combined career. */
  readonly athleteIntegrationV1?:1;
  readonly unifiedKitV1?: readonly { readonly id: ModelId; readonly level: 1|2|3|4|5 }[];
  readonly techniqueLoadoutV1?: TechniqueLoadoutV1;
  readonly skillWebV1?: FrozenSkillWebV1;
  readonly heroMasteryV1?: HeroMasteryV1;
  readonly opponentPolicyV1?: OpponentPolicyV1;
  readonly progression?: Build["progression"];
  readonly version: typeof SPORTING_SETUP_VERSION;
  /** Opt-in short-set series. Absent from all old records. */
  readonly bo3Leg?: { readonly version: 'bo3-short-v1' | 'bo3-rpg-v2'; readonly ordinal: 0 | 1 | 2; readonly first: 'near' | 'far' };
  readonly seq: number;
  readonly seed: string;
  readonly ruleset: 'short-set-v1';
  readonly champion: boolean;
  readonly frontierIndex: number;
  readonly rivalName: string;
  readonly rivalStyleKind: string;
  readonly partnerId: string;
  readonly chemistry: number;
  readonly playerSide: 'left' | 'right';
  readonly athletes: readonly [SetupAthlete, SetupAthlete, SetupAthlete, SetupAthlete];
  readonly styles: Styles;
  readonly talents: { readonly eligible: readonly string[]; readonly active: readonly string[]; readonly signature?: string; readonly kernelEffect: 'none' };
  readonly sportingEngine?: string;
}

/** The sporting replay identity derives from the frozen preparation, not the UI. */
export function validHeroMasterySetup(setup: SportingSetup, scale: ScaleId): boolean {
  if (!hasHeroMasteryMark(setup)) return setup.progression?.tendency === undefined && setup.progression?.mastery === undefined;
  const tendency = setup.progression?.tendency;
  // Mastery tiers exist only on v3 and later, only above tier 1, and only for an equipped technique.
  const mastery = setup.progression?.mastery;
  if (mastery !== undefined && (!isMasteredRpgMark(setup.heroMasteryV1) || !validMasteryV3(mastery, setup.progression))) return false;
  const common = scale === CONVERGENCE_SCALE && onCurrentCourt(setup) && setup.bo3Leg === undefined &&
    admittedSportingPair(setup);
  if (setup.heroMasteryV1 === 1) return common && setup.progression?.angle === true && tendency === undefined;
  // Integrated RPG v1: every admitted ordinary Live set, with or without a learned option equipped.
  return isIntegratedRpgMark(setup.heroMasteryV1) && common &&
    (!isCombinedRpgMark(setup.heroMasteryV1) || Boolean(readOpponentPolicyV1(setup.opponentPolicyV1))) && typeof setup.progression?.angle === 'boolean' &&
    Number.isSafeInteger(setup.progression.endurance) && setup.progression.endurance >= 0 &&
    (tendency === undefined || isHeroTendency(tendency));
}
function validMasteryV3(mastery: unknown, progression: Build['progression']): boolean {
  if (!mastery || typeof mastery !== 'object' || Array.isArray(mastery)) return false;
  const keys = Object.keys(mastery);
  const tier = (v: unknown) => v === 2 || v === 3;
  const m = mastery as Record<string, unknown>;
  return keys.length > 0 && keys.every(k => (k === 'angle' && progression?.angle === true && tier(m[k])) ||
    (k === 'rush' && progression?.tendency === 'net_attacker' && tier(m[k])));
}
export const isIntegratedRpgSetup = (setup: { readonly heroMasteryV1?: HeroMasteryV1 } | undefined): boolean =>
  isIntegratedRpgMark(setup?.heroMasteryV1);
/** Replay consumes the stored pair of policies, not a lookup in today's named roster. */
export function validOpponentPolicySetup(setup: SportingSetup, scale: ScaleId): boolean {
  if (!hasOpponentPolicyMark(setup)) return true;
  return Boolean(readOpponentPolicyV1(setup.opponentPolicyV1) && (!hasHeroMasteryMark(setup) || isIntegratedRpgSetup(setup)) &&
    scale === CONVERGENCE_SCALE && typeof setup.progression?.angle === 'boolean' &&
    Number.isSafeInteger(setup.progression.endurance) && setup.progression.endurance >= 0 && onCurrentCourt(setup) && setup.bo3Leg === undefined);
}

/** Additional equipment identity; execution still uses the recorded effective axes and normal kernel. */
export function validLiveRacketVariantSetup(setup:SportingSetup, scale:ScaleId):boolean {
  if (!hasLiveRacketVariantV1(setup)) return true;
  const integrated = isIntegratedRpgSetup(setup);
  // The Power model exists only inside the integrated candidate; v1 keeps its single Control model.
  return isLiveRacketVariantV1(setup.racketVariantV1, integrated, setup.heroMasteryV1 === INTEGRATED_RPG_V5) && scale === CONVERGENCE_SCALE &&
    setup.champion === false && setup.bo3Leg === undefined && Boolean(setup.progression) &&
    (integrated || (!hasHeroMasteryMark(setup) && !hasOpponentPolicyMark(setup))) &&
    admittedSportingPair(setup);
}

export const hasFlatDrivePilotMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value, 'flatDrivePilotV1'));

export function validFlatDrivePilotSetup(setup: SportingSetup, scale: ScaleId): boolean {
  const progression = setup.progression;
  const carriesTechnique = Boolean(progression && Object.hasOwn(progression, 'flatDrive'));
  if (!hasFlatDrivePilotMark(setup)) return !carriesTechnique;
  return setup.flatDrivePilotV1 === 1 && setup.staminaCareerV1 === 1 &&
    !hasA633CareerMark(setup) && setup.heroMasteryV1 === INTEGRATED_RPG_V5 &&
    scale === CONVERGENCE_SCALE && setup.champion === false && setup.bo3Leg === undefined &&
    Boolean(readOpponentPolicyV1(setup.opponentPolicyV1)) && Boolean(progression) &&
    admittedSportingPair(setup) &&
    (!carriesTechnique || progression?.flatDrive === 1 || progression?.flatDrive === 2 || progression?.flatDrive === 3);
}

export const hasTechniqueLoadoutV1 = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value, 'techniqueLoadoutV1'));

export const hasUnifiedAlphaMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value,'unifiedAlphaV1'));

export function validTechniqueCareerSetup(setup: SportingSetup, scale: ScaleId): boolean {
  if(setup.equipmentJourneyV1===1&&setup.premiumJourneyV1===2?setup.premiumMasteryJourneyV1!==1:Object.hasOwn(setup,"premiumMasteryJourneyV1"))return false;
  if(setup.premiumJourneyV1===3 && Object.hasOwn(setup,"equipmentJourneyV1"))return false;
  if(Object.hasOwn(setup,"equipmentJourneyV1")&&(setup.equipmentJourneyV1!==1||setup.economyPilotV1!==1))return false;
  if (hasEconomyPilotMark(setup) && (setup.economyPilotV1!==1 || scale!==CONVERGENCE_SCALE || hasA633CareerMark(setup)&&!((setup.premiumJourneyV1===2||setup.premiumJourneyV1===3)&&setup.a633CareerV1===2&&setup.unifiedAlphaV1===1) || hasFlatDrivePilotMark(setup))) return false;
  const roleCatalogue = Object.hasOwn(setup,'racketRolesV1');
  if(Object.hasOwn(setup,'rarityOverlapV1')&&(setup.rarityOverlapV1!==1||!roleCatalogue))return false;
  if (roleCatalogue && (setup.racketRolesV1 !== 1 || setup.unifiedAlphaV1 !== 1 || setup.economyPilotV1 !== 1 ||
      setup.premiumJourneyV1 !== 3 || setup.a633CareerV1 !== 2 || scale !== CONVERGENCE_SCALE || hasLiveRacketVariantV1(setup))) return false;
  const kit = setup.unifiedKitV1;
  if (hasUnifiedAlphaMark(setup)) {
    if (setup.unifiedAlphaV1!==1 || !hasTechniqueLoadoutV1(setup) ||
        !Array.isArray(kit) || kit.length>ARCHIVE_SLOTS.length) return false;
    let lastSlot=-1;
    for (const item of kit) {
      const model=item && typeof item.id==='string' ? archiveModel(item.id) : undefined;
      const slot=model ? ARCHIVE_SLOTS.indexOf(model.slot) : -1;
      if (slot<=lastSlot || (model?.slot === 'racket' && Boolean(rarityPoolModel(model.id)||racketRoleOf(model.id)) !== roleCatalogue) || Object.keys(item).length!==2 ||
          !Number.isInteger(item.level) || item.level<1 || item.level>5) return false;
      lastSlot=slot;
    }
  } else if (Object.hasOwn(setup,'unifiedKitV1')) return false;
  if (!hasTechniqueLoadoutV1(setup)) return true;
  const { techniqueLoadoutV1: loadout, progression } = setup;
  if (!validTechniqueLoadoutV1(loadout) || !progression || setup.staminaCareerV1 !== 1 ||
      (hasA633CareerMark(setup) && setup.unifiedAlphaV1!==1) || hasFlatDrivePilotMark(setup) || setup.heroMasteryV1 !== INTEGRATED_RPG_V5 ||
      scale !== CONVERGENCE_SCALE || !onCurrentCourt(setup) || setup.bo3Leg !== undefined ||
      !readOpponentPolicyV1(setup.opponentPolicyV1) || !admittedSportingPair(setup)) return false;
  return matchesLegacyTechniqueBindings(progression,loadout);
}

const validFrozenPartnerGrowth=(setup:SportingSetup)=>!hasPartnerGrowthMark(setup)||Boolean(
  validPartnerGrowthProfile(setup.partnerGrowthV1)&&setup.partnerGrowthV1!.partnerId===setup.partnerId&&
  setup.chemistry===setup.partnerGrowthV1!.chemistry&&setup.frontierIndex===FRONTIERS.length-1&&!setup.champion&&!setup.bo3Leg&&
  setup.premiumJourneyV1===3&&setup.primeSportV1===3&&setup.staminaCareerV1===1&&setup.a633CareerV1===2&&
  setup.athletes[1]?.id==='partner'&&setup.athletes[1].name===PARTNERS_CATALOG[setup.partnerId]?.name&&canonicalJson(setup.athletes[1].permanent)===canonicalJson(setup.partnerGrowthV1!.axes)&&
  canonicalJson(setup.athletes[1].effective)===canonicalJson(setup.partnerGrowthV1!.axes));
export const isManualServiceCareerSetup=(setup:Pick<SportingSetup,'racketRolesV1'|'manualServiceCareerV1'|'premiumJourneyV1'|'a633CareerV1'|'staminaCareerV1'|'champion'|'bo3Leg'|'rankedEventV1'|'rankedCupEventV1'|'clubRevisitV1'|'worldCourtV1'|'wholeCourtV1'>):boolean =>
  (setup.manualServiceCareerV1===1 || setup.manualServiceCareerV1===2 || setup.manualServiceCareerV1===3 || setup.manualServiceCareerV1===4 || setup.manualServiceCareerV1===5 || setup.manualServiceCareerV1===6 && setup.racketRolesV1===1) && setup.premiumJourneyV1===3 && setup.a633CareerV1===2 &&
  setup.staminaCareerV1===1 && onCurrentCourt(setup) && setup.bo3Leg===undefined &&
  (hasWholeCourtMark(setup) ? isWholeCourt(setup) : !isEventSet(setup));
function validThirdPairSetup(setup:SportingSetup){
  if(!Object.hasOwn(setup,'thirdPairV1'))return true;
  const c=threePairCard(setup.frontierIndex,setup.rivalName);
  const axes=setup.frontierIndex===0?{power:6,agility:4,control:4}:c?.axes;
  return markedThirdPair(setup)&&Boolean(c&&axes&&(!hasStaminaCareerMark(setup)&&!hasOpponentPolicyMark(setup)||setup.staminaCareerV1===1&&setup.opponentPolicyV1?.far.every((p,i)=>p===c.far[i]))&&
    !setup.clubRevisitV1&&!setup.callV1&&!setup.worldCourtV1&&!setup.rankedEventV1&&!setup.rankedCupEventV1&&
    setup.athletes.slice(2).every((a,i)=>a.name===c.name.split(' & ')[i]&&AXES.every(k=>a.permanent[k]===axes[k]&&a.effective[k]===axes[k])));
}
export const validStaminaCareerSetup = (setup: SportingSetup, scale: ScaleId): boolean =>
  validThirdPairSetup(setup) && validComparableCourt(setup) && validWorldLadderSportMark(setup) &&
  (!Object.hasOwn(setup,'equipmentBalanceV1')||(setup.equipmentBalanceV1===1&&setup.highCourtV1===1)) &&
  (Object.hasOwn(setup,'athleteIntegrationV1') ? setup.athleteIntegrationV1===1&&setup.equipmentBalanceV1===1&&Object.hasOwn(setup,'skillWebV1') : !(Object.hasOwn(setup,'equipmentBalanceV1')&&Object.hasOwn(setup,'skillWebV1'))) &&
  (!Object.hasOwn(setup,'skillWebV1') || (setup.manualServiceCareerV1===6&&setup.unifiedAlphaV1===1&&setup.primeSportV1===3&&setup.primeRecoveryV1===1000&&setup.primeFormV1!==undefined&&Object.values(setup.primeFormV1).every(n=>n===0)&&validFrozenSkillWeb(setup.skillWebV1)&&setup.techniqueLoadoutV1?.profile==='ordinary-techniques-v2'&&canonicalJson(setup.techniqueLoadoutV1.active)===canonicalJson(ownedTechniques(setup.skillWebV1).filter(t=>t.id==='soft_angle'||t.id==='net_rush')))) &&
  (!Object.hasOwn(setup,'highCourtV1') || (setup.highCourtV1===1&&Object.hasOwn(setup,'gearEnduranceV2')&&!Object.hasOwn(setup,'gearEnduranceV1')&&isCourtLaw(setup.courtLawV1)&&setup.primeSportV1===3&&setup.staminaCareerV1===1&&setup.shotSkillV1===1&&validKitLaw(setup.kitLawV1))) &&
  (!Object.hasOwn(setup,'gearEnduranceV2') || (!Object.hasOwn(setup,'gearEnduranceV1')&&setup.staminaCareerV1===1&&setup.rarityOverlapV1===1&&scale===CONVERGENCE_SCALE&&Array.isArray(setup.unifiedKitV1)&&setup.unifiedKitV1.every(item=>item&&typeof item.id==='string'&&!!(setup.highCourtV1===1?integerPoolPointsV7:integerPoolPointsV6)(item.id,item.level))&&validKitLaw(setup.kitLawV1)&&compatibleSmoothKitPoints(setup.kitLawV1.points,kitPoints(setup.unifiedKitV1.map(item=>({...item,...(setup.equipmentBalanceV1===1?{balanceV1:1 as const}:{}),...(setup.highCourtV1===1?{integerV7:1 as const}:{integerV6:1 as const})}))))&&Number.isInteger(setup.gearEnduranceV2)&&setup.gearEnduranceV2===(setup.equipmentBalanceV1===1?rawKitPointsBalance:setup.highCourtV1===1?rawKitPointsV7:rawKitPointsV6)(setup.unifiedKitV1).endurance)) &&
  (!Object.hasOwn(setup,'gearEnduranceV1') || (setup.staminaCareerV1===1&&setup.rarityOverlapV1===1&&scale===CONVERGENCE_SCALE&&Array.isArray(setup.unifiedKitV1)&&setup.unifiedKitV1.every(item=>item&&typeof item.id==='string'&&!!integerPoolPointsV5(item.id,item.level))&&validKitLaw(setup.kitLawV1)&&canonicalJson(setup.kitLawV1.points)===canonicalJson(kitPoints(setup.unifiedKitV1.map(item=>({...item,integerV5:1 as const}))))&&Number.isInteger(setup.gearEnduranceV1)&&setup.gearEnduranceV1===integerPoolEndurancePoints(setup.unifiedKitV1))) &&
  (!Object.hasOwn(setup,'manualServiceCareerV1') || isManualServiceCareerSetup(setup) && setup.unifiedAlphaV1===1 && hasTechniqueLoadoutV1(setup) && scale===CONVERGENCE_SCALE) &&
  validFrozenPartnerGrowth(setup) &&
  (!hasPremiumJourneyMark(setup)||Boolean(setup.economyPilotV1===1&&(setup.premiumJourneyV1===1&&hasClubRevisitMark(setup)&&!hasA633CareerMark(setup)||(setup.premiumJourneyV1===2||setup.premiumJourneyV1===3)&&setup.a633CareerV1===2&&setup.unifiedAlphaV1===1&&hasTechniqueLoadoutV1(setup)))) &&
  (!hasClubRevisitMark(setup)||Boolean(setup.unifiedAlphaV1===1&&setup.staminaCareerV1===1&&(!hasA633CareerMark(setup)||(setup.premiumJourneyV1===2||setup.premiumJourneyV1===3)&&setup.a633CareerV1===2)&&(!hasEconomyPilotMark(setup)||setup.premiumJourneyV1===1||setup.premiumJourneyV1===2||setup.premiumJourneyV1===3)&&!hasFlatDrivePilotMark(setup)&&hasTechniqueLoadoutV1(setup)&&[...setup.athletes.slice(2)].every(a=>validClubRevisitAxes(setup,a.permanent)&&validClubRevisitAxes(setup,a.effective)))) &&
  (Object.hasOwn(setup,'primeSportV1') ? (setup.primeSportV1===1||setup.primeSportV1===2||setup.primeSportV1===3)&&setup.premiumJourneyV1===3&&setup.a633CareerV1===2&&setup.unifiedAlphaV1===1&&Boolean(setup.primeFormV1&&Object.keys(setup.primeFormV1).length===3&&(['power','agility','control'] as const).every(a=>Number.isFinite(setup.primeFormV1![a])&&setup.primeFormV1![a]>=0&&setup.primeFormV1![a]<=2&&Math.abs(Math.round(setup.primeFormV1![a]*1000)-setup.primeFormV1![a]*1000)<1e-8)) : !Object.hasOwn(setup,'primeFormV1')) &&
  (setup.primeSportV1===3?validPrimeRecovery(setup.primeRecoveryV1):!Object.hasOwn(setup,"primeRecoveryV1")) &&
  (!hasWorldCourtMark(setup)||admittedSportingPair(setup)) && validRankedMatchShape(setup) && validRankedCupShape(setup) &&
  validTechniqueCareerSetup(setup, scale) &&
  validFlatDrivePilotSetup(setup, scale) &&
  (!hasA633CareerMark(setup) || ((setup.a633CareerV1 === 1 || setup.a633CareerV1 === 2 && setup.unifiedAlphaV1===1 && (!Object.hasOwn(setup,'economyPilotV1')||setup.premiumJourneyV1===2||setup.premiumJourneyV1===3) && hasTechniqueLoadoutV1(setup)) && setup.staminaCareerV1 === 1)) &&
  (!hasStaminaCareerMark(setup) || (setup.staminaCareerV1 === 1 && scale === CONVERGENCE_SCALE &&
    setup.heroMasteryV1 === INTEGRATED_RPG_V5 && onCurrentCourt(setup) && setup.bo3Leg === undefined &&
    Boolean(readOpponentPolicyV1(setup.opponentPolicyV1)) && Boolean(setup.progression) &&
    admittedSportingPair(setup)));

export const executionForSetup = (setup: SportingSetup, scale: ScaleId) =>
  setup.staminaCareerV1 === 1 && validStaminaCareerSetup(setup,scale) ? hasTechniqueLoadoutV1(setup) ? (setup.a633CareerV1===2 ? (isManualServiceCareerSetup(setup)?(setup.manualServiceCareerV1===6?RACKET_SPORTING_CHOICE_CAREER_V1:setup.manualServiceCareerV1===5?RACKET_MANUAL_CATALOGUE_CAREER_V1:setup.manualServiceCareerV1===4?RACKET_MANUAL_GLASS_CAREER_V1:setup.manualServiceCareerV1===3?RACKET_SERVICE_RULES_CAREER_V3:setup.manualServiceCareerV1===2?RACKET_SERVICE_FENCE_CAREER_V2:RACKET_MANUAL_SERVICE_CAREER_V1):RACKET_D23_STAMINA_A633_TECHNIQUES_V2) : setup.a633CareerV1===1 ? RACKET_D23_STAMINA_A633_TECHNIQUES : RACKET_D23_STAMINA_TECHNIQUES) : setup.flatDrivePilotV1 === 1 ? RACKET_D23_STAMINA_FLAT_DRIVE : setup.a633CareerV1 === 1 ? RACKET_D23_STAMINA_A633_CAREER : RACKET_D23_STAMINA_CAREER :
  setup.heroMasteryV1 === INTEGRATED_RPG_V5 ? RACKET_D23_RPG_V5 :
  setup.heroMasteryV1 === INTEGRATED_RPG_V4 ? RACKET_D23_RPG_V4 : setup.heroMasteryV1 === INTEGRATED_RPG_V3 ? RACKET_D23_RPG_V3 : setup.heroMasteryV1 === INTEGRATED_RPG_V2 ? RACKET_D23_RPG_V2 : setup.heroMasteryV1 === INTEGRATED_RPG_V1 ? RACKET_D23_RPG_V1 : setup.heroMasteryV1 === 1 ? RACKET_D23_HERO_SOFT_ANGLE_V1
    : setup.opponentPolicyV1 ? RACKET_D23_RIVAL_PLACEMENT_V1 : physicalExecutionOf(scale);

const AXES = ['power', 'agility', 'control'] as const;
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const clamp = (n: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, n));

/** Kernel style from the existing rival style contract. */
export function styleForRival(kind: string): Style {
  return kind === 'net_crushers' ? 'attacking' : kind === 'glass_retrievers' ? 'defensive' : 'balanced';
}
export function styleForPlan(plan: MatchPlan): Style {
  return plan === 'net_pressure' ? 'attacking' : plan === 'patient_defense' ? 'defensive' : 'balanced';
}

/**
 * Map career axes (about 4 to 20+) onto the kernel's 1-10 scale. The kernel scale is relative: 5 is "as strong as the field".
 *  - raw-clamp: the naive mapping; saturates from the intermediate stage on and erases late-career differences.
 *  - field-relative: tanh of the gap to the four-athlete field mean, per axis. Late-career levels do not reset: an athlete
 *    keeps the same expression whether the whole field is 8 or 18, and a real gap always shows.
 *  - field-steep: the same with a steeper gain (gap/2.5), so moderate career gaps reach the kernel's expressive range.
 *  - rival-anchored: tanh of the gap to the rival pair, per axis.
 */
export function toBuild(effective: PrimaryAxes, field: PrimaryAxes[], rivals: PrimaryAxes[], scale: ScaleId, sync?: number): Build {
  const out = { power: 5, agility: 5, control: 5 } as Record<typeof AXES[number], number>;
  for (const axis of AXES) {
    const v = effective[axis];
    out[axis] = scale === 'raw-clamp' ? clamp(Math.round(v), 1, 10)
      : 5 + 7.5 * Math.tanh((v - mean((scale === 'rival-anchored' ? rivals : field).map(a => a[axis]))) / (scale === 'field-steep' ? 2.5 : 6));
  }
  return { ...out, ...(sync === undefined ? {} : { sync }) };
}

/**
 * pair-relative: both partners share the pair's edge over the rival pair (hero-weighted like the core engine), and each keeps half
 * of their own deviation from their pair's strength. A strong hero carries a modest partner instead of the rivals simply targeting the weaker athlete.
 */
function pairRelative(hero: PrimaryAxes, partner: PrimaryAxes, rival: PrimaryAxes, chemistry: number): Builds {
  const strength = (axis: typeof AXES[number]) => HERO_SHARE * hero[axis] + (1 - HERO_SHARE) * partner[axis];
  const one = (own: PrimaryAxes, ownTeam: (a: typeof AXES[number]) => number, oppTeam: (a: typeof AXES[number]) => number, sync?: number): Build => {
    const out = { power: 5, agility: 5, control: 5 } as Record<typeof AXES[number], number>;
    for (const axis of AXES) out[axis] = 5 + 7.5 * Math.tanh(((ownTeam(axis) - oppTeam(axis)) + 0.5 * (own[axis] - ownTeam(axis))) / PAIR_GAIN);
    return { ...out, ...(sync === undefined ? {} : { sync }) };
  };
  const mine = strength, theirs = (axis: typeof AXES[number]) => rival[axis];
  return { alex: one(hero, mine, theirs), mateo: one(partner, mine, theirs, chemistry), mia: one(rival, theirs, mine), leo: one(rival, theirs, mine) };
}

/** Versioned Prime physical TEST; XP form is applied exactly once after normal mapping. */
function legacyPrimePhysicalBuilds(setup:SportingSetup):Builds {
  const law=isCourtLaw(setup.courtLawV1), b=law?courtLawBuilds(setup):physicalBuildsV1(setup);
  if((setup.primeSportV1!==2&&setup.primeSportV1!==3)||!setup.primeFormV1)return b;
  const hero=b.alex!, form=setup.primeFormV1;
  const axis=(a:keyof PrimaryAxes)=>Math.min(law?20:11,hero[a]+.5*form[a]);
  return {...b,alex:{...hero,power:axis('power'),agility:axis('agility'),control:axis('control')}};
}

function primePhysicalBuilds(setup:SportingSetup):Builds {
  const legacy=legacyPrimePhysicalBuilds(setup);
  if(setup.highCourtV1!==1)return legacy;
  const raw=courtLawBuilds(setup),form=setup.primeFormV1;
  return Object.fromEntries(Object.entries(legacy).map(([id,b])=>{
    const o=raw[id as keyof Builds]!;
    const extra=id==='alex'&&form?form:{power:0,agility:0,control:0};
    const highAxesV1={power:o.power+.5*extra.power,agility:o.agility+.5*extra.agility,control:o.control+.5*extra.control};
    return [id,{...b!,highAxesV1}];
  })) as Builds;
}

/** Kernel builds for the four athletes of a setup. */
export function setupBuilds(setup: SportingSetup, scale: ScaleId = 'pair-relative', pointIndex = 0, lastSignature = -100): Builds {
  const racketProfileV2 = scale === CONVERGENCE_SCALE && setup.heroMasteryV1 === INTEGRATED_RPG_V5 &&
    validLiveRacketVariantSetup(setup,scale) ? (setup.racketVariantV1 === POWER_RACKET_V2 ? 'power'
      : setup.racketVariantV1 === CONTROL_RACKET_V2 ? 'control' : undefined) : undefined;
  const profile = {...(racketProfileV2 ? {racketProfileV2} as const : {}),...(setup.gearEnduranceV1===undefined?{}:{gearEnduranceV1:setup.gearEnduranceV1}),...(setup.gearEnduranceV2===undefined?{}:{gearEnduranceV2:setup.gearEnduranceV2})};
  const techniqueLoadout = hasTechniqueLoadoutV1(setup)
    ? {techniqueLoadoutV1:setup.techniqueLoadoutV1,...(setup.skillWebV1?{skillWebV1:setup.skillWebV1}:{})} : {};
  if (setup.courtSideV1 !== undefined) {
    if (scale !== CONVERGENCE_SCALE || setup.bo3Leg || !setup.progression ||
        (setup.courtSideV1 !== 'left' && setup.courtSideV1 !== 'right')) throw new Error('invalid Live formation');
    const b = primePhysicalBuilds(setup);
    return {...b, alex: {...b.alex!, progression: setup.progression, courtSideV1: setup.courtSideV1, ...profile, ...techniqueLoadout}};
  }
  if(scale === CONVERGENCE_SCALE){
    const b=primePhysicalBuilds(setup);
    return setup.progression?{...b,alex:{...b.alex!,progression:setup.progression,...profile,...techniqueLoadout}}:b;
  }
  if (scale === PHYSICAL_COORDINATION_SCALE || scale === PHYSICAL_POWER_V1_SCALE) return physicalBuildsV1(setup);
  if (scale === PHYSICAL_PROGRESSION_SCALE || scale === PHYSICAL_POWER_V2_SCALE) return physicalBuildsV2(setup);
  const [hero, partner, a, b] = setup.athletes.map(x => x.effective) as PrimaryAxes[];
  if (scale === 'pair-relative' || scale === CONTEXTUAL_SCALE) {
    const builds = pairRelative(hero!, partner!, a!, setup.chemistry);
    if (scale === CONTEXTUAL_SCALE) builds.alex = { ...builds.alex!, contextual: contextualBuild(setup, pointIndex, lastSignature) };
    return builds;
  }
  const field = [hero!, partner!, a!, b!];
  const rivals = [a!, b!];
  return {
    alex: toBuild(hero!, field, rivals, scale),
    mateo: toBuild(partner!, field, rivals, scale, setup.chemistry),
    mia: toBuild(a!, field, rivals, scale),
    leo: toBuild(b!, field, rivals, scale),
  };
}

/** Read-only projection of the next ordinary or champion match of a career. Does not change the career. */
export function sportingSetupFromCareer(career: DeltaState, plan: MatchPlan = 'balanced', fixture?: { ordinaryName?: string; arenaEvent?: DeltaArenaEvent; elite?: boolean }): SportingSetup | null {
  const champion = canPlayChampion(career);
  const prepared = career.draft ? career : prepareDeltaMatch(career, champion, plan, fixture?.arenaEvent, fixture?.elite, fixture?.ordinaryName);
  const draft = prepared.draft;
  if (!draft) return null;
  const partner = PARTNERS_CATALOG[draft.partnerId] ?? PARTNERS_CATALOG.partner_mateo!;
  const partnerAxes = getPartnerGrowth(career.athlete, partner.id).effectiveAxes;
  const rival = getRivalProfile(draft.rivalName, draft.rivalAxes);
  const rpg = rpgMatchInput(career);
  const permanent = career.athlete.axes;
  const eligible = rpg ? AXES.filter(a => rpg.permanent[a] >= 5) : [];
  const active = rpg ? AXES.filter(a => (rpg.activeMask & (1 << AXES.indexOf(a))) !== 0) : [];
  const generated=draft.worldCourtV1;
  const foe=draft.roadGameV1?.foe;
  const call=draft.callV1, far=generated??call??foe??(draft.thirdPairV1===1?{name:draft.rivalName}:undefined);
  const rivalStyle = call?callKind(call.style):foe?callKind(foe.style):generated?worldCourtStyleKind(generated):rival.styleKind;
  return {
    version: SPORTING_SETUP_VERSION,
    seq: draft.seq,
    seed: career.athlete.createdAtMs + ':delta:' + draft.seq,
    ruleset: 'short-set-v1',
    champion: draft.champion,
    frontierIndex: draft.frontierIndex,
    rivalName: draft.rivalName,
    ...(draft.comparableRatingV1===1?{comparableRatingV1:1 as const,...(draft.comparableRankedV1===1?{comparableRankedV1:1 as const}:{}),...(draft.comparableEconomyV1!==undefined?{comparableEconomyV1:draft.comparableEconomyV1}:{})}:{}),
    ...(draft.thirdPairV1===1?{thirdPairV1:1 as const}:{}),
    ...(generated?{worldCourtV1:generated,...(draft.worldLadderSportV1===1?{worldLadderSportV1:1 as const}:{}),...(draft.worldLadderV1===1?{worldLadderV1:1 as const}:{rankedCupEventV1:draft.rankedCupEventV1})}:{}),...(call?{callV1:call}:{}),...(foe?{roadFoeV1:foe}:{}),
    ...(hasClubRevisitMark(draft)?{clubRevisitV1:draft.clubRevisitV1}:{}),
    ...(hasPremiumJourneyMark(draft)?{premiumJourneyV1:draft.premiumJourneyV1}:{}),
    ...(isCourtLaw(draft.courtLawV1)?{courtLawV1:draft.courtLawV1}:{}),...(isCourtLaw(draft.courtLawV1)&&draft.partnerMannerV1===1?{partnerMannerV1:1 as const}:{}),...(isCourtLaw(draft.courtLawV1)&&draft.shotSkillV1===1?{shotSkillV1:1 as const,...(draft.chargeLawV1===1?{chargeLawV1:1 as const,...(draft.placeLawV1===1?{placeLawV1:1 as const,...(draft.stepLawV1===1?{stepLawV1:1 as const,...(draft.titleEaseV1===1?{titleEaseV1:1 as const,...(draft.rallyLawV1===1?{rallyLawV1:1 as const}:{})}:{}),...(isGround(draft.groundV1)?{groundV1:draft.groundV1}:{})}:{})}:{})}:{})}:{}),
    ...(Object.hasOwn(draft,'manualServiceCareerV1')?{manualServiceCareerV1:draft.manualServiceCareerV1}:{}),...(draft.wholeCourtV1===1?{wholeCourtV1:1 as const}:{}),
    rivalStyleKind: rivalStyle,
    partnerId: partner.id,
    chemistry: career.athlete.partnerChemistry[partner.id] ?? partner.baseChemistry,
    ...(draft.courtSideV1 ? { courtSideV1: draft.courtSideV1 } : {}),
    ...(hasA633CareerMark(draft) ? { a633CareerV1: draft.a633CareerV1 } : {}),
    ...(hasStaminaCareerMark(draft) ? { staminaCareerV1: draft.staminaCareerV1 } : {}),
    ...(hasHeroMasteryMark(draft) ? { heroMasteryV1: draft.heroMasteryV1 } : {}),
    ...(hasOpponentPolicyMark(draft) ? { opponentPolicyV1: readOpponentPolicyV1(draft.opponentPolicyV1) } : {}),
    playerSide: career.athlete.preferredSide as 'left' | 'right',
    athletes: [
      { id: 'hero', name: career.athlete.athleteName, permanent: { ...permanent }, effective: { ...draft.athleteAxes } },
      { id: 'partner', name: partner.name, permanent: { ...partnerAxes }, effective: { ...partnerAxes } },
      { id: 'rival_a', name: far?far.name.split(' & ')[0]!:draft.rivalName, permanent: { ...draft.rivalAxes }, effective: { ...draft.rivalAxes } },
      { id: 'rival_b', name: far?far.name.split(' & ')[1]!:draft.rivalName, permanent: { ...draft.rivalAxes }, effective: { ...draft.rivalAxes } },
    ],
    styles: { near: styleForPlan(draft.selected ?? draft.plan), far: (isCourtLaw(draft.courtLawV1) && !generated ? LAW_STYLES[draft.rivalName] : undefined) ?? styleForRival(rivalStyle) },
    talents: { eligible, active, ...(rpg?.signature ? { signature: rpg.signature } : {}), kernelEffect: 'none' },
    ...(career.sportingEngine ? { sportingEngine: career.sportingEngine } : {}),
  };
}
