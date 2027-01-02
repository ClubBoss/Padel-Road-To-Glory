import { hasThirdPairs, ordinaryRoster, threePairCard } from '../liveSettlement/threePairRoster';
import { hasChargeLawMark } from '../livePractice/chargeLaw';
import { hasStepLawMark } from '../livePractice/stepLaw';
import { hasTitleEaseMark } from '../livePractice/titleEase';
import { hasRallyLawMark } from '../livePractice/rallyLaw';
import { hasGroundMark, isGround } from '../livePractice/ground';
import { hasPlaceLawMark } from '../livePractice/placeLaw';
import { hasWholeCourtMark, isEventSet, isWholeCourt, onCurrentCourt } from '../livePractice/wholeCourt';
import { hasShotSkillMark } from '../livePractice/shotSkill';
import { hasKitLawMark } from '../livePractice/kitLaw';
import { hasDepthLawMark } from '../livePractice/depthLaw';
import { hasCourtLawMark, hasPartnerMannerMark } from '../livePractice/courtLaw';
import { eligiblePartnerGrowthDraft, hasPartnerGrowthMark, validEarnedPartnerGrowth } from '../longTerm/partnerVeteranGrowth';
import {admittedCallPair,hasCallMark,worldPairs} from '../longTerm/callPair';
import {roadNext,validRoad} from '../longTerm/preCrownRoad';
import {hasWorldCourtMark,admittedWorldCourtPair,admittedSportingPair,validWorldCourtHistory} from '../longTerm/worldCourtAdmission';
import {hasRankedCupMark,validRankedCupShape} from '../longTerm/rankedCupMark';
import {hasRankedEventMark,validRankedMatchShape} from '../longTerm/rankedEventMark';
import {validPrimeQuickForm,withPrimeQuick} from '../longTerm/primeQuick';
import { canPrepareClubRevisit, hasClubRevisitMark, hasPremiumJourneyMark, readClubRevisitMark, validClubRevisitAxes } from '../road8/clubRevisit';
import { hasA633CareerMark } from '../livePractice/a633Career';
import { hasStaminaCareerMark } from '../livePractice/unifiedStamina';
import { INTEGRATED_RPG_V5, hasHeroMasteryMark, isCombinedRpgMark, isHeroMasteryValue, isIntegratedRpgMark, } from '../livePractice/heroMasteryV1';
import { hasOpponentPolicyMark, readOpponentPolicyV1 } from '../livePractice/opponentPolicyV1';
import {talentBit,RPG_AXES} from '../../core/match/rpgEffects';
import { validArchive } from '../bplus/archive';
import {validRpg} from '../v10i/rpg';
import { validAthleteKit, validKitSnapshot } from '../v10h/athleteKit';
import { validCareerWorld } from '../v10d/career';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { validDevelopment } from '../v10c/development';
import { PACKED_CASE_LIMIT, validEquipment } from '../v10b/rewards';
import { packCases, unpackCases } from '../v10b/caseLedgerCodec';
import { isClubFrame } from '../v9a/equipment';
import { MASTERY_MAX, MASTERY_THRESHOLD } from '../../core/builds/mastery';
import { PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { computeChecksum, validateAthleteState } from '../../adapters/storage/saveStorage';
import { ledgerCapFor, validIncRefundAuthority, validLegacyProvenance } from '../../core/economy/ledger';
import { validRecordedMatch } from '../../core/match/recordedMatchValidation';
import { hasLateLiveMark, isArenaLiveDraft, tourBlocksLive, DELTA_ARENA_EVENTS, deltaArenaRival, DELTA_AXES, DELTA_EDITIONS, DELTA_PERKS, DELTA_PLANS, DELTA_TIER_MAX, DELTA_REVIEW_BATCH, DELTA_TOUR_FORMATS, canPlayChampion, deltaChapterCount, deltaCupObjective, deltaEliteUnlocked, deltaFrontier, deltaRival, effectiveAxes, deltaTourFeatured, deltaTourUnlocked, isPostCrownOrdinaryLiveDraft, postCrownOrdinaryLivePair, prepareDeltaMatch, gearCost, gearLimit, incomeCapacity, type DeltaState } from './deltaEngine';
import { readTourJournal } from './tourJournal';
import { validLiving } from '../livingHome/rules';
import { rivalKey } from '../careerWorld/rivalIdentity';
export const DELTA_SAVE_KEY = 'padel_road_to_glory_experiment_delta_v1';
export function serializeDelta(state: DeltaState): string {
  let payload = JSON.stringify(state);
  if (state.equipment?.caseLedger && validEquipment(state)) {
    const {cases,...equipment}=state.equipment;
    payload=JSON.stringify({...state,equipment:{...equipment,packedCases:packCases(cases)}});
  }
  return JSON.stringify({ payload, checksum: computeChecksum(payload) });
}
export function deserializeDelta(raw: string): DeltaState | null {
  return readDelta(raw);
}

/** For a separate versioned format that stores and validates its latest result outside DeltaState. */
export function deserializeDeltaWithExternalResult(raw: string, verifyResult: (state: DeltaState) => boolean, allowD23Live = false): DeltaState | null {
  return readDelta(raw, verifyResult, allowD23Live);
}

/** CandidateCareer alone owns decoding an unplayed D23 Live preparation. */
export function deserializeLiveCandidateDelta(raw: string): DeltaState | null {
  return readDelta(raw,undefined,true);
}

function readDelta(raw: string, verifyExternalResult?: (state: DeltaState) => boolean, allowD23Live = false): DeltaState | null {
  try {
    const envelope = JSON.parse(raw) as { payload?: string; checksum?: string };
    if (typeof envelope.payload !== 'string' || computeChecksum(envelope.payload) !== envelope.checksum) return null;
    const parsed = JSON.parse(envelope.payload) as DeltaState;
    // Role IDs are admitted only through the disposable candidate envelope and its profile binding.
    if(!allowD23Live&&(Object.hasOwn(parsed.archive??{},'racketRolesV1')||Object.hasOwn(parsed.archive??{},'rarityOverlapV1')||Object.hasOwn(parsed.archive??{},'dailyWinsV1')||Object.hasOwn(parsed.archive??{},'manualMergeV1')||Object.hasOwn(parsed,'clubRatingV1')||Object.hasOwn(parsed,'roadV1')))return null;
    const equipment=parsed.equipment as (NonNullable<DeltaState['equipment']>&{packedCases?:unknown})|undefined;
    if (equipment && Object.hasOwn(equipment,'packedCases')) {
      if (!equipment.caseLedger || Object.hasOwn(equipment,'cases')) return null;
      const cases=unpackCases(equipment.packedCases,PACKED_CASE_LIMIT);
      if (!cases) return null;
      delete equipment.packedCases;
      equipment.cases=cases;
    }
    const s: DeltaState = { ...parsed, draft: parsed.draft ?? null, managerAutoCollect: parsed.managerAutoCollect ?? false };
    // Delta pair history belongs to its own match ledger, not the canonical league.
    const { pairHistory, ...story } = s.athlete.story;
    if (!validateAthleteState({ ...s.athlete, story }) || s.version !== 1) return null;
    const ints = [s.clockMs, s.txSeq, s.matchSeq, s.wins, s.localWins, s.cleared, s.titles, s.bankCents,
      s.incomeRemainder, s.xp, s.gearLevel, s.housing, s.seenChapters];
    if (!ints.every(n => Number.isSafeInteger(n) && n >= 0) || s.wins > s.matchSeq ||
      s.cleared > 4 || s.titles > s.wins || s.cleared > s.titles || s.localWins > s.wins ||
      s.bankCents > incomeCapacity(s) || s.incomeRemainder >= 3600000 || s.gearLevel > gearLimit(s) ||
      (s.clubFrame !== undefined && !isClubFrame(s.clubFrame)) ||
      s.xp > 1000000 || s.housing > 3 || s.seenChapters > deltaChapterCount(s) ||
      !Array.isArray(s.learned) || !s.learned.every(a => DELTA_AXES.includes(a)) ||
      (s.equipped !== null && !s.learned.includes(s.equipped)) ||
      (s.pending !== null && (s.pending.level !== s.gearLevel + 1 || s.pending.level > gearLimit(s) ||
        s.pending.costCents !== gearCost(s.gearLevel) || !Number.isSafeInteger(s.pending.remainingMs) ||
        s.pending.remainingMs <= 0 || s.pending.remainingMs > 30000)) ||
      (s.queuedReviews !== undefined && (!s.study || !Number.isInteger(s.queuedReviews) ||
        s.queuedReviews < 1 || s.queuedReviews >= DELTA_REVIEW_BATCH)) ||
      (s.study !== null && (!Number.isSafeInteger(s.study.remainingMs) || s.study.remainingMs <= 0 ||
        s.study.remainingMs > 150000 || !Number.isSafeInteger(s.study.xp) || s.study.xp < 12 ||
        s.study.xp > 40 || typeof s.study.paused !== 'boolean'))) return null;
    // Road to the Crown TEST: the stored road and the round frozen on a prepared set are exactly what the draw gives.
    if (Object.hasOwn(s, 'roadV1') && !validRoad(s.roadV1, s)) return null;
    if(s.draft&&(Object.hasOwn(s.draft,'comparableEconomyV1')!==Boolean(s.archive?.comparableEconomyV1)||Object.hasOwn(s.draft,'comparableEconomyV1')&&s.draft.comparableEconomyV1!==s.archive?.comparableEconomyV1?.v))return null;
    if(s.draft&&(Object.hasOwn(s.draft,'comparableRatingV1')!==(s.roadV1?.comparableV1===1)||Object.hasOwn(s.draft,'comparableRatingV1')&&s.draft.comparableRatingV1!==1||Object.hasOwn(s.draft,'comparableRankedV1')&&(s.draft.comparableRankedV1!==1||s.roadV1?.comparableV1!==1)))return null;
    if (s.draft && (Object.hasOwn(s.draft, 'roadGameV1') || (s.roadV1 && s.draft.champion && s.cleared < FRONTIERS.length))) {
      const round = roadNext(s);
      if (!round || s.draft.champion !== round.champion || s.draft.rivalName !== round.name || JSON.stringify(s.draft.roadGameV1) !== JSON.stringify(round.mark)) return null;
    }
    const rating = s.clubRatingV1;
    if (Object.hasOwn(s, 'clubRatingV1') !== Object.hasOwn(s.archive ?? {}, 'dailyWinsV1') || (rating !== undefined && (!rating || !['open,points', 'open,pairs,points'].includes(Object.keys(rating).sort().join()) || (Object.hasOwn(rating, 'pairs') && rating.pairs !== 3) ||
        ![0, 2, 4, 6, 8].includes(rating.points) || typeof rating.open !== 'boolean' || (rating.points === 8 && !rating.open) || (rating.open && s.localWins < 2) ||
        (s.localWins === 0 && rating.points > 0) || (s.cleared === 4 && (rating.open || rating.points > 0))))) return null;
    if (!s.athlete.perkMastery || typeof s.athlete.perkMastery !== 'object' ||
        Array.isArray(s.athlete.perkMastery) || new Set(s.learned).size !== s.learned.length) return null;
    for (const axis of s.learned) {
      const rank = s.athlete.perkMastery[DELTA_PERKS[axis]];
      // V6 learned entries did not necessarily have a stored mastery record.
      if (rank !== undefined && (!rank || !Number.isInteger(rank.level) || rank.level < 1 ||
        rank.level > MASTERY_MAX || !Number.isInteger(rank.xp) || rank.xp < 0 ||
        rank.xp >= MASTERY_THRESHOLD || (rank.level === MASTERY_MAX && rank.xp !== 0))) return null;
    }
    if (s.arenaMedals !== undefined && (!Array.isArray(s.arenaMedals) || s.cleared !== 4 ||
      s.arenaMedals.length > s.titles - 4 || new Set(s.arenaMedals).size !== s.arenaMedals.length ||
      !s.arenaMedals.every(e => DELTA_ARENA_EVENTS.includes(e)))) return null;
    if (s.arenaMastery !== undefined && (!Array.isArray(s.arenaMastery) || s.cleared !== 4 ||
      new Set(s.arenaMastery).size !== s.arenaMastery.length ||
      s.arenaMastery.length + (s.arenaMedals?.length ?? 0) > s.titles - 4 ||
      !s.arenaMastery.every(e => DELTA_ARENA_EVENTS.includes(e) && s.arenaMedals?.includes(e)))) return null;
    if (s.tour !== undefined) {
      const tour = s.tour;
      if (!tour || !deltaTourUnlocked(s) || !tour.completed ||
          !DELTA_TOUR_FORMATS.every(format => Number.isSafeInteger(tour.completed[format]) && tour.completed[format] >= 0)) return null;
      if (tour.eliteCompleted !== undefined && (!deltaEliteUnlocked(s) ||
          !tour.eliteCompleted || !DELTA_TOUR_FORMATS.every(format =>
            Number.isSafeInteger(tour.eliteCompleted![format]) && tour.eliteCompleted![format] >= 0))) return null;
      const completed = tour.completed.styles + tour.completed.mastery +
        (tour.eliteCompleted?.styles ?? 0) + (tour.eliteCompleted?.mastery ?? 0);
      if (!Number.isSafeInteger(completed) || completed > Math.floor((s.titles - 7) / 3)) return null;
      if (tour.active !== undefined) {
        const a = tour.active;
        if (!a || !DELTA_TOUR_FORMATS.includes(a.format) ||
            (a.elite !== undefined && (a.elite !== true || !deltaEliteUnlocked(s))) || !Array.isArray(a.rounds) ||
            a.rounds.length >= DELTA_ARENA_EVENTS.length ||
            a.rounds.length + 3 * completed > s.titles - 7 ||
            new Set(a.rounds.map(r => r.event)).size !== a.rounds.length ||
            !a.rounds.every((r, i) => DELTA_ARENA_EVENTS.includes(r.event) &&
              DELTA_PLANS.includes(r.tactic) && Number.isSafeInteger(r.seq) &&
              r.seq > (i ? a.rounds[i - 1]!.seq : 0) && r.seq <= s.matchSeq)) return null;
        if (a.format === 'styles' && s.archive?.arenaWinTourTestV1!==1) {
          const featured = deltaTourFeatured(tour);
          if (new Set(a.rounds.map(r => r.tactic)).size !== a.rounds.length ||
              a.rounds.some(r => r.event === featured.event && r.tactic === featured.usualPlan)) return null;
        }
      }
      if (Object.hasOwn(tour,'latest')) {
        const {latest:_raw,...baseTour} = tour;
        const latest = readTourJournal(tour,s.matchSeq,s.archive?.arenaWinTourTestV1===1);
        // This retrospective metadata is supplemental. Never reject an honest
        // and otherwise decodable career because its optional journal is bad.
        s.tour = latest ? {...baseTour,latest} : baseTour;
      }
    }
    const economy = s.athlete.economy;
    const ledgerCap = ledgerCapFor(economy);
    if ((economy.ledgerVersion !== undefined && economy.ledgerVersion !== 1 && economy.ledgerVersion !== 2) ||
        !validIncRefundAuthority(economy) ||
        !validLegacyProvenance(economy, {
          matchSeq: s.matchSeq,
          txSeq: s.txSeq,
          archiveCasesCount: s.archive?.cases.length ?? 0,
          equipmentCasesCount: s.equipment?.cases.length ?? 0,
        }) ||
        economy.cashCents !== economy.lifetimeEarnedCents - economy.lifetimeSpentCents ||
        (s.training !== undefined && (!s.cleared || !DELTA_AXES.includes(s.training.axis) ||
          !Number.isSafeInteger(s.training.remainingMs) || s.training.remainingMs < 1 ||
          s.training.remainingMs > 60_000))) return null;
    if (s.preparedAxis !== undefined && (!s.cleared || !DELTA_AXES.includes(s.preparedAxis) || s.training)) return null;
    if (s.workshop !== undefined) {
      const { active, placement, overhead } = s.workshop;
      if (s.cleared < 2 ||
          ![placement, overhead].every(level => level === undefined || (Number.isInteger(level) && level >= 0 && level <= DELTA_TIER_MAX)) ||
          (active !== 'original' && (!DELTA_EDITIONS.includes(active) || s.workshop[active] === undefined))) return null;
    }
    if (s.trialPartner !== undefined && (!s.cleared || !Object.hasOwn(PARTNERS_CATALOG, s.trialPartner) ||
      s.trialPartner === s.athlete.selectedPartnerId)) return null;
    let played = 0, wins = 0;
    for (const [id, p] of Object.entries(pairHistory ?? {})) {
      if (!PARTNERS_CATALOG[id] || ![p.played, p.wins, p.sessions].every(n => Number.isSafeInteger(n) && n >= 0) || p.wins > p.played) return null;
      played += p.played; wins += p.wins;
    }
    if (played !== s.matchSeq || wins !== s.wins || !PARTNERS_CATALOG[s.athlete.selectedPartnerId]) return null;
    if (typeof s.managerAutoCollect !== 'boolean' || (s.managerAutoCollect && !s.cleared) ||
        !Number.isSafeInteger(s.athlete.createdAtMs) || s.clockMs < s.athlete.createdAtMs ||
        !DELTA_AXES.every(a => s.athlete.axes[a] >= 1 && s.athlete.axes[a] <= 30) ||
        ![s.athlete.economy.cashCents, s.athlete.economy.lifetimeEarnedCents, s.athlete.economy.lifetimeSpentCents]
          .every(n => Number.isSafeInteger(n) && n >= 0 && n <= ledgerCap) ||
        !Array.isArray(s.athlete.economy.processedTxIds) || s.athlete.economy.processedTxIds.length > 200 ||
        (s.pending && s.pending.level % 10 !== 5)) return null;
    if (s.last) {
      if(Object.hasOwn(s.last,'primeQuickV1')&&(!allowD23Live||!validPrimeQuickForm(s.last.primeQuickV1)||s.last.champion||s.last.arenaEvent||s.cleared!==FRONTIERS.length||!deltaFrontier(s).ordinaryRivals.some(r=>r.name===s.last!.match.opponentName)))return null;
      if (!validRecordedMatch(s.last.match) || s.matchSeq < 1 ||
          s.last.match.seed !== s.athlete.createdAtMs + ':delta:' + s.matchSeq ||
          ![s.last.cashCents, s.last.xp].every(n => Number.isSafeInteger(n) && n >= 0) ||
          (s.last.advanced && (!s.last.champion || s.last.match.winner !== 'player_pair'))) return null;
      if (s.last.arenaEvent !== undefined && (s.cleared !== 4 || !s.last.champion || s.last.advanced ||
        !DELTA_ARENA_EVENTS.includes(s.last.arenaEvent) || s.last.match.opponentName !== deltaArenaRival(s.last.arenaEvent).name ||
        (s.last.match.winner === 'player_pair' && !s.arenaMedals?.includes(s.last.arenaEvent)))) return null;
      if (s.last.arenaElite !== undefined && (s.last.arenaElite !== true || !s.last.arenaEvent ||
        !deltaEliteUnlocked(s) || !DELTA_AXES.every(a => s.last!.rivalAxes[a] === deltaArenaRival(s.last!.arenaEvent!, true, s.eliteCalibration).axes[a]))) return null;
      if (s.last.arenaObjectiveVersion !== undefined && (!s.last.arenaEvent ||
        (s.last.arenaObjectiveVersion !== 1 && s.last.arenaObjectiveVersion !== 2 && (s.last.arenaObjectiveVersion!==3||!s.sportingEngine)))) return null;
      if (s.last.arenaMastered !== undefined && (s.last.arenaMastered !== true ||
        !s.last.arenaEvent || !s.arenaMastery?.includes(s.last.arenaEvent) ||
        !deltaCupObjective(s.last.arenaEvent, s.last.match, s.last.arenaObjectiveVersion ?? 1).achieved)) return null;
    } else if (s.matchSeq !== 0 && !verifyExternalResult) return null;
    if (s.draft) {
      const d = s.draft;
      if(hasShotSkillMark(d)&&(d.shotSkillV1!==1||!hasCourtLawMark(d)))return null;
      if(hasChargeLawMark(d)&&(d.chargeLawV1!==1||!hasShotSkillMark(d)))return null;
      if(hasPlaceLawMark(d)&&(d.placeLawV1!==1||!hasChargeLawMark(d)))return null;
      if(hasStepLawMark(d)&&(d.stepLawV1!==1||!hasPlaceLawMark(d)))return null;
      if(hasTitleEaseMark(d)&&(d.titleEaseV1!==1||!hasStepLawMark(d)))return null;
      if(hasRallyLawMark(d)&&(d.rallyLawV1!==1||!hasTitleEaseMark(d)))return null;
      if(hasGroundMark(d)&&(!isGround(d.groundV1)||!hasStepLawMark(d)||s.cleared!==FRONTIERS.length))return null;
      if(hasDepthLawMark(d)&&(d.depthLawV1!==1||!hasKitLawMark(d)))return null;
      if(hasKitLawMark(d)&&(d.kitLawV1!==1||!hasShotSkillMark(d)||s.archive?.rarityOverlapV1!==1))return null;
      if(hasPartnerMannerMark(d)&&(d.partnerMannerV1!==1||!hasCourtLawMark(d)))return null;
      if(hasCourtLawMark(d)&&(!allowD23Live||d.courtLawV1!==(d.arenaEvent?2:1)||d.primeQuickV1||d.arenaEvent&&d.lateLiveV1!==1))return null;
      if(hasLateLiveMark(d)&&(!allowD23Live||(d.arenaEvent?!isArenaLiveDraft(s):!isPostCrownOrdinaryLiveDraft(s))))return null;
      if(Object.hasOwn(d,'manualServiceCareerV1')&&(!allowD23Live||(d.manualServiceCareerV1!==1&&d.manualServiceCareerV1!==2&&d.manualServiceCareerV1!==3&&d.manualServiceCareerV1!==4&&d.manualServiceCareerV1!==5&&d.manualServiceCareerV1!==6)||d.manualServiceCareerV1===6&&s.archive?.racketRolesV1!==1||d.premiumJourneyV1!==3||d.a633CareerV1!==2||d.staminaCareerV1!==1||!onCurrentCourt(d)||tourBlocksLive(s)||s.trialPartner||isEventSet(d)&&!isWholeCourt(d)||d.primeQuickV1))return null;
      if(hasWholeCourtMark(d)&&(!isWholeCourt(d)||!hasPlaceLawMark(d)))return null;
      if(Object.hasOwn(d,'primeQuickV1')&&(!allowD23Live||!validPrimeQuickForm(d.primeQuickV1)||!postCrownOrdinaryLivePair(s,d.rivalName)||d.champion||d.arenaEvent||d.arenaElite||hasClubRevisitMark(d)||hasHeroMasteryMark(d)||hasOpponentPolicyMark(d)||hasStaminaCareerMark(d)||Object.hasOwn(d,'primeSportV1')||d.courtSideV1!==undefined))return null;
      if(hasPartnerGrowthMark(d)&&(!allowD23Live||!eligiblePartnerGrowthDraft(s)||!validEarnedPartnerGrowth(s,d.partnerGrowthV1,d.partnerId)))return null;
      if(hasRankedCupMark(d)&&(!allowD23Live||!validRankedCupShape(d)||d.arenaEvent||d.arenaElite||d.primeQuickV1))return null;
      if(hasRankedEventMark(d)&&(!allowD23Live||!validRankedMatchShape(d)||d.arenaEvent||d.arenaElite||d.primeQuickV1))return null;
      if(hasCallMark(d)&&(!allowD23Live||!admittedCallPair(d,String(s.athlete.createdAtMs))||!isPostCrownOrdinaryLiveDraft(s)))return null;
      if(hasWorldCourtMark(d)&&(!allowD23Live||!admittedWorldCourtPair(d,String(s.athlete.createdAtMs))||d.primeQuickV1))return null;
      if(Object.hasOwn(d,'primeRecoveryV1'))return null;
      if(Object.hasOwn(d,'primeSportV1')&&((d.primeSportV1!==1&&d.primeSportV1!==2&&d.primeSportV1!==3)||d.premiumJourneyV1!==3||d.a633CareerV1!==2||!onCurrentCourt(d)))return null;
      if(hasPremiumJourneyMark(d)&&(s.archive?.economyPilotV1!==1||(d.premiumJourneyV1===3?Object.hasOwn(s.archive??{},"cashCommissionV1")||Object.hasOwn(s.archive??{},"duplicateFocusV1")||Object.hasOwn(s.archive??{},"equipmentJourneyV1"):s.archive?.cashCommissionV1!==1)||!(d.premiumJourneyV1===1&&hasClubRevisitMark(d)&&!hasA633CareerMark(d)||(d.premiumJourneyV1===2||d.premiumJourneyV1===3)&&d.a633CareerV1===2)))return null;
      if(hasClubRevisitMark(d)&&Boolean(s.archive?.economyPilotV1)!==hasPremiumJourneyMark(d))return null;
      if(hasClubRevisitMark(d)&&(!allowD23Live||!readClubRevisitMark(d.clubRevisitV1)||!canPrepareClubRevisit({...s,draft:null},d.clubRevisitV1!.club,d.rivalName)||!validClubRevisitAxes(d,d.rivalAxes)||d.staminaCareerV1!==1||d.a633CareerV1&&d.premiumJourneyV1!==2&&d.premiumJourneyV1!==3||d.arenaEvent||d.arenaElite||d.heroMasteryV1!==INTEGRATED_RPG_V5))return null;
      if (hasA633CareerMark(d) && ((d.a633CareerV1 !== 1 && d.a633CareerV1 !== 2) || !hasStaminaCareerMark(d) || !onCurrentCourt(d))) return null;
      if (hasStaminaCareerMark(d) && (!allowD23Live || d.staminaCareerV1 !== 1 || d.heroMasteryV1 !== INTEGRATED_RPG_V5 || !onCurrentCourt(d) || !hasOpponentPolicyMark(d))) return null;
      // D23 marks belong only to eligible, singly versioned Live preparations.
      if (hasOpponentPolicyMark(d) && (!allowD23Live || !readOpponentPolicyV1(d.opponentPolicyV1) ||
          (hasHeroMasteryMark(d) && !isIntegratedRpgMark(d.heroMasteryV1)) || !d.selected || !onCurrentCourt(d) || tourBlocksLive(s) ||
          s.trialPartner || d.partnerId !== s.athlete.selectedPartnerId || s.athlete.economy.ledgerVersion !== 2 ||
          !s.development || s.archive?.mode !== 'sport-stable' || !admittedSportingPair(d))) return null;
      if (hasHeroMasteryMark(d) && (!allowD23Live || !isHeroMasteryValue(d.heroMasteryV1) || (isCombinedRpgMark(d.heroMasteryV1) && !readOpponentPolicyV1(d.opponentPolicyV1)) || !d.selected ||
          !onCurrentCourt(d) || tourBlocksLive(s) || s.trialPartner || d.partnerId !== s.athlete.selectedPartnerId ||
          s.athlete.economy.ledgerVersion !== 2 || !s.development || s.archive?.mode !== 'sport-stable' ||
          !admittedSportingPair(d))) return null;
      if (s.cleared >= FRONTIERS.length && (d.courtSideV1 !== undefined || hasHeroMasteryMark(d) || hasOpponentPolicyMark(d)) &&
          !isPostCrownOrdinaryLiveDraft(s) && !(isWholeCourt(d) && isArenaLiveDraft(s))) return null;
      if (d.courtSideV1 !== undefined && ((d.courtSideV1 !== 'left' && d.courtSideV1 !== 'right') ||
          !d.selected || s.athlete.economy.ledgerVersion !== 2 || !s.development || s.archive?.mode !== 'sport-stable' || d.arenaEvent || tourBlocksLive(s))) return null;
      if (d.arenaEvent !== undefined && (s.cleared !== 4 || !d.champion || d.opening !== 'club' ||
        !DELTA_ARENA_EVENTS.includes(d.arenaEvent))) return null;
      if (d.arenaObjectiveVersion !== undefined && (!d.arenaEvent ||
        (d.arenaObjectiveVersion !== 1 && d.arenaObjectiveVersion !== 2 && (d.arenaObjectiveVersion!==3||!s.sportingEngine)))) return null;
      if (d.arenaElite !== undefined && (d.arenaElite !== true || !d.arenaEvent || !s.tour?.active?.elite || !deltaEliteUnlocked(s))) return null;
      if ((hasThirdPairs(s) && !d.champion && s.cleared < FRONTIERS.length && Boolean(threePairCard(d.frontierIndex, d.rivalName))) !== (d.thirdPairV1 === 1) || (Object.hasOwn(d, 'thirdPairV1') && d.thirdPairV1 !== 1)) return null;
      const rival = deltaRival(s, d.champion, d.opening ?? 'w19', d.arenaEvent, d.arenaElite === true, s.world?.functional&&!d.champion?d.rivalName:undefined,d.clubRevisitV1?.club,d.worldCourtV1,d.callV1,d.roadGameV1?.foe);
      if ((d.opening !== undefined && d.opening !== 'club') || d.seq !== s.matchSeq + 1 || d.frontierIndex !== deltaFrontier(s).index ||
          (d.champion && !canPlayChampion(s)) || typeof d.champion !== 'boolean' ||
          !DELTA_PLANS.includes(d.plan) || (d.selected !== undefined && !DELTA_PLANS.includes(d.selected)) || !PARTNERS_CATALOG[d.partnerId] ||
          d.rivalName !== rival.name || DELTA_AXES.some(a => d.rivalAxes[a] !== rival.axes[a]) ||
          !DELTA_AXES.every(a => Number.isFinite(d.athleteAxes[a]) && d.athleteAxes[a] >= 1 && d.athleteAxes[a] <= 40)) return null;
      const baseline = d.choices[d.plan];
      if (!validRecordedMatch(baseline)) return null;
      const openingEnd = baseline.events.findIndex(e => e.scoreAfter.gamesPlayer + e.scoreAfter.gamesOpponent === 2) + 1;
      if (!openingEnd) return null;
      const opening = JSON.stringify(baseline.events.slice(0, openingEnd));
      for (const tactic of DELTA_PLANS) {
        const match = d.choices[tactic];
        if (!validRecordedMatch(match) || match.seed !== s.athlete.createdAtMs + ':delta:' + d.seq ||
            match.plan !== d.plan || match.tacticalShift !== tactic || match.opponentName !== d.rivalName ||
            match.partnerName !== PARTNERS_CATALOG[d.partnerId]?.name ||
            JSON.stringify(match.events.slice(0, openingEnd)) !== opening) return null;
      }
    }
    if (s.equipment !== undefined && !validEquipment(s)) return null;
    if(!validAthleteKit(s))return null;
    if(s.last&&!validKitSnapshot(s,s.last.kitLoadout,s.matchSeq,false))return null;
    if(s.draft&&(!validKitSnapshot(s,s.draft.kitLoadout,s.matchSeq+1,true)||s.athleteKit&&DELTA_AXES.some(a=>s.draft!.athleteAxes[a]!==withPrimeQuick(effectiveAxes(s),s.draft!.primeQuickV1)[a])))return null;
    if (s.eliteCalibration !== undefined && (s.eliteCalibration !== 'sport-first-v1' || !s.world?.functional || s.equipment?.architecture?.kind !== 'fixed')) return null;
    if (s.livingV1 !== undefined && !validLiving(s.livingV1)) return null;
    if (s.livingEnrolledV1 !== undefined && (s.livingEnrolledV1 !== 1 || s.livingV1 === undefined)) return null;
    if (s.rivalIdentityV1 !== undefined && (s.rivalIdentityV1 !== 1 || !s.world?.functional)) return null;
    if (s.rivalIdentityEnrolledV1 !== undefined && (s.rivalIdentityEnrolledV1 !== 1 || s.rivalIdentityV1 !== 1)) return null;
    if (s.sportResearch !== undefined && (s.sportResearch !== 'durable-arena' || !s.world?.functional)) return null;
    if(!validRpg(s))return null;
    if(s.sportingEngine!==undefined&&((s.sportingEngine!=='causal_v1'&&s.sportingEngine!=='causal_v2'&&s.sportingEngine!=='causal_p0'&&s.sportingEngine!=='causal_v3'&&s.sportingEngine!=='causal_v4')||!s.athleteKit))return null;
    if(s.last&&s.last.match.sportingEngine!==s.sportingEngine)return null;
    if(s.rpg&&s.last){const r=s.last.match.rpg;if(!r||r.model!==s.rpg.model||r.allocation!==s.rpg.allocation||(r.signature&&!s.learned.includes(r.signature))||RPG_AXES.some(a=>r.permanent[a]>s.athlete.axes[a]||((r.activeMask&talentBit(a))&&!s.rpg!.learned.includes(a))))return null;}
    if(s.draft&&DELTA_PLANS.some(plan=>s.draft!.choices[plan].sportingEngine!==s.sportingEngine))return null;
    if(Object.hasOwn(s,'worldCourtHistoryV1')&&(!allowD23Live||!validWorldCourtHistory(s.worldCourtHistoryV1,String(s.athlete.createdAtMs))||s.roadV1?.comparableV1!==1&&s.cleared!==FRONTIERS.length))return null;
    const generated=s.worldCourtHistoryV1?Object.values(s.worldCourtHistoryV1).reduce((total,row)=>({played:total.played+row.played,won:total.won+row.won}),{played:0,won:0}):undefined;
    if (!validCareerWorld(s, [...FRONTIERS.flatMap(f => [f.champion.name, ...ordinaryRoster(f.index, hasThirdPairs(s)).map(r => r.name)]), ...DELTA_ARENA_EVENTS.map(e => deltaArenaRival(e).name), ...(s.roadV1 ? worldPairs(String(s.athlete.createdAtMs)).map(p => p.name) : []), ...(allowD23Live && s.cleared === FRONTIERS.length ? worldPairs(String(s.athlete.createdAtMs)).flatMap(p => [p.name, rivalKey(s, p.name, p.id)]) : [])],generated)) return null;
    if (!validDevelopment(s) || (s.development && !s.equipment)) return null;
    if (!validArchive(s)) return null;
    for (const record of [s.last, s.draft]) {
      if (record?.equipmentFrame !== undefined && !s.equipment?.discovered.includes(record.equipmentFrame)) return null;
    }
    if(s.sportingEngine==='causal_v2'||s.sportingEngine==='causal_p0'||s.sportingEngine==='causal_v3'||s.sportingEngine==='causal_v4'){
      const records=[...(s.last?[{axes:s.last.athleteAxes,rivals:s.last.rivalAxes,matches:[s.last.match]}]:[]),...(s.draft?[{axes:s.draft.athleteAxes,rivals:s.draft.rivalAxes,matches:Object.values(s.draft.choices)}]:[])];
      if(records.some(r=>r.matches.some(m=>m.events.some(e=>{const f=e.causalExchange?.calibration?.input;return f&&DELTA_AXES.some(a=>f.hero[a]!==r.axes[a]||f.rival[a]!==r.rivals[a]);}))))return null;
      if(s.draft){const d=s.draft;const regenerated=prepareDeltaMatch({...s,draft:null},d.champion,d.plan,d.arenaEvent,d.arenaElite===true,!d.champion?d.rivalName:undefined,d.clubRevisitV1?.club,d.primeQuickV1,d.worldCourtV1,d.callV1,d.roadGameV1!==undefined).draft;
        if(!regenerated||JSON.stringify(regenerated.choices)!==JSON.stringify(d.choices))return null;}
    }
    return verifyExternalResult && (s.last !== null || !verifyExternalResult(s)) ? null : s;
  } catch { return null; }
}
