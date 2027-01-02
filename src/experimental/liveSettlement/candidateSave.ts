import {smoothProof,smoothAdvance,smoothCount,smoothBlockSize} from '../economyPilot/comparableEconomy';
import {comparableByIdentity} from '../longTerm/comparableRating';
import {validSkillWeb} from '../skillWeb/careerPlan';
import {livingLevel} from '../livingHome/rules';
import { sportMasteryEnrolled, validSportMastery } from '../careerWorld/sportMastery';
import { countedAs } from './ratedRoad';
import { ratedKindOf, recordRatedMatch, type RatingV1 } from './ratingLedger';
import { ratingHolds, savedRoadHolds, sinceLastSet } from './ratedSave';
import { setupForHistoricalDigest } from './setupCompatibility';
import { taskPPWorldValid } from "../careerWorld/taskPPTest";
import { hasWholeCourtMark, isWholeCourt } from '../livePractice/wholeCourt';
import { hasCourtLawMark } from '../livePractice/courtLaw';
import { validCareer } from '../careerReputation/model';
import { hasPartnerGrowthMark } from '../longTerm/partnerVeteranGrowth';
import { validPartnerMatchHistoryAdvance } from '../longTerm/partnerVeteranGrowth';
import {validWorldLadderSportMark} from '../livePractice/worldLadderSportV1';
import {worldLadderProfileForName,admittedWorldLadderProfile,worldCohortReference} from '../longTerm/ratedWorldChoices';
import {hasWorldCourtMark} from '../longTerm/worldCourtAdmission';
import {rankedCupBinding,recordRankedCupLeg,validRankedCup,type RankedCupV1} from '../longTerm/rankedCup';
import {hasRankedCupMark,rankedCupMatchesBinding,rankedCupLegFromRecord} from '../longTerm/rankedCupMark';
import {rankedEventBinding,recordRankedLeg,validRankedWorld,type RankedWorldV1} from '../longTerm/rankedWorld';
import {hasRankedEventMark,rankedEventMatchesBinding,rankedLegFromRecord} from '../longTerm/rankedEventMark';
import {worldEvidence} from '../longTerm/worldLedger';
import {primeQuickForm} from '../longTerm/primeQuick';
import { TECHNIQUE_PROFILE_V1, TECHNIQUE_ACTIVE_CAP_V1, techniqueAdmittedV1, type TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { techniqueAccessV1, techniqueEquippedCountV1, techniqueProfileSignedOrdinary } from '../../lib/legacies/progression';
import { canTrainElementAtCap, elementSessionAxis, bindsAthleteDevelopment, developmentBlock, validDevelopmentHistory } from '../../lib/legacies/progression';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import {validRebuildReceipt,retainsLearnedTechnique} from '../../lib/legacies/specializationRebuild';
import { previouslyMetVeterans,hasClubRevisitMark,hasPremiumJourneyMark,appendClubRevisitWin,validClubRevisitWins,type ClubRevisitWin } from '../road8/clubRevisit';
import { hasA633CareerMark } from '../livePractice/a633Career';
import { hasStaminaCareerMark } from '../livePractice/unifiedStamina';
import { awardRacketChoiceV1, hasLiveRacketVariantV1, hasRacketChoiceV1 } from '../bplus/racketChoiceV1';
import { hasHeroMasteryMark, INTEGRATED_RPG_V5, isCombinedRpgMark, isIntegratedRpgMark, isNamedOrdinaryPair, matchesHeroMasteryMark } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark, matchesOpponentPolicyMark } from '../livePractice/opponentPolicyV1';
import { readTrialPartner, matchesTrialState, type VerifiedTrialPartner } from './verifiedTrialPartner';
import { readCrownMastery, type CrownMastery } from '../livingWorld7/crownMastery';
import { readCrownSeries, type CrownSeries } from '../livingWorld7/postCrownSeries';
import { validChangeover } from './liveChangeover';
import { settledHistory } from './settledHistory';
import { liveCupObjective, type SettledCup } from './objectives';
import type { LiveObjectiveCounts } from '../livePractice/liveObjectives';
import { clockHistory } from './clockHistory';
import { axes, availableSp, angleAccess, creditSet, flatDriveAccess, netRushAccess, type RpgState } from '../../lib/legacies/progression';
import { bindsEconomyChallenger, bindsEconomyPilotMark, hasEconomyChallengerMark, hasEconomyPilotMark, matchesEconomyPilotMark, ECONOMY_CHALLENGER_CONFIG_ID, ECONOMY_PILOT_CONFIG_ID, INCREMENTAL3_CONFIG_ID, hasIncremental3Mark, type EconomyProfile } from '../economyPilot/profileMarker';
import { validWorldJournal, type WorldLedgerV1 } from '../longTerm/worldLedger';
import { CURRENT_PINS } from '../incrementalV02/state';
import { pilotRewardForSet } from '../economyPilot/rewards';
import { archiveTier, grantDailyCase } from '../bplus/archive';
import { computeChecksum } from '../../adapters/storage/saveStorage';
import { deserializeLiveCandidateDelta, deserializeDeltaWithExternalResult, serializeDelta } from '../w19/deltaStorage';
import {hasLateLiveMark,settleDeltaMatch,postCrownOrdinaryLivePair,type DeltaState} from '../w19/deltaEngine';
import { preparedLiveSetup, settleWithLiveOutcome } from './deltaAdapter';
import { setupDigestOf, verifyLiveRecord, type LiveMatchRecord, type LiveOutcome, type RecorderCheckpoint } from './record';
import { digestOf } from './digest';
import { CONVERGENCE_SCALE, executionForSetup, PHYSICAL_SCALES } from '../livePractice/sportingSetup';

export const CANDIDATE_DB = 'padel_wave2_disposable_v1';
export const CANDIDATE_SLOT = 'active-disposable-career';

interface Receipt {
  identity: string;
  seq: number;
  matchId: string;
  setupDigest: string;
  kernelVersion: string;
  outcomeDigest: string;
  preparationDigest: string;
  reservation: number;
  cashCents: number;
  xp: number;
  /** Execution version of the live kernel (physical records only; absent on historical receipts so their digests stay valid). */
  execution?: string;
}
type SavedResult =
  | { source: 'canonical'; primeQuickPreparation?:{delta:string;rpg:RpgState} }
  | { source: 'live'; record: LiveMatchRecord; preparation: string; preparationRpg?: RpgState; receipt: Receipt };
type SavedLiveResult = Extract<SavedResult, { source: 'live' }>;

export type VerifiedLivePpBlock = Readonly<{
  seq: number; matchId: string; rival: string; scoreLabel: string; blockPP: number; casePpHalf: number; blockSize?:number;
}>;
type BlockWitness = {
  block: VerifiedLivePpBlock; receiptDigest: string; casesDigest: string;
  eligibility: string; eligibleSets: number; carryHalf: number; smoothDigest?:string;
};
// Readback evidence, not save state. Populated only on the already verified decode
// path using its signed preparation and the native settlement it already computed.
const verifiedBlocks = new WeakMap<SavedLiveResult, BlockWitness>();

export type VerifiedRearGlassSetback = Readonly<{seq:number; matchId:string; rival:string; career:number; frontier:number}>;
const verifiedRearGlassSetbacks = new WeakMap<SavedLiveResult, VerifiedRearGlassSetback>();

export type VerifiedFirstGlassLesson = Readonly<{matchId:string; rival:string; career:number}>;
const verifiedFirstGlassLessons = new WeakMap<SavedLiveResult, VerifiedFirstGlassLesson>();

export function verifiedFirstGlassLesson(save:CandidateSave): VerifiedFirstGlassLesson | undefined {
  const {result,delta}=save;
  if (result?.source!=='live' || save.reservation || save.interrupted || delta.matchSeq!==1 ||
      delta.cleared!==0 || delta.last || delta.draft || delta.tour?.active || delta.trialPartner) return;
  const fact=verifiedFirstGlassLessons.get(result);
  if (fact && fact.career===delta.athlete.createdAtMs && result.receipt.identity===save.identity &&
      result.receipt.seq===1 && result.receipt.matchId===fact.matchId && result.record.matchId===fact.matchId) return fact;
}

const verifiedTrialPartners = new WeakMap<SavedLiveResult, VerifiedTrialPartner>();

export function candidateTrialPartner(save:CandidateSave): VerifiedTrialPartner | undefined {
  const result=save.result;
  if (result?.source!=='live') return;
  const fact=verifiedTrialPartners.get(result);
  if (fact && result.receipt.identity===save.identity && result.receipt.matchId===fact.matchId &&
      result.record.matchId===fact.matchId && result.record.outcomeDigest===fact.outcomeDigest &&
      matchesTrialState(save.delta,fact)) return fact;
}

export interface CandidateSave {
  schema: 'padel.disposable-career';
  version: 1 | 2 | 3; // v2: isolated Rarity Overlap; v3: fresh Unified Premium TEST, never a migration.
  unifiedPremiumTestV1?:1;
  club4ChangeoverV1?:1;
  unifiedCareerWorldV1?:1;
  /** Ordinary careers created after the six-rarity adoption. Never added to existing careers. */
  rarityPoolEnrolledV1?:1;
  identity: string;
  delta: DeltaState;
  result: SavedResult | null;
  reservation: number | null;
  /** Isolated combined sporting-law profile; never added to historical saves. */
  unifiedA633V1?: 1 | 2;
  clubRevisitV1?:1;
  premiumJourneyV1?:1|2|3;
  regionalRotationV1?:1;
  racketRolesV1?:1;
  worldDrawV1?:1;
  rarityOverlapV1?:1;
  manualServiceCareerV1?:1|2|3|4|5|6;
  specializationRebuildV1?:1;
  clubRevisitWins?: readonly ClubRevisitWin[];
  economyPilotV1?: 1;
  duplicateFocusV1?: 1;
  cashCommissionV1?: 1;
  equipmentJourneyV1?: 1;
  premiumMasteryJourneyV1?:1;
  premiumControlJourneyV1?:1;
  premiumPartnerGrowthV1?:1;
  visionLongTermV1?:1|2|3|4|5|6|7;
  rankedCupV1?:RankedCupV1;
  /** Unified rating TEST. Written when its career is created and never added to another one. */
  ratingV1?:RatingV1;
  rankedWorldV1?:RankedWorldV1;
  worldJournalV1?:WorldLedgerV1;
  crownSeries?: CrownSeries;
  crownMastery?: CrownMastery;
  rpg?: RpgState;
  earth?: { remaining: number; id: string };
  interrupted: { checkpoint: RecorderCheckpoint; finished?: LiveMatchRecord } | null;
}

const flatDriveRpgKeys = ['flatDrivePilotV1','flatDriveOrdinaryMatch','learnedFlatDrive','activeFlatDrive'] as const;
const hasFlatDriveRpg = (rpg: unknown) => Boolean(rpg && typeof rpg === 'object' &&
  flatDriveRpgKeys.some(key=>Object.hasOwn(rpg,key)));
const hasFlatDriveSetup = (setup: unknown) => Boolean(setup && typeof setup === 'object' && Object.hasOwn(setup,'flatDrivePilotV1'));

function validFlatDriveRpg(rpg: RpgState) {
  if (!hasFlatDriveRpg(rpg)) return true;
  return rpg.flatDrivePilotV1===1 &&
    (!Object.hasOwn(rpg,'flatDriveOrdinaryMatch') || (typeof rpg.flatDriveOrdinaryMatch==='string' &&
      /^[a-f0-9]{14}$/.test(rpg.flatDriveOrdinaryMatch) && rpg.earnedSets.includes(rpg.flatDriveOrdinaryMatch))) &&
    (!Object.hasOwn(rpg,'learnedFlatDrive') || (rpg.learnedFlatDrive===true && flatDriveAccess(rpg))) &&
    (!Object.hasOwn(rpg,'activeFlatDrive') || (rpg.activeFlatDrive===true && rpg.learnedFlatDrive===true));
}
function flatDriveWitness(rpg: RpgState | undefined, record: LiveMatchRecord): string | undefined {
  return rpg?.flatDrivePilotV1===1
    ? rpg.flatDriveOrdinaryMatch ?? (hasFlatDriveSetup(record.setup) ? record.matchId : undefined)
    : undefined;
}

const techniqueRpgKeys=['techniqueProfileV1','techniqueOrdinaryMatch','learnedTechniqueIdsV1','activeTechniqueIdsV1','techniqueCatalogueV2'] as const;
const hasTechniqueRpg=(rpg:unknown)=>Boolean(rpg && typeof rpg==='object' && techniqueRpgKeys.some(k=>Object.hasOwn(rpg,k)));
const hasTechniqueSetup=(setup:unknown)=>Boolean(setup && typeof setup==='object' && Object.hasOwn(setup,'techniqueLoadoutV1'));
function validTechniqueRpg(s:RpgState,allowPaid=false):boolean {
  if(!hasTechniqueRpg(s))return true;
  const validIds=(ids:unknown):ids is TechniqueIdV1[]=>Array.isArray(ids)&&ids.length>0&&
    ids.every((id,i)=>id!=='soft_angle'&&id!=='net_rush'&&techniqueAdmittedV1(id,s)&&(i===0||ids[i-1]<id));
  return !hasFlatDriveRpg(s)&&s.techniqueProfileV1===TECHNIQUE_PROFILE_V1&&(!Object.hasOwn(s,'techniqueCatalogueV2')||s.techniqueCatalogueV2===1)&&
    (!Object.hasOwn(s,'techniqueOrdinaryMatch')||
      (typeof s.techniqueOrdinaryMatch==='string'&&/^[a-f0-9]{14}$/.test(s.techniqueOrdinaryMatch)&&techniqueProfileSignedOrdinary(s)))&&
    (!s.learnedAngle||techniqueAccessV1(s,'soft_angle')||retainsLearnedTechnique(s,'soft_angle',allowPaid))&&(!s.learnedNetRush||techniqueAccessV1(s,'net_rush')||retainsLearnedTechnique(s,'net_rush',allowPaid))&&
    (!Object.hasOwn(s,'learnedTechniqueIdsV1')||(validIds(s.learnedTechniqueIdsV1)&&s.learnedTechniqueIdsV1.every(id=>techniqueAccessV1(s,id)||retainsLearnedTechnique(s,id,allowPaid))))&&
    (!Object.hasOwn(s,'activeTechniqueIdsV1')||(validIds(s.activeTechniqueIdsV1)&&s.activeTechniqueIdsV1.every(id=>s.learnedTechniqueIdsV1?.includes(id)&&techniqueAccessV1(s,id))))&&
    techniqueEquippedCountV1(s)<=TECHNIQUE_ACTIVE_CAP_V1;
}
function techniqueWitness(rpg:RpgState|undefined,record:LiveMatchRecord):string|undefined {
  return rpg?.techniqueProfileV1===TECHNIQUE_PROFILE_V1
    ? rpg.techniqueOrdinaryMatch??(hasTechniqueSetup(record.setup)?record.matchId:undefined)
    :undefined;
}

export function validRpg(s: RpgState | undefined,allowPaid=false): boolean {
  if (s === undefined) return true;
  if(Object.hasOwn(s,'skillWebV1')&&(!s.skillWebV1||!s.skillWebV1.ranks||axes.some(a=>s.ranks[a]!==0)||s.learnedAngle||s.activeAngle||s.learnedNetRush||s.activeNetRush||s.learnedTechniqueIdsV1||s.activeTechniqueIdsV1||s.rebuildReceiptV1||s.flatDrivePilotV1))return false;
  const int = (x: unknown) => typeof x === 'number' && Number.isSafeInteger(x) && x >= 0;
  const uniqueIds = (xs: unknown) => Array.isArray(xs) && xs.every(x => typeof x === 'string' && x.length > 0 && x.length < 200) && new Set(xs).size === xs.length;
  return Boolean(s && s.version === 1 && int(s.xp) && int(s.sets) && uniqueIds(s.earnedSets) &&
    s.sets === s.earnedSets.length && s.xp >= s.sets * 10 && s.xp <= s.sets * 12 &&
    uniqueIds(s.claimedTraining) && s.ranks && s.effort && axes.every(k => int(s.ranks[k]) && int(s.effort[k])) &&
    typeof s.learnedAngle === 'boolean' && typeof s.activeAngle === 'boolean' &&
    (!s.activeAngle || s.learnedAngle && angleAccess(s)) &&
    (!Object.hasOwn(s,'learnedNetRush') || s.learnedNetRush === true) && (!Object.hasOwn(s,'activeNetRush') || s.activeNetRush === true) &&
    (!s.activeNetRush || (s.learnedNetRush === true && netRushAccess(s))) && validFlatDriveRpg(s) && validTechniqueRpg(s,allowPaid) && validRebuildReceipt(s,allowPaid) && availableSp(s) >= 0);
}

export const candidateIdentity = (delta: DeltaState) => String(delta.athlete.createdAtMs);
export function wrapCandidate(delta: DeltaState, reservation: number | null = null): CandidateSave {
  return {
    schema: 'padel.disposable-career', version: delta.archive?.rarityOverlapV1===1?2:1, identity: candidateIdentity(delta), delta,
    result: delta.last ? { source: 'canonical' } : null, reservation, interrupted: null,
  };
}

export function encodeCandidate(save: CandidateSave): string {
  const payload = JSON.stringify({ ...save, delta: serializeDelta(save.delta) });
  return JSON.stringify({ payload, checksum: computeChecksum(payload) });
}

function makeReceipt(before: DeltaState, after: DeltaState, record: LiveMatchRecord, preparation: string, reservation: number): Receipt {
  const execution = executionForSetup(record.setup,record.scale);
  return {
    identity: candidateIdentity(before), seq: after.matchSeq, matchId: record.matchId, setupDigest: record.setupDigest,
    kernelVersion: record.kernelVersion, outcomeDigest: record.outcomeDigest, preparationDigest: digestOf(preparation),
    reservation, cashCents: after.athlete.economy.cashCents - before.athlete.economy.cashCents, xp: after.xp - before.xp,
    ...(execution ? { execution } : {}),
  };
}

export function applyCandidateLive(save: CandidateSave, record: LiveMatchRecord, outcome: LiveOutcome, racketChoice = false, objectives?: LiveObjectiveCounts): CandidateSave | null {
  if(Object.hasOwn(record.setup,'athleteIntegrationV1')!==Boolean(save.rpg?.skillWebV1&&save.delta.archive?.equipmentBalanceV1===1)||Object.hasOwn(record.setup,'skillWebV1')!==Object.hasOwn(save.rpg??{},'skillWebV1'))return null;
  if(!manualServiceBinding(record.setup,save.manualServiceCareerV1===1?true:save.manualServiceCareerV1??false))return null;
  if(record.setup.primeSportV1!==(record.setup.premiumJourneyV1===3?((save.visionLongTermV1===4||save.visionLongTermV1===5||save.visionLongTermV1===6||save.visionLongTermV1===7)?3:save.visionLongTermV1===3?2:save.visionLongTermV1===2?1:undefined):undefined))return null;
  if(record.setup.premiumJourneyV1!==((save.premiumJourneyV1===2||save.premiumJourneyV1===3)&&record.setup.a633CareerV1===2?save.premiumJourneyV1:save.premiumJourneyV1===1&&hasClubRevisitMark(record.setup)?1:undefined))return null;
  if(save.equipmentJourneyV1===1?record.setup.equipmentJourneyV1!==1:Object.hasOwn(record.setup,"equipmentJourneyV1"))return null;
  if(save.premiumMasteryJourneyV1===1&&record.setup.premiumJourneyV1===2?record.setup.premiumMasteryJourneyV1!==1:Object.hasOwn(record.setup,"premiumMasteryJourneyV1"))return null;
  if (!matchesEconomyPilotMark(save,save.delta.archive) || !matchesEconomyPilotMark(save,record.setup)) return null;
  if(save.delta.archive?.comparableEconomyV1?.v!==record.setup.comparableEconomyV1)return null;
  const ranked=save.rankedWorldV1, binding=ranked&&rankedEventBinding(ranked);
  const isEvent=hasRankedEventMark(record.setup);
  if(Boolean(binding)!==isEvent||isEvent&&(!ranked||save.visionLongTermV1!==5&&save.visionLongTermV1!==6&&save.visionLongTermV1!==7||!rankedEventMatchesBinding(record.setup.rankedEventV1,binding,record.setup)))return null;
  const leg=isEvent?rankedLegFromRecord(record,outcome):undefined;
  const rankedAfter=ranked&&leg?recordRankedLeg(ranked,leg):undefined;
  if(isEvent&&!rankedAfter)return null;
  const cup=save.rankedCupV1,cupBinding=rankedCupBinding(cup),isCup=hasRankedCupMark(record.setup);
  if(Boolean(cupBinding)!==isCup||isCup&&(!cup||save.visionLongTermV1!==6&&save.visionLongTermV1!==7||!rankedCupMatchesBinding(record.setup.rankedCupEventV1,cupBinding,record.setup,cup.active?.tier??'open')))return null;
  const cupLeg=isCup?rankedCupLegFromRecord(record,outcome):undefined;
  const cupAfter=cup&&cupLeg?recordRankedCupLeg(cup,cupLeg):undefined;
  if(isCup&&!cupAfter)return null;

  const next = settleWithLiveOutcome(save.delta, record, outcome, save.rpg, objectives);
  if (!next || save.reservation === null) return null;
  const preparation = serializeDelta({ ...save.delta, last: null });
  const draft = save.delta.draft;
  const offerPermitted = racketChoice && save.rpg && save.delta.athlete.economy.ledgerVersion === 2 &&
    draft && !draft.champion && !draft.arenaEvent && !save.delta.tour?.active && !save.delta.trialPartner &&
    !save.crownSeries?.active && draft.partnerId === save.delta.athlete.selectedPartnerId &&
    isNamedOrdinaryPair(save.delta.cleared,draft.rivalName,draft.thirdPairV1) &&
    (isIntegratedRpgMark(draft.heroMasteryV1) || (!hasHeroMasteryMark(draft) && !hasOpponentPolicyMark(draft)));
  const archive = offerPermitted && save.delta.archive && next.archive
    ? awardRacketChoiceV1(save.delta.archive,next.archive,next.matchSeq,record.matchId,record.setup.heroMasteryV1 === INTEGRATED_RPG_V5 ? 2 : 1) : next.archive;
  const witness=flatDriveWitness(save.rpg,record);
  const sharedWitness=techniqueWitness(save.rpg,record);
  const revisitWins=save.clubRevisitV1===1?appendClubRevisitWin(save.clubRevisitWins,save.delta,next,record,outcome.winner):undefined;
  // Every verified career set on court is rated, in the same write as its reward.
  const smooth=next.archive?.comparableEconomyV1?.receipts.at(-1);
  if(save.delta.archive?.comparableEconomyV1&&(!smooth||smooth.matchId!==record.matchId||!save.ratingV1))return null;
  const ratingV1=save.ratingV1&&draft?recordRatedMatch(save.ratingV1,{seq:next.matchSeq,matchId:record.matchId,kind:ratedKindOf(draft),rival:draft.rivalName,won:outcome.winner==='near',...(save.ratingV1.law?countedAs(save.delta,draft,save):{}),...(smooth?{rewardProof:smoothProof(smooth)}:{})}):undefined;
  return { ...save, ...(ratingV1?{ratingV1}:{}), ...(cupAfter?{rankedCupV1:cupAfter}:{}), ...(rankedAfter?{rankedWorldV1:rankedAfter}:{}), ...(revisitWins?{clubRevisitWins:revisitWins}:{}), delta: archive === next.archive ? next : {...next,archive}, reservation: null, interrupted: null,
    ...(save.rpg ? {rpg: {...creditSet(save.rpg, {id: record.matchId, won: outcome.winner === 'near'}), ...(witness?{flatDriveOrdinaryMatch:witness}:{}), ...(sharedWitness?{techniqueOrdinaryMatch:sharedWitness}:{})}} : {}),
    result: { source: 'live', record, preparation, ...(save.rpg ? { preparationRpg: save.rpg } : {}), receipt: makeReceipt(save.delta, next, record, preparation, save.reservation) } };
}

function rememberLivePpBlock(result: SavedLiveResult, before: DeltaState, after: DeltaState) {
  const prior = before.archive, settled = after.archive;
  if (prior?.mode !== 'sport-stable' || settled?.mode !== 'sport-stable' ||
      prior.eligibleSets === undefined || settled.eligibleSets === undefined || prior.eligibility === undefined || settled.eligibility===undefined ||
      after.matchSeq !== before.matchSeq + 1 || after.matchSeq !== result.record.setup.seq ||
      before.cleared !== result.record.setup.frontierIndex) return;
  const tier = archiveTier(before.cleared);
  const chunks = prior.carryHalf + tier;
  const sm=prior.comparableEconomyV1,latest=settled.comparableEconomyV1?.receipts.at(-1);
  if((sm?.v??0)>=2)return; // This profile has no ordinary set PP to remember.
  if(sm?(!latest||latest.matchId!==result.record.matchId||settled.comparableEconomyV1!.receipts.length!==sm.receipts.length+1)
    :(settled.eligibleSets !== prior.eligibleSets + 1 || settled.eligibleSets % 8 !== 0 || settled.eligibility !== prior.eligibility + '1'))return;
  const count=sm?smoothCount(sm.receipts):0;
  const advanced=sm&&latest?smoothAdvance(sm.carryQuarter,count,latest,tier):undefined;
  const blockHalf = advanced?.awardHalf??chunks-chunks%2;
  const newCases = settled.cases.slice(prior.cases.length);
  const earned = newCases[0];
  if (settled.cases.length < prior.cases.length || newCases.length > 1 ||
      (earned && ((earned.kind !== 'earned' && earned.kind !== 'daily') || earned.seq !== after.matchSeq || earned.tier !== tier))) return;
  const casePpHalf = earned?.ppHalf ?? 0;
  const pilot = hasEconomyPilotMark(settled) ? pilotRewardForSet(after,after.matchSeq) : undefined;
  const pilotHalf = pilot ? 2*(pilot.latePP+pilot.elitePP) : 0;
  if (!Number.isSafeInteger(blockHalf) || blockHalf <= 0 || (advanced?settled.comparableEconomyV1?.carryQuarter!==advanced.carryQuarter:settled.carryHalf!==chunks%2) ||
      settled.ppHalf !== prior.ppHalf + blockHalf + casePpHalf + pilotHalf) return;

  const { gamesPlayer, gamesOpponent } = result.record.outcome.finalScore;
  verifiedBlocks.set(result, {
    block: Object.freeze({ seq: after.matchSeq, matchId: result.receipt.matchId, rival: result.record.setup.rivalName,
      scoreLabel: gamesPlayer + '–' + gamesOpponent, blockPP: blockHalf / 2, casePpHalf,...(sm?{blockSize:smoothBlockSize(count)}:{}) }),
    receiptDigest: digestOf(result.receipt), casesDigest: digestOf(settled.cases),
    eligibility: settled.eligibility, eligibleSets: settled.eligibleSets, carryHalf: settled.carryHalf,...(sm?{smoothDigest:digestOf(settled.comparableEconomyV1)}:{}),
  });
}

export function verifiedLivePpBlock(save: CandidateSave): VerifiedLivePpBlock | undefined {
  const result = save.result, archive = save.delta.archive;
  if (result?.source !== 'live' || save.delta.last || save.delta.draft || archive?.mode !== 'sport-stable') return undefined;
  const w = verifiedBlocks.get(result);
  if (!w || result.receipt.identity !== save.identity || w.block.seq !== save.delta.matchSeq ||
      archive.eligibility !== w.eligibility || archive.eligibleSets !== w.eligibleSets || archive.carryHalf !== w.carryHalf || (archive.comparableEconomyV1?digestOf(archive.comparableEconomyV1):undefined)!==w.smoothDigest ||
      digestOf(result.receipt) !== w.receiptDigest || digestOf(archive.cases) !== w.casesDigest) return undefined;
  return w.block;
}

export function verifiedRearGlassSetback(save: CandidateSave): VerifiedRearGlassSetback | undefined {
  const {result,delta} = save;
  if (result?.source !== 'live' || delta.draft || delta.tour?.active || delta.last) return;
  const fact = verifiedRearGlassSetbacks.get(result);
  if (fact?.seq === delta.matchSeq && fact.career === delta.athlete.createdAtMs && fact.frontier === delta.cleared &&
      result.receipt.identity === save.identity && result.record.matchId === fact.matchId &&
      result.receipt.matchId === fact.matchId) return fact;
}

const verifiedChangeovers = new WeakMap<SavedLiveResult, Readonly<{
  from: NonNullable<LiveMatchRecord['changeover']>['plan']; to: NonNullable<LiveMatchRecord['changeover']>['plan'];
}>>();

export function settledLiveChangeover(save: CandidateSave) {
  const { result, delta } = save;
  if (result?.source !== 'live' || save.interrupted || save.reservation || delta.draft || delta.tour?.active || delta.last ||
      result.receipt.identity !== save.identity || result.receipt.seq !== delta.matchSeq ||
      result.record.setup.frontierIndex !== delta.cleared ||
      result.receipt.matchId !== result.record.matchId || save.rpg?.earnedSets.at(-1) !== result.record.matchId) return;
  return verifiedChangeovers.get(result);
}

const settledCups = new WeakMap<SavedLiveResult, SettledCup>();
/** The Arena set this career has just settled on court, from its own replay. Undefined for every other result. */
export function settledLiveCup(save: CandidateSave): SettledCup | undefined {
  const { result, delta } = save;
  return result?.source === 'live' && result.receipt.seq === delta.matchSeq ? settledCups.get(result) : undefined;
}

function validLiveResult(result: SavedLiveResult, delta: DeltaState, identity: string,allowPaid:boolean|2|3|4|5|6|7=false,allowPartnerGrowth=false,replayHistory=settledHistory,ledger?:RatingV1): boolean {
  if(hasPartnerGrowthMark(result.record.setup)&&!allowPartnerGrowth)return false;
  if(hasRankedEventMark(result.record.setup)&&allowPaid!==5&&allowPaid!==6&&allowPaid!==7||hasRankedCupMark(result.record.setup)&&allowPaid!==6&&allowPaid!==7)return false;
  if(hasWorldCourtMark(result.record.setup)&&allowPaid!==7)return false;
  if (typeof result.preparation !== 'string' || !validRpg(result.preparationRpg,Boolean(allowPaid))) return false;
  // Preparation is a frozen draft snapshot. Its previous result is deliberately outside this snapshot.
  if(result.record.setup.primeSportV1!==(result.record.setup.premiumJourneyV1===3?((allowPaid===4||allowPaid===5||allowPaid===6||allowPaid===7)?3:allowPaid===3?2:allowPaid===2?1:undefined):undefined))return false;
  const before = deserializeDeltaWithExternalResult(result.preparation, prepared => Boolean(preparedLiveSetup(prepared, result.preparationRpg)),true);
  if (before && result.preparationRpg?.skillWebV1 && (!before.livingV1 || !validSkillWeb(result.preparationRpg.skillWebV1,result.preparationRpg.xp,Object.fromEntries(axes.map(a=>[a,livingLevel(before,a)])) as Record<typeof axes[number],number>,before.clockMs,before.cleared)))return false;
  if (!before || candidateIdentity(before) !== identity || !matchesEconomyPilotMark(delta.archive,before.archive) || !matchesEconomyPilotMark(before.archive,result.record.setup)) return false;
  if (result.preparationRpg?.athleteDevelopmentV1 !== undefined &&
      !validDevelopmentHistory(result.preparationRpg,before.cleared>=FRONTIERS.length,identity)) return false;
  // Reject mixed-version forgery: a v1 career cannot reference a v2 preparation, and a v2 career
  // can reference a v1 preparation ONLY if it migrated at or after that match with valid provenance.
  const deltaV2 = delta.athlete.economy.ledgerVersion === 2;
  const beforeV2 = before.athlete.economy.ledgerVersion === 2;
  if (!deltaV2 && beforeV2) return false;
  const replay = replayHistory(result.record);
  const plain = replay.ok && settleWithLiveOutcome(before, result.record, replay.outcome, result.preparationRpg, replay.objectives);
  // The day is the only thing a replay cannot know: the save says it, and either that day paid this win or nothing changed.
  const daily = delta.archive?.dailyWinsV1, granted = plain && daily ? grantDailyCase(before, plain, daily.day) : plain;
  const next = granted && digestOf(granted.archive?.dailyWinsV1 ?? null) === digestOf(daily ?? null) && granted.archive?.cases.some(c => c.kind === 'daily' && c.seq === granted.matchSeq) === delta.archive?.cases.some(c => c.kind === 'daily' && c.seq === granted.matchSeq) ? granted : plain;
  // Only the rating TEST has a ledger, and only its confirmed forfeits may move these two after a settled set.
  const left = next && ledger ? sinceLastSet(ledger, next, delta) : next || null;
  if (next && !left) return false;
  if (plain && next && (digestOf(next.archive?.dailyWinsV1 ?? null) !== digestOf(daily ?? null) || digestOf(left!.clubRatingV1 ?? null) !== digestOf(delta.clubRatingV1 ?? null) ||
    next.archive?.cases.some(c => c.kind === 'daily' && c.seq === next.matchSeq) !== delta.archive?.cases.some(c => c.kind === 'daily' && c.seq === next.matchSeq))) return false;
  if (next && deltaV2 && !beforeV2) {
    const prov = delta.athlete.economy.legacyProvenance;
    if (!prov || next.matchSeq > prov.migratedAtMatchSeq) return false;
  }
  const taskBefore=before.archive?.taskPPV1,taskAfter=delta.archive?.taskPPV1;
  if(Boolean(taskBefore)!==Boolean(taskAfter))return false;
  if(taskBefore&&taskAfter){
    const list=taskAfter.receipts, prior=taskBefore.receipts;
    if(list.length<prior.length||list.length>prior.length+1||digestOf(list.slice(0,prior.length))!==digestOf(prior))return false;
    if(taskBefore.v!==taskAfter.v)return false;
    if(taskBefore.v===2){
      const homes=taskAfter.home!,oldHomes=taskBefore.home!;
      if(!Array.isArray(homes)||!Array.isArray(oldHomes)||homes.length<oldHomes.length||
         digestOf(homes.slice(0,oldHomes.length))!==digestOf(oldHomes)||homes.slice(oldHomes.length).some(h=>h.seq!==delta.matchSeq))return false;
    }
    if(list.length>prior.length){const receipt=list.at(-1)!;if(!next||receipt.seq!==delta.matchSeq||receipt.matchId!==result.record.matchId||digestOf(receipt.deferred??[])!==digestOf(taskBefore.pending??[])||taskBefore.v===1&&next.archive?.eligibility?.at(-1)!=='1'||result.record.setup.champion||result.record.setup.clubRevisitV1||hasRankedCupMark(result.record.setup)||hasRankedEventMark(result.record.setup)||result.record.outcome.finalScore.gamesPlayer===0)return false;}
  }
  const valid = Boolean(next && Number.isSafeInteger(result.receipt?.reservation) && result.receipt.reservation >= 1 &&
    digestOf(makeReceipt(before, next, result.record, result.preparation, result.receipt.reservation)) === digestOf(result.receipt) &&
    delta.matchSeq === next.matchSeq && delta.wins === next.wins && delta.localWins === left!.localWins &&
    delta.cleared === next.cleared && delta.titles === next.titles && digestOf(delta.arenaMedals ?? null) === digestOf(next.arenaMedals ?? null) && delta.archive?.eligibility === next.archive?.eligibility &&
    (!hasEconomyPilotMark(delta.archive) || digestOf(delta.archive?.economyPilotHistory)===digestOf(next.archive?.economyPilotHistory)) &&
    digestOf(delta.archive?.comparableEconomyV1??null)===digestOf(next.archive?.comparableEconomyV1??null) &&
    // The journal can advance between matches without changing the settled sporting world.
    (delta.world?.functional?.storyRead ?? 0) >= (next.world?.functional?.storyRead ?? 0) &&
    digestOf(delta.world && { ...delta.world, functional: next.world?.functional }) === digestOf(next.world) &&
    (!allowPartnerGrowth||(validPartnerMatchHistoryAdvance(before,delta)&&validPartnerMatchHistoryAdvance(before,next)))&&
    digestOf(delta.athlete.partnerChemistry) === digestOf(next.athlete.partnerChemistry)&&digestOf(delta.worldCourtHistoryV1??null)===digestOf(next.worldCourtHistoryV1??null));
  if (valid && next) {
    const trial=readTrialPartner(before,delta,result.record);
    if (trial) verifiedTrialPartners.set(result,trial);
    rememberLivePpBlock(result, before, next);
    const event = before.draft?.arenaEvent, measured = event && replay.ok ? liveCupObjective(event, replay.objectives, replay.outcome.winner) : undefined;
    if (event && measured?.status === 'available') settledCups.set(result, Object.freeze({ event, elite: before.draft?.arenaElite === true, measured,
      mastered: Boolean(next.arenaMastery?.includes(event)) && !before.arenaMastery?.includes(event),
      ...(before.archive?.arenaWinTourTestV1===1&&before.tour?.active&&!next.tour?.active&&replay.ok&&replay.outcome.winner==='far' ? {eliminated:true as const}: {}) }));
    const {setup, matchId, changeover, version} = result.record;
    if (version === 2 && changeover) verifiedChangeovers.set(result, Object.freeze({
      from: setup.styles.near === 'attacking' ? 'net_pressure' : setup.styles.near === 'defensive' ? 'patient_defense' : 'balanced',
      to: changeover.plan,
    }));
    if (replay.ok && before.matchSeq===0 && before.cleared===0 && delta.cleared===0 &&
        setup.seq===1 && setup.frontierIndex===0 && !before.trialPartner && !setup.champion && !setup.bo3Leg &&
        isNamedOrdinaryPair(setup.frontierIndex,setup.rivalName,setup.thirdPairV1) && replay.athleteGlass) {
      verifiedFirstGlassLessons.set(result,Object.freeze({matchId,rival:setup.rivalName,career:before.athlete.createdAtMs}));
    }
    if (replay.ok && replay.outcome.winner === 'far' && !setup.champion && !setup.bo3Leg &&
        setup.frontierIndex === delta.cleared && replay.lostRearGlass) {
      verifiedRearGlassSetbacks.set(result,Object.freeze({seq:next.matchSeq,matchId,rival:setup.rivalName,
        career:before.athlete.createdAtMs,frontier:setup.frontierIndex}));
    }
  }
  return valid;
}

const markedPolicyRecord = (record: LiveMatchRecord | undefined) =>
  hasOpponentPolicyMark(record) || hasOpponentPolicyMark(record?.setup);

function markedCandidatePolicy(payload: { result?: SavedResult; interrupted?: CandidateSave['interrupted'] } | null | undefined) {
  const result = payload?.result;
  const interrupted = payload?.interrupted;
  return misplacedOpponentPolicy(payload) || hasOpponentPolicyMark(interrupted?.checkpoint) || markedPolicyRecord(interrupted?.finished) ||
    (result?.source === 'live' && markedPolicyRecord(result.record));
}

function misplacedOpponentPolicy(payload: {result?: SavedResult; interrupted?: CandidateSave['interrupted']} | undefined | null) {
  const { result, interrupted } = payload ?? {};
  return hasOpponentPolicyMark(payload) || hasOpponentPolicyMark(interrupted) || hasOpponentPolicyMark(interrupted?.finished) ||
    hasOpponentPolicyMark(result) || (result?.source === 'live' && hasOpponentPolicyMark(result.record));
}

// One write asks a dozen marker questions about the same few strings: the envelope, its career state and its preparation.
// The answer depends only on the exact bytes. The parsed objects are read by the predicates below and never handed out.
const PARSED_LIMIT = 6;
const parsedPayloads: { blob: string; value: ReturnType<typeof JSON.parse> }[] = [];

/** Reset/recovery must recognize reserved data even if runtime decoding cannot read it.
 * Raw inspection is limited to the exact authority fields; don't normalize or repair the data. */
function rawPayload(blob: unknown) {
  if (typeof blob !== 'string') return undefined;
  const seen = parsedPayloads.find(entry => entry.blob === blob);
  if (seen) return seen.value;
  let value;
  try { value = JSON.parse(JSON.parse(blob).payload); } catch { value = undefined; }
  parsedPayloads.unshift({ blob, value });
  parsedPayloads.length = Math.min(parsedPayloads.length, PARSED_LIMIT);
  return value;
}
export function rawBindsClubRevisit(raw:unknown,allowed:boolean,journey:boolean|2|3=false,rebuild=false,mastery=false,control=false,visionLongTerm:boolean|2|3|4|5|6|7=false):boolean {
  const p=rawPayload(raw);
  return Boolean(p&&(allowed?p.clubRevisitV1===1:!Object.hasOwn(p,'clubRevisitV1'))&&
    (journey?p.premiumJourneyV1===(typeof journey==="number"?journey:1):!Object.hasOwn(p,'premiumJourneyV1'))&&(rebuild?p.specializationRebuildV1===1:!Object.hasOwn(p,'specializationRebuildV1'))&&(mastery?p.premiumMasteryJourneyV1===1:!Object.hasOwn(p,'premiumMasteryJourneyV1'))&&(control?p.premiumControlJourneyV1===1:!Object.hasOwn(p,'premiumControlJourneyV1'))&&(visionLongTerm?p.visionLongTermV1===(typeof visionLongTerm==='number'?visionLongTerm:1):!Object.hasOwn(p,'visionLongTermV1')));
}
export const hasRawSkillWeb=(raw:unknown)=>{const p=rawPayload(raw);return [p?.rpg,p?.result?.preparationRpg,p?.result?.record?.setup,p?.interrupted?.finished?.setup].some(x=>Object.hasOwn(x??{},'skillWebV1'));};
export const hasRawVisionLongTerm=(raw:unknown)=>Object.hasOwn(rawPayload(raw)??{},'visionLongTermV1');
export const hasRawHeroDraft = (rawDelta: unknown) => hasHeroMasteryMark(rawPayload(rawDelta)?.draft);
/** Never treat unknown acquired-choice bytes as a disposable legacy parse failure. */
export function hasRawRacketChoice(raw:string):boolean {
  const save = rawPayload(raw);
  return hasRacketChoiceV1(rawPayload(save?.delta)?.archive) ||
    hasRacketChoiceV1(rawPayload(save?.result?.preparation)?.archive) ||
    hasLiveRacketVariantV1(save?.result?.record?.setup) || hasLiveRacketVariantV1(save?.interrupted?.finished?.setup);
}

export function hasRawHeroMastery(raw: string): boolean {
  const save = rawPayload(raw);
  const record = (r: LiveMatchRecord | undefined) => hasHeroMasteryMark(r) || hasHeroMasteryMark(r?.setup);
  return Boolean(hasHeroMasteryMark(save) || hasRawHeroDraft(save?.delta) ||
    hasHeroMasteryMark(save?.interrupted) || hasHeroMasteryMark(save?.interrupted?.checkpoint) ||
    record(save?.interrupted?.finished) || hasHeroMasteryMark(save?.result) || record(save?.result?.record) ||
    hasRawHeroDraft(save?.result?.preparation));
}
export const hasRawOpponentDraft = (rawDelta: unknown) => hasOpponentPolicyMark(rawPayload(rawDelta)?.draft);
export function hasRawOpponentPolicy(raw: string): boolean {
  const save = rawPayload(raw);
  return Boolean(markedCandidatePolicy(save) ||
    hasRawOpponentDraft(save?.delta) ||
    (save?.result?.source === 'live' && hasRawOpponentDraft(save.result.preparation)));
}

export function hasRawStaminaCareer(raw: string): boolean {
  const payload = rawPayload(raw);
  return [payload, rawPayload(payload?.delta)?.draft, payload?.interrupted, payload?.interrupted?.checkpoint,
    payload?.interrupted?.finished, payload?.interrupted?.finished?.setup, payload?.result, payload?.result?.record,
    payload?.result?.record?.setup, rawPayload(payload?.result?.preparation)?.draft]
    .some(value => hasStaminaCareerMark(value) || hasA633CareerMark(value));
}

/** Validate the legacy career envelope independently of the source-specific latest result. */
export const hasRawCrownMastery = (raw: string) => {
  const payload = rawPayload(raw);
  return Boolean(payload && Object.hasOwn(payload,'crownMastery'));
};

function hasElementTraining(save: { earth?: { id?: unknown }; rpg?: { claimedTraining?: unknown } } | undefined) {
  return Boolean(elementSessionAxis(save?.earth?.id) ||
    (Array.isArray(save?.rpg?.claimedTraining) && save.rpg.claimedTraining.some(elementSessionAxis)));
}
export const hasRawElementTraining=(raw:string)=>hasElementTraining(rawPayload(raw));

export const hasRawEquipmentMastery=(raw:string)=>{const parsed=rawPayload(raw);
  return [rawPayload(parsed?.delta),rawPayload(parsed?.result?.preparation)].some(x=>['equipmentMastery','outfitStyles','outfitPacing'].some(mark => Object.hasOwn(x?.archive??{},mark)));
};

export const hasRawFlatDrivePilot=(raw:string)=>hasFlatDriveMarkers(rawPayload(raw));
function hasFlatDriveMarkers(parsed: ReturnType<typeof rawPayload>) {
  return [parsed?.rpg,parsed?.result?.preparationRpg].some(hasFlatDriveRpg) ||
    [parsed?.result?.record?.setup,parsed?.interrupted?.finished?.setup].some(hasFlatDriveSetup);
}
export const hasRawTechniqueMastery=(raw:string)=>hasTechniqueMarkers(rawPayload(raw));
function hasTechniqueMarkers(parsed: ReturnType<typeof rawPayload>) {
  return [parsed?.rpg,parsed?.result?.preparationRpg].some(hasTechniqueRpg) ||
    [parsed?.result?.record?.setup,parsed?.interrupted?.finished?.setup].some(hasTechniqueSetup);
}
export const hasRawAthleteDevelopment=(raw:string)=>hasDevelopmentMarkers(rawPayload(raw));
function hasDevelopmentMarkers(parsed: ReturnType<typeof rawPayload>) {
  return [parsed?.rpg,parsed?.result?.preparationRpg].some(rpg=>Object.hasOwn(rpg??{},'athleteDevelopmentV1'));
}
export const rawBindsAthleteDevelopment=(raw:string,profile:boolean|2|3):boolean=>bindsDevelopmentMarkers(rawPayload(raw),profile);
function bindsDevelopmentMarkers(parsed: ReturnType<typeof rawPayload>,profile:boolean|2|3):boolean {
  return bindsAthleteDevelopment(parsed?.rpg,profile) &&
    (parsed?.result?.source!=='live'||bindsAthleteDevelopment(parsed.result.preparationRpg,profile));
}
/** Profile marks on the envelope, archive, frozen preparation and record must agree.
 * Treat a partial/malformed mark as reserved even if the whole save fails decoding. */
function reservedArchive(value:unknown):boolean {
  return hasEconomyPilotMark(value) || hasEconomyChallengerMark(value) || hasIncremental3Mark(value) || !!value && typeof value==='object' && (Object.hasOwn(value,'economyPilotHistory')||Object.hasOwn(value,'equipmentJourneyV1'));
}
function pilotInc(value:unknown):boolean {
  const id=!!value && typeof value==='object' ? (value as {configId?:unknown}).configId : undefined;
  return id===ECONOMY_PILOT_CONFIG_ID || id===ECONOMY_CHALLENGER_CONFIG_ID || id===INCREMENTAL3_CONFIG_ID;
}
function archiveBound(value:unknown,pilot:EconomyProfile):boolean {
  return pilot ? bindsEconomyPilotMark(value,true) && bindsEconomyChallenger(value,pilot) && !!value && typeof value==='object' && Object.hasOwn(value,'economyPilotHistory') : !reservedArchive(value);
}
// One synchronous marker inspection owns these JSON objects. They never leave
// the read, survive a write, or replace envelope/checksum/replay validation.
function markerSources(p: ReturnType<typeof rawPayload>) {
  return { p, delta: rawPayload(p?.delta), preparation: rawPayload(p?.result?.preparation) };
}
type MarkerSources = ReturnType<typeof markerSources>;
function hasEconomyMarkers({p,delta,preparation}:MarkerSources):boolean {
  return [p,p?.interrupted,p?.interrupted?.checkpoint,p?.interrupted?.finished,p?.interrupted?.finished?.setup,p?.result,p?.result?.record,p?.result?.record?.setup]
    .some(v=>hasEconomyPilotMark(v)||v&&Object.hasOwn(v,'equipmentJourneyV1')) || [delta?.archive,preparation?.archive].some(reservedArchive) || pilotInc(p?.inc);
}
export const hasRawEconomyPilot = (raw:string):boolean => hasEconomyMarkers(markerSources(rawPayload(raw)));
export function rawBindsEconomyPilot(raw:string,pilot:EconomyProfile,duplicateFocus=false,cashCommission=false,equipmentJourney=false):boolean {
  return bindsEconomyMarkers(markerSources(rawPayload(raw)),pilot,duplicateFocus,cashCommission,equipmentJourney);
}
// A fresh IndexedDB read still has to match both profile boundaries. Evaluate
// every predicate against the same bytes without decoding that envelope three times.
export function storedCareerProfileMatches(raw:string, profile:boolean|2|3, pilot:EconomyProfile, duplicateFocus=false, cashCommission=false, equipmentJourney=false):boolean {
  const sources = markerSources(rawPayload(raw));
  return bindsEconomyMarkers(sources,pilot,duplicateFocus,cashCommission,equipmentJourney) &&
    Boolean(profile) === hasDevelopmentMarkers(sources.p) &&
    (!profile || bindsDevelopmentMarkers(sources.p,profile));
}
function bindsEconomyMarkers(sources:MarkerSources,pilot:EconomyProfile,duplicateFocus:boolean,cashCommission:boolean,equipmentJourney:boolean):boolean {
  const {p,delta,preparation}=sources;
  const one=(a:unknown,k:string,expected:boolean)=>expected ? !!a&&typeof a==='object'&&(a as Record<string,unknown>)[k]===1 : !a||typeof a!=='object'||!Object.hasOwn(a,k);
  const marker=(a:unknown)=>one(a,'duplicateFocusV1',duplicateFocus)&&one(a,'cashCommissionV1',cashCommission)&&one(a,'equipmentJourneyV1',equipmentJourney);
  if(!marker(p)||!marker(delta?.archive)||p?.result?.source==='live'&&!marker(preparation?.archive)||(duplicateFocus||cashCommission)&&pilot!=='rpg3'||equipmentJourney!==(duplicateFocus&&cashCommission))return false;
  if ([p?.interrupted,p?.interrupted?.checkpoint,p?.interrupted?.finished,p?.result,p?.result?.record].some(v=>v&&Object.hasOwn(v,'equipmentJourneyV1')))return false;
  if (!pilot) return !hasEconomyMarkers(sources);
  // The challenger is a separate profile: its own Home config and pin, and the challenger mark on every archive.
  const configId=pilot==='rpg3'?INCREMENTAL3_CONFIG_ID:pilot==='challenger'?ECONOMY_CHALLENGER_CONFIG_ID:ECONOMY_PILOT_CONFIG_ID;
  if (!bindsEconomyPilotMark(p,true) || !archiveBound(delta?.archive,pilot) ||
      p?.inc?.configId!==configId || p?.inc?.version!==2 || p?.inc?.ladder!=='phase2-200' || p?.inc?.configPin!==CURRENT_PINS[configId] ||
      [p?.interrupted,p?.interrupted?.finished,p?.result,p?.result?.record].some(hasEconomyPilotMark)) return false;
  if (p?.interrupted?.finished && !one(p.interrupted.finished.setup,'equipmentJourneyV1',equipmentJourney) || p?.result?.source==='live' && !one(p.result.record?.setup,'equipmentJourneyV1',equipmentJourney))return false;
  if (p?.interrupted && (!bindsEconomyPilotMark(p.interrupted.checkpoint,true) ||
      p.interrupted.finished && !bindsEconomyPilotMark(p.interrupted.finished.setup,true))) return false;
  return p?.result?.source!=='live' || archiveBound(preparation?.archive,pilot) && bindsEconomyPilotMark(p.result.record?.setup,true);
}
// The marker may exist only on this dedicated save and its eligible ordinary preparations.
export function manualServiceBinding(value:unknown,enabled:boolean|2|3|4|5|6):boolean {
  if(!value||typeof value!=='object')return true;
  const v=value as Record<string,unknown>;
  if(hasWholeCourtMark(v))return enabled===6&&isWholeCourt(v)&&v.premiumJourneyV1===3&&v.a633CareerV1===2&&v.staminaCareerV1===1;
  const eligible=v.premiumJourneyV1===3&&v.a633CareerV1===2&&v.staminaCareerV1===1&&v.champion===false&&
   !v.rankedEventV1&&!v.rankedCupEventV1&&!v.worldCourtV1&&!v.clubRevisitV1&&!v.bo3Leg&&!v.arenaEvent&&!v.arenaElite;
  return enabled&&eligible?v.manualServiceCareerV1===(enabled===true?1:enabled):!Object.hasOwn(v,'manualServiceCareerV1');
}

// Keep the parser and every profile/settlement gate common to the blocking and clock paths.
function readCandidateEnvelope(raw:string) {
  const {payload,checksum}=JSON.parse(raw);
  return typeof payload==='string'&&computeChecksum(payload)===checksum ? JSON.parse(payload) : null;
}
type DecodeProfile = Parameters<typeof decodeParsedCandidate> extends [unknown,unknown,unknown,...infer P] ? P : never;
export function decodeCandidate(raw:string,...profile:DecodeProfile):CandidateSave|null {
  try { return decodeParsedCandidate(raw,readCandidateEnvelope(raw),settledHistory,...profile); } catch { return null; }
}
/** Only a TEST clock advance uses this. Neither the parsed object nor the proof is
 * exposed to callers. Every new action re-verifies its own immutable source bytes. */
export async function decodeClockCandidate(raw:string,...profile:DecodeProfile):Promise<CandidateSave|null> {
  try {
    const parsed=readCandidateEnvelope(raw);
    const record=parsed?.result?.source==='live' ? parsed.result.record : undefined;
    if (!record) return decodeParsedCandidate(raw,parsed,settledHistory,...profile);
    const verified=await clockHistory(record);
    return decodeParsedCandidate(raw,parsed,r=>r===record?verified:settledHistory(r),...profile);
  } catch { return null; }
}
function decodeParsedCandidate(raw:string, parsed:ReturnType<typeof JSON.parse>, replayHistory:typeof settledHistory, allowStaminaCareer = false, allowCrownMastery = false, allowA633Career: boolean|2 = false,
  allowElementTraining = false, allowEquipmentMastery=false, allowOutfitStyles=false, allowOutfitPacing=false, allowFlatDrive=false, allowTechniqueMastery=false, allowDevelopment:boolean|2|3=false, allowEconomyPilot:EconomyProfile=false,duplicateFocus=false,cashCommission=false,allowClubRevisit=false,allowPremiumJourney:boolean|2|3=false,allowRebuild=false,allowMastery=false,allowEquipmentJourney=false,allowControl=false,allowVisionLongTerm:boolean|2|3|4|5|6|7=false,allowPartnerGrowth=false,allowManualService:boolean|2|3|4|5|6=false, allowRegionalRotation?:1, allowRacketRoles?:1, allowRarityOverlap?:1, allowWorldDraw?:1, allowUnifiedPremium?:1, allowClub4Changeover?:1, allowUnifiedWorld?:1, allowClubSeason?:1,allowRarityPool?:1|2|3|4|5|6|7|'ordinary-v7'|'balance-v1',allowSkillWeb?:1|2,allowArenaWinTourTest?:1,allowRating?:1,allowRoad?:1,allowAlpha?:1,allowWorldRating?:1|2|3|4|5|6): CandidateSave | null {
  try {
    if (!parsed) return null;
    const skillMarked=Object.hasOwn(parsed.rpg??{},'skillWebV1');
    if(allowAlpha!==undefined&&(allowAlpha!==1||allowSkillWeb!==2||allowRarityPool!=='balance-v1'||allowArenaWinTourTest!==1||allowRating!==1||allowRoad!==1))return null;
    if (skillMarked!==Boolean(allowSkillWeb)||allowSkillWeb!==undefined&&(allowSkillWeb!==1&&allowSkillWeb!==2||allowRarityPool!==(allowSkillWeb===2?'balance-v1':'ordinary-v7')||allowUnifiedWorld!==1)) return null;
    if(parsed.result?.source==='live' && (Object.hasOwn(parsed.result.preparationRpg??{},'skillWebV1')!==skillMarked || Object.hasOwn(parsed.result.record?.setup??{},'skillWebV1')!==skillMarked))return null;
    if(parsed.interrupted?.finished && Object.hasOwn(parsed.interrupted.finished.setup??{},'skillWebV1')!==skillMarked)return null;
    const unified=allowUnifiedPremium===1;
    if(allowUnifiedPremium!==undefined?
       !unified || parsed.unifiedPremiumTestV1!==1 || parsed.inc?.career?.v!==1 || allowRarityOverlap!==1 ||
       allowWorldDraw!==1 || allowRacketRoles!==1 || allowManualService!==6 || allowRegionalRotation!==1
       : Object.hasOwn(parsed,'unifiedPremiumTestV1') || (allowRarityOverlap===1 && allowWorldDraw===1))return null;
    const club4=allowClub4Changeover===1;
    if(allowUnifiedWorld!==undefined ? allowUnifiedWorld!==1 || !club4 || !unified || parsed.unifiedCareerWorldV1!==1 ||
       parsed.inc?.world?.singleDrillOnly!==true : Object.hasOwn(parsed,'unifiedCareerWorldV1') || (unified && parsed.inc?.world!==undefined))return null;
    const markers = markerSources(parsed);
    const smoothVersion=allowWorldRating===6?3:allowWorldRating===5?2:allowWorldRating===4?1:undefined;
    const smoothMatches=(a:ReturnType<typeof rawPayload>)=>smoothVersion===undefined?!a||!Object.hasOwn(a,'comparableEconomyV1'):a?.comparableEconomyV1?.v===smoothVersion;
    if(!smoothMatches(markers.delta?.archive)||parsed.result?.source==='live'&&!smoothMatches(markers.preparation?.archive))return null;

    const enrolled=parsed.rarityPoolEnrolledV1===1;
    const adoption=allowRarityPool==='ordinary-v7',balance=allowRarityPool==='balance-v1';
    if(Object.hasOwn(parsed,'rarityPoolEnrolledV1')&&(!enrolled||!adoption))return null;
    const taskMark=(a:unknown)=>Boolean(a&&Object.hasOwn(a,'taskPPV1'));
    const taskMarked=taskMark(markers.delta?.archive);
    if(balance&&!taskMarked||taskMarked&&(!balance&&(!adoption||!enrolled))||parsed.result?.source==='live'&&taskMark(markers.preparation?.archive)!==taskMarked||parsed.inc?.world&&Object.hasOwn(parsed.inc.world,'economyRewardsV1'))return null;
    // Enrollment may be absent on old ordinary V7 saves. TEST law markers
    // never enter the ordinary profile, and a live preparation must share
    // the same permanent enrollment as its settled delta.
    const masteryMark=(a:Record<string,unknown>|undefined)=>Object.hasOwn(a??{},'sportMasteryEnrolledV1');
    const masteryMarked=masteryMark(markers.delta?.archive);
    const validMasteryArchive=(a:Record<string,unknown>|undefined)=>!Object.hasOwn(a??{},'lawWaveTestV1')&&(!masteryMark(a)||a?.sportMasteryEnrolledV1===1&&(balance||adoption&&enrolled));
    if(balance&&!masteryMarked||!validMasteryArchive(markers.delta?.archive)||parsed.result?.source==='live'&&(!validMasteryArchive(markers.preparation?.archive)||masteryMark(markers.preparation?.archive)!==masteryMarked))return null;
    const arenaWinTest=allowArenaWinTourTest===1;
    const bindsArena=(a:Record<string,unknown>|undefined)=>arenaWinTest?a?.arenaWinTourTestV1===1:!Object.hasOwn(a??{},'arenaWinTourTestV1');
    if(allowArenaWinTourTest!==undefined&&(!arenaWinTest||(allowAlpha===1?!balance:!adoption||!enrolled)||!taskMarked||!masteryMarked)||!bindsArena(markers.delta?.archive)||parsed.result?.source==='live'&&!bindsArena(markers.preparation?.archive))return null;
    const expectedPool=balance?7:adoption?(enrolled?7:undefined):allowRarityPool;
    const bindsPool=(p:Record<string,unknown>|undefined)=>(balance?p?.equipmentBalanceV1===1:!Object.hasOwn(p??{},'equipmentBalanceV1'))&&(expectedPool?p?.rarityPoolV1===expectedPool:!p||!Object.hasOwn(p,'rarityPoolV1'));
    if([parsed.result?.record?.setup,parsed.interrupted?.finished?.setup].some(v=>v&&Object.hasOwn(v,'athleteIntegrationV1')!==(allowSkillWeb===2)))return null;
    if([parsed.result?.record?.setup,parsed.interrupted?.finished?.setup].some(v=>v&&(balance?v.equipmentBalanceV1!==1:Object.hasOwn(v,'equipmentBalanceV1'))))return null;
    if(expectedPool&&(allowUnifiedWorld!==1||allowClubSeason!==1)||!bindsPool(markers.delta?.archive)||parsed.result?.source==='live'&&!bindsPool(markers.preparation?.archive))return null;
    if([parsed,parsed.rpg,parsed.result,parsed.result?.record,parsed.interrupted,parsed.interrupted?.checkpoint,parsed.interrupted?.finished].some(v => hasCourtLawMark(v) || hasLateLiveMark(v)) ||
       [parsed.result?.record?.setup,parsed.interrupted?.finished?.setup].some(hasLateLiveMark) ||
       allowUnifiedWorld===undefined&&[markers.delta?.draft,markers.preparation?.draft,parsed.result?.record?.setup,parsed.interrupted?.finished?.setup].some(v => hasCourtLawMark(v) || hasLateLiveMark(v)))return null;
    // Daily cases and the club rating: a career has both from its first day or neither, and a profile without them reads no such save.
    const season=(d:unknown)=>{const s=d as {clubRatingV1?:unknown;archive?:{dailyWinsV1?:unknown}}|undefined;return s?[Object.hasOwn(s,'clubRatingV1'),Object.hasOwn(s.archive??{},'dailyWinsV1')]:undefined;};
    const now=season(markers.delta),then=parsed.result?.source==='live'?season(markers.preparation):undefined;
    if(now&&(now[0]!==now[1]||now[0]&&(allowClubSeason!==1||allowUnifiedWorld!==1))||then&&now&&(then[0]!==now[0]||then[1]!==now[1])||
       [parsed,parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.record?.setup,parsed.interrupted].some(v=>v&&(Object.hasOwn(v,'clubRatingV1')||Object.hasOwn(v,'dailyWinsV1'))))return null;
    // Three pairs and the manual upgrade belong to the same new careers, and only they carry such a set or such a claim.
    const three=markers.delta?.clubRatingV1?.pairs===3,manual=(d:typeof markers.delta)=>Object.hasOwn(d?.archive??{},'manualMergeV1');
    if(now&&(manual(markers.delta)!==three||three&&!now[0])||then&&((markers.preparation?.clubRatingV1?.pairs===3)!==three||manual(markers.preparation)!==three)||
       !three&&[markers.delta?.draft,markers.preparation?.draft,parsed.result?.record?.setup,parsed.interrupted?.finished?.setup].some(v=>v&&Object.hasOwn(v,'thirdPairV1'))||
       [parsed,parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.record?.setup,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint,parsed.interrupted?.finished,parsed.interrupted?.finished?.setup,
        markers.delta,markers.delta?.draft,markers.preparation,markers.preparation?.draft].some(v=>v&&Object.hasOwn(v,'manualMergeV1')))return null;
    if(allowClub4Changeover!==undefined ? !club4 || !unified || parsed.club4ChangeoverV1!==1 : Object.hasOwn(parsed,'club4ChangeoverV1'))return null;
    if(!club4&&[parsed.result?.record?.changeover,parsed.interrupted?.checkpoint?.changeover,parsed.interrupted?.finished?.changeover].some(v=>v?.version===2))return null;
    if(allowRegionalRotation!==undefined
      ? allowRegionalRotation!==1||parsed.regionalRotationV1!==1||allowVisionLongTerm!==7||!allowPartnerGrowth
      : Object.hasOwn(parsed,'regionalRotationV1'))return null;
    if(allowManualService===6&&(allowRacketRoles!==1||allowRegionalRotation!==1))return null;
    if(allowManualService?parsed.manualServiceCareerV1!==(allowManualService===true?1:allowManualService)||allowVisionLongTerm!==7||!allowPartnerGrowth: Object.hasOwn(parsed,'manualServiceCareerV1'))return null;
    if(allowWorldDraw!==undefined
      ? allowWorldDraw!==1||parsed.worldDrawV1!==1||allowVisionLongTerm!==7||!allowPartnerGrowth||
        allowRacketRoles!==1||allowRegionalRotation!==1||allowManualService!==(unified?6:5)
      : Object.hasOwn(parsed,'worldDrawV1'))return null;
    if([parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.record?.setup,parsed.result?.preparationRpg,
      parsed.interrupted,parsed.interrupted?.checkpoint,parsed.interrupted?.finished,parsed.interrupted?.finished?.setup,
      markers.delta,markers.delta?.archive,markers.delta?.draft,markers.preparation,markers.preparation?.archive,markers.preparation?.draft]
      .some(v=>v&&(Object.hasOwn(v,'worldDrawV1')||Object.hasOwn(v,'unifiedPremiumTestV1')||Object.hasOwn(v,'club4ChangeoverV1')||Object.hasOwn(v,'unifiedCareerWorldV1'))))return null;
    const roles=allowRacketRoles===1;
    const overlap=allowRarityOverlap===1;
    const bindsOverlap=(v:Record<string,unknown>|undefined,expected:boolean)=>expected ? v?.rarityOverlapV1===1 : !v||!Object.hasOwn(v,'rarityOverlapV1');
    if(allowRarityOverlap!==undefined&&(!overlap||!roles||allowRegionalRotation!==1||allowManualService!==(unified?6:5)) ||
       !bindsOverlap(parsed,overlap)||!bindsOverlap(markers.delta?.archive,overlap)||
       parsed.result?.source==='live'&&!bindsOverlap(markers.preparation?.archive,overlap))return null;
    if([parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint,
      parsed.interrupted?.finished,markers.delta,markers.delta?.draft,markers.preparation,markers.preparation?.draft].some(v=>!bindsOverlap(v,false)))return null;
    for(const setup of [parsed.result?.record?.setup,parsed.interrupted?.finished?.setup])
      if(setup&&!bindsOverlap(setup,overlap&&setup.unifiedAlphaV1===1))return null;
    const bindsRoles=(v:Record<string,unknown>|undefined,expected:boolean)=>expected ? v?.racketRolesV1===1 : !v||!Object.hasOwn(v,'racketRolesV1');
    if(allowRacketRoles!==undefined&&(!roles||allowVisionLongTerm!==7||!allowPartnerGrowth) ||
      !bindsRoles(parsed,roles)||!bindsRoles(markers.delta?.archive,roles)||
      parsed.result?.source==='live'&&!bindsRoles(markers.preparation?.archive,roles))return null;
    if([parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint,
      parsed.interrupted?.finished,markers.delta?.draft,markers.preparation?.draft].some(v=>!bindsRoles(v,false)))return null;
    for(const setup of [parsed.result?.record?.setup,parsed.interrupted?.finished?.setup])
      if(setup&&!bindsRoles(setup,roles&&setup.unifiedAlphaV1===1))return null;
    const serviceSources=[markers.delta?.draft,parsed.result?.record?.setup,markers.preparation?.draft,parsed.interrupted?.finished?.setup];
    if(serviceSources.some(v=>!manualServiceBinding(v,allowManualService))||[parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint,parsed.interrupted?.finished].some(v=>v&&Object.hasOwn(v,'manualServiceCareerV1')))return null;
    const markedPartner=Object.hasOwn(parsed,'premiumPartnerGrowthV1');
    if(markedPartner&&(!allowPartnerGrowth||allowVisionLongTerm!==7||parsed.premiumPartnerGrowthV1!==1))return null;
    if([parsed,parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint].some(hasPartnerGrowthMark))return null;
    if([markers.delta?.draft,parsed.result?.record?.setup,markers.preparation?.draft,parsed.interrupted?.finished?.setup].some(hasPartnerGrowthMark)&&!markedPartner)return null;
    if(allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7&&Object.hasOwn(parsed,'rankedWorldV1'))return null;
    if(allowVisionLongTerm!==6&&allowVisionLongTerm!==7&&Object.hasOwn(parsed,'rankedCupV1'))return null;
    if([parsed,parsed.rpg,parsed.result,parsed.result?.record,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint].some(v=>hasRankedEventMark(v)||hasRankedCupMark(v)))return null;
    if([parsed,parsed.rpg,parsed.result,parsed.result?.preparationRpg,parsed.interrupted,parsed.interrupted?.checkpoint].some(v=>v&&Object.hasOwn(v,'primeRecoveryV1')))return null;
    if(allowVisionLongTerm?parsed.visionLongTermV1!==(typeof allowVisionLongTerm==='number'?allowVisionLongTerm:1)||allowPremiumJourney!==3||!allowControl||allowA633Career!==2||allowRebuild||allowMastery||allowEquipmentJourney||duplicateFocus||cashCommission||allowEconomyPilot!=="rpg3"||!allowClubRevisit: Object.hasOwn(parsed,"visionLongTermV1"))return null;
    if(allowControl?parsed.premiumControlJourneyV1!==1||!allowMastery&&!((allowPremiumJourney===2&&cashCommission||allowPremiumJourney===3&&!cashCommission)&&allowA633Career===2&&!allowRebuild&&!allowEquipmentJourney&&!duplicateFocus&&allowClubRevisit&&allowEconomyPilot==="rpg3"):Object.hasOwn(parsed,"premiumControlJourneyV1"))return null;
    if(allowMastery?parsed.premiumMasteryJourneyV1!==1||allowPremiumJourney!==2||!allowRebuild||!allowEquipmentJourney||allowA633Career!==2:Object.hasOwn(parsed,"premiumMasteryJourneyV1"))return null;
    if(allowEquipmentJourney&&(!allowPremiumJourney||!allowMastery&&(allowPremiumJourney===2||allowRebuild)))return null;
    if(allowRebuild?parsed.specializationRebuildV1!==1||allowPremiumJourney!==true&&!allowMastery:Object.hasOwn(parsed,"specializationRebuildV1"))return null;
    if(!allowRebuild&&!allowVisionLongTerm&&[parsed.rpg,parsed.result?.preparationRpg].some(v=>v&&Object.hasOwn(v,"rebuildReceiptV1")))return null;
    if(allowPremiumJourney===3&&(cashCommission||duplicateFocus||allowRebuild||allowEquipmentJourney||allowMastery))return null;
    if(allowPremiumJourney?parsed.premiumJourneyV1!==(typeof allowPremiumJourney==="number"?allowPremiumJourney:1)||(allowPremiumJourney===2||allowPremiumJourney===3)&&allowA633Career!==2||!allowClubRevisit||allowEconomyPilot!=='rpg3'||(!cashCommission&&allowPremiumJourney!==3)||duplicateFocus!==allowEquipmentJourney:Object.hasOwn(parsed,'premiumJourneyV1'))return null;
    if(allowClubRevisit ? parsed.clubRevisitV1!==1||allowDevelopment!==3||allowA633Career&&allowPremiumJourney!==2&&allowPremiumJourney!==3||Boolean(allowEconomyPilot)!==Boolean(allowPremiumJourney) : Object.hasOwn(parsed,'clubRevisitV1'))return null;
    const revisitSources=[markers.delta?.draft,parsed?.interrupted?.finished?.setup,
      parsed?.result?.record?.setup,markers.preparation?.draft];
    const markedRevisit=revisitSources.some(hasClubRevisitMark);
    for(const setup of [parsed?.interrupted?.finished?.setup,parsed?.result?.record?.setup])if(setup&&(allowMastery&&setup.premiumJourneyV1===2?setup.premiumMasteryJourneyV1!==1:Object.hasOwn(setup,"premiumMasteryJourneyV1")))return null;
    if(revisitSources.some(v=>v?.premiumJourneyV1!==((allowPremiumJourney===2||allowPremiumJourney===3)&&v?.a633CareerV1===2?allowPremiumJourney:allowPremiumJourney===true&&hasClubRevisitMark(v)?1:undefined)))return null;
    if(!allowClubRevisit&&(markedRevisit||Object.hasOwn(parsed,'clubRevisitWins')))return null;
    if([parsed?.interrupted,parsed?.interrupted?.checkpoint,parsed?.interrupted?.finished,parsed?.result,parsed?.result?.record].some(v=>hasClubRevisitMark(v)||hasPremiumJourneyMark(v)))return null;
    if (!bindsEconomyMarkers(markers,allowEconomyPilot,duplicateFocus,cashCommission,allowEquipmentJourney) ||
        allowEconomyPilot && (allowDevelopment!==3 || allowA633Career && allowPremiumJourney!==2 && allowPremiumJourney!==3 || !allowEquipmentMastery || !allowOutfitStyles ||
          !allowOutfitPacing || !allowTechniqueMastery || !allowStaminaCareer || !allowCrownMastery || allowFlatDrive)) return null;
    const misplacedA633 = [parsed, parsed?.interrupted, parsed?.interrupted?.checkpoint, parsed?.interrupted?.finished,
      parsed?.result, parsed?.result?.record].some(hasA633CareerMark);
    const a633Sources = [markers.delta?.draft, parsed?.interrupted?.finished?.setup,
      parsed?.result?.record?.setup, markers.preparation?.draft];
    const a633Bound = a633Sources.some(hasA633CareerMark);
    if (a633Sources.some(value=>hasA633CareerMark(value) && value.a633CareerV1!==(allowA633Career===2?2:1))) return null;
    if (allowA633Career===2 && a633Sources.some(value=>value?.staminaCareerV1===1 && value.a633CareerV1!==2)) return null;
    if (hasElementTraining(parsed) && (!allowElementTraining || !allowStaminaCareer || !allowCrownMastery || ((allowA633Career || a633Bound) && allowDevelopment!==3))) return null;
    if (misplacedA633 || (a633Bound && (!allowA633Career || !allowStaminaCareer || !allowCrownMastery))) return null;
    if ((!allowCrownMastery && Object.hasOwn(parsed ?? {}, 'crownMastery')) ||
        (!allowStaminaCareer && hasRawStaminaCareer(raw)) || hasStaminaCareerMark(parsed) ||
        hasStaminaCareerMark(parsed?.interrupted) || hasStaminaCareerMark(parsed?.interrupted?.checkpoint) ||
        hasStaminaCareerMark(parsed?.result)) return null;
    if (misplacedOpponentPolicy(parsed) || hasHeroMasteryMark(parsed) || hasHeroMasteryMark(parsed?.interrupted) || hasHeroMasteryMark(parsed?.result)) return null;
    if (parsed.schema !== 'padel.disposable-career' || parsed.version !== (unified?3:overlap?2:1) || typeof parsed.delta !== 'string') return null;
    const result: SavedResult | null = parsed.result;
    if(allowFlatDrive&&allowTechniqueMastery)return null;
    if (allowA633Career && allowDevelopment===3 ? parsed.unifiedA633V1!==(allowA633Career===2?2:1) : Object.hasOwn(parsed,'unifiedA633V1')) return null;
    // Athlete Development is the one profile that carries both the technique loadout and post-cap element training.
    if(allowDevelopment&&(!allowTechniqueMastery||!allowElementTraining||!allowStaminaCareer||!allowCrownMastery||
        (allowA633Career && allowDevelopment!==3) || (allowDevelopment===3
          ? !allowEquipmentMastery || !allowOutfitStyles || !allowOutfitPacing
          : allowEquipmentMastery || allowOutfitStyles || allowOutfitPacing))) return null;
    if(!bindsAthleteDevelopment(parsed.rpg,allowDevelopment) ||
       (result?.source==='live' && !bindsAthleteDevelopment(result.preparationRpg,allowDevelopment))) return null;
    const sharedActive=allowTechniqueMastery&&allowStaminaCareer&&allowCrownMastery&&(!allowA633Career||allowDevelopment===3)&&(!allowElementTraining||allowDevelopment)&&(!allowEquipmentMastery||allowDevelopment===3);
    if (parsed.unifiedCareerWorldV1!==1 && [parsed.rpg,parsed.result?.preparationRpg].some(rpg=>Object.hasOwn(rpg??{},'techniqueCatalogueV2'))) return null;
    if (sharedActive ? parsed.rpg?.techniqueProfileV1!==TECHNIQUE_PROFILE_V1 : hasTechniqueMarkers(parsed)) return null;
    if(result?.source==='live'&&sharedActive&&(result.preparationRpg?.techniqueProfileV1!==TECHNIQUE_PROFILE_V1 ||
        parsed.rpg?.techniqueOrdinaryMatch!==techniqueWitness(result.preparationRpg,result.record)))return null;
    const flatDriveActive=allowFlatDrive && allowStaminaCareer && allowCrownMastery && !allowA633Career && !allowElementTraining && !allowEquipmentMastery;
    if (flatDriveActive ? parsed.rpg?.flatDrivePilotV1!==1 : hasFlatDriveMarkers(parsed)) return null;
    if (result?.source==='live' && flatDriveActive &&
        (result.preparationRpg?.flatDrivePilotV1!==1 ||
         parsed.rpg?.flatDriveOrdinaryMatch!==flatDriveWitness(result.preparationRpg,result.record))) return null;

    const delta = result?.source === 'live'
      ? deserializeDeltaWithExternalResult(parsed.delta, state => validLiveResult(result, state, parsed.identity,allowVisionLongTerm,allowPartnerGrowth&&markedPartner,replayHistory,allowRating===1?parsed.ratingV1:undefined),true)
      : deserializeLiveCandidateDelta(parsed.delta);
    const profileActive=allowEquipmentMastery && allowStaminaCareer && allowCrownMastery && (!allowA633Career || allowDevelopment===3);
    const archiveInPreparation = result?.source==='live'?markers.preparation?.archive:undefined;
    const masteryInPreparation=Boolean(archiveInPreparation?.equipmentMastery);
    const outfitStyleActive = profileActive && allowOutfitStyles;
    const outfitPacingActive = outfitStyleActive && allowOutfitPacing;
    if (Boolean(delta?.archive?.outfitPacing) !== outfitPacingActive ||
        (result?.source === 'live' && (archiveInPreparation?.outfitPacing === 2) !== outfitPacingActive)) return null;
    if (Boolean(delta?.archive?.outfitStyles) !== outfitStyleActive ||
        (result?.source === 'live' && (archiveInPreparation?.outfitStyles === 1) !== outfitStyleActive)) return null;
    if(Boolean(delta?.archive?.equipmentMastery)!==profileActive || (result?.source==='live' && masteryInPreparation!==profileActive) ||
       (profileActive && a633Bound && allowDevelopment!==3)) return null;
    if (!delta || !delta.development || delta.archive?.mode !== 'sport-stable' || parsed.identity !== candidateIdentity(delta)) return null;
    // Do not silently repair, discard or backdate this profile's permanent career history.
    if(unified && !validCareer(parsed.inc.career,delta.matchSeq))return null;
    if(parsed.inc?.world && Object.hasOwn(parsed.inc.world,'sportMasteryV1')&&
        (!sportMasteryEnrolled(delta)||!validSportMastery(parsed.inc.world.sportMasteryV1,Math.min(delta.matchSeq,parsed.inc.world.seq))))return null;
    if((allowRegionalRotation===1||roles)&&delta.archive?.upgradeTargetV1!==2)return null;
    const {crownSeries:rawSeries,...stored}=parsed;
    const rawMastery: unknown = stored.crownMastery;
    const crownSeries=readCrownSeries(rawSeries,delta);
    const save: CandidateSave = {...stored,delta,...(crownSeries ? {crownSeries} : {})};
    if (!validWorldJournal(save,Boolean(allowVisionLongTerm))) return null;
    if(taskMarked&&(!taskPPWorldValid(save as import("../incrementalV02/extension").IncSave)||result?.source!=='live'&&save.delta.archive?.taskPPV1?.receipts.at(-1)?.seq===delta.matchSeq))return null;
    const rankedMarked=Object.hasOwn(save,'rankedWorldV1'),ranked=save.rankedWorldV1;
    if(rankedMarked){
      const evidence=worldEvidence(save);
      if(allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7||!ranked||!evidence||!save.rpg||!validRankedWorld(ranked,{
        identity:save.identity,matchSeq:delta.matchSeq,wins:evidence.wins,earnedSets:save.rpg.earnedSets})||
        [...ranked.completed,...ranked.cancelled,...(ranked.active?[ranked.active]:[])].some(e=>e.startedSeq<evidence.crownSeq))return null;
    }
    const binding=ranked&&rankedEventBinding(ranked);
    const rankedDraft=hasRankedEventMark(delta.draft);
    if(rankedDraft&&(!binding||allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7||!delta.draft||!rankedEventMatchesBinding(delta.draft.rankedEventV1,binding,delta.draft)))return null;
    if(binding&&(binding.expectedSeq!==delta.matchSeq+1||delta.draft&&!rankedDraft||save.crownSeries?.active||delta.tour?.active||delta.trialPartner||delta.sportResearch))return null;
    const rankedResult=result?.source==='live'&&hasRankedEventMark(result.record.setup);
    if(rankedResult&&(!ranked||allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7))return null;
    if(ranked&&result?.source==='live'){
      const all=[...ranked.completed,...ranked.cancelled,...(ranked.active?[ranked.active]:[])].flatMap(event=>event.legs);
      const latest=all.find(leg=>leg.seq===delta.matchSeq);
      const derived=rankedResult?rankedLegFromRecord(result.record,result.record.outcome):undefined;
      if(Boolean(latest)!==Boolean(derived)||latest&&digestOf(latest)!==digestOf(derived))return null;
    }

    const cupMarked=Object.hasOwn(save,'rankedCupV1'),cup=save.rankedCupV1;
    if(cupMarked){
      const evidence=worldEvidence(save);
      if(allowVisionLongTerm!==6&&allowVisionLongTerm!==7||!cup||!evidence||!save.rpg||!validRankedCup(cup,{
        identity:save.identity,matchSeq:delta.matchSeq,wins:evidence.wins,earnedSets:save.rpg.earnedSets},ranked,allowRegionalRotation===1?previouslyMetVeterans(delta):undefined,allowWorldDraw,allowWorldRating===6&&save.ratingV1?.law==='world-comparable-elo'&&Array.isArray(save.ratingV1.log)?save.ratingV1.log:undefined))return null;
    }
    const cupBinding=rankedCupBinding(cup),cupDraft=hasRankedCupMark(delta.draft);
    if(cupDraft&&(!cupBinding||allowVisionLongTerm!==6&&allowVisionLongTerm!==7||!delta.draft||!rankedCupMatchesBinding(delta.draft.rankedCupEventV1,cupBinding,delta.draft,cup?.active?.tier??'open')))return null;
    if(cupBinding&&(binding||cupBinding.expectedSeq!==delta.matchSeq+1||delta.draft&&!cupDraft||save.crownSeries?.active||delta.tour?.active||delta.trialPartner||delta.sportResearch))return null;
    const cupResult=result?.source==='live'&&hasRankedCupMark(result.record.setup);
    if(cupResult&&(!cup||allowVisionLongTerm!==6&&allowVisionLongTerm!==7))return null;
    if(cup&&result?.source==='live'){
      const event=[...cup.completed,...cup.cancelled,...(cup.active?[cup.active]:[])].find(event=>event.legs.some(leg=>leg.seq===delta.matchSeq));
      const latest=event?.legs.find(leg=>leg.seq===delta.matchSeq);
      const derived=cupResult?rankedCupLegFromRecord(result.record,result.record.outcome):undefined;
      if(Boolean(latest)!==Boolean(derived)||latest&&(digestOf(latest)!==digestOf(derived)||
        result.record.setup.rankedCupEventV1?.format!==(event?.tier==='world'?'cup-world-v1':event?.tier==='national'?'cup-national-v1':event?.tier==='regional'?'cup-regional-v1':'cup-v1')))return null;
    }

    if(allowVisionLongTerm!==7&&(hasWorldCourtMark(delta.draft)||Object.hasOwn(delta,'worldCourtHistoryV1')||
      cup&&[...cup.completed,...cup.cancelled,...(cup.active?[cup.active]:[])].some(e=>e.tier==='national'||e.tier==='world')))return null;
    const generated:Record<string,{played:number;won:number}>={};
    if(cup)for(const e of [...cup.completed,...cup.cancelled,...(cup.active?[cup.active]:[])])if(e.tier==='national'||e.tier==='world'||e.tier==='regional'&&e.regionalComparableV1===1||e.tier===undefined&&e.openComparableV1===1)for(const leg of e.legs){
      const prior=generated[leg.rivalId]??{played:0,won:0};
      generated[leg.rivalId]={played:prior.played+1,won:prior.won+Number(leg.won)};
    }
    // Generated ordinary world sets are available ONLY in fresh long ladder. The exact generated identity and cohort
    // are re-derived from its signed ledger, never from a player's claimed collection or opponent display label.
    const markedWorld=[delta.draft,result?.source==='live'?result.record.setup:undefined,save.interrupted?.finished?.setup].filter(v=>v&&Object.hasOwn(v,'worldLadderV1'));
    if(markedWorld.some(v=>!v||v.worldLadderV1!==1||!v.worldCourtV1)||markedWorld.length&&allowWorldRating!==2&&allowWorldRating!==3&&allowWorldRating!==4&&allowWorldRating!==5&&allowWorldRating!==6)return null;
    const sportMarks=[delta.draft,result?.source==='live'?result.record.setup:undefined,save.interrupted?.finished?.setup].filter(v=>v&&Object.hasOwn(v,'worldLadderSportV1'));
    if(sportMarks.length&&allowWorldRating!==2||sportMarks.some(v=>!v||!validWorldLadderSportMark({...v,depthLawV1:typeof v.depthLawV1==='object'?v.depthLawV1:undefined},v!==delta.draft)))return null;
    const comparableMarks=[delta.draft,result?.source==='live'?result.record.setup:undefined,save.interrupted?.finished?.setup].filter(Boolean);
    if(comparableMarks.some(v=>smoothVersion===undefined?Boolean(v&&Object.hasOwn(v,'comparableEconomyV1')):v?.comparableEconomyV1!==smoothVersion))return null;
    if(comparableMarks.some(v=>Boolean(v&&Object.hasOwn(v,'comparableRatingV1'))!==((allowWorldRating===3||allowWorldRating===4||allowWorldRating===5||allowWorldRating===6))||Boolean(v&&Object.hasOwn(v,'comparableRatingV1')&&v.comparableRatingV1!==1)||Boolean(v&&Object.hasOwn(v,'comparableRankedV1')&&((allowWorldRating!==3&&allowWorldRating!==4&&allowWorldRating!==5&&allowWorldRating!==6)||v.comparableRankedV1!==1))))return null;
    if((allowWorldRating===3||allowWorldRating===4||allowWorldRating===5||allowWorldRating===6)){
      if(save.ratingV1?.law!=='world-comparable-elo')return null;
      // The genuine first two local wins keep the original career milestone cases,
      // independent from the archive PP eligibility bit. Bind every such case to
      // its exact signed ledger match and actual club; cannot mint it on a repeat receipt.
      const localCases=new Map<number,string>();
      let localClub=0,localWins=0;
      for(const e of save.ratingV1.log)if(e.t==='match'&&e.won&&localClub<FRONTIERS.length){
        if(e.kind==='title'){localClub++;localWins=0;continue;}
        localWins++;
        if(localWins<=2)localCases.set(e.seq,localClub===0&&localWins===1?'milestone:first-win':`win:${localClub}:${localWins}`);
      }
      const storedLocal=(delta.archive?.cases??[]).filter(c=>c.kind==='earned'&&(c.milestone==='milestone:first-win'||/^win:[0-3]:[12]$/.test(c.milestone)));
      if(storedLocal.length!==localCases.size||storedLocal.some(c=>c.kind!=='earned'||localCases.get(c.seq)!==c.milestone))return null;
      if(delta.draft?.worldLadderV1===1&&(!delta.draft.worldCourtV1||!comparableByIdentity(save.identity,delta.draft.worldCourtV1.pairId)))return null;
      for(const entry of save.ratingV1.log)if(entry.kind==='world'&&entry.t==='match'){
        const p=entry.opponentId&&comparableByIdentity(save.identity,entry.opponentId);
        if(!p||p.name!==entry.rival||p.reference!==entry.foe)return null;
        const prior=generated[p.id]??{played:0,won:0};generated[p.id]={played:prior.played+1,won:prior.won+Number(entry.won)};
      }
      if(result?.source==='live'){
        const index=save.ratingV1.log.findIndex(e=>e.t==='match'&&e.seq===delta.matchSeq),entry=save.ratingV1.log[index],marked=result.record.setup.worldLadderV1===1;
        if(!entry||(result.record.setup.comparableRankedV1===1)!==(entry.foe!==undefined&&entry.foe>=0&&Math.abs(entry.foe-(save.ratingV1.log[index-1]?.rating??0))<=100))return null;
        if((entry?.kind==='world')!==marked||marked&&(entry?.opponentId!==result.record.setup.worldCourtV1?.pairId||entry?.rival!==result.record.setup.worldCourtV1?.name))return null;
      }
    }
    if(allowWorldRating===2){
      if(save.ratingV1?.law!=='world-long-ladder')return null;
      if(delta.draft?.worldLadderV1===1&&(!delta.draft.worldCourtV1||!admittedWorldLadderProfile(save,delta.draft.worldCourtV1)))return null;
      for(const entry of save.ratingV1.log){if(entry.kind==='world'&&entry.t==='match'){
        const p=worldLadderProfileForName(save.identity,entry.rival);if(!p||!admittedWorldLadderProfile(save,p,entry.seq)||entry.foe!==worldCohortReference(p))return null;
        const prior=generated[p.pairId]??{played:0,won:0};generated[p.pairId]={played:prior.played+1,won:prior.won+Number(entry.won)};
      }}
      if(result?.source==='live'){
        const entry=save.ratingV1.log.find(e=>e.t==='match'&&e.seq===delta.matchSeq),marked=result.record.setup.worldLadderV1===1;
        if((entry?.kind==='world')!==marked||marked&&(entry?.rival!==result.record.setup.worldCourtV1?.name||entry?.foe!==worldCohortReference(result.record.setup.worldCourtV1!)))return null;
      }
    }
    if(digestOf(delta.worldCourtHistoryV1??null)!==digestOf(Object.keys(generated).length?generated:null))return null;

    if(skillMarked && (!save.rpg?.skillWebV1 || !delta.livingV1 || !validSkillWeb(save.rpg.skillWebV1,save.rpg.xp,Object.fromEntries(axes.map(a=>[a,livingLevel(delta,a)])) as Record<typeof axes[number],number>,delta.clockMs,delta.cleared)))return null;
    if (delta.draft?.courtSideV1 && !save.rpg) return null;
    if (hasElementTraining(save) && (!save.rpg || !canTrainElementAtCap(save.rpg))) return null;
    if (!validRpg(save.rpg,Boolean(allowVisionLongTerm)) || (save.rpg && save.rpg.sets !== delta.matchSeq) ||
        (save.earth !== undefined && (!save.rpg || !save.earth || typeof save.earth.id !== 'string' || !save.earth.id.startsWith(save.identity + ':earth:') ||
          save.rpg.claimedTraining.includes(save.earth.id) || !Number.isSafeInteger(save.earth.remaining) ||
          save.earth.remaining < 1 || save.earth.remaining > 60000))) return null;
    if(save.rpg?.rebuildReceiptV1&&(!allowRebuild&&!allowVisionLongTerm||delta.cleared<(taskMarked?1:FRONTIERS.length)))return null;
    if(taskMarked&&(Boolean(save.rpg?.rebuildReceiptV1)!==(delta.archive?.freeRespecAtV1!==undefined)||save.rpg?.rebuildReceiptV1?.paidCents))return null;
    if(allowClubRevisit&&!validClubRevisitWins(save.clubRevisitWins,delta,save.rpg?.earnedSets,result?.source==='live'?result.record:undefined))return null;
    if (allowDevelopment && save.rpg) {
      const crowned=delta.cleared>=FRONTIERS.length;
      const activeAxis=elementSessionAxis(save.earth?.id);
      if (!validDevelopmentHistory(save.rpg,crowned,save.identity) ||
          (activeAxis && developmentBlock(save.rpg,activeAxis,crowned))) return null;
    }
    const choice = delta.archive.racketChoiceV1;
    if (choice && (save.rpg?.earnedSets[choice.seq-1] !== choice.matchId ||
        delta.athlete.economy.ledgerVersion !== 2 || delta.matchSeq < choice.seq ||
        (choice.version === 2 && delta.matchSeq === choice.seq &&
          (result?.source !== 'live' || result.record.setup.heroMasteryV1 !== INTEGRATED_RPG_V5)))) return null;
    if(delta.draft?.primeQuickV1&&((allowVisionLongTerm!==3&&allowVisionLongTerm!==4&&allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7)||!save.rpg||!postCrownOrdinaryLivePair(delta,delta.draft.rivalName)||!Object.values(delta.draft.primeQuickV1).some(x=>x>0)||digestOf(delta.draft.primeQuickV1)!==digestOf(primeQuickForm(save.rpg,delta.athlete.axes))))return null;
    if(delta.draft?.primeSportV1!==(delta.draft?.premiumJourneyV1===3?((allowVisionLongTerm===4||allowVisionLongTerm===5||allowVisionLongTerm===6||allowVisionLongTerm===7)?3:allowVisionLongTerm===3?2:allowVisionLongTerm===2?1:undefined):undefined))return null;
    if ((hasHeroMasteryMark(delta.draft) || hasOpponentPolicyMark(delta.draft)) &&
        (!preparedLiveSetup(delta,save.rpg) || save.crownSeries?.active)) return null;
    if (result?.source === 'live' && (Boolean(save.rpg) !== Boolean(result.preparationRpg) ||
        (save.rpg && (!save.rpg.earnedSets.includes(result.record.matchId) || result.preparationRpg?.sets !== delta.matchSeq - 1)))) return null;
    if (delta.draft ? !Number.isSafeInteger(save.reservation) || (save.reservation ?? 0) < 1 : save.reservation !== null) return null;
    if (result === null) {
      if (delta.matchSeq !== 0 || delta.last !== null) return null;
    } else if (result.source === 'canonical') {
      if (!delta.last) return null;
      const preparation=result.primeQuickPreparation;
      if(Boolean(preparation)!==Boolean(delta.last.primeQuickV1))return null;
      if(preparation){
        if((allowVisionLongTerm!==3&&allowVisionLongTerm!==4&&allowVisionLongTerm!==5&&allowVisionLongTerm!==6&&allowVisionLongTerm!==7)||!save.rpg||!validRpg(preparation.rpg,true)||!validDevelopmentHistory(preparation.rpg,true,save.identity)||typeof preparation.delta!=='string')return null;
        const before=deserializeDeltaWithExternalResult(preparation.delta,()=>true,true),draft=before?.draft;
        if(!before||!bindsRoles(before.archive as unknown as Record<string,unknown>|undefined,roles)||!draft?.primeQuickV1||!draft.selected||candidateIdentity(before)!==save.identity||!postCrownOrdinaryLivePair(before,draft.rivalName)||before.matchSeq!==delta.matchSeq-1||preparation.rpg.sets!==before.matchSeq||digestOf(draft.primeQuickV1)!==digestOf(primeQuickForm(preparation.rpg,before.athlete.axes)))return null;
        const after=settleDeltaMatch(before,draft.selected);
        const credited=creditSet(preparation.rpg,{id:'quick:'+after.matchSeq,won:after.wins>before.wins});
        if(after.matchSeq!==delta.matchSeq||digestOf(after.last)!==digestOf(delta.last)||after.wins!==delta.wins||after.titles!==delta.titles||after.cleared!==delta.cleared||credited.xp!==save.rpg.xp||digestOf(credited.earnedSets)!==digestOf(save.rpg.earnedSets))return null;
      }
    } else if (result.source !== 'live') return null;

    if (rawMastery !== undefined) {
      const crownMastery = readCrownMastery(rawMastery, save);
      if (!crownMastery || !allowStaminaCareer) return null;
      save.crownMastery = crownMastery;
    }

    // A checkpoint is recoverable data. A bad checkpoint must never hide a valid career.
    if (save.interrupted) {
      const { checkpoint, finished } = save.interrupted;
      const prepared = preparedLiveSetup(delta, save.rpg);
      const scale = prepared && checkpoint && [...PHYSICAL_SCALES,CONVERGENCE_SCALE,'pair-relative' as const].find(scale =>
        ((!prepared.courtSideV1 && !hasHeroMasteryMark(prepared) && !hasOpponentPolicyMark(prepared) && !hasLiveRacketVariantV1(prepared)) || scale === CONVERGENCE_SCALE) &&
        setupForHistoricalDigest(prepared,scale,checkpoint.setupDigest));
      const setup = prepared && scale && setupForHistoricalDigest(prepared,scale,checkpoint.setupDigest);
      const matches = setup && checkpoint && matchesHeroMasteryMark(setup,checkpoint) && matchesOpponentPolicyMark(setup,checkpoint) &&
        checkpoint.slot === setup.seed && Array.isArray(checkpoint.attempts);
      // A digest mismatch can make the resolved historical setup absent. Its
      // authoritative preparation still carries the protected sporting marks;
      // never downgrade an unmatched marked checkpoint to an unmarked discard.
      const opponent = hasOpponentPolicyMark(prepared) || hasOpponentPolicyMark(checkpoint) || markedPolicyRecord(finished);
      const racket = hasLiveRacketVariantV1(prepared) || hasLiveRacketVariantV1(finished?.setup);
      if (opponent || racket || hasHeroMasteryMark(prepared) || hasHeroMasteryMark(checkpoint) ||
          hasHeroMasteryMark(finished) || hasHeroMasteryMark(finished?.setup)) {
        if (!matches || checkpoint.setupDigest !== setupDigestOf(setup,CONVERGENCE_SCALE) ||
            (!isCombinedRpgMark(setup.heroMasteryV1) && (opponent || racket) && Object.hasOwn(checkpoint,'changeover')) ||
            (finished && ((racket && setup.racketVariantV1 !== finished.setup?.racketVariantV1) || !matchesHeroMasteryMark(setup,finished.setup) || !matchesOpponentPolicyMark(setup,finished.setup) ||
              finished.slot !== checkpoint.slot || finished.setupDigest !== checkpoint.setupDigest ||
              digestOf(finished.attempts) !== digestOf(checkpoint.attempts) || !verifyLiveRecord(finished).ok))) return null;
      }
      // Never drop or reinterpret a marked prefix and then replay its consumed attempts.
      if ((checkpoint && Object.hasOwn(checkpoint,'changeover')) ||
          (finished && (finished.version === 2 || Object.hasOwn(finished,'changeover')))) {
        if (!matches || !setup || checkpoint.setupDigest !== setupDigestOf(setup,CONVERGENCE_SCALE) ||
            !validChangeover(checkpoint.changeover,setup,CONVERGENCE_SCALE,checkpoint.attempts.length) ||
            (finished && (finished.version !== 2 || finished.scale !== CONVERGENCE_SCALE || digestOf(finished.changeover ?? null) !== digestOf(checkpoint.changeover) ||
              finished.slot !== checkpoint.slot || finished.setupDigest !== checkpoint.setupDigest ||
              digestOf(finished.attempts) !== digestOf(checkpoint.attempts)))) return null;
      }
      if (!matches || (finished && (finished.slot !== checkpoint.slot || finished.setupDigest !== checkpoint.setupDigest ||
          digestOf(finished.attempts) !== digestOf(checkpoint.attempts)))) save.interrupted = null;
    }
    // The rating TEST and every other profile reject each other's saves unchanged.
    if((save.delta.roadV1?.comparableV1===1)!==((allowWorldRating===3||allowWorldRating===4||allowWorldRating===5||allowWorldRating===6)))return null;
    if((save.ratingV1?.law==='world-ladder')!==(allowWorldRating===1)||(save.ratingV1?.law==='world-long-ladder')!==(allowWorldRating===2)||(save.ratingV1?.law==='world-comparable-elo')!==((allowWorldRating===3||allowWorldRating===4||allowWorldRating===5||allowWorldRating===6))||allowWorldRating!==undefined&&allowAlpha!==1)return null;
    if(allowRating!==undefined ? allowRating!==1||!save.ratingV1||(save.ratingV1.v===4)!==(allowAlpha===1)||!ratingHolds(save) : Object.hasOwn(parsed,'ratingV1'))return null;
    // The road TEST and every other profile, the rating TEST among them, reject each other's saves unchanged.
    if(allowRoad===1 ? !save.delta.roadV1||!savedRoadHolds(save) : save.delta.roadV1!==undefined)return null;
    return save;
  } catch { return null; }
}
