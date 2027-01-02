import {comparablePairOf} from '../longTerm/comparableRating';
import {freezeSkillWeb,ownedTechniques,validFrozenSkillWeb} from '../skillWeb/careerPlan';
import {livingLevel} from '../livingHome/rules';
import { onCurrentCourt } from '../livePractice/wholeCourt';
import type { PrimaryAxes } from '../../core/types';
import { rawKitPointsBalance, rawKitPointsV7 } from '../bplus/integerRarityPoolV7';
import { rawKitPointsV6 } from '../bplus/integerRarityPoolV6';
import { integerPoolEndurancePoints } from '../bplus/integerRarityPoolV5';
import { kitItems, kitPoints } from '../bplus/kitPoints';
import type { KitLawV1 } from '../livePractice/kitLaw';
import {fixedWorldLadderRise} from '../livePractice/worldLadderSportV1';
import { rivalRise, type DepthLawV1, type TourKind } from '../livePractice/depthLaw';
import { eligiblePartnerGrowthDraft, hasPartnerGrowthMark, mateStep, validEarnedPartnerGrowth } from '../longTerm/partnerVeteranGrowth';
import {primeRecoveryPermille} from '../longTerm/primeEndurance';
import { primeProjection } from '../longTerm/athletePrime';
import { bodyOf, bodyTier } from '../livingHome/rules';
import { techniqueAxes, TECHNIQUE_PROFILE_V1, TECHNIQUE_PROFILE_V2, TECHNIQUE_IDS_V1, techniqueTierV1, type TechniqueLoadoutV1 } from '../athleteMastery9/techniqueRegistryV1';
import { ARCHIVE_SLOTS, archiveModel, type ArchiveLoadout, type ArchiveProgress } from '../bplus/archive';
import { alphaOutfitBonus } from '../bplus/alphaOutfits';
import { claimedMasteryCopies } from '../bplus/manualMerge';
import { masteryLevel, masteryLoadoutBonus } from '../bplus/equipmentMastery';
import { d23RivalPolicyForOrdinaryLive } from '../livePractice/d23RivalAdapter';
import { BASE_RACKET_V1, isLiveRacketVariantV1, isRacketModelV2, racketVariantDelta, readRacketChoiceV1 } from '../bplus/racketChoiceV1';
import { applyRpg, flatDriveAccess, masteryTier, permanentRank, techniqueAccessV1, techniqueEquippedV1, techniqueLearnedV1, type RpgState } from '../../lib/legacies/progression';
import {hasWorldCourtMark,admittedSportingPair} from '../longTerm/worldCourtAdmission';
import { hasHeroMasteryMark, INTEGRATED_RPG_V5, isMasteredRpgMark, isNamedOrdinaryPair } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import { CONVERGENCE_SCALE, isIntegratedRpgSetup, sportingSetupFromCareer, validHeroMasterySetup, validStaminaCareerSetup, validOpponentPolicySetup, type SportingSetup } from '../livePractice/sportingSetup';
import { effectiveAxes, deltaFrontier, isArenaLiveDraft, isPostCrownOrdinaryLiveDraft, tourBlocksLive, postCrownOrdinaryLivePair, settleDeltaSportingScore, type DeltaMatchDraft, type DeltaState } from '../w19/deltaEngine';
import { liveCupObjective } from './objectives';
import type { LiveObjectiveCounts } from '../livePractice/liveObjectives';
import { roadRole } from '../longTerm/preCrownRoad';
import { roadRise } from '../longTerm/roadFields';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { setupForHistoricalDigest } from './setupCompatibility';
import { rewardInput, type LiveMatchRecord, type LiveOutcome } from './record';

type RacketMatch = Pick<DeltaMatchDraft,'archiveLoadout'|'champion'|'frontierIndex'|'heroMasteryV1'|'opponentPolicyV1'|'partnerId'|'rivalName'|'thirdPairV1'|'roadGameV1'>;

/** The same read-only selection rule is used for frozen sporting input and Matchday display. */
function selectedLiveRacket(s: DeltaState, rpg: RpgState | undefined, match: RacketMatch) {
  if (s.archive?.racketRolesV1 === 1) return; // The fitted exact model already contributes via the six-slot archive.
  const choice = s.archive && readRacketChoiceV1(s.archive.racketChoiceV1,s.archive);
  const model = choice?.selected;
  const integrated = isIntegratedRpgSetup(match);
  const allowRacketV2 = choice?.version === 2 && match.heroMasteryV1 === INTEGRATED_RPG_V5;
  if (!rpg || s.athlete.economy.ledgerVersion !== 2 || !isLiveRacketVariantV1(model, integrated, allowRacketV2) ||
      rpg.earnedSets[choice!.seq-1] !== choice!.matchId || match.archiveLoadout?.racket !== BASE_RACKET_V1 || match.champion ||
      s.trialPartner || match.partnerId !== s.athlete.selectedPartnerId ||
      (!integrated && (hasHeroMasteryMark(match) || hasOpponentPolicyMark(match))) ||
      !(isNamedOrdinaryPair(match.frontierIndex,match.rivalName,match.thirdPairV1) || match.roadGameV1?.foe)) return;
  return model;
}

export function nextOrdinaryRacketTuning(s: DeltaState, rpg: RpgState | undefined,
  current: {rivalName: string; ordinaryName?: string; live: boolean; postCrownOrdinaryLive?: true;
    champion: boolean; arenaEvent?: unknown; elite?: boolean}, depthPilot: boolean) {
  if (!depthPilot || !s.development || !s.world?.functional || s.archive?.mode !== 'sport-stable' ||
      s.draft || s.tour?.active || s.trialPartner || s.sportResearch || current.champion || current.arenaEvent || current.elite ||
      !current.ordinaryName || current.ordinaryName !== current.rivalName) return;
  if (s.cleared >= FRONTIERS.length ? current.postCrownOrdinaryLive !== true ||
      !postCrownOrdinaryLivePair(s,current.rivalName) : !current.live) return;
  const base = {frontierIndex:deltaFrontier(s).index,rivalName:current.rivalName,champion:false,bo3Leg:undefined};
  const opponentPolicyV1 = d23RivalPolicyForOrdinaryLive(base,true);
  if (!opponentPolicyV1) return;
  const model = selectedLiveRacket(s,rpg,{...base,opponentPolicyV1,heroMasteryV1:INTEGRATED_RPG_V5,
    archiveLoadout:s.archive.equipped,partnerId:s.athlete.selectedPartnerId});
  return isRacketModelV2(model) ? model : undefined;
}

export function outfitStyleLiveBonus(archive: ArchiveProgress | undefined, equipped: ArchiveLoadout | undefined = archive?.equipped) {
  return archive?.equipmentMastery === 1 && archive.outfitStyles === 1 && equipped
    ? alphaOutfitBonus({owned:archive.owned,equipped}) : {agility:0,control:0};
}

function basePreparedLiveSetup(s: DeltaState, rpg?: RpgState):SportingSetup|null {
  const draft = s.draft;
  if (!draft?.selected || !s.development || s.archive?.mode !== 'sport-stable' ||
      (s.cleared >= FRONTIERS.length && !isPostCrownOrdinaryLiveDraft(s) && !isArenaLiveDraft(s)) || (draft.arenaEvent && !isArenaLiveDraft(s)) || tourBlocksLive(s)) return null;
  const setup = sportingSetupFromCareer(s);
  const integrated = isIntegratedRpgSetup(draft);
  let projected = setup && rpg ? applyRpg(setup, rpg, integrated, isMasteredRpgMark(draft.heroMasteryV1)) : setup;
  if (projected?.progression?.mastery && s.livingV1) {
    const {angle,rush}=projected.progression.mastery,body=bodyOf(s),a=angle&&bodyTier(angle,['control'],body),r=rush&&bodyTier(rush,['agility'],body),{mastery:_earned,...plain}=projected.progression;
    const mastery={...(a&&a>1?{angle:a as 2|3}:{}),...(r&&r>1?{rush:r as 2|3}:{})};
    projected={...projected,progression:{...plain,...(Object.keys(mastery).length?{mastery}:{})}};
  }
  if (projected && hasHeroMasteryMark(draft) && (!rpg || !validHeroMasterySetup(projected,CONVERGENCE_SCALE))) return null;
  if (projected && hasOpponentPolicyMark(draft) && (!rpg || !validOpponentPolicySetup(projected,CONVERGENCE_SCALE) ||
      s.trialPartner || draft.partnerId !== s.athlete.selectedPartnerId)) return null;
  if (projected && !projected.clubRevisitV1 && projected.premiumJourneyV1!==2 && projected.premiumJourneyV1!==3 && !validStaminaCareerSetup(projected.a633CareerV1===2 ? {...projected,a633CareerV1:1} : projected,CONVERGENCE_SCALE)) return null;
  // A preliminary setup is used to choose the existing court law before the
  // Unified ordinary markers are stamped. Protected title/trial projections
  // also retain their original kernel; the economy mark binds save identity only.
  if(projected && s.archive.economyPilotV1===1) projected={...projected,economyPilotV1:1,...(s.archive.equipmentJourneyV1===1?{equipmentJourneyV1:1 as const,...(projected.premiumJourneyV1===2?{premiumMasteryJourneyV1:1 as const}:{})}:{})};
  if (projected && rpg?.flatDrivePilotV1===1 && !s.archive.equipmentMastery && projected.progression &&
      !draft.champion && !projected.bo3Leg && !draft.a633CareerV1 && draft.staminaCareerV1===1 &&
      draft.heroMasteryV1===INTEGRATED_RPG_V5 && !s.trialPartner && !s.sportResearch &&
      draft.partnerId===s.athlete.selectedPartnerId && admittedSportingPair(draft)) {
    const tier=rpg.activeFlatDrive && rpg.learnedFlatDrive && flatDriveAccess(rpg)
      ? masteryTier(permanentRank(rpg,'power')) : undefined;
    projected = {
      ...projected, flatDrivePilotV1:1,
      progression:{...projected.progression,...(tier===undefined?{}:{flatDrive:tier})},
    } as SportingSetup; // The court donor independently declares and validates the frozen fields.
  }
  if (projected && rpg?.techniqueProfileV1===TECHNIQUE_PROFILE_V1 &&
      (rpg.athleteDevelopmentV1===3
        ? s.archive.equipmentMastery===1 && s.archive.outfitStyles===1 && s.archive.outfitPacing===2
        : !s.archive.equipmentMastery) && projected.progression &&
      onCurrentCourt(draft) && !projected.bo3Leg && (!draft.a633CareerV1 || rpg.athleteDevelopmentV1===3) && draft.staminaCareerV1===1 &&
      draft.heroMasteryV1===INTEGRATED_RPG_V5 && !s.trialPartner && !s.sportResearch &&
      draft.partnerId===s.athlete.selectedPartnerId && admittedSportingPair(draft)) {
    const active=[...TECHNIQUE_IDS_V1].sort().flatMap(id=>{
      const earned=techniqueTierV1(id,axis=>permanentRank(rpg,axis)),tier=earned&&bodyTier(earned,techniqueAxes(id),bodyOf(s));
      return tier&&techniqueEquippedV1(rpg,id)&&techniqueLearnedV1(rpg,id)&&techniqueAccessV1(rpg,id)?[{id,tier}]:[];
    });
    const frozen=rpg.skillWebV1&&s.livingV1?freezeSkillWeb(rpg.skillWebV1,rpg.xp,{power:livingLevel(s,'power'),agility:livingLevel(s,'agility'),control:livingLevel(s,'control'),endurance:livingLevel(s,'endurance')}):undefined;
    if(frozen&&!validFrozenSkillWeb(frozen))return null;
    const bindings=frozen?ownedTechniques(frozen).filter(t=>t.id==='soft_angle'||t.id==='net_rush'):active;
    const techniqueLoadoutV1:TechniqueLoadoutV1={profile:frozen||rpg.techniqueCatalogueV2===1?TECHNIQUE_PROFILE_V2:TECHNIQUE_PROFILE_V1,active:bindings};
    if(frozen){
      const angle=bindings.find(t=>t.id==='soft_angle'),rush=bindings.find(t=>t.id==='net_rush');
      projected={...projected,progression:{endurance:projected.progression.endurance,angle:Boolean(angle),...(rush?{tendency:'net_attacker' as const}:{}),...((angle&&angle.tier>1||rush&&rush.tier>1)?{mastery:{...(angle&&angle.tier>1?{angle:angle.tier as 2|3}:{}),...(rush&&rush.tier>1?{rush:rush.tier as 2|3}:{})}}:{})}};
    }
    const unified = rpg.athleteDevelopmentV1===3;
    const copies = unified ? claimedMasteryCopies(s.archive) : undefined;
    const kit = copies && ARCHIVE_SLOTS.flatMap(slot => {
      const id=draft.archiveLoadout?.[slot];
      return id ? [{id,level:masteryLevel(copies.get(id)??0)}] : [];
    });
    projected={...projected,techniqueLoadoutV1,...(kit?{unifiedAlphaV1:1 as const,unifiedKitV1:kit,...(s.archive.rarityOverlapV1===1?{rarityOverlapV1:1 as const}:{}),...(s.archive.racketRolesV1===1?{racketRolesV1:1 as const}:{}),...(s.archive.economyPilotV1===1?{economyPilotV1:1 as const}:{})}:{})};
  }
  // A league or cup set gets its event only in eventLiveSetup, which then checks the whole of it.
  if (!hasWorldCourtMark(projected)&&projected?.wholeCourtV1!==1&&(projected?.a633CareerV1===2||projected?.clubRevisitV1||projected?.premiumJourneyV1===2)&& !validStaminaCareerSetup(projected,CONVERGENCE_SCALE)) return null;
  const model = selectedLiveRacket(s,rpg,draft);
  if (projected && !model && s.archive.equipmentMastery && onCurrentCourt(draft) && (!draft.a633CareerV1 || rpg?.athleteDevelopmentV1===3) &&
      draft.staminaCareerV1 === 1 && draft.heroMasteryV1 === INTEGRATED_RPG_V5 &&
      !s.trialPartner && draft.partnerId === s.athlete.selectedPartnerId &&
      admittedSportingPair(draft)) {
    const bonus=masteryLoadoutBonus(s.archive,draft.archiveLoadout,id=>archiveModel(id).bonus,undefined,
      s.archive.rarityOverlapV1===1?budget=>effectiveAxes(s,'additive',budget):undefined);
    const style = outfitStyleLiveBonus(s.archive, draft.archiveLoadout);
    bonus.agility += Math.round(style.agility * 100);
    bonus.control += Math.round(style.control * 100);
    if(bonus.power || bonus.agility || bonus.control) {
      const [hero,...others]=projected.athletes;
      const axis=(key:keyof typeof bonus)=>(Math.round(hero.effective[key]*100)+bonus[key])/100;
      return {...projected,athletes:[{...hero,effective:{power:axis('power'),agility:axis('agility'),control:axis('control')}},...others]};
    }
  }
  if (!projected || !model) return projected;
  // This exact effective vector and the distinct equipment ID are part of the
  // setup digest. Quick/archive still use the original owned base family's stats.
  const [hero, ...others] = projected.athletes;
  const offset = racketVariantDelta(model);
  const axis = (key:keyof typeof offset) => (Math.round(hero.effective[key]*100)+offset[key])/100;
  return {...projected,racketVariantV1:model,
    athletes:[{...hero,effective:{power:axis('power'),agility:axis('agility'),control:axis('control')}}, ...others]};
}

/** Kit law 1: the attributes without equipment, the worn items and the partner's distance, frozen with the set. */
export function kitLawOf(s: DeltaState, rpg: RpgState | undefined, kit: ArchiveLoadout | undefined, partnerId: string): KitLawV1 {
  const archive = s.archive!, axes = effectiveAxes({ ...s, archive: { ...archive, equipped: {} } });
  const rank = (axis: keyof PrimaryAxes) => axes[axis] + (rpg ? permanentRank(rpg, axis) : 0);
  return { v: 1, bare: { power: rank('power'), agility: rank('agility'), control: rank('control') }, points: kitPoints(kitItems(archive, kit)), mate: mateStep(s, partnerId) };
}

/** Which place on the tour this prepared set has. Only the career after the Crown meets a tour that develops. */
export const tourKind = (d: DeltaMatchDraft): TourKind => d.arenaEvent ? d.arenaElite ? 'elite' : 'arena' : d.worldCourtV1 ? 'world' : d.rankedCupEventV1 ? 'cup' : d.rankedEventV1 ? d.rankedEventV1.div ? `league${d.rankedEventV1.div}` as const : 'league' : d.clubRevisitV1 ? 'veteran' : 'regular';
export function depthLawOf(s: DeltaState, rpg: RpgState | undefined, draft: DeltaMatchDraft): DepthLawV1 {
  const rank = (axis: keyof PrimaryAxes) => rpg ? permanentRank(rpg, axis) : 0;
  return { v: 1, rise: draft.comparableRatingV1===1&&comparablePairOf(String(s.athlete.createdAtMs),draft)?0:s.cleared < FRONTIERS.length ? roadRise(s.roadV1?.field, s.cleared, roadRole(draft)) : draft.worldLadderSportV1===1&&draft.worldCourtV1?fixedWorldLadderRise(draft.worldCourtV1,Boolean(draft.rankedCupEventV1)):rivalRise(tourKind(draft), draft.rivalName, draft.rivalAxes, draft.seq, draft.callV1?.style), ranks: { power: rank('power'), agility: rank('agility'), control: rank('control') } };
}
export function preparedLiveSetup(s: DeltaState,rpg?: RpgState): SportingSetup|null {
  let setup = eventLiveSetup(s, rpg); const draft = s.draft;
  if(rpg?.skillWebV1&&setup?.manualServiceCareerV1===6){
    if(!s.livingV1||!setup.techniqueLoadoutV1)return null;
    const skillWebV1=freezeSkillWeb(rpg.skillWebV1,rpg.xp,{power:livingLevel(s,'power'),agility:livingLevel(s,'agility'),control:livingLevel(s,'control'),endurance:livingLevel(s,'endurance')});
    if(!validFrozenSkillWeb(skillWebV1))return null;
    setup={...setup,skillWebV1,...(s.archive?.equipmentBalanceV1===1?{athleteIntegrationV1:1 as const}:{})};
  }
  return setup && draft?.kitLawV1 === 1 && setup.shotSkillV1 === 1 ? { ...setup, kitLawV1: kitLawOf(s, rpg, draft.archiveLoadout, draft.partnerId), ...((s.archive?.rarityPoolV1===6||s.archive?.rarityPoolV1===7)?{...(s.archive.equipmentBalanceV1===1?{equipmentBalanceV1:1 as const}:{}),gearEnduranceV2:(s.archive.equipmentBalanceV1===1?rawKitPointsBalance:s.archive.rarityPoolV1===7?rawKitPointsV7:rawKitPointsV6)(kitItems(s.archive,draft.archiveLoadout)).endurance,...(s.archive.rarityPoolV1===7?{highCourtV1:1 as const}:{})}:s.archive?.rarityPoolV1===5?{gearEnduranceV1:integerPoolEndurancePoints(kitItems(s.archive,draft.archiveLoadout))}:{}), ...(draft.depthLawV1 === 1 ? { depthLawV1: depthLawOf(s, rpg, draft) } : {}) } : setup;
}
function eventLiveSetup(s: DeltaState,rpg?: RpgState): SportingSetup|null {
  const setup=basePreparedLiveSetup(s,rpg);
  if(!s.draft?.primeSportV1)return hasPartnerGrowthMark(s.draft)||s.draft?.wholeCourtV1?null:setup;
  if(!setup||!rpg||setup.premiumJourneyV1!==3||setup.a633CareerV1!==2||setup.unifiedAlphaV1!==1)return null;
  const form=primeProjection(rpg,s.athlete.axes).form;
  const [hero,...others]=setup.athletes;
  const add=(axis:keyof typeof form)=>Math.round((hero.effective[axis]+form[axis])*1000)/1000;
  const next:SportingSetup=s.draft.primeSportV1===3?{...setup,primeSportV1:3,primeFormV1:form,primeRecoveryV1:primeRecoveryPermille(rpg)}:s.draft.primeSportV1===2?{...setup,primeSportV1:2,primeFormV1:form}:{...setup,primeSportV1:1,primeFormV1:form,athletes:[{...hero,effective:{power:add('power'),agility:add('agility'),control:add('control')}},...others]};
  const eventBound=s.draft.rankedCupEventV1?{...next,rankedCupEventV1:s.draft.rankedCupEventV1}:s.draft.rankedEventV1?{...next,rankedEventV1:s.draft.rankedEventV1}:next;
  const profile=s.draft.partnerGrowthV1;
  if(hasPartnerGrowthMark(s.draft)){
    if(!profile||!eligiblePartnerGrowthDraft(s)||!validEarnedPartnerGrowth(s,profile,s.draft.partnerId))return null;
    const [hero,partner,a,b]=eventBound.athletes;
    const grown:SportingSetup={...eventBound,partnerGrowthV1:profile,athletes:[hero,{...partner,permanent:{...profile.axes},effective:{...profile.axes}},a,b]};
    return validStaminaCareerSetup(grown,CONVERGENCE_SCALE)?grown:null;
  }
  return validStaminaCareerSetup(eventBound,CONVERGENCE_SCALE)?eventBound:null;
}

export function boundLiveSetup(s: DeltaState, record: LiveMatchRecord, rpg?: RpgState) {
  const setup = preparedLiveSetup(s, rpg);
  if (Boolean(rpg) !== (record.scale === CONVERGENCE_SCALE) || record.scale === 'pair-contextual-v1' || !setup || setup.seq !== s.matchSeq + 1 || setup.seq !== record.setup.seq ||
      setup.seed !== record.slot) return null;
  return setupForHistoricalDigest(setup,record.scale,record.setupDigest);
}

/** Only call with the outcome produced by verifyLiveRecord. Bind it to the current frozen, locked preparation. */
export function settleWithLiveOutcome(s: DeltaState, record: LiveMatchRecord, verified: LiveOutcome, rpg?: RpgState, objectives?: LiveObjectiveCounts): DeltaState | null {
  const setup = boundLiveSetup(s, record, rpg);
  if (!setup) return null;
  // The cup objective of an Arena set is read from the same replay as its score.
  const cup = s.draft?.arenaEvent && objectives ? liveCupObjective(s.draft.arenaEvent, objectives, verified.winner) : undefined;
  if (s.draft?.arenaEvent && cup?.status !== 'available') return null;
  const next = settleDeltaSportingScore(s, rewardInput(verified), cup?.status === 'available' ? cup.achieved : undefined,record.matchId);
  return next.matchSeq === setup.seq ? next : null;
}
