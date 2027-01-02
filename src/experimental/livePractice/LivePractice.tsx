import { useRating } from '../careerWorld/ratingView';
import { ALPHA_RATING_PROFILE } from '../liveSettlement/ratingLedger';
import { alphaAcademyEnabled } from './practiceScenarioGate';
import { CourtHighlight } from './CourtHighlight';
import { CourtHighlights, type Highlight } from './highlightFrames';
import { firstPracticeContact, firstPracticePlacement, heldAimLane, manualContactReadout, manualPressureResolutionReadout, observedCourtRival, observedProfileAction, partnerLandingReadout, practiceContactText, practiceTechniqueContact } from './courtContactReadout';
import { aimNameplateClip, courtPairNames, courtRivalHabit, firstCourtName, seenRivalHabit, servingSide, umpireCall, partnerCall, observedPartnerCall, currentPartnerCall, type PartnerCallText, type CourtCall } from './courtLife';
import { thirdPairCast } from '../liveSettlement/threePairRoster';
import { roadFoeCast } from '../longTerm/preCrownRoad';
import { ControlChoice } from '../careerWorld/ControlChoice';
import { firstServer, matchFormat, type MatchFormat } from './courtLaw';
import { outcomeWord } from '../careerWorld/scouting';
import { planWord, STYLE_PLAN } from '../careerWorld/planNames';
import { CourtGrowth, type GrowthTrace } from '../careerWorld/growthShot';
import { GrowthNote } from '../careerWorld/GrowthNote';
import { courtMates, MATE_READ_MS, MateNote, MateWatch, type MateLine } from '../careerWorld/courtMate';
import { courtLesson, LessonNote, LessonWatch, type LessonState } from '../careerWorld/courtLesson';
import { ownedTitles, titleArt, titleAtStake } from '../careerWorld/titleStake';
import { careerReputationFlag } from '../careerReputation/flag';
import { nearPairRoleAtCourt } from './nearPairRole';
import { isMirroredServiceRules } from './serviceSideV3';
import { premiumVisualPilotEnabled } from '../premiumVisualPilot/flag';
import { courtStaminaValues, STAMINA_ACTORS, syncCourtStaminaReadout } from './courtStaminaReadout';
import { techniqueCourtCueMeta, techniqueCourtFeedbackForEvent } from '../athleteMastery9/techniqueCourtFeedback';
import '../artDirection/clubhouseArtDirection.css';
import { manualTechniqueLegend, ordinaryTechniqueName } from '../talentV03/ordinaryTechniqueCopy';
import type { TechniqueIdV1 } from '../athleteMastery9/techniqueRegistryV1';
import { careerLifeEnabled } from '../livingCareer8/lifeModel';
import { a633CancelCue, a633ContactRiskVisual, blocksA633SpatialRisk, buildA633ReachVisual } from './a633Presentation';
import { wornRacketContact, type WornRacketContact } from './wornRacketContact';
import { isNetRushWarmup } from './netRushWarmup';
import type { LiveAthleteIdentity } from './liveAthleteIdentity';
export type { LiveAthleteIdentity } from './liveAthleteIdentity';
import { isRacketModelV2 } from '../bplus/racketChoiceV1';
import { manualServicePracticeVersion } from './manualServicePractice';
import { fullStamina, recoverStamina, unifiedStaminaQuery, type StaminaV1 } from './unifiedStamina';
import { ordinaryCourtVenue } from './ordinaryCourtVenue';
import { titleFinalCourtVenue } from './titleFinalCourt';
import { isCombinedRpgMark } from './heroMasteryV1';
import { d23RivalProfileBrief } from './d23RivalAdapter';
import { gameOneChangeoverSummary, summarizeLivePoints, type LiveSetReadout } from './liveMatchReadout';
import { readHighContrastCourt, writeHighContrastCourt } from './courtContrastPref';
import { MOVE_FRACTION, movementZone, practiceUsesAimPreference, readAimOnLeft, writeAimOnLeft } from './touchLayout';
import { courtPreferenceNotice } from './courtPreferenceContinuity';
import { sportingWarmupPoint, sportingWarmupRally, sportingWarmupSummary, servedSportingWarmup, MAX_PRACTICE_RALLY_ORDINAL, type SportingWarmupFeed } from './sportingWarmup';
import { a633CareerRiskVisible, a633HoldingSlowsMovement, heldPreparationAim, isA633CareerFeedback, heldPreparationVisible, preparationTenth, preparedOverheadContact, reachPrepCue, reachPrepFeedbackEnabled, visibleReachPrepCue, type ReachPrepCue } from './reachPrepFeedback';
import { glassReturnActor, glassReturnName, mergeGlassReturnActor } from './glassReturnReadout';
import { canRequestTacticsAtBreak } from './optionalBreakOffer';
import { atOptionalBreak, breakTacticalAdvice, breakTacticalAdviceCopy, opponentResponseCopy, observedTacticalOption, deepPressureResponseCopy, phaseContactEvidence, firstPlayedPairReply, pairReplyCopy, tacticalTradeoff, scoutPressure, scoutPressureCopy, pairContribution, pairContributionCopy, precedingContactRally } from './sportingAgency';
import { changeoverSetupAllowed, changeoverResumeDisposition, CHANGEOVER_PLANS } from '../liveSettlement/liveChangeover';
import { styleForPlan } from './sportingSetup';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { partnerWarmupName, partnerWarmupReturn, partnerWarmupServe, type PartnerWarmupRole } from './partnerWarmup';
import { advanceGlassMastery } from './academyGlassMastery';
import { advanceVolleyMastery } from './academyVolleyMastery';
import { SHOT_HOW, SHOT_NAME, ShotDrillResult } from './ShotDrillResult';
import { CourtPlan } from './AcademyArt';
import { AcademyResult } from './AcademyResult';
import { lessonLine } from './academyLessons';
import { advanceAcademyShot, academyShotContact, academyShotFeed } from './academyShotMastery';
import { nextScenarioLevel, readAutoGlassDemo, readScenarioAttempt, scenarioTestEnabled, type ScenarioLevel, type ScenarioResult } from './practiceScenarioTest';
import { SCENARIO_STAGE_NAME, type ScenarioLearning } from './practiceScenarioGate';
import { academyHref, academyRoute, assessBackGlass, clearAcademy, isAcademyStorageKey, readAcademy, recordAcademy, type AcademyMode } from './glassAcademy';
import { sameVisibleCourtFrame, type VisibleCourtFrame } from './visibleCourtFrame';
import { pointOutcomeSurface } from './pointOutcomeSurface';
import { OrdinaryLiveAnnouncement, ordinaryLiveOutcome } from './OrdinaryLiveAnnouncement';
import { courtResultStage, frozenScoreSides, SetResultAction } from './courtResultContinuity';
import { earnedGameBeat, settledCourtScoreCues, type CourtPointTone } from './gameBeat';
import { bindCourtOrientationPause } from './courtOrientation';
import { CourtReadiness } from './courtReadiness';
import { settledGameForCourt } from '../integratedMatch/winningPairGesture';
import { closureFrame, pauseForCourtSettings, resumeClosureDoneAt, settledPointHoldMs, closurePresentationComplete } from './pausedPointClosure';
import { liveSetStatus } from './goldenPoint';
import {competitionBeat,localCupLegNumber} from './competitionPointFeedback';
import { criticalPointStake, criticalPointBeat, criticalPointLabel, criticalBeatLabel, type CriticalBeat } from './criticalPointStakes';
import { liveServeHandoff } from './liveServeHandoff';
import { partnerReturnedAfterMiss } from './manualPartnerReturn';
import { courtBackAction } from './courtLeave';
import { ClubhouseSoundSwitch } from './ClubhouseSoundSwitch';
import { NetBars, netShift } from '../careerWorld/NetBars';
import { NetTimer, type NetTime } from '../careerWorld/netTime';
import { frozenCourtBrief, frozenCourtPartner } from './frozenCourtBrief';
import { FrozenCourtPausePortrait } from './FrozenCourtPausePortrait';
import { HeroFace } from '../heroLook/HeroFace';
import { premiumSport4Enabled } from '../longTerm/flag';
import { rankedCourtPresentation, rankedCourtLabel, rankedChampionshipPoint } from './rankedCourtPresentation';
import { frozenCourtCast, frozenRankedCourtCast, FrozenCourtCast } from './FrozenCourtCast';
import { X3PairArt } from '../waveX3/X3PairArt';
import { readyServiceMarker } from '../integratedMatch/readyServiceMarker';
import { shouldClearPriorShotCue, suppressRedundantFloorAudio, terminalPointCue } from './liveSignalClarity';
import { appliedNetRush, appliedSoftAngle, clearPriorFlightCueAtContact, clubhouseGlassCue, fastAutoTouchHint, heldAimHoldCue, isManualReturnCue, isResolvedSwingCue, liveRallyCounterVisible, liveReadoutPriority, manualHandoffReadout, manualReturnCue, manualServeContactCue, mergeShotCueActor, missedSwingCue, ordinaryNetTouchCue, rallyShotCue, retainOrdinaryManualOutcome, surfaceCueSubordinatedToManual } from './clubhouseLiveCue';
import { wrapCourtSettingsFocus } from './courtSettingsFocus';
import { courtPauseFocusTarget, type CourtPauseFocusIntent } from './courtPauseFocus';
import { PremiumScore, scoreBeat } from './PremiumScore';
import { choiceCopy } from '../incrementalV02/choiceCopy';
import { inc2Enabled } from '../incrementalV02/flag';
import { softAngleA1Mode } from './softAngleA1';
import { buildRehearsalSetup, canOfferPracticeRehearsal, firstPairReply, pairRehearsalHref, pairRehearsalSetup, practiceBuildChoice, practicePairPlan, PRACTICE_BUDGET, PRACTICE_FEEDS, practiceRehearsal, practiceRehearsalHref, rehearsalContact, type ShotRehearsal, type RehearsalContact } from './practiceRehearsal';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, FastForward, Move, Pause, Play, RotateCcw, Settings, Volume2, VolumeX, X } from 'lucide-react';
import { PadelMatchRenderer, visibleNameplateStage } from '../integratedMatch/PadelMatchRenderer';
import { venueCourtLabel, venueIsIndoor } from '../integratedMatch/venueAtmosphere';
import type { StageRect } from '../integratedMatch/courtProjection';
import { computeCourtStageRect } from '../integratedMatch/courtProjection';
import { hallArtMayAppear, hallClub, loadHallArt } from './hallArt';
import { loadPadelSpritePack, type PadelSpritePack } from '../integratedMatch/spriteAtlas';
import { attachRegionalCourtBanks, regionalCourtPair, rankedRegionalCourtPair } from './regionalCourtPilot';
import { soundFx } from '../../adapters/audio/soundFx';
import type { CourtImpact } from '../../adapters/audio/courtImpacts';
import { CourtSound, type CourtAudioMode } from '../../adapters/audio/courtSound';
import { literalRacketAudioForSetup, isLiteralHeroRacketContact } from './literalRacketAudio';
import { ART_TEST_BUILD } from '../waveX2/alphaArtBuild';
import { CourtJoystick, HELD_FAMILY_V2 } from './joystick';
import { LiveMatchRecorder, type RecorderCheckpoint, type LiveMatchRecord } from '../liveSettlement/record';
import type { FinishResult } from '../liveSettlement/finishCareer';
import { restoreCheckpoint } from '../liveSettlement/isolation';
import { loadSetup, unifiedCareerSetup, type LoadedSetup } from './careerSetup';
import { clubExhibitionRally } from './clubExhibitionRally';
import { PHYSICAL_V1, physicalBuildsV1, upgradePhysicalFixture } from './physicalV1';
import { canDiscoverLob, discoverLob, readLobLearning, learnedAim, learnedRacket, type LobLearningMode } from './lobLearningV1';
import { LiveSet } from './liveSet';
import { activeServeHint, canTeachCourtGesture, englishSetGuide, idleCourtControlLabel } from './courtGuideCopy';
import { PHYSICAL_COORDINATION_SCALE, executionForSetup, type ScaleId } from './sportingSetup';
import { LocomotionTracker, resolveAll } from './locomotion';
import { automaticServeOpening, careerManualServiceWindow, practiceFrame, type BallGuide, type ContactEvent } from './practiceFrame';
import { reachOf, HOLDOUT_SCENARIOS, type ActorId, type Direction, type PracticeEvent, type RehearsalAimRisk, type Terminal, PointClosure, PracticePoint, replayPoint, RACKET_D23_RPG_V5, isTechniqueCareer, RACKET_POWER_V1, RACKET_UNIFIED_STAMINA_V1, RACKET_UNIFIED_STAMINA_V2, RACKET_MANUAL_SERVICE_LAB_V1, RACKET_SERVICE_FENCE_LAB_V2, RACKET_SERVICE_RULES_LAB_V3, isManualService, RACKET_V1, RACKET_HELD_V1, RACKET_PREP_B, RACKET_PREP_C, RACKET_CAPABILITY_V1, RACKET_COORDINATION_V1, RACKET_A633_LAB_V2, RACKET_SOFT_ANGLE_A1, isPreparation, SCENARIOS, STEP, STYLES, BUILD_PRESETS, type Authority, type ScenarioId, type Style, type Styles } from './simulation';
import { decisiveRallyContact, terminalErrorContact, isDecisiveGlassReturn, pointFeedback, type DecisiveRallyContact } from '../waveX3/playtestFeedback';
import type { Finish, PointResult } from './ball';
import { ballOnsetContrastEnabled, continuousCourtPresentationEnabled, courtFeel, courtFeelEnabled, courtTone, wave1CourtReadabilityEnabled } from './courtFeel';
import { alphaRacketHaptic, baselineTone, courtImpact, FootstepTracker, placeCourtSound, racketHaptic, spatialCourtImpact } from './sportingFeedback';
import { rallyRise, weighImpact } from '../careerWorld/hitWeight';
import { MatchPlayback, slowAutoBetweenPoints, type PlaybackSpeed } from './playbackSpeed';
import { readOrdinarySpeed, writeOrdinarySpeed } from './ordinarySpeedPref';
import { AssistedManualTransition } from './assistedManualTransition';
import { generatedPremium4ControlCourt, premium4ControlEnabled } from './premium4Control';
import './livePractice.css';
import { FlightReading, RangeHandoff, flightReadOptions } from './flightReading';
import { AimDial, cornerLegend, towardCorner, forgivingAim } from '../careerWorld/aimGuide';
import { careerWorldPage } from '../careerWorld/flag';
import { PracticeEnd, PracticeHint } from '../careerWorld/PracticeCourt';
import { PracticeClock, type PracticeStep } from '../careerWorld/practiceRally';
import { ComfortCourt } from '../careerWorld/ComfortCourt';
import { HandBack, readControl, useControl } from '../careerWorld/controlMode';
import { calmMotion, canBuzz, readComfort, writeComfort } from '../careerWorld/comfort';
import { CourtSpectacle, crowdReaction, type PointEnd } from '../careerWorld/courtSpectacle';
import { FirstTouch, useFirstTouch, touchLessonVisible, firstSetAimCue } from '../careerWorld/firstTouch';
import { pointWords } from '../careerWorld/pointWords';
import { aimSpread } from '../careerWorld/aimForecast';
import { leadingElement } from '../careerWorld/courtElements';
import { isWholeCourt, onCurrentCourt } from './wholeCourt';
import { aimAgain, aimAdvice, COURT_CUES, DECIDING, DECIDING_SHORT, gameCount } from '../careerWorld/courtWords';
import { courtSharpness, KEY_RUSH, keyPoint, readKeyPoints, screenKeeper, writeKeyPoints } from '../careerWorld/phoneCourt';
import '../careerWorld/liveCourt.css';
import { contactQuality, introKey, matchFeelTest, ordinaryMatchFeelCourt, pointReasonWord, setIntro } from '../careerWorld/matchFeel';
import { LingeringReason, PointReason, SetIntroCard, useReasonLinger, useSetIntro, type Reason } from '../careerWorld/matchFeelView';
import type { RoadMark } from '../longTerm/preCrownRoad';

type Locale = 'en' | 'ru';
type Phase = 'loading' | 'ready' | 'live' | 'paused' | 'ended' | 'error';
type Cue = 'lob' | 'bandeja' | 'whiff' | 'swingOutOfReach' | 'swingNotPlayable' | 'partnerReturn' | 'fault' | 'floor' | 'netTouch' | 'rearGlass' | 'sideGlass' | 'recovery' | 'downgrade' | 'smash' | 'recoveryWin' | 'winner' | 'takeover' | 'softAngle' | 'netRush' | 'appliedTechnique' | 'manualReturn' | 'manualLob' | 'manualPressure' | 'servedFast' | 'servedSafe' | 'servedPlaced';
type Tier = 'normal' | 'strong' | 'exceptional';
const copy = {
  en: {
    title: 'Live padel practice', back: 'Back to club', choose: 'Practice scenario',
    near: 'Alex / Mateo', far: 'Mia / Leo', auto: 'Auto', manual: 'You move Alex',
    ready: 'Get ready', loading: 'Loading court…', paused: 'Paused',
    controls: 'Drag on the court to move Alex. Release to hand movement back to AI. Strokes are automatic.',
    menu: 'Menu', close: 'Close', pace: 'Pace', paceNames: { '1': 'Fast 1.0×', '0.85': 'Steady 0.85×', '0.75': 'Calm 0.75×' },
    buildTitle: 'Alex build', builds: { balanced: 'Balanced', power: 'Power', agility: 'Agility', control: 'Control' },
    styleTitle: 'Tactics', styleNear: 'Alex & Mateo', styleFar: 'Mia & Leo',
    styleNames: { balanced: 'Balanced', attacking: 'Net Pressure', defensive: 'Patient Defense' },
    modeTitle: 'Mode', modeNames: { scenario: 'Scenario', match: 'Match to 7', set: 'Live set' }, newMatch: 'New match',
    matchWon: (a: number, b: number) => `Alex & Mateo win the match ${a}–${b}`, matchLost: (a: number, b: number) => `Mia & Leo win the match ${b}–${a}`,
    feedNote: 'Feeds alternate; this is not a legal serve.',
    fault: 'Fault',
    setNote: 'Underhand serve into the diagonal box, two serves, short set to four games with a tie-break.',
    serves: (name: string, attempt: number) => `${name} serves · ${attempt === 1 ? '1st' : '2nd'} serve`, faultNote: 'Fault', doubleFault: 'Double fault',
    gamesWord: 'Games', tieBreakWord: 'Tie-break', setWon: (a: number, b: number) => `Alex & Mateo win the set ${a}–${b}`, setLost: (a: number, b: number) => `Mia & Leo win the set ${b}–${a}`, newSet: 'New set',
    names: { alex: 'Alex', mateo: 'Mateo', mia: 'Mia', leo: 'Leo' },
    youMove: 'Left: move', aimHint: 'Right: aim · up pressure · down soft', feedback: 'Sound and haptics', playAgain: 'Play again', pause: 'Pause', resume: 'Resume', restart: 'Restart',
    error: 'The court couldn’t load.', reload: 'Reload',
    arena: 'Live practice court', nearWin: 'Alex & Mateo win the point', farWin: 'Mia & Leo win the point',
    lob: 'Lob', bandeja: 'Bandeja', whiff: 'Missed swing', swingOutOfReach: 'Ball out of reach', swingNotPlayable: 'Ball not playable', partnerReturn: 'Partner kept it in play', floor: 'First bounce', netTouch: 'Net touch · live', rearGlass: 'Rear glass', sideGlass: 'Side glass', recovery: 'Returned off glass',
    downgrade: 'Pressure not possible here: placed shot', smash: 'Smash', recoveryWin: 'Great recovery', winner: 'Winner', moments: 'Moments', momentNames: { restrained: 'Restrained', enhanced: 'Enhanced' },
    guide: 'Ball guide', guideNames: { off: 'Off', landing: 'Landing', path: 'Path' }, longRally: 'shots in the rally',
    softAngle: 'Soft Angle used', netRush: 'Net Rush', appliedTechnique: 'Technique used', manualReturn: 'Your return', manualLob: 'Your lob', manualPressure: 'Your pressure shot', servedFast: 'Your fast serve', servedSafe: 'Your controlled serve', servedPlaced: 'Your placed serve',
    takeover: 'You have control · 1×', speed: (s: number) => `Auto speed ${s}×`, speedNext: (s: number) => `Auto speed ${s}×. Switch to ${s === 3 ? 1 : s + 1}×`,
    speedLocked: 'Auto speed 1×. Release the controls to speed up', speedHelp: 'Speed 2× and 3× fast-forward Auto play. Touching the court returns to 1× at once.',
    scenarios: {
      reach: ['Reach vs Miss', 'Get to the wide ball before its second bounce.'],
      glass: ['Glass Recovery', 'Read the floor bounce, then meet the ball off the rear glass.'],
      coverage: ['Partner Coverage', 'Move Alex left, then release and watch Mateo cover the opening.'],
    },
    finish: {
      service_fault: 'Service fault: the serve did not land in the diagonal service box.',
      second_bounce: 'The receiving pair did not return the ball before its second bounce.',
      own_floor: 'The shot landed on the hitter’s side.',
      direct_wall: 'The ball hit the wall before bouncing on the receiving side.',
      own_mesh: 'The shot hit the mesh on the hitter’s side.',
      net: 'The ball stayed in the net.',
      out: 'The ball left the court.',
    },
  },
  ru: {
    title: 'Живая тренировка', back: 'В клуб', choose: 'Упражнение',
    near: 'Алекс / Матео', far: 'Мия / Лео', auto: 'Авто', manual: 'Вы управляете Алексом',
    ready: 'Приготовьтесь', loading: 'Загрузка корта…', paused: 'Пауза',
    controls: 'Ведите пальцем по корту, чтобы двигать Алекса. Отпустите, и управление вернётся ИИ. Удары автоматические.',
    menu: 'Меню', close: 'Закрыть', pace: 'Темп', paceNames: { '1': 'Быстрый 1.0×', '0.85': 'Ровный 0.85×', '0.75': 'Спокойный 0.75×' },
    buildTitle: 'Сборка Алекса', builds: { balanced: 'Ровная', power: 'Сила', agility: 'Ловкость', control: 'Контроль' },
    styleTitle: 'Тактика', styleNear: 'Алекс и Матео', styleFar: 'Мия и Лео',
    styleNames: { balanced: 'Сбалансированная', attacking: 'Давление у сетки', defensive: 'Терпеливая защита' },
    modeTitle: 'Режим', modeNames: { scenario: 'Упражнение', match: 'Матч до 7', set: 'Живой сет' }, newMatch: 'Новый матч',
    matchWon: (a: number, b: number) => `Алекс и Матео выиграли матч ${a}–${b}`, matchLost: (a: number, b: number) => `Мия и Лео выиграли матч ${b}–${a}`,
    feedNote: 'Подачи чередуются; это не настоящая подача.',
    fault: 'Ошибка подачи',
    setNote: 'Подача снизу по диагонали, две попытки, короткий сет до четырёх геймов с тай-брейком.',
    serves: (name: string, attempt: number) => `Подаёт ${name} · ${attempt}-я подача`, faultNote: 'Ошибка', doubleFault: 'Двойная ошибка',
    gamesWord: 'Геймы', tieBreakWord: 'Тай-брейк', setWon: (a: number, b: number) => `Алекс и Матео выиграли сет ${a}–${b}`, setLost: (a: number, b: number) => `Мия и Лео выиграли сет ${b}–${a}`, newSet: 'Новый сет',
    names: { alex: 'Алекс', mateo: 'Матео', mia: 'Мия', leo: 'Лео' },
    youMove: 'Слева: движение', aimHint: 'Справа: прицел · вверх сильно · вниз мягко', feedback: 'Звук и вибрация', playAgain: 'Сыграть снова', pause: 'Пауза', resume: 'Продолжить', restart: 'Начать заново',
    error: 'Не удалось загрузить корт.', reload: 'Перезагрузить',
    arena: 'Корт для тренировки', nearWin: 'Алекс и Матео выиграли очко', farWin: 'Мия и Лео выиграли очко',
    lob: 'Свеча', bandeja: 'Бандеха', whiff: 'Промах', swingOutOfReach: 'Не дотянулись до мяча', swingNotPlayable: 'Нельзя сыграть этот мяч', partnerReturn: 'Пара продолжает розыгрыш', floor: 'Первый отскок', netTouch: 'Сетка · мяч в игре', rearGlass: 'Заднее стекло', sideGlass: 'Боковое стекло', recovery: 'Возврат от стекла',
    downgrade: 'Сильный удар здесь невозможен: обычный удар', smash: 'Смэш', recoveryWin: 'Отличный возврат', winner: 'Победный удар', moments: 'Эффекты', momentNames: { restrained: 'Сдержанно', enhanced: 'Ярче' },
    guide: 'Подсказка мяча', guideNames: { off: 'Выкл', landing: 'Приземление', path: 'Траектория' }, longRally: 'ударов в розыгрыше',
    softAngle: 'Сыгран «Мягкий угол»', netRush: 'Атака у сетки', appliedTechnique: 'Приём сыгран', manualReturn: 'Ваш удар', manualLob: 'Ваша свеча', manualPressure: 'Ваш атакующий удар', servedFast: 'Ваша быстрая подача', servedSafe: 'Ваша мягкая подача', servedPlaced: 'Ваша подача по месту',
    takeover: 'Управление у вас · 1×', speed: (s: number) => `Скорость авто ${s}×`, speedNext: (s: number) => `Скорость авто ${s}×. Переключить на ${s === 3 ? 1 : s + 1}×`,
    speedLocked: 'Скорость авто 1×. Отпустите управление, чтобы ускорить', speedHelp: 'Скорость 2× и 3× ускоряет автоигру. Касание корта сразу возвращает 1×.',
    scenarios: {
      reach: ['Успеть к мячу', 'Успейте к мячу до второго отскока.'],
      glass: ['Игра от стекла', 'Дождитесь отскока от пола и примите мяч после заднего стекла.'],
      coverage: ['Подстраховка', 'Уведите Алекса влево, отпустите и посмотрите, как Матео закрывает свободную зону.'],
    },
    finish: {
      service_fault: 'Ошибка подачи: мяч не попал в диагональный квадрат подачи.',
      second_bounce: 'Принимающая пара не успела к мячу до второго отскока.',
      own_floor: 'Мяч приземлился на стороне бьющей пары.',
      direct_wall: 'Мяч попал в стену на стороне соперников до отскока от пола.',
      own_mesh: 'Мяч попал в сетку ограждения на стороне бьющей пары.',
      net: 'Мяч не перелетел через сетку.',
      out: 'Мяч вылетел за пределы корта.',
    },
  },
} satisfies Record<Locale, { finish: Record<Finish, string> } & Record<string, unknown>>;

interface PracticeHud {
  scenario: SportingWarmupFeed;
  phase: Phase;
  near: number;
  far: number;
  authority: Authority;
  cue?: Cue;
  cueTier?: Tier;
  appliedTechnique?: TechniqueIdV1;
  contactCue?: string;
  firstPracticeContact?: ReturnType<typeof firstPracticeContact>;
  firstPracticePlacement?: ReturnType<typeof firstPracticePlacement>;
  practiceTechniqueKph?: number;
  glassActor?: ActorId;
  shotActor?: ActorId;
  shots: number;
  matchWinner?: 'near' | 'far';
  result?: PointResult;
  terminal?: Terminal;
  decisiveContact?: DecisiveRallyContact;
  errorContact?:DecisiveRallyContact;
  rehearsalContact?: RehearsalContact;
  rushPracticeApplied?: boolean;
  sportingPracticeSummary?: ReturnType<typeof sportingWarmupSummary>;
  sportingPracticeRally?: ReturnType<typeof sportingWarmupRally>;
  academyRun?: AcademyMode;
  changeover?: { activeStyle: Style; pending?: boolean; readout?: LiveSetReadout; advice?: ReturnType<typeof breakTacticalAdvice> };
  changeoverPlan?: MatchPlan;
  changeoverOffer?: boolean;
  agencyAfter?: ReturnType<typeof phaseContactEvidence>;
  agencyAfterReply?: ReturnType<typeof firstPlayedPairReply>;
  agencyBefore?: ReturnType<typeof phaseContactEvidence>;
  /** Time at the net in game 1 and since the plan was changed. */
  netFirst?: NetTime;
  netSince?: NetTime;
  agencyScout?: ReturnType<typeof scoutPressure>;
  agencyPartner?: ReturnType<typeof pairContribution>;
  academyResult?: 'demo' | 'manual' | 'no-command' | 'missed' | 'not-saved';
  pairReply?: { partnerDepth: number };
  partnerReturner?: 'alex' | 'mateo';
  practiceBuildResult?: { shotSpeed: number; approachSpeed: number };
  manualShot?: boolean;
  aimLabel?: string;
  /** The half minute of a free rally is over and its last ball has settled. */
  practiceOver?: boolean;
  /** The gesture a thumb is making right now in a free rally. */
  practiceMade?: PracticeStep;
  aimHolding?: boolean;
  reachPrep?: ReachPrepCue;
  reachHeld?: boolean;
  reachAim?: 'lob' | 'pressure';
  reachLevel?: number;
  a633MoveSlowed?: boolean;
  a633Cancelled?: boolean;
  preparedOverhead?: ReturnType<typeof preparedOverheadContact>;
  wornRacketResult?: WornRacketContact;
  rehearsalAimRisk?: ReturnType<PracticePoint['lastRehearsalAimRisk']>;
  firstPoint?: boolean;
  manualServeWindow?: boolean;
  serveHandoff?: ActorId;
  gameBeat?: 'near' | 'far';
  /** Career World: how the running mentor lesson stands after this point. */ lesson?: LessonState;
  /** Career World: what the partner says after this point. */ mate?: MateLine;
  /** Career World: a stroke of this point that an earlier athlete would have missed. */ growth?: GrowthTrace;
  criticalBeat?: CriticalBeat;
  /** Live-set state shown on the court: games, current point labels, who serves and which serve. */
  set?: { games: [number, number]; points: [string, string]; tieBreak: boolean; format?: MatchFormat; golden?: boolean; setPoint?: 'near' | 'far'; server: ActorId; attempt: 1 | 2; winner?: 'near' | 'far'; fault?: 'fault' | 'double' };
}

interface Controls {
  openChangeover: () => void;
  chooseChangeover: (plan?: MatchPlan) => void;
  startAcademy: (mode: AcademyMode) => void;
  stopAcademy: () => void;
  start: (scenario: SportingWarmupFeed) => void;
  nextPractice: () => void;
  startMatch: () => void;
  startSet: () => void;
  togglePause: (focus?: boolean) => void;
  pauseForSettings: () => void;
  resume: () => void;
  back: () => void;
  leavePaused: () => void;
  finish: () => void;
  cycleSpeed: () => void;
  takeControl: () => void;
  takeManual: () => void;
  takeAuto: () => void;
  practiceAgain: () => void;
}

type HeldAimView = {
  tick: number;
  aimCommand: PracticePoint['aimCommand'];
  athletes: readonly { id: string; stroke: Pick<NonNullable<PracticePoint['athletes'][number]['stroke']>, 'impact' | 'end' | 'madeContact' | 'explicit'> | null }[];
  events: readonly PracticeEvent[];
};

/** Accept only the current aimed contact while the same input family is still held.
 * The existing release phase and stroke bound the feedback; no UI clock or outcome inference. */
function aimWasApplied(point: HeldAimView, sample: Direction | null): boolean {
  const hero = point.athletes[0];
  const stroke = hero?.stroke;
  if (!sample || !Number.isFinite(sample.z) || sample.z === 0 || !Number.isFinite(sample.x) ||
      hero?.id !== 'alex' || !stroke?.explicit || !stroke.madeContact ||
      point.tick < stroke.impact || point.tick >= stroke.end) return false;
  const family = sample.z > 0 ? 'finesse' : 'pressure';
  for (let i = point.events.length - 1; i >= 0; i--) {
    const event = point.events[i]!;
    if (event.tick < stroke.impact || event.kind === 'whiff' || event.kind === 'point' || event.kind === 'serve') return false;
    if (event.kind === 'stroke') return event.actor === 'alex' && event.tick === stroke.impact &&
      event.requested === family && event.resolved === family && Number.isFinite(event.incoming) && event.incoming > 0 &&
      Boolean(event.target && Number.isFinite(event.target.x) && Number.isFinite(event.target.z));
  }
  return false;
}

// A holding label is a request, not a promised shot or landing.
// The release text acknowledges only observed execution in the opt-in route.
export function heldAimFeedback(point: HeldAimView, locale: Locale, confirmation?: { activeSample: Direction | null }, pressureCopy = false, showLane = false): string | undefined {
  const command = point.aimCommand;
  if (!command) return;
  const ru = locale === 'ru';
  if (command.phase === 'release') {
    if (confirmation && aimWasApplied(point, confirmation.activeSample)) return ru ? 'Учтено. Отпустите' : 'Aim applied · Release';
    return ru ? 'Отпустите' : 'Release';
  }
  if (command.phase === 'committed') return ru ? 'Замах' : 'Swing';
  if (!command.aim) return ru ? 'Подготовка' : 'Ready';
  const { y } = command.aim;
  const family = y > 0 ? (ru ? 'свеча' : 'lob') : (confirmation || pressureCopy) ? (ru ? 'давление' : 'pressure') : (ru ? 'драйв' : 'drive');
  const depth = Math.abs(y) < .4 ? (ru ? 'коротко' : 'short') : Math.abs(y) > .75 ? (ru ? 'глубоко' : 'deep') : '';
  const placement = [depth, showLane && !ru ? heldAimLane(command.aim.x) : ''].filter(Boolean).join(' ');
  return (ru ? 'Цель: ' : 'Aim: ') + family + (placement ? ' · ' + placement : '');
}

export function readyHudScore(display: Pick<PracticeHud, 'near' | 'far'>, keepScore: boolean, games?: readonly [number, number]): Pick<PracticeHud, 'near' | 'far'> {
  return { near: keepScore ? display.near : (games?.[0] ?? 0), far: keepScore ? display.far : (games?.[1] ?? 0) };
}

const INITIAL_HUD: PracticeHud = { scenario: 'reach', phase: 'loading', authority: 'auto', near: 0, far: 0, shots: 0 };
const PACES = ['1', '0.85', '0.75'] as const;
const DEFAULT_PACE = 0.85;
/** How long an aim waits for a ball after the thumb is lifted: 4 s of play. */
const KEEP_AIM_TICKS = 240;
const params = () => new URLSearchParams(location.search);
export const ballNameplateGapEnabled = (query: URLSearchParams, pathname: string, eligible: boolean) =>
  eligible && /^\/playtest\/?$/.test(pathname) && query.get('courtBallGap3') === '1';
export const heldAimFeedbackEnabled = (query: URLSearchParams, pathname: string, eligible: boolean) =>
  eligible && query.get('courtAimAck6') === '1' && inc2Enabled(query.toString(), pathname);
export const clubhouseCourtEnabled = (query: URLSearchParams, pathname: string, premiumCareer: boolean) =>
  premiumCareer && /^\/playtest\/?$/.test(pathname) && query.getAll('ux6').length === 1 && query.get('ux6') === '1';
/** Legacy settings preserve their original DOM. In Clubhouse only the settings
 * options scroll; Close and Continue remain part of the panel, not overlays. */
export function ClubhouseSettingsOptions({ active, label, children }: {
  active: boolean; label: string; children: ReactNode;
}) {
  return active
    ? <div className="clubhouse-settings-options" role="region" aria-label={label} tabIndex={0}>{children}</div>
    : <>{children}</>;
}

function revealOpenedDetails(el: HTMLDetailsElement) {
  if (!el.open || typeof el.scrollIntoView !== 'function') return;
  const reduced = typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  requestAnimationFrame(() => el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'end' }));
}

/** Keep thumb layout beside Control; less frequent options keep their original switches. */
function CourtPreferences({ compact, children }: { compact: boolean; children: ReactNode }) {
  return compact ? <details className="road9-court-options" data-testid="road9-court-options"
    onToggle={event => revealOpenedDetails(event.currentTarget)}>
    <summary>Sound, tips &amp; display</summary>{children}
  </details> : <>{children}</>;
}

const getPace = () => {
  const raw = Number(params().get('pace'));
  return raw >= 0.5 && raw <= 1.25 ? raw : DEFAULT_PACE;
};
const getStyle = (key: string): Style => {
  const raw = params().get(key);
  return (STYLES as readonly string[]).includes(raw ?? '') ? raw as Style : 'balanced';
};
/** Court-first fixed framing: the accepted C+ stage, scaled just enough to reclaim empty margins without cropping any court line. */
export const COURT_FIRST_SCALE = 1.07;
export function courtFirstStage(width: number, height: number, base: StageRect): StageRect {
  if (base.x > 0.5) return base; // height-limited (wide) viewports keep the unscaled stage
  const w = base.width * COURT_FIRST_SCALE;
  const h = base.height * COURT_FIRST_SCALE;
  return { x: (width - w) / 2, y: (height - h) / 2, width: w, height: h };
}
/** Court Hall TEST (`courtHall1=1`): a portrait screen has spare height, so the camera looks slightly steeper and the court grows into it. */
export const COURT_HALL_STRETCH = 1.2;
export function courtHallStage(height: number, stage: StageRect): StageRect {
  if (stage.x > 0) return stage;
  const top = 78, bottom = 74, h = Math.max(stage.height, Math.min(stage.height * COURT_HALL_STRETCH, height - top - bottom));
  return { ...stage, y: Math.max(Math.min(stage.y, top), (top + height - bottom - h) / 2), height: h };
}
/** Career Reputation TEST only. A local opt-out restores the original view; no other profile adopts the hall. */
export function courtHallEnabled(search: string): boolean {
  const q = new URLSearchParams(search), choice = q.getAll('courtHall1');
  return careerReputationFlag(q) === 'on' && (choice.length === 0 || (choice.length === 1 && choice[0] === '1'));
}
function vibrate(pattern: number | number[]): void {
  if (typeof navigator.vibrate !== 'function' || (pattern !== 0 && document.hidden)) return;
  try { navigator.vibrate(pattern); } catch { /* Optional platform feedback. */ }
}
/** Match-like slice: alternating feeds (not a legal serve) over six start states, first to MATCH_TARGET points. */
const MATCH_TARGET = 7;
const MATCH_ORDER: readonly ScenarioId[] = [...SCENARIOS, ...HOLDOUT_SCENARIOS];
const getLocale = (): Locale => new URLSearchParams(location.search).get('lang') === 'ru' ? 'ru' : 'en';

export interface DisposableLiveSet {
  kind?: never;
  loaded: LoadedSetup;
  athleteIdentity?: LiveAthleteIdentity;
  checkpoint?: RecorderCheckpoint;
  openingPace?: 3;
  /** The platform interrupted this ordinary entry while the court module was downloading. */
  pauseOnMount?: boolean;
  /** Wave IV.B: play under the physical racket-coordination-v1 execution and record it (default off). */
  physical?: boolean;
  /** Wave V.A: which physical scale the disposable career records under (default physical-coordination-v1). */
  physicalScale?: ScaleId;
  aimVersion?: typeof HELD_FAMILY_V2;
  /** Wave VI.A: experimental 1x/2x/3x Auto fast-forward (scheduling only, default off). */
  fastForward?: boolean;
  /** Wave VI.B / VII: experimental visual presentation mode (presentation only, default off). */
  visualMode?: 'feedback-v1' | 'premium-v1';
  unified?: boolean;
  /** Local isolated wall-clock scheduling pilot, never an execution law. */
  assistedManual?: boolean;
  controlJourney?:boolean;
  /** New separately gated vision control TEST, scheduling only. */
  acceleratedHandoff?:boolean;
  playtest?: boolean;
  rewardReady?: boolean;
  /** Presentation only: verify the finished receipt before leaving the court. */
  openingResult?: boolean;
  experience?: boolean;
  premium2?: boolean;
  onExplicitFeedback?: (enabled: boolean) => void;
  onAttempt: (checkpoint: RecorderCheckpoint, finished?: LiveMatchRecord) => void | Promise<boolean>;
  /** Legacy isolated presentation, independent of the combined court’s tactical feature. */
  changeoverPilot?: boolean;
  allowChangeover?: boolean;
  club4ChangeoverTest?:boolean;
  onFinish?: (recorder: LiveMatchRecorder, active?: PracticePoint) => Promise<FinishResult>;
  /** Unified rating TEST: persists that this set has started. No point moves before it has answered true. */
  ratedStart?: () => Promise<boolean>;
  /** Match Feel TEST, words only: the bracket round this set plays and what it moves in the rating. */
  setContext?: Readonly<{ road?: RoadMark; rating?: Readonly<{ win: number; loss: number }> }>;
  /** Real ordinary release own-court presentation enrollment, not saved. */
  ordinaryMatchFeel?: boolean;
  onBack: () => void;
  returnSurface?: 'cup';
  notice: string;
}

type ExhibitionPresentation = Pick<DisposableLiveSet,
  'loaded' | 'onBack' | 'notice' | 'physical' | 'physicalScale' | 'aimVersion' | 'visualMode' | 'unified' | 'playtest' |
  'experience' | 'premium2'>;

/** Explicitly nonrecording session. No checkpoint, attempt, finish or reward interfaces. */
export type StandaloneClubExhibition = ExhibitionPresentation
  & { kind: 'club-exhibition'; rivalChoices?: boolean }
  & { [K in Exclude<keyof DisposableLiveSet, keyof ExhibitionPresentation | 'kind'>]?: never };

export type StandaloneOwnWarmup = ExhibitionPresentation
  & { kind: 'own-warmup'; locale: 'en' | 'ru'; /** A shot drill: shown by the player's own hands it earns the star once. Nothing of the career changes. */ onShotStar?: () => void; shotStar?: boolean; scenarioLearning?: ScenarioLearning; shotPlay?:{rival:string;start:()=>void}; returnTo?: 'racket-choice' | 'partner-choice' }
  & ({partnerRole?: PartnerWarmupRole; contactDrill?: never} | {partnerRole?: never; contactDrill: 'glass' | 'volley' | 'lob' | 'smash'})
  & { [K in Exclude<keyof DisposableLiveSet, keyof ExhibitionPresentation | 'kind'>]?: never };

export function LivePractice({ disposable }: { disposable?: DisposableLiveSet | StandaloneClubExhibition | StandaloneOwnWarmup } = {}) {
  const manualServiceVersion = disposable === undefined ? manualServicePracticeVersion(new URL(location.href)) : undefined;
  const manualServiceTest = manualServiceVersion !== undefined;
  const staminaV2 = disposable === undefined ? unifiedStaminaQuery(new URL(location.href), 'unifiedStamina2') : undefined;
  const staminaMode = manualServiceTest ? '0' : staminaV2 ?? (disposable === undefined ? unifiedStaminaQuery(new URL(location.href)) : undefined);
  const careerStamina = disposable?.loaded.setup.staminaCareerV1 === 1;
  const staminaOutput = useRef<HTMLOutputElement>(null);
  const changeoverPilot = Boolean(disposable?.changeoverPilot);
  const allowChangeover = changeoverPilot || Boolean(disposable?.allowChangeover);
  const club4ChangeoverTest=Boolean(disposable?.club4ChangeoverTest);
  const unifiedAgency = Boolean(disposable?.loaded.setup.unifiedAlphaV1===1 && allowChangeover &&
    disposable.physicalScale && changeoverSetupAllowed(disposable.loaded.setup,disposable.physicalScale,club4ChangeoverTest));
  const [willReviewPlan,setWillReviewPlan]=useState(false);
  const willReviewPlanRef=useRef(false);
  const personalWarmup = disposable?.kind === 'own-warmup';
  const sportingPractice = Boolean(personalWarmup && disposable.loaded.sportingWarmup);
  const ordinarySportingPractice = sportingPractice && Boolean(disposable && servedSportingWarmup(disposable.loaded.setup));
  const projectedSportingRole = personalWarmup ? disposable.loaded.sportingWarmupRole : undefined;
  const projectedSportingPartnerName = disposable?.loaded.setup.athletes[1].name ?? '';
  const partnerRole = personalWarmup ? disposable.partnerRole : undefined;
  const contactDrill = personalWarmup ? disposable.contactDrill : undefined;
  const shotDrill = personalWarmup && disposable.onShotStar ? contactDrill : undefined, academyShot = shotDrill === 'lob' || shotDrill === 'smash' ? shotDrill : undefined;
  const learnedShot = useRef(Boolean(personalWarmup && disposable.shotStar));
  const [shotAttempt, setShotAttempt] = useState({ earned: false, previouslyLearned: learnedShot.current });
  const giveShotStar = useRef<(() => void) | undefined>(undefined);
  giveShotStar.current = personalWarmup ? disposable.onShotStar : undefined;
  const clubExhibition = disposable?.kind === 'club-exhibition';
  const quickMatch=clubExhibition&&disposable?.loaded.quickMatchV1===1;
  const clubRivalChoices = Boolean(clubExhibition && disposable.rivalChoices);
  const [locale, setLocale] = useState(() => disposable?.kind === 'own-warmup' ? disposable.locale : getLocale());
  const [hud, setHud] = useState(INITIAL_HUD);
  const transferred = useRef(false);
  const openingPace = useRef(disposable?.openingPace);
  const [finishing, setFinishing] = useState<'running' | 'failed' | 'resource_limit'>();
  const playtest = disposable?.playtest;
  const checkpointExit = Boolean(playtest && disposable?.onFinish && disposable.returnSurface !== 'cup' && inc2Enabled());
  const experience = Boolean(disposable?.experience);
  const [selective] = useState(() => courtFeelEnabled(playtest, params()));
  const [wave1Readability] = useState(() => wave1CourtReadabilityEnabled(playtest, params()));
  const [continuousPresentation] = useState(() => continuousCourtPresentationEnabled(playtest, params()));
  const [heldAimAck] = useState(() => heldAimFeedbackEnabled(params(), location.pathname,
    Boolean(playtest && experience && disposable?.physical && disposable.unified && disposable.loaded.source === 'career' &&
      disposable.aimVersion === HELD_FAMILY_V2 && disposable.returnSurface !== 'cup')));
  const [ballNameplateGap] = useState(() => ballNameplateGapEnabled(params(), location.pathname,
    Boolean(playtest && experience && continuousPresentation && disposable?.loaded.source === 'career' && disposable.visualMode === 'premium-v1')));
  const [ballOnsetContrast] = useState(() => ballOnsetContrastEnabled(params(), location.pathname,
    Boolean(playtest && experience && continuousPresentation && disposable?.loaded.source === 'career' &&
      disposable.visualMode === 'premium-v1' && disposable.returnSurface !== 'cup')));
  const fastForward = Boolean(disposable?.fastForward || quickMatch);
  const visualMode = manualServiceTest ? 'premium-v1' : disposable?.visualMode;
  const premiumHud = Boolean(playtest && experience && disposable?.premium2 && disposable.physical &&
    disposable.unified && disposable.loaded.source === 'career' && disposable.returnSurface !== 'cup' &&
    visualMode === 'premium-v1');
  const clubhouseHud = clubhouseCourtEnabled(params(), location.pathname, premiumHud);
  const courtVenue = ordinaryCourtVenue(Boolean(clubhouseHud && continuousPresentation && !disposable?.kind &&
    disposable?.onAttempt && !changeoverPilot), disposable?.loaded.setup);
  const titleFinalVenue = titleFinalCourtVenue(Boolean(clubhouseHud && continuousPresentation && !disposable?.kind &&
    disposable?.onAttempt && !changeoverPilot), disposable?.loaded.setup);
  // User opt-in is available for ordinary local Live on either approved
  // profile, not protected matches, practice modes or old court surfaces.
  const allowCourtContrast=Boolean(courtVenue && disposable?.unified && disposable.onFinish &&
    disposable.loaded.source==='career' && disposable.returnSurface!=='cup');
  // Only ordinary local Collection B sets remember pace. Protected matches,
  // practices, historical profiles and interrupted resumes keep their existing behavior.
  const rememberOrdinarySpeed = Boolean(fastForward && allowCourtContrast && premiumSport4Enabled(params()) &&
    params().getAll('collectionMastery1').length === 1 && params().get('collectionMastery1') === '2' &&
    !disposable?.checkpoint && !disposable?.loaded.setup.champion && !disposable?.loaded.setup.clubRevisitV1 &&
    !disposable?.loaded.setup.rankedEventV1 && !disposable?.loaded.setup.rankedCupEventV1);
  const activeVenue = courtVenue ?? titleFinalVenue;
  const rankedCourt=rankedCourtPresentation(Boolean(premiumSport4Enabled(params())&&clubhouseHud&&continuousPresentation&&!disposable?.kind&&disposable?.onAttempt&&!changeoverPilot&&disposable?.onFinish&&disposable.loaded.source==='career'),disposable?.loaded.setup,
    premiumVisualPilotEnabled(2,location.pathname,location.hostname,location.search)&&params().getAll('collectionMastery1').length===1&&params().get('collectionMastery1')==='2');
  // Rendering and readout only. Do not broaden ordinary input, assist, pause or settlement gates.
  const renderedVenue=rankedCourt?.venue??activeVenue;
  const presentationCourt=Boolean(courtVenue||rankedCourt?.generated);
  const ordinarySignalClarity = Boolean(courtVenue && clubhouseHud);
  const premiumCriticalStakes=Boolean(renderedVenue && premiumSport4Enabled(params()) && params().getAll('collectionMastery1').length===1 && params().get('collectionMastery1')==='2' && disposable?.unified && disposable.onFinish && !disposable.kind && disposable.loaded.source==='career' && disposable.returnSurface!=='cup');
  // Competition presentation is read-only. Never use this to enable assist,
  // time dilation, audio, ordinary pause controls or a sporting rule in Cup.
  const cupLeg = localCupLegNumber(location, Boolean(disposable?.returnSurface==='cup' && playtest && experience &&
    disposable.onFinish && !disposable.kind && disposable.loaded.source==='career'),disposable?.loaded.setup);
  const competitionReadout=Boolean(cupLeg || (premiumCriticalStakes && (titleFinalVenue || rankedCourt) &&
    premiumVisualPilotEnabled(2,location.pathname,location.hostname,location.search)));
  const showPointStakes=Boolean(premiumCriticalStakes || cupLeg);
  const premiumVisualStamina = Boolean(premiumCriticalStakes && premiumVisualPilotEnabled(2,location.pathname,location.hostname,location.search));
  const [premium4Control] = useState(()=>premium4ControlEnabled(location.pathname,location.hostname,params()));
  const [generatedControlCourt] = useState(()=>generatedPremium4ControlCourt(Boolean(clubhouseHud && continuousPresentation &&
    !disposable?.kind && disposable?.onAttempt && disposable.onFinish && !changeoverPilot && disposable.unified &&
    disposable.loaded.source==='career' && disposable.returnSurface!=='cup'),premium4Control,disposable?.loaded.setup));
  const acceleratedHandoff=Boolean(disposable?.acceleratedHandoff && disposable.assistedManual && disposable.controlJourney &&
    Object.is(disposable.loaded.setup.premiumJourneyV1,3));
  const assistedManualTest=Boolean(disposable?.assistedManual && disposable.unified && disposable.onFinish &&
    !disposable.kind && disposable.returnSurface!=='cup' && (courtVenue||generatedControlCourt) && disposable.loaded.setup.unifiedAlphaV1===1 &&
    (!disposable.loaded.setup.a633CareerV1 || disposable.controlJourney && (disposable.loaded.setup.premiumJourneyV1===2 || acceleratedHandoff) && disposable.loaded.setup.a633CareerV1===2) && onCurrentCourt(disposable.loaded.setup) && !disposable.loaded.setup.bo3Leg);
  const preserveShortMovement=assistedManualTest&&acceleratedHandoff&&premium4Control;
  const [athleteIdentity] = useState(() => renderedVenue ? disposable?.athleteIdentity : undefined);
  const ordinaryPauseOwner = Boolean((courtVenue||generatedControlCourt) && disposable?.onFinish);
  const [reachPrepOptIn] = useState(() => reachPrepFeedbackEnabled({ hostname: location.hostname, pathname: location.pathname, searchParams: params() }));
  const reachPrepWarmup = Boolean(reachPrepOptIn && personalWarmup && !partnerRole && !contactDrill && disposable.returnTo !== 'racket-choice');
  const reachPrepFixed = reachPrepOptIn && !disposable && location.pathname === '/practice/live';
  const reachPrepRehearsal = Boolean(reachPrepOptIn && (reachPrepWarmup || reachPrepFixed) && !ballNameplateGap && !ballOnsetContrast);
  const holdOrdinarySettingsLoad = Boolean((activeVenue||generatedControlCourt) && disposable?.onFinish && disposable.returnSurface !== 'cup');
  const clubhousePressureCopy = clubhouseHud && disposable?.aimVersion === HELD_FAMILY_V2;
  const visualModeRef = useRef(visualMode);
  visualModeRef.current = visualMode;
  const [pacing, setPacing] = useState<{ speed: PlaybackSpeed; locked: boolean; key?: boolean }>({ speed: 1, locked: false });
  const phoneCourt = careerWorldPage();
  const ownSet = Boolean(phoneCourt && disposable?.onFinish), control = useControl(), alone = control === 'manual' && ownSet;
  const enhancedCourt = phoneCourt && locale === 'en' && (ownSet || quickMatch);
  const [courtCall, setCourtCall] = useState<CourtCall>();
  const contactReadoutCourt = enhancedCourt && ownSet && Boolean(disposable?.unified && !disposable.kind &&
    disposable.loaded.source === 'career' && disposable.returnSurface !== 'cup');
  const englishShotDrill = Boolean(shotDrill && locale === 'en');
  // Match Feel TEST: a career set played on this court, in English.
  const matchFeel = enhancedCourt && ownSet && Boolean(disposable?.unified && !disposable.kind) && matchFeelTest();
  const ordinaryVisualMatchFeel=ordinaryMatchFeelCourt({
    enrolled:disposable?.ordinaryMatchFeel===true,englishOwnLive:enhancedCourt&&ownSet,unified:Boolean(disposable?.unified),
    ownCareer:Boolean(disposable&&!disposable.kind&&disposable.loaded.source==='career'),
    separateSurface:disposable?.returnSurface==='cup',
  });
  // Keep Alpha-only audio/haptic preferences and the introductory card exactly as they are.
  // This branch adopts only recorded visual feedback for the positively enrolled ordinary set.
  const visualMatchFeel=matchFeel||ordinaryVisualMatchFeel;
  const [rallyReadout, setRallyReadout] = useState<{ actor: 'rival' | 'partner'; text: string; namedRival?: ActorId }>();
  const rivalHabit = enhancedCourt && disposable ? courtRivalHabit(disposable.loaded.setup.rivalName, disposable.loaded.setup.styles.far, contactReadoutCourt) : undefined;
  const [highlight, setHighlight] = useState<{ clip: Highlight; pack: PadelSpritePack; hallArt?: HTMLImageElement; stands: CourtSpectacle }>();
  const [showHighlight, setShowHighlight] = useState(false);
  const highlightTrigger = useRef<HTMLButtonElement>(null);
  /** A free rally before a match: no score, one rally after another for half a minute. */
  const freeRally = Boolean(phoneCourt && sportingPractice && disposable?.loaded.freeRally);
  const [recordLimit, setRecordLimit] = useState(false);
  const controls = useRef<Controls | null>(null);
  const surface = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const stick = useRef<HTMLDivElement>(null);
  const aimStick = useRef<HTMLDivElement>(null);
  const [feedback, setFeedback] = useState(() => params().get('fx') !== '0' && (!selective || !soundFx.isMuted()));
  const [highContrastCourt, setHighContrastCourt] = useState(() => readHighContrastCourt());
  const highContrastRef = useRef(highContrastCourt);
  highContrastRef.current = allowCourtContrast && highContrastCourt;
  const feedbackRef = useRef(feedback);
  const [compareAudio] = useState(() => !disposable?.playtest && params().get('audio') === 'compare');
  const [audioMode, setAudioMode] = useState<CourtAudioMode>('synth');
  const [volume, setVolume] = useState(100);
  const [muted, setMuted] = useState(() => params().get('fx') === '0');
  // Career World: the player's own switch (careerWorld/comfort.ts), felt only while the set runs at its real pace.
  const [haptics, setHaptics] = useState(() => careerWorldPage() && canBuzz() && readComfort().buzz);
  const hapticsRef = useRef(haptics);
  const audioSession = useRef<CourtSound | null>(null);
  useEffect(() => { if (alone) controls.current?.takeManual(); else if (control === 'auto') controls.current?.takeAuto(); }, [alone, control]);
  useEffect(() => {
    if (!clubExhibition && !personalWarmup) return;
    const wasMuted = soundFx.isMuted();
    return () => soundFx.setMuted(wasMuted);
  }, [clubExhibition, personalWarmup]);
  useEffect(() => {
    feedbackRef.current = feedback;
    if (!compareAudio) soundFx.setMuted(!feedback);
    if (experience) {
      audioSession.current?.configure('court', feedback ? 0.72 : 0);
    }
  }, [compareAudio, feedback, experience]);
  useEffect(() => {
    hapticsRef.current = haptics;
    if (compareAudio && !haptics) vibrate(0);
  }, [compareAudio, haptics]);
  const proof = useRef<HTMLOutputElement>(null);
  const isProof = !personalWarmup && !clubRivalChoices && new URLSearchParams(location.search).get('proof') === '1';
  const rendererLocale = useRef(locale);
  const [menuOpen, setMenuOpen] = useState(false);
  const [touchTips, setTouchTips] = useState<boolean>();
  const [triedManual, setTriedManual] = useState(false);
  const settingsBeforeCourtControls = useRef(false);
  const menuTrigger = useRef<HTMLButtonElement>(null);
  const menuClose = useRef<HTMLButtonElement>(null);
  const pauseResume = useRef<HTMLButtonElement>(null);
  const pauseLeave = useRef<HTMLButtonElement>(null);
  const pauseToolbar = useRef<HTMLButtonElement>(null);
  const finishStatus = useRef<HTMLParagraphElement>(null);
  const finishReopen = useRef<HTMLButtonElement>(null);
  const pauseFocusIntent = useRef<CourtPauseFocusIntent | undefined>(undefined);
  useEffect(() => {
    if (!ordinaryPauseOwner) return;
    const moveFocus = () => {
      const target = courtPauseFocusTarget(pauseFocusIntent.current, {
        phase: hud.phase, menu: menuOpen, hidden: document.hidden, finishing,
      });
      const control = target === 'continue' ? pauseResume.current
        : target === 'toolbar' ? pauseToolbar.current
        : target === 'finishing' ? finishStatus.current
        : target === 'reopen' ? finishReopen.current : undefined;
      if (!control) return;
      control.focus({ preventScroll: true });
      // The async finish status is replaced by recovery only if saving fails.
      if (target !== 'finishing') pauseFocusIntent.current = undefined;
    };
    moveFocus();
    document.addEventListener('visibilitychange', moveFocus);
    return () => document.removeEventListener('visibilitychange', moveFocus);
  }, [ordinaryPauseOwner, hud.phase, menuOpen, finishing]);
  const dismissMenu = (resume = false) => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      (resume ? pauseToolbar.current ?? menuTrigger.current
        : pauseResume.current ?? menuTrigger.current ?? pauseToolbar.current)?.focus({ preventScroll: true });
    });
  };
  useEffect(() => {
    if (menuOpen) menuClose.current?.focus({ preventScroll: true });
  }, [menuOpen]);
  const [pace, setPace] = useState(getPace);
  const [styles, setStyles] = useState<Styles>(() => ({ near: getStyle('near'), far: getStyle('far') }));
  const [alexBuild, setAlexBuild] = useState<keyof typeof BUILD_PRESETS>(() => { const b = params().get('build'); return b && b in BUILD_PRESETS ? b as keyof typeof BUILD_PRESETS : 'balanced'; });
  const [guide, setGuide] = useState<BallGuide>(() => { const g = params().get('guide'); return g === 'off' || g === 'path' ? g : 'landing'; });
  const guideRef = useRef(guide);
  useEffect(() => { guideRef.current = guide; lastFrameReset.current?.(); }, [guide]);
  const lastFrameReset = useRef<(() => void) | null>(null);
  const buildRef = useRef(alexBuild);
  useEffect(() => { buildRef.current = alexBuild; }, [alexBuild]);
  const careerEntry = Boolean(disposable) || params().get('entry') === 'career';
  const [angleLab] = useState(() => softAngleA1Mode(location.pathname, params(), careerEntry));
  const angleLabSeed = angleLab ? (params().get('a1Example') === 'ordinary' ? 128 : 65) : undefined;
  const [loadedSetup] = useState(() => {
    const query = params();
    const base = disposable?.loaded ?? (careerEntry ? unifiedCareerSetup(query) : loadSetup(query.get('setup'), query.get('savekey')));
    // Only frozen, unrewarded practice fixtures may select this candidate. Never use a real save or a recorder.
    if (!base || careerEntry || base.source === 'career' || query.get('wave3') !== PHYSICAL_V1) return base;
    const choice = practiceBuildChoice(location.pathname, query, careerEntry, base.source);
    const pairPlan = practicePairPlan(location.pathname, query, careerEntry, base.source);
    const setup = choice ? buildRehearsalSetup(base.setup, choice)
      : pairPlan ? pairRehearsalSetup(base.setup, pairPlan)
      : angleLab ? base.setup : upgradePhysicalFixture(base.setup, query.get('upgrade'));
    const builds = physicalBuildsV1(setup);
    return { ...base, setup, builds: angleLab
      ? { ...builds, alex: { ...builds.alex!, progression: { endurance: 0, angle: angleLab === 'adaptive' } } }
      : builds };
  });
  const loaded = useRef(loadedSetup);
  const physicalCareer = Boolean(disposable?.physical);
  const angleLabActive = angleLab && !careerEntry && loadedSetup?.source !== undefined && loadedSetup.source !== 'career';
  const academy = academyRoute(location.pathname, params(), careerEntry, loadedSetup?.source);
  const [academyProgress, setAcademyProgress] = useState(() => academy ? readAcademy() : {demo:false,manual:false});
  const [academyResetProblem, setAcademyResetProblem] = useState(false);
  const rehearsalParams = params();
  if (reachPrepFixed) rehearsalParams.delete('a633'); // same exact existing non-saving rehearsal
  const rehearsal = personalWarmup ? partnerRole || sportingPractice ? undefined : academyShot ?? (contactDrill==='glass'||contactDrill==='volley'?contactDrill:'overhead') : academy ? 'glass'
    : practiceRehearsal(location.pathname, rehearsalParams, careerEntry, loadedSetup?.source);
  const selectedBuild = practiceBuildChoice(location.pathname, params(), careerEntry, loadedSetup?.source);
  const pairPlan = practicePairPlan(location.pathname, params(), careerEntry, loadedSetup?.source);
  const shotRehearsal = rehearsal === 'pair'||rehearsal==='lob'||rehearsal==='smash' ? undefined : rehearsal;
  const offerRehearsal = !manualServiceTest && canOfferPracticeRehearsal(location.pathname, params(), careerEntry, loadedSetup?.source);
  const physicalCandidate = Boolean(staminaMode) || physicalCareer || (!careerEntry && Boolean(loadedSetup && loadedSetup.source !== 'career') && params().get('wave3') === PHYSICAL_V1);
  const frozenComparison = !careerEntry && Boolean(loadedSetup && loadedSetup.source !== 'career') && (physicalCandidate || params().get('wave3') === 'control');
  const lobMode: LobLearningMode = !staminaMode && !personalWarmup && !angleLabActive && !disposable?.unified && params().get('lob') === 'unlock' ? 'unlock' : 'guided';
  const [lobLearned, setLobLearned] = useState(() => physicalCandidate && !staminaMode && !angleLabActive && !rehearsal && !personalWarmup && !disposable?.unified && readLobLearning(localStorage));
  const lobLearnedRef = useRef(lobLearned);
  const racketVersion = manualServiceTest ? (manualServiceVersion === 3 ? RACKET_SERVICE_RULES_LAB_V3 : manualServiceVersion === 2 ? RACKET_SERVICE_FENCE_LAB_V2 : RACKET_MANUAL_SERVICE_LAB_V1) : staminaMode ? staminaMode === 'control' ? RACKET_POWER_V1 : staminaV2 ? RACKET_UNIFIED_STAMINA_V2 : RACKET_UNIFIED_STAMINA_V1 : physicalCareer && disposable ? executionForSetup(disposable.loaded.setup,disposable.physicalScale ?? PHYSICAL_COORDINATION_SCALE) : angleLabActive ? RACKET_SOFT_ANGLE_A1 : physicalCandidate ? (params().get('capability') === '2' ? RACKET_COORDINATION_V1 : params().get('capability') === '1' ? RACKET_CAPABILITY_V1 : params().get('prep') === 'b' ? RACKET_PREP_B : params().get('prep') === 'c' ? RACKET_PREP_C : params().get('racket') === 'release' ? RACKET_V1 : RACKET_HELD_V1) : undefined;
  const scenarioEligible = Boolean(personalWarmup && shotDrill && !sportingPractice && !partnerRole && !academy && !reachPrepOptIn &&
    !angleLabSeed && racketVersion === RACKET_COORDINATION_V1 && locale === 'en' && !disposable?.onAttempt && !disposable?.onFinish);
  const alphaEnrolled = useRating()?.ledger.profile === ALPHA_RATING_PROFILE;
  const href = typeof location === 'undefined' ? undefined : location.href;
  const scenarioTest = scenarioTestEnabled(href, import.meta.env.DEV, scenarioEligible) ||
    alphaAcademyEnabled(href, import.meta.env.DEV, scenarioEligible && Boolean(personalWarmup && disposable.scenarioLearning), alphaEnrolled);
  if (scenarioTest) giveShotStar.current = undefined;
  const learning = scenarioTest && personalWarmup ? disposable.scenarioLearning : undefined;
  const scenarioDemo = learning?.mode === 'demo' && shotDrill === 'glass';
  const passedStage = useRef(learning?.onPassed);
  passedStage.current = learning?.onPassed;
  const [scenarioLevel, setScenarioLevel] = useState<ScenarioLevel>(learning?.level ?? 1);
  const scenarioLevelRef = useRef<ScenarioLevel>(learning?.level ?? 1);
  const [scenarioResult, setScenarioResult] = useState<ScenarioResult>();
  // Presentation only: which stars this visit has lit, and whether the first hit had no aim at all.
  const [courtStars, setCourtStars] = useState<readonly ScenarioLevel[]>([]);
  const [scenarioIdle, setScenarioIdle] = useState(false);
  const manualServiceCareer = Boolean(disposable?.loaded.setup.manualServiceCareerV1) && isManualService(racketVersion);
  // A device preference for the isolated ordinary career court only. Never change
  // the sporting setup, athlete handedness, protected formats or replay identity.
  const wholeCourt = Boolean(disposable && isWholeCourt(disposable.loaded.setup));
  const touchLayoutEnabled = Boolean(manualServiceCareer && premiumVisualStamina && allowCourtContrast &&
    (wholeCourt || !disposable?.loaded.setup.clubRevisitV1 && !rankedCourt));
  // The explicit Premium local career profile can contain protected setups
  // without the manual-service marker. Read the same saved preferences for the
  // explanatory notice there, but leave the existing input/render gates intact.
  const localCourtPreferences = Boolean(playtest && clubhouseHud && disposable?.unified &&
    disposable.onFinish && disposable.loaded.source === 'career' && !disposable.kind &&
    premiumSport4Enabled(params()) && params().getAll('collectionMastery1').length === 1 &&
    params().get('collectionMastery1') === '2' && params().getAll('manualServiceCareer1').length === 1 &&
    ['1','2','3','4','5','6'].includes(params().get('manualServiceCareer1') ?? ''));
  // A V5 rehearsal reads the same handedness preference, but exposes no
  // settings write or match authority. Its directional input stays familiar.
  const samePracticeLayout = practiceUsesAimPreference(sportingPractice, disposable?.loaded.setup.manualServiceCareerV1, shotDrill);
  const [prefersAimOnLeft,setPrefersAimOnLeft] = useState(() => (touchLayoutEnabled || localCourtPreferences || samePracticeLayout) && readAimOnLeft());
  const aimOnLeft = (touchLayoutEnabled || samePracticeLayout) && prefersAimOnLeft;
  const aimOnLeftRef = useRef(aimOnLeft);
  aimOnLeftRef.current = aimOnLeft;
  const rushPractice = personalWarmup && isNetRushWarmup(loadedSetup,contactDrill);
  const reachPrepCareer = isA633CareerFeedback({
    ordinary: sportingPractice || Boolean((courtVenue||generatedControlCourt) && disposable?.unified && disposable.onFinish && !disposable.kind &&
      disposable.loaded.source === 'career' && disposable.returnSurface !== 'cup' && !ballNameplateGap && !ballOnsetContrast),
    execution: racketVersion, frozen: disposable?.loaded.setup,
  });
  const reachPrepTest = reachPrepCareer || reachPrepRehearsal;
  const wornRacketModel = personalWarmup && disposable?.returnTo !== 'racket-choice' &&
    isRacketModelV2(loadedSetup?.setup.racketVariantV1) ? loadedSetup.builds.alex?.racketProfileV2 : undefined;
  const tunedWarmupPolicy = personalWarmup && !partnerRole && loadedSetup?.source !== 'career' &&
    racketVersion === RACKET_D23_RPG_V5 && (rushPractice || isRacketModelV2(loadedSetup?.setup.racketVariantV1))
    ? loadedSetup?.setup.opponentPolicyV1 : undefined;
  const careerEntryRef = useRef(careerEntry);
  const [exhibition] = useState(() => {
    if (!loadedSetup?.equipment) return undefined;
    if (personalWarmup && !sportingPractice) return {
      equipment:loadedSetup.equipment,
      ...(partnerRole ? {names:{...copy[locale].names,
        mateo:partnerWarmupName(loadedSetup.setup.partnerId,locale==='ru')}} : {}),
    };
    const [mia, leo] = loadedSetup.setup.rivalName.split(' & ');
    return { equipment: loadedSetup.equipment,...(rankedCourt?.generated&&loadedSetup.setup.worldCourtV1?{generatedCast:{style:loadedSetup.setup.worldCourtV1.style}}:{...thirdPairCast(loadedSetup.setup),...roadFoeCast(loadedSetup.setup)}), names: {
      alex: athleteIdentity?.name ?? loadedSetup.setup.athletes[0].name, mateo: loadedSetup.setup.athletes[1].name,
      mia: mia ?? loadedSetup.setup.rivalName, leo: leo ?? loadedSetup.setup.rivalName,
    } };
  });
  const exhibitionRef = useRef(exhibition);
  const [mode, setMode] = useState<'scenario' | 'match' | 'set'>(() => { if (personalWarmup) return 'scenario'; if (careerEntry || staminaMode) return 'set'; if (angleLabActive || rehearsal) return 'scenario'; const m = params().get('mode') ?? (params().get('setup') ? 'set' : null); return m === 'match' || m === 'set' ? m : 'scenario'; });
  const modeRef = useRef(mode);
  useEffect(() => { modeRef.current = mode; }, [mode]);
  const [moments, setMoments] = useState<'restrained' | 'enhanced'>(() => params().get('moments') === 'enhanced' ? 'enhanced' : 'restrained');
  const momentsRef = useRef(moments);
  useEffect(() => { momentsRef.current = moments; }, [moments]);
  const paceRef = useRef(pace);
  const stylesRef = useRef(styles);
  useEffect(() => { paceRef.current = pace; }, [pace]);
  useEffect(() => { stylesRef.current = styles; }, [styles]);
  const t = copy[locale];
  const courtTitle = manualServiceTest ? (locale === 'ru' ? 'Ручная подача · TEST' : 'Manual service · TEST') : academy ? (locale === 'ru' ? 'Академия · Заднее стекло' : 'Academy · Back glass') : disposable?.playtest ? (locale === 'ru' ? 'Сет карьеры' : 'Career set')
    : rehearsal ? (locale === 'ru' ? 'Тренировка удара' : 'Shot rehearsal') : t.title;

  useEffect(() => {
    rendererLocale.current = locale;
    document.documentElement.lang = locale;
    document.title = courtTitle + ' · Padel';
  }, [locale, courtTitle]);

  useEffect(() => {
    const court = surface.current!;
    const courtCanvas = canvas.current!;
    const ctx = courtCanvas.getContext('2d');
    if (!ctx) {
      setHud({ ...INITIAL_HUD, phase: 'error' });
      return;
    }
    const audit = proof.current;
    const abort = new AbortController();
    const renderer = new PadelMatchRenderer();
    const reading = flightReadOptions(params(), ownSet && /^\/playtest\/?$/.test(location.pathname));
    const rangeHandoff = reading.range ? new RangeHandoff() : undefined;
    const flight = reading.flight !== 'current' ? new FlightReading() : undefined;
    // Asked anew each time: Calm motion can be switched while the set is paused.
    const asked = matchMedia('(prefers-reduced-motion: reduce)'), reduced = { get matches() { return calmMotion() || asked.matches; } };
    let pack: PadelSpritePack | null = null;
    let pendingRegional: PadelSpritePack['regional'];
    const regionalPair=regionalCourtPair(location.pathname,location.hostname,params(),courtVenue,disposable?.loaded.setup,
      Boolean(disposable?.kind === undefined && disposable?.onAttempt && disposable.onFinish && !changeoverPilot &&
        disposable.returnSurface !== 'cup' && disposable.loaded.source === 'career' && disposable.loaded.equipment)) ??
      // UnifiedCareer ranked sets use the ordinary recorded court; returnSurface=
      // 'cup' is the distinct LegacyCourt route, not the authenticated rank mark.
      rankedRegionalCourtPair(location.pathname,location.hostname,params(),disposable?.loaded.setup,
        Boolean(disposable?.kind===undefined && disposable?.onAttempt && disposable.onFinish &&
          !changeoverPilot && disposable.returnSurface!=='cup' && disposable.loaded.source==='career' &&
          disposable.loaded.equipment));
    if (regionalPair) void import('../integratedMatch/regionalSprites')
      .then(module=>module.loadRegionalSpriteBanks())
      .then(banks=>{ if (!abort.signal.aborted) pendingRegional=banks; })
      .catch(()=>{ /* The ordinary court is already loading independently. */ });
    const premium = visualModeRef.current === 'premium-v1';
    const continuousCourt = premium && continuousPresentation;
    const clubhousePresentation = clubhouseHud && continuousCourt;
    const tracker = new LocomotionTracker(premium, continuousCourt, clubhousePresentation);
    const literalRacket = ART_TEST_BUILD&&(compareAudio||experience)&&disposable?.loaded.source==='career'&&disposable.onAttempt&&disposable.onFinish&&!disposable.kind
      ? literalRacketAudioForSetup(disposable.loaded.setup,disposable.loaded.equipment?.rawNative?.racket) : undefined;
    const audio = (compareAudio || experience) ? new CourtSound(activeVenue ? venueIsIndoor(activeVenue) : clubhousePresentation, phoneCourt, enhancedCourt, literalRacket) : null;
    if (experience && audio) {
      audio.configure('court', feedbackRef.current ? 0.72 : 0);
      // Play/Resume was already a gesture in the parent career when available.
      // Browsers without activation stay silent until a trusted court input below.
      if (feedbackRef.current && navigator.userActivation?.hasBeenActive) audio.activate();
    }
    audioSession.current = audio;
    const feet = new FootstepTracker();
    const otherFeet = new Map<string, FootstepTracker>();
    let closure: PointClosure | null = null;
    let closureDoneAt = 0;
    let pendingCheckpoint: Promise<boolean> | undefined;
    let pausedClosureAt: number | undefined;
    let matchIndex = 0;
    let practiceOrdinal = 0;
    let liveSet: LiveSet | null = null;
    let recorder: LiveMatchRecorder | null = null;
    let pairReply: ReturnType<typeof firstPairReply>;
    let practiceApproachSpeed = 0;
    let practiceShotSpeed: number | undefined;
    let point = new PracticePoint('reach', undefined, stylesRef.current, { alex: BUILD_PRESETS[buildRef.current] });
    let display = INITIAL_HUD;
    let contacts: ContactEvent[] = [];
    let gameOnePoints: { events: PracticeEvent[] }[] | undefined;
    let netTimer = new NetTimer();
    const netPhase = (rec: LiveMatchRecorder) => rec.changeover ? 'since' : rec.set.games.near + rec.set.games.far === 0 ? 'first' : undefined;
    const changeoverView = (activeStyle:Style): NonNullable<PracticeHud['changeover']> => ({
      activeStyle,
      readout: gameOnePoints?.length ? summarizeLivePoints(gameOnePoints) : undefined,
      ...(premiumVisualStamina ? {advice:breakTacticalAdvice(gameOnePoints??[],activeStyle)} : {}),
    });
    let eventIndex = 0;
    let cueUntilTick = -1;
    let auditTick = -1;
    let lastTime: number | null = null;
    // Wave VI.A: the existing fixed-step accumulator, owned by a scheduler that only decides how many ticks are due.
    const playback = new MatchPlayback();
    const assist=new AssistedManualTransition(acceleratedHandoff);
    const cancelAssist=(now=performance.now())=>{assist.cancel(now);delete court.dataset.handoffPulse;};
    let pacingShown: { speed: PlaybackSpeed; locked: boolean; key?: boolean } = { speed: playback.speed, locked: false };
    // Career World only: ordinary points pass quickly, key points are played at 1x. Pacing only, see phoneCourt.ts.
    let keyOnly = false;
    const practiceClock = new PracticeClock();
    /** Auto control: a touch slows the set only for as long as the player leads. The remembered pace is not changed by it. */
    const autoControl = () => ownSet && readControl() === 'auto', handBack = new HandBack<PlaybackSpeed | 'key'>();
    const choosePace = () => handBack.choose(keyOnly ? 'key' : playback.speed > 1 ? playback.speed : undefined);
    // Career World only: spectators, camera and the weight of a hit. Drawing and pacing, see courtSpectacle.ts.
    const lessonWatch = phoneCourt && courtLesson() && disposable?.onFinish && !disposable.kind ? new LessonWatch(courtLesson()!) : undefined;
    const mateWatch = phoneCourt && disposable?.onFinish && !disposable.kind ? MateWatch.for(courtMates(), disposable.loaded.setup) : undefined;
    const growthWatch = phoneCourt && disposable?.onFinish && !disposable.kind ? CourtGrowth.for(disposable.loaded.setup) : undefined;
    const club = hallClub(renderedVenue, disposable?.loaded.setup);
    const spectacle = phoneCourt ? new CourtSpectacle(club, leadingElement(disposable?.loaded.setup.depthLawV1?.ranks), enhancedCourt) : undefined;
    const stake = spectacle && disposable?.onFinish && !disposable.kind ? titleAtStake(disposable.loaded.setup, ownedTitles()) : undefined;
    // A new title is celebrated in full at any pace, unless the phone asks for less motion.
    const calm = () => reduced.matches || (playback.speed !== 1 && !spectacle?.grand);
    const highlights = enhancedCourt ? new CourtHighlights() : undefined;
    let nextPartnerCall = 0, partnerCalled = false, callUntil = 0, rallyReadoutUntil = 0, rivalSeen = false, rivalProfileSeen = false, partnerLandingSeen = false;
    let activePartnerCall: PartnerCallText | undefined;
    function sayOnCourt(call: CourtCall, now: number, visibleFor: number) {
      if (call.speaker === 'umpire') activePartnerCall = undefined;
      callUntil = now + visibleFor;
      setCourtCall(call);
      if (call.speech && playback.speed === 1 && !playback.rushing && feedbackRef.current) audio?.call(call.speech, call.speaker === 'partner');
    }
    let highlightedPoint: PracticePoint | undefined;
    let foreseen: { point: PracticePoint; tick: number; x?:number; y?:number; risk?: RehearsalAimRisk } | undefined;
    const keepScreen = phoneCourt ? screenKeeper() : undefined;
    let raf = 0;
    let width = 0;
    let height = 0;
    let dpr = 1;
    let lastFrame: VisibleCourtFrame | null = null;
    let lastHighContrast: boolean | undefined;

    const manualState = () => ({ input: joystick.engaged() || aimer.engaged(), commitment: !point.result && point.manualCommitment });
    const pacingManualState=()=>{const manual=manualState();return {input:manual.input,commitment:manual.commitment||assist.active};};
    function showPacing() {
      const manual = pacingManualState();
      const locked = playback.speed === 1 && (manual.input || manual.commitment);
      if (pacingShown.speed !== playback.speed || pacingShown.locked !== locked || Boolean(pacingShown.key) !== keyOnly) {
        pacingShown = { speed: playback.speed, locked, ...(keyOnly ? { key: true } : {}) };
        setPacing(pacingShown);
      }
    }
    function paceKeyPoints() {
      if (!keyOnly) return;
      const manual = pacingManualState();
      playback.select(keyPoint(display.set) ? 1 : 3, manual);
      playback.rush(KEY_RUSH);
      showPacing();
    }
    /** The player took over an ordinary point: from here the set runs at the player's pace. */
    function endKeyOnly() {
      if (!keyOnly) return;
      keyOnly = false;
      if (!autoControl()) writeKeyPoints(false);
    }

    function update(change: Partial<PracticeHud>) {
      const glassActor = mergeGlassReturnActor(display.glassActor,change);
      const shotActor = mergeShotCueActor(display.shotActor, change);
      const appliedTechnique = 'cue' in change ? change.appliedTechnique : display.appliedTechnique;
      const contactCue = change.phase && change.phase !== 'live' ? undefined
        : 'cue' in change ? change.contactCue : display.contactCue;
      display = { ...display, ...(change.cue !== undefined && !('cueTier' in change) ? { cueTier: undefined, ...change } : change), glassActor, shotActor, appliedTechnique, contactCue };
      setHud(display);
    }

    const hall = courtHallEnabled(location.search);
    let hallArt: HTMLImageElement | undefined;
    // The calibrated brick court is already in the essential pack. The optional hall
    // may arrive later, without delaying the first serve or repainting a ball in flight.
    let pendingHall: HTMLImageElement | undefined;
    if (hall) void loadHallArt(hallClub(renderedVenue, disposable?.loaded.setup))
      .then(art => { if (!abort.signal.aborted) pendingHall = art; })
      .catch(() => { /* Keep the calibrated fallback. */ });
    function resize() {
      ({ width, height } = court.getBoundingClientRect());
      dpr = Math.min(phoneCourt ? courtSharpness.cap : 2, devicePixelRatio || 1);
      courtCanvas.width = Math.round(width * dpr);
      courtCanvas.height = Math.round(height * dpr);
      lastFrame = null;
    }
    lastFrameReset.current = () => { lastFrame = null; };

    const active = () => !display.changeover && (!academy || display.academyRun === 'manual') && !transferred.current && (display.phase === 'ready' || display.phase === 'live');
    // On ordinary Unified Live, a deliberate court touch immediately ends
    // fast Auto, even if it is released before the next RAF. The callback
    // changes scheduling only; the joystick still records sampled intent.
    const ordinaryPress = fastForward && (ordinarySignalClarity||generatedControlCourt||quickMatch) && disposable?.unified;
    const onAcceptedPress=(previouslyEngaged:boolean,otherEngaged:boolean)=>{
      if (!ordinaryPress) return;
      const slowed=playback.takeover({input:true,commitment:false});
      if (slowed) endKeyOnly();
      if (slowed && rememberOrdinarySpeed && !autoControl()) writeOrdinarySpeed(1);
      // Assess the sampled authority BEFORE the newly accepted touch. The
      // other finger and queued gestures cannot start a second handoff.
      // On a phone at 1x the first touch of a rally must not slow time: the first step would come late.
      if (assistedManualTest && !reduced.matches && (!phoneCourt || slowed) &&
          assist.start(performance.now(),display.phase==='live' && !point.ready && !point.result &&
            !previouslyEngaged && !otherEngaged && point.authority==='auto' && !point.manualCommitment,slowed)) {
        court.dataset.handoffPulse='active';
        showPacing();
      }
      if (acceleratedHandoff) assist.interruptAutoDwell();
      if (slowed) {
        cueUntilTick = point.tick + 110;
        update({cue:'takeover'});
        showPacing();
      }
    };
    // Resolve ownership only on press; moving across the split never reassigns a thumb.
    const joystick = new CourtJoystick(court, stick.current!, active, x => movementZone(x,aimOnLeftRef.current),
      false,false,undefined,false,undefined,ordinaryPress ? prior=>onAcceptedPress(prior,aimer.engaged()) : undefined,
      assistedManualTest ? ()=>cancelAssist() : undefined,preserveShortMovement);
    const aimVersion = isPreparation(racketVersion) ? (sportingPractice || staminaMode || angleLabActive || rehearsal ? HELD_FAMILY_V2 : disposable?.aimVersion) : undefined;
    let a633CancelledAt: number | undefined;
    const aimer = new CourtJoystick(court, aimStick.current!, active, x => !movementZone(x,aimOnLeftRef.current),
      physicalCandidate, isPreparation(racketVersion), aimVersion, reachPrepTest, () => {
        // In the combined TEST an explicit neutral cancel also ends the wall-time pulse immediately.
        if(assistedManualTest&&disposable?.controlJourney)cancelAssist();
        // Notify only for an acknowledged, still-uncommitted hold. Pointer loss
        // and attempts to cancel a committed shot never claim a cancellation.
        if (reachPrepTest && display.phase === 'live' && !point.result &&
            point.aimCommand?.phase === 'holding' && (point.athletes[0]?.preparation ?? 0)>0)
          a633CancelledAt = point.tick;
      }, ordinaryPress ? prior=>onAcceptedPress(prior,joystick.engaged()) : undefined,
      assistedManualTest ? ()=>cancelAssist() : undefined);
    if (ownSet || freeRally) joystick.alone = () => readControl() === 'manual';
    if (phoneCourt) { joystick.thumb = 'move'; aimer.thumb = 'aim'; aimer.corner = towardCorner; aimer.shape = forgivingAim;
      aimer.keeps = () => display.phase === 'live' && !point.result && point.aimCommand?.phase === 'holding'; }
    if (ordinaryPress) court.addEventListener('pointerdown', event => {
      if (slowAutoBetweenPoints(playback,{
        ordinary:Boolean(disposable?.onFinish && recorder && modeRef.current==='set'),
        phase:display.phase,
        ongoing:Boolean(closure && point.result && display.set && !display.set.winner && !transferred.current),
        changeover:Boolean(display.changeover),
      },event)) {
        if (rememberOrdinarySpeed && !autoControl()) writeOrdinarySpeed(1);
        showPacing();
      }
    },{signal:abort.signal});
    // Safari: a thumb that rests or starts at the edge must not open the text loupe or swipe the page back, both cancel the touch.
    if (phoneCourt) court.addEventListener('touchstart', event => {
      if (event.cancelable && display.phase !== 'paused' && !display.changeover &&
          !(event.target as Element | null)?.closest?.('button, a, input, select, textarea, summary, label')) event.preventDefault();
    }, { passive: false, signal: abort.signal });
    const observer = new ResizeObserver(resize);
    observer.observe(court);
    resize();

    const readiness = new CourtReadiness(clubhouseHud, document.hidden,
      Boolean(disposable?.pauseOnMount) || (holdOrdinarySettingsLoad && settingsBeforeCourtControls.current));
    // Only this effect generation owns the captured intent. Closing the menu
    // before setup or art completion must not cancel the one-shot interruption.
    settingsBeforeCourtControls.current = false;

    let reachPrepVisibleAfter = -1;
    // The rated-start mark is written at the first frame that would move the court, not when the court is merely opened.
    let rated: 'no' | 'writing' | 'yes' = disposable?.ratedStart ? 'no' : 'yes';
    function ratedGate() {
      if (rated === 'no') {
        rated = 'writing';
        void disposable!.ratedStart!().catch(() => false).then(saved => {
          if (abort.signal.aborted || transferred.current) return;
          if (saved) { rated = 'yes'; return; }
          stopPlayback();
          update({ phase: 'paused' });
          setFinishing('failed');
        });
      }
      return rated === 'yes';
    }
    function pause() {
      cancelAssist();
      readiness.interrupt(display.phase);
      audio?.stop();
      if ((audio || matchFeel) && hapticsRef.current) vibrate(0);
      joystick.release();
      aimer.release();
      const between = disposable?.onFinish && display.phase === 'ended' && !display.set?.winner;
      if (transferred.current || (!between && display.phase !== 'live' && display.phase !== 'ready')) return;
      if (clubhouseHud && between && closure) pausedClosureAt = performance.now();
      if (reachPrepTest) { reachPrepVisibleAfter = point.tick; a633CancelledAt = undefined; if(reachPrepCareer)lastFrame=null; }
      update({ phase: 'paused', authority: 'auto', ...(reachPrepTest ? { reachPrep: undefined, reachHeld: false, reachAim: undefined, reachLevel: undefined, a633MoveSlowed: false, a633Cancelled:false, preparedOverhead: undefined, rehearsalAimRisk: undefined } : {}),
        ...((courtVenue||generatedControlCourt) ? { aimHolding: false, aimLabel: undefined, manualShot: !automaticServeOpening(premiumVisualStamina, point) && !point.result && point.racketCommitment } : {}) });
      lastTime = null;
      playback.reset();
    }

    function resume() {
      if (transferred.current || display.phase !== 'paused') return;
      if (pausedClosureAt !== undefined) {
        closureDoneAt = resumeClosureDoneAt(closureDoneAt, pausedClosureAt, performance.now());
        pausedClosureAt = undefined;
      }
      update({ phase: point.result ? 'ended' : point.ready ? 'ready' : 'live' });
      handBack.resumed();
      lastTime = null;
    }

    function stopPlayback() {
      cancelAssist();
      transferred.current = true;
      cancelAnimationFrame(raf);
      joystick.release();
      aimer.release();
      audio?.stop();
      if (matchFeel && hapticsRef.current) vibrate(0);
    }

    controls.current = {
      openChangeover() {
        if (!display.changeoverOffer || !recorder || !canRequestTacticsAtBreak({
          pilot: premiumVisualStamina && unifiedAgency,
          boundary: recorder.changeoverAvailable, completedPoint: Boolean(point.result),
          phase: display.phase, alreadyOpen: Boolean(display.changeover), transferred: transferred.current,
        })) return;
        update({changeoverOffer:false, changeover:changeoverView(recorder.setup.styles.near)});
      },
      chooseChangeover(plan) {
        if (!allowChangeover || !display.changeover || display.changeover.pending || !recorder || !disposable?.onAttempt ||
            !recorder.changeoverAvailable || transferred.current) return;
        if (!plan) { update({changeover:undefined,changeoverOffer:false}); return; }
        if (!recorder.chooseChangeover(plan)) return;
        update({changeover:{...display.changeover,pending:true}});
        const write = disposable.onAttempt(recorder.checkpoint());
        void Promise.resolve(write).then(saved => {
          if (abort.signal.aborted || transferred.current) return;
          const disposition = changeoverResumeDisposition(point.tick, Boolean(point.result), display.phase === 'paused' || document.hidden);
          if (!saved || disposition === 'reject') {
            stopPlayback();
            update({phase:'paused',changeover:undefined});
            setFinishing('failed');
            return;
          }
          if (disposition !== 'retain') {
            // Warm resume displays a ready point before the chooser. It has
            // never ticked; regenerate only that unconsumed serve from the
            // now-persisted recorder. A finished prefix is never restarted.
            begin('reach',{match:false,keepScore:true,set:true});
            if (disposition === 'paused') pause();
          } else update({changeover:undefined,changeoverPlan:plan});
        }).catch(() => {
          if (abort.signal.aborted || transferred.current) return;
          stopPlayback();
          update({phase:'paused',changeover:undefined});
          setFinishing('failed');
        });
      },
      startAcademy(run) {
        if (!academy || !pack || display.academyRun || document.hidden) return;
        setAcademyResetProblem(false);
        begin('glass', { match:false,keepScore:false,academyRun:run });
      },
      stopAcademy() {
        if (!academy || !pack) return;
        begin('glass', { match:false,keepScore:false });
      },
      startMatch() {
        if (academy || personalWarmup || reachPrepFixed) return;
        matchIndex = 0;
        begin('reach', { match: true, keepScore: false });
      },
      startSet() {
        if (academy || personalWarmup || reachPrepFixed) return;
        matchIndex = 0;
        const setup = loaded.current?.setup;
        const saved = disposable?.checkpoint;
        const scale = physicalCareer ? (disposable?.physicalScale ?? PHYSICAL_COORDINATION_SCALE) : undefined;
        const recovered: { events: PracticeEvent[] }[] = [];
        netTimer = new NetTimer();
        let recoveredAfter:ReturnType<typeof phaseContactEvidence>|undefined;
        let recoveredReply:ReturnType<typeof firstPlayedPairReply>;
        const restored = !clubExhibition && careerEntryRef.current && setup && saved
          ? restoreCheckpoint(saved, setup, scale, unifiedAgency ? {
            observeFirstGamePoint: point => recovered.push({events:[...point.events]}),
            observeTick: point => { if (!point.ready) netTimer.tick(point.athletes); },
            observeRally: rec => netTimer.end(netPhase(rec)),
            observeFirstChangedContact: point => {recoveredAfter=phaseContactEvidence([point]);recoveredReply=firstPlayedPairReply(point.events);},
          } : undefined,club4ChangeoverTest) : null;
        recorder = !clubExhibition && careerEntryRef.current && setup ? restored || new LiveMatchRecorder(setup, scale,undefined,club4ChangeoverTest) : null;
        liveSet = recorder?.set ?? (setup && loaded.current?.quickMatchV1===1 ? new LiveSet(firstServer(setup),matchFormat(setup)) : new LiveSet(!clubExhibition && params().get('first') === 'far' ? 'far' : 'near'));
        gameOnePoints = unifiedAgency ? (restored ? recovered : []) : allowChangeover && !saved?.attempts.length ? [] : undefined;
        if (audit) delete audit.dataset.record;
        begin('reach', { match: false, keepScore: false, set: true });
        if(unifiedAgency) update({agencyScout:scoutPressure(gameOnePoints??[]), agencyPartner:pairContribution(gameOnePoints??[]), agencyBefore:precedingContactRally(gameOnePoints??[]), agencyAfter:restored?recoveredAfter:undefined,agencyAfterReply:restored?recoveredReply:undefined,
          netFirst:netTimer.read('first'),netSince:netTimer.read('since')});
        if (recorder && atOptionalBreak(allowChangeover,unifiedAgency,recorder.changeoverAvailable,willReviewPlanRef.current))
          update({changeover:changeoverView(recorder.setup.styles.near)});
        if (unifiedAgency && recorder?.changeover) update({changeoverPlan:recorder.changeover.plan});
      },
      start(scenario) {
        if (academy || (ordinarySportingPractice && scenario!=='reach') || ((scenario==='chase'||scenario==='volley') && !sportingPractice)) return;
        if(sportingPractice && scenario!==display.scenario)practiceOrdinal=0;
        begin(scenario, { match: false, keepScore: !sportingPractice && !rehearsal && scenario === display.scenario });
      },
      practiceAgain() { if (!freeRally || display.phase !== 'ended') return; practiceClock.reset(); practiceOrdinal++; begin(display.scenario, { match: false, keepScore: false }); },
      nextPractice() {
        if(!sportingPractice||!loaded.current||display.phase!=='ended'||!point.result||practiceOrdinal>=MAX_PRACTICE_RALLY_ORDINAL)return;
        practiceOrdinal++;
        begin(display.scenario,{match:false,keepScore:false});
      },
      finish() {
        if (display.changeover || !disposable?.onFinish || !recorder || recorder.finished || transferred.current || display.phase !== 'paused') return;
        // Transfer ownership synchronously before any queued write or UI render.
        // A completed point in visual follow-through is already in the recorder.
        stopPlayback();
        performance.mark('finish-request');
        if (ordinaryPauseOwner) pauseFocusIntent.current = 'finish';
        setFinishing('running');
        void disposable.onFinish(recorder, point.result ? undefined : point).then(result => {
          if (!abort.signal.aborted && result !== 'finished') setFinishing(result);
        }).catch(() => { if (!abort.signal.aborted) setFinishing('failed'); });
      },
      back() {
        if (personalWarmup) {
          stopPlayback();
          disposable.onBack();
          return;
        }
        const action = courtBackAction({ checkpointExit: clubhouseHud && checkpointExit, phase: display.phase,
          completedSet: Boolean(display.set?.winner), transferred: transferred.current });
        if (action === 'pause') {
          if (ordinaryPauseOwner) pauseFocusIntent.current = 'pause';
          pause();
          if (!ordinaryPauseOwner) requestAnimationFrame(() => pauseResume.current?.focus({ preventScroll: true }));
        } else if (action === 'focus-choice') {
          pauseLeave.current?.focus({ preventScroll: true });
        } else if (action === 'leave') {
          if (clubExhibition || personalWarmup) stopPlayback();
          disposable?.onBack();
        }
      },
      leavePaused() {
        if (!disposable || display.phase !== 'paused' || transferred.current) return;
        stopPlayback();
        disposable.onBack();
      },
      togglePause(focus) {
        if (transferred.current) return;
        if (display.phase === 'paused') {
          if (ordinaryPauseOwner && focus) pauseFocusIntent.current = 'resume';
          resume();
        } else {
          if (ordinaryPauseOwner && focus) pauseFocusIntent.current = 'pause';
          pause();
        }
      },
      pauseForSettings() {
        if (transferred.current) return;
        // Use current court state, not the HUD from the last React render:
        // platform interruption may already have paused this frame.
        if (readiness.settingsOpened(display.phase, Boolean(clubhouseHud && disposable?.onFinish && !display.set?.winner),
          holdOrdinarySettingsLoad)) pause();
      },
      resume,
      /** The key-points label: from here the set runs at 1x and stays there. */
      takeControl() {
        if (!keyOnly && playback.speed === 1) return;
        endKeyOnly();
        writeKeyPoints(false);
        handBack.choose(undefined);
        playback.select(1, pacingManualState());
        if (rememberOrdinarySpeed) writeOrdinarySpeed(playback.speed);
        showPacing();
      },
      /** Manual chosen in the menu of a running set: 1x at once. The remembered pace stays for the day the player goes back to Auto. */
      takeManual() {
        if (!keyOnly && playback.speed === 1) return;
        keyOnly = false;
        handBack.choose(undefined);
        playback.select(1, pacingManualState());
        showPacing();
      },
      /** Auto chosen in the menu of a running set: the pace comes as after a touch. */
      takeAuto() { if (playback.speed === 1 && !keyOnly) handBack.choose(readKeyPoints() ? 'key' : readOrdinarySpeed()); },
      cycleSpeed() {
        if (!fastForward) return;
        if (keyOnly) {
          endKeyOnly();
          writeKeyPoints(false);
          playback.select(2, pacingManualState());
          choosePace();
          if (rememberOrdinarySpeed) writeOrdinarySpeed(playback.speed);
          showPacing();
          return;
        }
        if (phoneCourt && recorder && playback.speed === 1) {
          if (playback.next(pacingManualState()) === null) return; // Refused while a hand is on the court, like any other speed.
          assist.interruptAutoDwell();
          keyOnly = true;
          writeKeyPoints(true);
          paceKeyPoints();
          choosePace();
          return;
        }
        const next = playback.next(pacingManualState());
        if (next !== null) {
          assist.interruptAutoDwell();
          playback.select(next, pacingManualState());
          choosePace();
          if (rememberOrdinarySpeed) writeOrdinarySpeed(playback.speed);
        }
        showPacing();
      },
    };

    function begin(scenario: SportingWarmupFeed, opts: { match: boolean; keepScore: boolean; set?: boolean; academyRun?: AcademyMode }) {
      {
        if (!pack) return;
        if (shotDrill) setShotAttempt({ earned: false, previouslyLearned: learnedShot.current });
        if (scenarioTest) setScenarioResult(undefined);
        netTimer.end(); // An unfinished rally is played again from its serve.
        const same = opts.keepScore;
        assist.resetRally();delete court.dataset.handoffPulse;
        joystick.carry();
        aimer.release();
        closure = null;
        pausedClosureAt = undefined;
        const drill = physicalCandidate && scenario === 'reach' ? params().get('drill') : null;
        const feed: ScenarioId = rehearsal==='lob'||rehearsal==='smash' ? academyShotFeed(rehearsal) : rehearsal ? PRACTICE_FEEDS[rehearsal] : opts.match ? MATCH_ORDER[matchIndex % MATCH_ORDER.length] : drill === 'attack' ? 'prep_attack' : drill === 'volley' ? 'prep_volley' : drill === 'high' ? 'high' : scenario==='chase'?'reach':scenario==='volley'?'prep_volley':scenario;
        const receiver = opts.match && matchIndex % 2 === 1 ? 'far' : 'near';
        const spec = opts.set && liveSet ? liveSet.next() : undefined;
        const stamina = staminaMode && staminaMode !== 'control' ? same && (opts.set || opts.match) && point.unifiedStaminaV1
          ? Object.fromEntries(point.athletes.map(a => [a.id, recoverStamina(a.staminaV1 ?? 1, spec?.attempt === 2 ? 4 : 10)])) as StaminaV1
          : fullStamina() : undefined;
        const staminaBuilds = staminaMode ? {alex:{...BUILD_PRESETS.balanced,progression:{endurance:staminaMode === '4' ? 4 : 0,angle:false}}} : undefined;
        point = sportingPractice && loaded.current ? sportingWarmupPoint(loaded.current,scenario,practiceOrdinal) : partnerRole && loaded.current
          ? new PracticePoint('serve', 16, loaded.current.setup.styles, loaded.current.builds, 'near', partnerWarmupServe(partnerRole, loaded.current.setup.courtSideV1), racketVersion)
          : clubExhibition && opts.set && liveSet && loaded.current
          ? clubExhibitionRally(loaded.current, liveSet, matchIndex, clubRivalChoices, same&&(loaded.current.veteranClubExhibitionV1===1||loaded.current.quickMatchV1===1)?point:undefined)
          : recorder && opts.set ? recorder.newPoint() : spec
          ? new PracticePoint('serve', 16 + matchIndex * 7, loaded.current?.setup.styles ?? stylesRef.current, staminaBuilds ?? loaded.current?.builds ?? { alex: BUILD_PRESETS[buildRef.current] }, 'near', { server: spec.server, attempt: spec.attempt, deuce: spec.deuce }, racketVersion, undefined, undefined, stamina)
          : new PracticePoint(feed, opts.match ? 16 + matchIndex * 7 : angleLabSeed,
              frozenComparison || personalWarmup ? loaded.current?.setup.styles : stylesRef.current,
              staminaBuilds ?? (frozenComparison || personalWarmup ? loaded.current?.builds : { alex: BUILD_PRESETS[buildRef.current] }), receiver, undefined, reachPrepFixed && !opts.match && !opts.set && (feed === 'glass' || feed === 'prep_attack') ? RACKET_A633_LAB_V2 : racketVersion, undefined, tunedWarmupPolicy, stamina);
        pairReply = undefined;
        practiceShotSpeed = undefined;
        practiceApproachSpeed = 0;
        tracker.reset();
        highlights?.begin();
        partnerCalled = false;
        if (activePartnerCall) { activePartnerCall = undefined; callUntil = 0; setCourtCall(undefined); }
        rivalSeen = false;
        rivalProfileSeen = false;
        partnerLandingSeen = false;
        if (rallyReadoutUntil) { rallyReadoutUntil = 0; setRallyReadout(undefined); }
        feet.reset();
        otherFeet.clear();
        contacts = [];
        eventIndex = 0;
        reachPrepVisibleAfter = -1;
        a633CancelledAt = undefined;
        cueUntilTick = -1;
        auditTick = -1;
        if (audit) {
          audit.value = '';
          delete audit.dataset.replay;
        }
        lastTime = null;
        playback.reset();
        const set = spec && liveSet ? liveSetStatus(liveSet) : undefined;
        const serveHandoff = clubhouseHud && spec && liveSet
          ? liveServeHandoff(liveSet.history.at(-1), spec, liveSet.winner) : undefined;
        // The first rendered score must use the same restored set as the points and server.
        update({ ...INITIAL_HUD, cue: undefined, ...(freeRally ? { practiceOver: false, practiceMade: undefined } : {}), ...(reachPrepTest ? { reachPrep: undefined, reachHeld: false, reachAim: undefined, reachLevel: undefined, a633MoveSlowed: false, a633Cancelled:false, preparedOverhead: undefined, rehearsalAimRisk: undefined } : {}), result: undefined, decisiveContact:undefined,errorContact:undefined, matchWinner: undefined, phase: 'ready', scenario, changeover:undefined, changeoverOffer:false, changeoverPlan:recorder?.changeover?.plan, academyRun: opts.academyRun, academyResult: undefined, serveHandoff, gameBeat: undefined, criticalBeat: undefined, rehearsalContact: undefined, sportingPracticeSummary:undefined, sportingPracticeRally:sportingPractice && loaded.current ? sportingWarmupRally(loaded.current,scenario,practiceOrdinal) : undefined, wornRacketResult: undefined, rushPracticeApplied: undefined, pairReply: undefined, practiceBuildResult: undefined, firstPracticeContact: undefined, firstPracticePlacement: undefined, practiceTechniqueKph: undefined,
          ...readyHudScore(display, same, set?.games),
          ...(set && liveSet ? { set, firstPoint: !liveSet.history.length, manualServeWindow: manualServiceCareer && careerManualServiceWindow(point), manualShot: false, aimLabel: undefined, ...(activeVenue ? { aimHolding: false } : {}) } : {}) });
        audio?.playHush(0);
        spectacle?.begin(Boolean(opts.set && keyPoint(display.set)));
        if (opts.set) paceKeyPoints();
      }
    }

    function render(now: number) {
      if (transferred.current) return;
      raf = requestAnimationFrame(render);
      if (!pack || !width || !height) return;
      if (pendingHall && hallArtMayAppear(display.phase, point.ready)) {
        hallArt = pendingHall;
        pendingHall = undefined;
        lastFrame = null;
      }
      if (pendingRegional) {
        const nextPack=attachRegionalCourtBanks(pack,pendingRegional,regionalPair,display.phase,point.tick,abort.signal.aborted);
        if (nextPack !== pack) {
          pack=nextPack;
          pendingRegional=undefined;
          lastFrame=null;
        }
      }
      if (fastForward) showPacing();
      if (autoControl() && fastForward && recorder && (display.phase === 'live' || display.phase === 'ready') && !display.changeover) {
        const manual = pacingManualState(), back = handBack.frame(now, manual.input || manual.commitment, playback.speed === 1 && !keyOnly);
        if (back === 'key') { keyOnly = true; paceKeyPoints(); }
        else if (back) { playback.select(back, manual); showPacing(); }
      }
      const elapsed = lastTime === null ? 0 : Math.min(0.1, (now - lastTime) / 1000);
      if (phoneCourt) {
        keepScreen?.(display.phase === 'ready' || display.phase === 'live' || display.phase === 'ended');
        if (lastTime !== null && display.phase === 'live' && courtSharpness.frame(now - lastTime, dpr)) resize();
      }
      lastTime = now;
      if ((display.phase === 'ready' || display.phase === 'live') && !display.changeover && (!academy || display.academyRun) && ratedGate()) {
        // Takeover is decided before any input is sampled or any of this frame's ticks advance.
        if (playback.takeover(manualState())) {
          endKeyOnly();
          if (rememberOrdinarySpeed && !autoControl()) writeOrdinarySpeed(1);
          cueUntilTick = point.tick + 110;
          update({ cue: 'takeover' });
        }
        if (freeRally) {
          practiceClock.tick(elapsed);
          // Read from the sticks: in Manual the court is the player's also when no thumb is on the glass.
          const aim = aimStick.current, move = stick.current;
          const made = aim && !aim.hidden && aim.dataset.aimDir ? aim.dataset.aimDir === 'lob' ? 'lob' as const : 'aim' as const : move && !move.hidden && point.authority === 'manual' ? 'run' as const : undefined;
          if (made && display.practiceMade !== made) update({ practiceMade: made });
        }
        let overBudget = false;
        let quietStep: CourtImpact | undefined;
        let foregroundSound = false;
        if (assistedManualTest && reduced.matches && assist.active)cancelAssist(now);
        const pacedElapsed=(assistedManualTest ? assist.elapsed(now,elapsed) : elapsed)*(spectacle?.pace() ?? 1);
        if(!assist.active)delete court.dataset.handoffPulse;
        const acceleratedAuto=acceleratedHandoff && playback.speed>1 && !document.hidden && !reduced.matches &&
          display.phase==='live' && !point.ready && !point.result && point.authority==='auto' &&
          !manualState().input && !manualState().commitment;
        const advanced=playback.run(pacedElapsed, paceRef.current, () => !point.result, () => {
          const aimSample = aimer.sample();
          const direction = aimSample && { x: aimSample.x, y: aimSample.z };
          const pairEventStart = pairPlan && !pairReply ? point.events.length : undefined;
          const buildEventStart = selectedBuild && practiceShotSpeed === undefined ? point.events.length : undefined;
          const eventsBefore = point.events.length;
          point.step(joystick.sample(),
            physicalCandidate ? learnedAim(direction, lobMode, lobLearnedRef.current, isPreparation(racketVersion)) : direction,
            physicalCandidate ? learnedRacket(aimer.sampleRacket(), lobMode, lobLearnedRef.current) : undefined);
          // A kept aim ends with its own stroke, with the partner's, or when no ball came for it.
          if (aimer.keptFor !== undefined && (point.aimCommand?.phase !== 'holding' || aimer.keptFor > KEEP_AIM_TICKS ||
              point.events.slice(eventsBefore).some(event => event.kind === 'stroke' && event.actor === 'mateo'))) aimer.letGo();
          if (pairEventStart !== undefined && point.events.length > pairEventStart) {
            pairReply = firstPairReply(point.events, pairEventStart, point.athletes[1]!.z);
          }
          if (buildEventStart !== undefined) {
            const shot = point.events.slice(buildEventStart).find(event => event.kind === 'stroke' && event.actor === 'alex');
            if (shot?.kind === 'stroke') practiceShotSpeed = shot.speed;
            else {
              const alex = point.athletes[0]!;
              practiceApproachSpeed = Math.max(practiceApproachSpeed, Math.hypot(alex.vx, alex.vz));
            }
          }
          if (!point.ready) netTimer.tick(point.athletes);
          if (!point.ready) spectacle?.feet(point.athletes, calm());
          spectacle?.prepare(point);
          growthWatch?.tick(point.lastOwnLuck);
          flight?.observe(point);
          if (visualModeRef.current) tracker.recordBall(point, 11);
          if (continuousCourt) {
            for (const athlete of point.athletes) tracker.resolve(athlete, point.tick);
          }
          // Career World has no step sounds: they covered the ball.
          if (audio && !phoneCourt && !point.ready && !point.result && !playback.rushing) {
            const alex = point.athletes[0]!;
            const footstep = feet.step(alex);
            if (footstep) {
              if (clubhouseHud) quietStep = continuousCourt ? placeCourtSound(footstep, alex.x, alex.z, true) : footstep;
              else audio.play(undefined, footstep);
            }
            if (clubhousePresentation) {
              for (const athlete of point.athletes) {
                if (athlete === alex) continue;
                let steps = otherFeet.get(athlete.id);
                if (!steps) {
                  steps = new FootstepTracker();
                  otherFeet.set(athlete.id, steps);
                }
                const step = steps.step(athlete);
                if (!step) continue;
                const spatial = placeCourtSound(step, athlete.x, athlete.z, true);
                const distanceGain = (spatial.distanceGain ?? 1) * (athlete.team === alex.team ? .62 : .42);
                if (!quietStep || (quietStep.distanceGain ?? 1) < distanceGain) {
                  quietStep = { ...spatial, distanceGain };
                }
              }
            }
          }
          if (recorder && !recorder.withinBudget(point)) {
            joystick.release();
            aimer.release();
            setRecordLimit(true);
            update({ phase: 'error', authority: 'auto' });
            overBudget = true;
            return false;
          }
          return true;
        });
        if(acceleratedHandoff) {
          const stillAuto=Boolean(acceleratedAuto && !point.result && point.authority==='auto' &&
            !manualState().input && !manualState().commitment);
          assist.observeAcceleratedAuto(advanced>0?elapsed:0,stillAuto);
        }
        if (overBudget) return;
        const serviceOpening = automaticServeOpening(premiumVisualStamina, point);
        const manualShot = Boolean(!serviceOpening && playtest && ((courtVenue||generatedControlCourt) ? !point.result && point.racketCommitment : point.authority === 'auto' && point.manualCommitment));
        // HELD_FAMILY_V2's sample() only reads; a release, cancel, or separating
        // gesture yields null even before the next simulation step. Never sample another mode here.
        const manualServiceAim = (manualServiceTest || manualServiceCareer) && point.hits === 0;
        const manualServeWindow=manualServiceCareer && careerManualServiceWindow(point);
        const serviceRequest = manualServiceAim ? point.aimPreview(true) : undefined;
        // The current interception plan, not a guessed trajectory or a promise
        // of contact. Keep the normal aim label as soon as this wait ends.
        const glassWait = phoneCourt && ownSet && readControl() === 'manual' &&
          rendererLocale.current === 'en' && disposable?.loaded.setup.champion === false &&
          !disposable.kind && !manualServiceAim && point.waitingForOwnGlassReturn();
        const label = glassWait ? 'Wait for glass' : manualServiceAim ? serviceRequest ? (rendererLocale.current === 'ru'
          ? serviceRequest.gesture === 'pressure' ? 'Подача: быстрее' : serviceRequest.gesture === 'finesse' ? 'Подача: надёжнее' : 'Подача: точка'
          : serviceRequest.gesture === 'pressure' ? 'Serve: faster' : serviceRequest.gesture === 'finesse' ? 'Serve: safer' : 'Serve: placed') : undefined
          : !serviceOpening && aimVersion ? heldAimFeedback(point, rendererLocale.current,
          heldAimAck && aimVersion === HELD_FAMILY_V2
            ? { activeSample: point.aimCommand?.phase === 'release' ? aimer.sample() : null } : undefined,
          clubhousePressureCopy, contactReadoutCourt) : undefined;
        const aimHolding = Boolean(
          !serviceOpening && (activeVenue||generatedControlCourt) && aimVersion && point.aimCommand && point.aimCommand.phase !== 'release' &&
          point.aimCommand.phase !== 'committed' && point.aimCommand.aim,
        );
        if (Boolean(display.manualServeWindow)!==manualServeWindow || display.authority !== point.authority || Boolean(display.manualShot) !== manualShot || display.aimLabel !== label || Boolean(display.aimHolding) !== aimHolding) {
          update({ authority: point.authority, manualServeWindow, manualShot, aimLabel: label, ...((activeVenue||generatedControlCourt) ? { aimHolding } : {}) });
        }
        if (display.phase === 'ready' && !point.ready) update({ phase: 'live' });
        const showCue = (cue: Cue, ttl = 90, cueTier?: Tier, glassActor?: ActorId, shotActor?: ActorId, context?: Pick<PracticeHud, 'appliedTechnique' | 'contactCue'>) => {
          cueUntilTick = point.tick + ttl;
          update({ cue, cueTier, glassActor, shotActor, ...context });
        };
        const scoreCadence = Boolean(activeVenue && audio && playback.speed === 1 && liveSet && modeRef.current === 'set');
        const drainStartIndex = eventIndex;
        const pointEndedInDrain = Boolean(point.result);
        let pointTone: CourtPointTone | undefined;
        let nearGlass = false;
        for (; eventIndex < point.events.length; eventIndex += 1) {
          const event = point.events[eventIndex];
          if (event) spectacle?.event(event, calm());
          if (visualMatchFeel && spectacle && event?.kind === 'stroke' && event.actor === 'alex') {
            // Read from the recorded contact. Fast Auto passes too quickly to read it, so it says nothing there.
            const quality = playback.speed === 1 ? contactQuality(event) : undefined;
            spectacle.contact(event, quality, reduced.matches);
            if (quality) court.dataset.contactQuality = quality; else delete court.dataset.contactQuality;
          }
          if (enhancedCourt && !pointEndedInDrain && display.phase === 'live') {
            if (event.kind === 'surface' && event.surface === 'glass' && event.z > 0) nearGlass = true;
            if (rivalHabit && (!rivalSeen || !rivalProfileSeen && contactReadoutCourt) && event.kind === 'stroke') {
              const profile = contactReadoutCourt && !rivalProfileSeen ? observedProfileAction(event) : undefined;
              const text = profile ?? (!rivalSeen ? (contactReadoutCourt
                ? observedCourtRival(event, point.styles.far)
                : seenRivalHabit(event, rivalHabit.type)) : undefined);
              if (text) {
                rivalSeen = true;
                if (profile) rivalProfileSeen = true;
                rallyReadoutUntil = now + 1500;
                setRallyReadout({ actor: 'rival', text, ...(profile ? { namedRival: event.actor } : {}) });
              }
            }
            if (contactReadoutCourt && !partnerLandingSeen && event.kind === 'surface' &&
                !partnerReturnedAfterMiss(point.events, eventIndex)) {
              const text = partnerLandingReadout(point.events, eventIndex);
              if (text) {
                partnerLandingSeen = true;
                rallyReadoutUntil = now + 1500;
                setRallyReadout({ actor: 'partner', text });
              }
            }
          }
          const retainManual = event.kind === 'stroke' && retainOrdinaryManualOutcome({
            cue:display.cue, expires:cueUntilTick, tick:point.tick,
            ordinary:Boolean(presentationCourt && clubhouseHud && disposable?.loaded.setup.unifiedAlphaV1 === 1 &&
              !disposable.kind && disposable.returnSurface !== 'cup'),
            live:display.phase==='live' && !point.result,
          },event);
          if (event.kind === 'surface') {
            contacts.push(event);
            if (clubhouseHud && !point.result && partnerReturnedAfterMiss(point.events, eventIndex)) showCue('partnerReturn', ordinarySignalClarity ? 56 : 70);
            else if (event.surface === 'floor' && !point.result && !display.cue) showCue('floor', ordinarySignalClarity ? 42 : 75);
            const netTouch = ordinaryNetTouchCue(event, {
              ordinary: presentationCourt, pointEnded: Boolean(point.result),
              serveOpening: Boolean(point.serve && point.hits <= 1),
              manualAction: point.authority !== 'auto' || manualShot || aimHolding,
              cue: event.tick < cueUntilTick ? display.cue : undefined,
            });
            if (netTouch) showCue(netTouch, ordinarySignalClarity ? 48 : 52);
            if (clubhousePresentation) {
              const rebound = clubhouseGlassCue(event, Boolean(point.result));
              if (rebound && !surfaceCueSubordinatedToManual(
                event.tick < cueUntilTick ? display.cue : undefined, Boolean(renderedVenue))) showCue(rebound, ordinarySignalClarity ? 54 : 85);
            } else if (event.surface === 'glass' && event.wall?.startsWith('rear') && !point.result) showCue('rearGlass', ordinarySignalClarity ? 54 : 85);
          }
          if (event.kind === 'whiff') showCue(missedSwingCue(event, clubhouseHud), 85);
          if (!retainManual && (((clubhousePresentation || courtVenue) && clearPriorFlightCueAtContact(display.cue, event, presentationCourt)) ||
              (ordinarySignalClarity && shouldClearPriorShotCue(display.cue, event)))) {
            update({ cue: undefined, cueTier: undefined, shotActor: undefined });
          }
          if (!retainManual && presentationCourt && event.kind === 'stroke' && display.shotActor)
            update({ cue: undefined, cueTier: undefined, shotActor: undefined });
          if (!retainManual && event.kind === 'stroke' && event.offGlass)
            showCue('recovery', 95, undefined, glassReturnActor(event,Boolean(renderedVenue),Boolean(point.result)));
          if (audio) {
            const skipFloor = ordinarySignalClarity && suppressRedundantFloorAudio(point.events, drainStartIndex, event, pointEndedInDrain);
            if (!skipFloor) {
              const tone = experience ? courtTone(event, point.serve?.attempt) : baselineTone(event, point.serve?.attempt);
              const heard = clubhouseHud ? spatialCourtImpact(event, point.events[eventIndex - 1], continuousCourt, clubhousePresentation, premiumVisualStamina) : courtImpact(event);
              const impact = spectacle ? weighImpact(heard, point.events, eventIndex) : heard;
              if (spectacle && event.kind === 'stroke' && playback.speed === 1) {
                const hits = point.hits;
                const rise = enhancedCourt ? (hits >= 18 ? 3 : hits >= 10 ? 2 : hits >= 5 ? 1 : 0) : rallyRise(hits);
                if (rise) audio.playHush(rise);
              }
              if (event.kind === 'surface' && event.surface === 'net' && point.hits >= 6 && playback.speed === 1) audio.gasp();
              if (tone || impact) foregroundSound = true;
              if (scoreCadence && event.kind === 'point' && (tone === 'point_win' || tone === 'point_loss')) {
                // Keep material contacts immediate; defer only the point tone to the settled score.
                pointTone = tone;
                if (impact) audio.play(undefined, impact);
              } else audio.play(tone, impact, false, Boolean(literalRacket)&&isLiteralHeroRacketContact(event,impact));
            }
            if (!matchFeel && hapticsRef.current && playback.speed === 1) {
              const pattern = racketHaptic(event);
              if (pattern) vibrate(pattern);
            }
          } else if (feedbackRef.current) {
            const tone = selective ? courtTone(event, point.serve?.attempt) : baselineTone(event, point.serve?.attempt);
            if (tone) soundFx.playTone(tone);
            if (!matchFeel) {
              const pattern = racketHaptic(event);
              if (pattern) vibrate(pattern);
            }
          }
          if (matchFeel) {
            const pattern = alphaRacketHaptic(event, { enabled: hapticsRef.current,
              speed: playback.speed, rushing: playback.rushing, hidden: document.hidden });
            if (pattern) vibrate(pattern);
          }
          if (event.kind === 'stroke') {
            if (renderedVenue && point.hits !== display.shots) update({ shots: point.hits });
            if (retainManual) continue;
            if (clubhouseHud && (display.cue === 'partnerReturn' || isManualReturnCue(display.cue))) {
              update({ cue: undefined, cueTier: undefined });
            }
            const returnCue = (clubhousePresentation || englishShotDrill) && !point.result ? manualReturnCue(event, point.athletes[0]!.stroke) : undefined;
            if (clubhouseHud && event.actor === 'alex' && (isResolvedSwingCue(display.cue) || display.cue === 'softAngle' || display.cue === 'netRush' || display.cue === 'appliedTechnique')) {
              update({ cue: undefined, cueTier: undefined });
            }
            // Authentic cues only: each comes from a real contact, never from presentation alone.
            const newTechniqueExecution = isTechniqueCareer(racketVersion);
            const applied = newTechniqueExecution ? techniqueCourtFeedbackForEvent(event, {
              ordinary: sportingPractice || Boolean((presentationCourt||generatedControlCourt) && disposable?.unified && disposable.onFinish && !disposable.kind &&
                disposable.loaded.source === 'career' && disposable.returnSurface !== 'cup'),
              execution: racketVersion,
              setup: disposable?.loaded.setup,
              scale: disposable?.physicalScale ?? PHYSICAL_COORDINATION_SCALE,
            }) : undefined;
            const contactCue = contactReadoutCourt || englishShotDrill ? manualContactReadout(event, Boolean(returnCue)) : undefined;
            const served = manualServeContactCue(manualServiceCareer && presentationCourt && !point.result, point.events[eventIndex-1], event);
            if (served) showCue(served,70);
            else if (applied) showCue('appliedTechnique', 85, undefined, undefined, undefined, { appliedTechnique: applied.id, ...(contactReadoutCourt ? { contactCue: `${Math.round(event.speed * 3.6)} km/h` } : {}) });
            else if (event.actor === 'alex' && event.requested === 'pressure' && event.resolved !== 'pressure') showCue('downgrade', 95, undefined, undefined, undefined, { contactCue: ordinaryVisualMatchFeel ? manualPressureResolutionReadout(event,Boolean(returnCue)) ?? contactCue : contactCue });
            else if (!newTechniqueExecution && (clubhouseHud || angleLabActive) && appliedSoftAngle(event)) showCue('softAngle', 85);
            else if (!newTechniqueExecution && (courtVenue || rushPractice) && appliedNetRush(event)) {
              showCue('netRush', 85);
              if (rushPractice) update({rushPracticeApplied:true});
            }
            else if (returnCue) showCue(returnCue, activeVenue ? 64 : 44, undefined, undefined, undefined, { contactCue });
            else if (presentationCourt && event.offGlass) {
              // Off-glass recovery was already attributed above; do not overwrite it with generic pace/lob cues.
            } else {
              const liveShot = rallyShotCue(event,presentationCourt, Boolean(point.result));
              if (liveShot) {
                const tier: Tier = liveShot.cue === 'smash' ? (event.speed > 30 ? 'exceptional' : event.speed > 24 ? 'strong' : 'normal') : 'normal';
                showCue(liveShot.cue, liveShot.cue === 'smash' ? 95 : 80, tier === 'normal' ? undefined : tier, undefined, liveShot.actor);
              } else if (physicalCandidate && event.actor === 'alex' && event.resolved === 'finesse' && !((manualServiceTest||manualServiceCareer) && point.events.some(e=>e.kind==='serve'&&e.tick===event.tick))) showCue('lob', 85);
              else {
                // Intensity comes from the real ball speed of the real contact: normal, strong (over 24 m/s), exceptional (over 30).
                const tier: Tier = event.speed > 30 ? 'exceptional' : event.speed > 24 ? 'strong' : 'normal';
                if ((!physicalCandidate || event.action === 'smash') && (tier === 'exceptional' || (tier === 'strong' && momentsRef.current === 'enhanced'))) showCue('smash', 100, tier);
              }
            }
          }
        }
        if (reachPrepTest) {
          const eligible = !point.ready && !point.result && (point.hits > 0 || !point.serve) && playback.speed === 1;
          const alex = point.athletes[0];
          const reachPrep = eligible
            ? reachPrepCue({ tick:point.tick, stroke:alex?.stroke ?? null, events:point.events, visibleAfter:reachPrepVisibleAfter }) : undefined;
          const reachHeld = eligible && isPreparation(racketVersion) && aimVersion === HELD_FAMILY_V2 &&
            heldPreparationVisible({ phase:point.aimCommand?.phase, hasCurrentAim:Boolean(aimer.sample()), preparation:alex?.preparation });
          const reachAim = reachHeld ? heldPreparationAim(point.aimCommand?.aim?.y) : undefined;
          const reachLevel = reachHeld ? preparationTenth(alex?.preparation) : undefined;
          const a633MoveSlowed = a633HoldingSlowsMovement({
            career:reachPrepCareer, held:reachHeld, preparationMobility:alex?.preparationMobility,
          });
          if (reachHeld || reachPrep === 'committed' || reachPrep === 'contact') a633CancelledAt = undefined;
          const a633Cancelled = a633CancelCue({tick:point.tick,cancelledAt:a633CancelledAt,active:eligible&&!display.changeover,
            phase:display.phase,priority:Boolean(display.cue && display.cue !== 'takeover'),commandPhase:point.aimCommand?.phase});
          if (display.reachPrep !== reachPrep || Boolean(display.reachHeld) !== reachHeld || display.reachAim !== reachAim ||
              display.reachLevel !== reachLevel || Boolean(display.a633MoveSlowed)!==a633MoveSlowed ||
              Boolean(display.a633Cancelled)!==a633Cancelled)
            update({ reachPrep, reachHeld, reachAim, reachLevel, a633MoveSlowed, a633Cancelled });
        }
        if (enhancedCourt && !partnerCalled && now >= nextPartnerCall && playback.speed === 1 && !playback.rushing &&
            display.phase === 'live' && !transferred.current && point.hits >= 3) {
          const heard = observedPartnerCall({ chaser: point.nearPairChaser(), ball:point.ball, nearGlass,
            ownAim: point.racketCommitment || aimer.engaged() || glassWait || !phoneCourt || !ownSet || rendererLocale.current !== 'en' });
          if (heard) {
            partnerCalled = true;
            activePartnerCall = heard;
            nextPartnerCall = now + 22000;
            sayOnCourt(partnerCall(heard), now, 1250);
          }
        }
        // Automatic catch-up may drain several ticks. Don't let Alex's
        // incidental steps precede or mask recorded contact/point cues.
        if (clubhouseHud) audio?.playQuietFrameStep(quietStep, foregroundSound);
        if (visualModeRef.current && display.cue && !point.result && cueUntilTick >= 0 && point.tick >= cueUntilTick) {
          cueUntilTick = -1;
          update({ cue: undefined, cueTier: undefined });
        }
        contacts = contacts.filter(contact => point.tick - contact.tick < 24);
        if (point.result) {
          cancelAssist(now);
          joystick.carry();
          aimer.release();
          const near = display.near + Number(!rehearsal && point.result.winner === 'near');
          const far = display.far + Number(!rehearsal && point.result.winner === 'far');
          const lastStroke = [...point.events].reverse().find(e => e.kind === 'stroke');
          const terminal = playtest ? point.events.find(event => event.kind === 'point')?.terminal : undefined;
          const decisiveContext = {
            ordinary:Boolean(presentationCourt && disposable?.unified && disposable.onFinish && !disposable.kind &&
              disposable.loaded.source==='career' && disposable.returnSurface!=='cup'),
            execution:racketVersion,setup:disposable?.loaded.setup,
            scale:disposable?.physicalScale??PHYSICAL_COORDINATION_SCALE,
          };
          const contact=lastStroke?.kind==='stroke'?lastStroke:undefined;
          const decisiveContact=decisiveRallyContact(point.result,terminal,contact,decisiveContext);
          const errorContact=terminalErrorContact(point.result,terminal,contact,decisiveContext);
          if (lastStroke?.kind === 'stroke' && point.result.reason === 'second_bounce') {
            if (clubhouseHud ? isDecisiveGlassReturn(point.result, terminal, lastStroke) : lastStroke.offGlass) update({ cue: 'recoveryWin', cueTier: 'exceptional' });
            else if (lastStroke.speed > 30) update({ cue: 'winner', cueTier: 'exceptional' });
            else if (momentsRef.current === 'enhanced') update({ cue: 'winner', cueTier: 'strong' });
          }
          const over = modeRef.current === 'match' && Math.max(near, far) >= MATCH_TARGET;
          if (liveSet && modeRef.current === 'set') {
            const serve = liveSet.next(), attempt = serve.attempt, opening = !liveSet.history.length;
            if (liveSet.games.near + liveSet.games.far === 0 && point.result.reason !== 'service_fault') {
              gameOnePoints?.push({ events: [...point.events] });
              if(unifiedAgency) update({agencyScout:scoutPressure(gameOnePoints??[]),agencyPartner:pairContribution(gameOnePoints??[]),agencyBefore:precedingContactRally(gameOnePoints??[])});
            }
            if (unifiedAgency && recorder) {
              netTimer.end(netPhase(recorder));
              update({ netFirst: netTimer.read('first'), netSince: netTimer.read('since') });
            }
            const observed = unifiedAgency && recorder?.changeover && !display.agencyAfter && point.result.reason!=='service_fault'
              ? phaseContactEvidence([{events:point.events}]) : undefined;
            if (recorder) {
              recorder.complete(point);
              const record = recorder.finished ? recorder.build() : undefined;
              if (record && audit) audit.dataset.record = JSON.stringify(record);
              const write = disposable?.onAttempt?.(recorder.checkpoint(), record);
              if (disposable?.onFinish && write) {
                pendingCheckpoint = write;
                void write.then(saved => {
                  if (pendingCheckpoint === write) pendingCheckpoint = undefined;
                  // Another tab may have taken the reservation during ordinary playback.
                  // Never keep showing a local score as if it were authoritative.
                  if (saved || abort.signal.aborted || transferred.current) return;
                  stopPlayback();
                  setMenuOpen(false);
                  update({ phase: 'paused', authority: 'auto', result: undefined });
                  setFinishing('failed');
                });
              }
            } else liveSet.record(point.result, point.hits);
            const fault = point.result.reason === 'service_fault' ? (attempt === 2 ? 'double' : 'fault') : undefined;
            if (fault) update({ cue: 'fault' });
            const settled = liveSetStatus(liveSet, fault);
            if (enhancedCourt) sayOnCourt(umpireCall(settled, display.set, servingSide(serve.server)), now, 1650);
            const nextGameBeat = clubhouseHud ? earnedGameBeat(display.set, settled, point.result.winner) : undefined;
            const criticalBeat = premiumCriticalStakes ? criticalPointBeat(display.set, settled, point.result.winner) : undefined;
            if (scoreCadence && audio) {
              for (const cue of settledCourtScoreCues(settled, nextGameBeat, pointTone, criticalBeat)) {
                if (cue === 'point_win' || cue === 'point_loss') audio.play(cue);
                else audio.playCadence(cue === 'set_win' && stake ? 'title_win' : cue);
              }
            }
            const careerRisk = reachPrepCareer && playback.speed === 1 ? point.lastRehearsalAimRisk() : undefined;
            const lesson = lessonWatch?.add(point.events, opening, Boolean(nextGameBeat), liveSet.games, recorder && !recorder.changeover ? STYLE_PLAN[recorder.setup.styles.near] : undefined);
            const growth = growthWatch?.end(point.events, point.result.winner !== 'near' || Boolean(lesson) || Boolean(settled.winner) || playback.speed !== 1);
            const mate = mateWatch?.add(point.events, { won: point.result.winner === 'near', shots: point.hits, games: liveSet.games, game: Boolean(nextGameBeat), over: Boolean(settled.winner), opening, replay: fault === 'fault', fast: playback.speed !== 1 }, Boolean(lesson || growth));
            update({ phase: 'ended', authority: 'auto', result: point.result, shots: point.hits, near: liveSet.games.near, far: liveSet.games.far,
              terminal, decisiveContact, errorContact,
              changeoverOffer:canRequestTacticsAtBreak({
                pilot:premiumVisualStamina&&unifiedAgency,
                boundary:Boolean(recorder?.changeoverAvailable),completedPoint:true,phase:'ended',
                alreadyOpen:willReviewPlanRef.current,transferred:transferred.current,
              }),
              changeover:recorder && atOptionalBreak(allowChangeover,unifiedAgency,recorder.changeoverAvailable,willReviewPlanRef.current)
                ? changeoverView(recorder.setup.styles.near) : undefined,
              ...(observed?.contacts ? {agencyAfter:observed,agencyAfterReply:firstPlayedPairReply(point.events)} : {}),
              gameBeat: cupLeg ? earnedGameBeat(display.set,settled,point.result.winner) : nextGameBeat,
              criticalBeat: cupLeg ? criticalPointBeat(display.set,settled,point.result.winner) : criticalBeat,
              lesson, mate, growth,
              set: settled, cue: ordinarySignalClarity ? terminalPointCue(display.cue, Boolean(fault)) : (fault ? 'fault' : display.cue),
              ...(reachPrepCareer ? { rehearsalAimRisk: !fault && careerRisk && careerRisk.tick > reachPrepVisibleAfter
                ? careerRisk : undefined } : {}) });
          } else {
            const run = display.academyRun;
            let academyResult: PracticeHud['academyResult'];
            if (shotDrill && scenarioTest) {
              if (!recorder) {
                const result=scenarioDemo?readAutoGlassDemo(point):readScenarioAttempt(shotDrill,scenarioLevelRef.current,point);
                setScenarioResult(result);
                const firstHit=point.events.find(e=>e.kind==='stroke'&&e.actor==='alex'&&e.incoming>0);
                setScenarioIdle(firstHit?.kind==='stroke'&&firstHit.requested===undefined);
                if(!scenarioDemo&&result.status==='pass'){const level=scenarioLevelRef.current;setCourtStars(stars=>stars.includes(level)?stars:[...stars,level]);}
                if(!scenarioDemo&&result.status==='pass')passedStage.current?.(scenarioLevelRef.current);
              }
            } else if (shotDrill) {
              const earned = Boolean(shotDrill === 'glass' ? advanceGlassMastery(0, point) : shotDrill === 'volley' ? advanceVolleyMastery(0, point) : advanceAcademyShot(shotDrill, 0, point));
              setShotAttempt({ earned, previouslyLearned: learnedShot.current });
              if (earned) { learnedShot.current = true; giveShotStar.current?.(); }
            }
            if (academy && run) {
              const evidence = assessBackGlass(point.events);
              if (!evidence) academyResult = 'missed';
              else if (run === 'manual' && evidence !== 'command') academyResult = 'no-command';
              else {
                academyResult = recordAcademy(run) ? run : 'not-saved';
                setAcademyProgress(readAcademy());
              }
            }
            const practiceFocus = sportingPractice && !freeRally && rendererLocale.current === 'en' &&
              display.scenario === loadedSetup?.sportingWarmupInitialFeed ? loadedSetup?.sportingWarmupFocus : undefined;
            update({ phase: 'ended', academyRun:undefined, academyResult, authority: 'auto', result: point.result, shots: point.hits, near, far,
              matchWinner: over ? (near > far ? 'near' : 'far') : undefined,
              rehearsalContact: academyShot ? academyShotContact(academyShot,point.events) : shotRehearsal && rehearsalContact(shotRehearsal, point.events),
              firstPracticeContact: rendererLocale.current === 'en' && (shotDrill || sportingPractice && !freeRally) ? firstPracticeContact(point.events) : undefined,
              firstPracticePlacement: englishShotDrill ? firstPracticePlacement(point.events) : undefined,
              practiceTechniqueKph: practiceFocus ? practiceTechniqueContact(point.events, practiceFocus) : undefined,
              wornRacketResult: wornRacketContact(wornRacketModel,point.events),
              ...(reachPrepTest && rehearsal === 'overhead' ? { preparedOverhead:preparedOverheadContact(point.events) } : {}),
              ...(reachPrepTest && (reachPrepWarmup || reachPrepFixed || sportingPractice) ? {rehearsalAimRisk:point.lastRehearsalAimRisk()} : {}),
              ...(sportingPractice ? {sportingPracticeSummary:sportingWarmupSummary(point.events)} : {}),
              pairReply,
              partnerReturner: partnerRole ? partnerWarmupReturn(point.events) : undefined,
              practiceBuildResult: selectedBuild && practiceShotSpeed !== undefined
                ? { shotSpeed: practiceShotSpeed, approachSpeed: practiceApproachSpeed } : undefined });
          }
          if (spectacle) {
            const end: PointEnd = { winner: point.result.winner, fault: point.result.reason === 'service_fault' && !display.set?.winner, key: Boolean(display.criticalBeat),
              game: Boolean(display.gameBeat), set: Boolean(display.set?.winner), hits: point.hits,
              ...(stake && display.set?.winner === 'near' ? { title: titleArt(stake) } : {}) };
            spectacle.end(end, calm());
            if (display.growth) spectacle.compare(display.growth);
            const applause = playback.rushing && !end.title ? undefined : crowdReaction(end);
            audio?.playHush(0);
            if (applause) audio?.playCrowd(applause);
          }
          // Natural closure: the point is scored and frozen; the ball and athletes settle on their own.
          closure = new PointClosure(point);
          closureDoneAt = 0;
          matchIndex += 1;
        }
      }
      if (display.phase === 'ended' && closure) {
        const settling = closure;
        const clubhouseCadence = clubhouseHud && modeRef.current === 'set' && Boolean(disposable?.onFinish);
        const context = {
          ordinaryUnified: Boolean(clubhouseCadence && courtVenue && disposable?.unified && recorder),
          manual: point.inputs.length > 0 || manualState().input,
          fault: Boolean(display.set?.fault), game: Boolean(display.gameBeat), final: Boolean(display.set?.winner),
          changeover: Boolean(display.changeover), pendingSave: Boolean(pendingCheckpoint),
        };
        const complete = () => closurePresentationComplete(settling, context);
        playback.run(elapsed, paceRef.current, () => !complete(), () => { settling.step(); return true; });
        const settled = complete();
        if (settled && !closureDoneAt) closureDoneAt = now;
        const hold = settledPointHoldMs(clubhouseCadence, context.fault, context.game);
        const wait = Math.max(playback.delay(hold), display.mate || display.growth ? MATE_READ_MS : 0);
        // Show the score while the ball settles, and let the current checkpoint finish before the next serve.
        const readyForNext = !display.changeover && settled && !(clubhouseCadence && pendingCheckpoint) &&
          (wait === 0 || now - closureDoneAt > wait);
        if (freeRally && settled && !practiceClock.over && now - closureDoneAt > 500) { practiceOrdinal++; begin(display.scenario, { match: false, keepScore: false }); }
        else if (freeRally && settled && practiceClock.over && !display.practiceOver) update({ practiceOver: true });
        if (readyForNext && modeRef.current === 'match' && !display.matchWinner) {
          begin('reach', { match: true, keepScore: true });
        }
        if (readyForNext && modeRef.current === 'set' && liveSet && !liveSet.winner) {
          begin('reach', { match: false, keepScore: true, set: true });
        }
      }
      if (callUntil && (now >= callUntil || activePartnerCall && !currentPartnerCall(activePartnerCall, {
        live: display.phase === 'live' && !transferred.current && playback.speed === 1 && !playback.rushing && !document.hidden,
        chaser: point.nearPairChaser(), ownAim: point.racketCommitment || aimer.engaged(),
      }))) { activePartnerCall = undefined; callUntil = 0; setCourtCall(undefined); }
      if (rallyReadoutUntil && now >= rallyReadoutUntil) { rallyReadoutUntil = 0; setRallyReadout(undefined); }
      const locale = rendererLocale.current;
      const reducedMotion = reduced.matches;
      const shown = closureFrame(point, closure, display.phase, clubhouseHud);
      if (enhancedCourt && display.phase !== 'paused' && !document.hidden) {
        audio?.ambience(true, Boolean(point.ready && criticalPointStake(display.set)));
      }
      const key = { point, tick: shown.tick, locale, reducedMotion, phase: clubhouseHud ? display.phase : undefined };
      const stirring = Boolean(spectacle && display.phase !== 'paused' && (spectacle.advance(elapsed * 1000), spectacle.moving));
      const unchangedFrame = !stirring && sameVisibleCourtFrame(lastFrame, key) && lastHighContrast === highContrastRef.current;
      const reserveOutput = staminaOutput.current;
      // Pause and court own separate layout slots. Seed a remounted readout
      // even if the frozen canvas has no new frame to paint.
      if (reserveOutput && (!unchangedFrame || !reserveOutput.textContent ||
        reserveOutput.hasAttribute('data-stamina-grid') && reserveOutput.dataset.staminaReady !== 'true') && (staminaMode || careerStamina)) {
        const name = (id:ActorId) => (id === 'alex' ? athleteIdentity?.name : undefined) ?? exhibitionRef.current?.names?.[id] ?? copy[locale].names[id];
        if (reserveOutput.hasAttribute('data-stamina-grid')) {
          syncCourtStaminaReadout(reserveOutput,courtStaminaValues(point.athletes,name), reserveOutput.hasAttribute("data-short-names"));
        } else {
          const values = point.athletes.map(a => `${name(a.id)} ${Math.round((a.staminaV1 ?? 1) * 100)}%`).join(' · ');
          if (reserveOutput.textContent !== values) reserveOutput.textContent = values;
        }
      }
      if (unchangedFrame) return;
      lastFrame = key;
      lastHighContrast = highContrastRef.current;
      // Respect a deliberately selected legacy Path. Landing and Off retain their
      // usual meaning: the floor marker is optional; observed light is not a forecast.
      const flightActive = Boolean(flight && !reducedMotion && (reading.flight==='forecast' || guideRef.current!=='path'));
      const ballGuide = flightActive && (reading.flight==='forecast' || guideRef.current==='path') ? 'off' : guideRef.current;
      const frame = practiceFrame(shown, rehearsal ? 0 : display.near + display.far - Number(Boolean(point.result)), pack, contacts, locale,
        resolveAll(tracker, shown), tracker.ballTrail(shown, visualModeRef.current ? 11 : 9), ballGuide, exhibitionRef.current, visualModeRef.current, Boolean(aimVersion), reducedMotion, experience, continuousCourt, clubhousePresentation, Boolean(renderedVenue), athleteIdentity, premiumVisualStamina);
      const presented = selective ? courtFeel(frame, shown, ballGuide, reducedMotion, wave1Readability, continuousPresentation, ballOnsetContrast, clubhousePresentation, presentationCourt, premiumVisualStamina) : frame;
      const readyServer = readyServiceMarker(clubhouseHud && shown === point && !point.result,
        display.phase, point.ready, point.serve, display.set);
      const readyServeBox = (renderedVenue || manualServiceTest || manualServiceCareer) && shown === point && !point.result &&
        ((manualServiceTest||manualServiceCareer) ? point.hits === 0 : display.phase === 'ready' && point.ready) && point.serve
        ? { server: point.serve.server, deuce: point.serve.deuce, attempt: point.serve.attempt, ...(isMirroredServiceRules(point.racketVersion) ? {serverRelative:true as const} : {}), ...(manualServiceCareer && careerManualServiceWindow(point) ? {manualCareer:true as const} : {}) }
        : undefined;
      const alex=point.athletes[0];
      const a633Reach=reachPrepTest && alex && display.phase==='live' && !point.ready && !point.result &&
        playback.speed===1 && !display.changeover && (!display.cue || display.cue==='takeover') &&
        (display.reachHeld || display.reachPrep==='committed')
        ? buildA633ReachVisual({groundReach:reachOf(alex),preparation:alex.preparation,
            strokePreparation:alex.stroke?.preparation,commandPhase:point.aimCommand?.phase,aimY:point.aimCommand?.aim?.y})
        : undefined;
      const a633ContactRisk=a633ContactRiskVisual({
        active: reachPrepCareer && shown===point && !point.ready && !point.result && !transferred.current,
        phase:display.phase,pace:playback.speed,priority:Boolean(display.changeover || blocksA633SpatialRisk(display.cue)),
        tick:point.tick,visibleAfter:reachPrepVisibleAfter,commandPhase:point.aimCommand?.phase,
        risk:reachPrepCareer ? point.lastRehearsalAimRisk() : undefined,events:point.events,
      });
      const nearPairChaser=nearPairRoleAtCourt({
        enabled:Boolean(manualServiceCareer && premiumVisualStamina && allowCourtContrast && (wholeCourt || !rankedCourt)),
        phase:display.phase,currentFrame:shown===point && !transferred.current,chaser:point.nearPairChaser(),
      });
      // Existing canvas; attribute is a projection for native witnesses, never
      // an alternate authority. No React updates on role motion.
      if (courtCanvas.dataset.pairChaser !== nearPairChaser) {
        if (nearPairChaser) courtCanvas.dataset.pairChaser=nearPairChaser;
        else delete courtCanvas.dataset.pairChaser;
      }
      const earnedCourtGame = display.phase === 'ended' && closure && settledGameForCourt({
        eligible:Boolean(manualServiceCareer && premiumVisualStamina && presentationCourt), held:presented.isHoldingPoint,
        pointWinner:point.result?.winner, gameWinner:display.set?.winner ?? display.gameBeat,
        serviceFault:point.result?.reason === 'service_fault', age:shown.tick-point.tick,
      });
      const firstStage = courtFirstStage(width, height, computeCourtStageRect(width, height, 'Cplus'));
      const hallStage = hall ? courtHallStage(height, firstStage) : firstStage;
      // Keep the far glass at the same height, and give the near end more of the spare portrait floor.
      const stage = enhancedCourt && hall && width < height && hallStage.x <= 0
        ? { ...hallStage, height: hallStage.height + Math.min(24, Math.max(0, height - hallStage.y - hallStage.height - 50)) }
        : hallStage;
      // While the thumb holds an aim, the real rule is played ahead a few times a second: the drawn area is the one the ball gets.
      if (phoneCourt && presented.aimPreview && display.phase === 'live' && point.aimCommand?.phase === 'holding') {
        const held=point.aimCommand.aim;
        if (!foreseen || foreseen.point!==point || point.tick-foreseen.tick>=3 ||
            (reading.range && (held?.x!==foreseen.x || held?.y!==foreseen.y))) {
          const risk=point.foreseeAim();foreseen={point,tick:point.tick,x:held?.x,y:held?.y,...(risk?{risk}:{})};
        }
      } else if (point.aimCommand?.phase !== 'committed' || foreseen?.point !== point) foreseen = undefined;
      const spread = foreseen?.risk && presented.aimPreview ? aimSpread(foreseen.risk) : undefined;
      if (spread) courtCanvas.dataset.aimChance = `${spread.chance.toFixed(2)}${spread.open ? ' open' : ''}`; else delete courtCanvas.dataset.aimChance;
      const camera = spectacle?.view({ actors: presented.actors, ...(readyServer ? { readyServer } : {}) }, stage, width, height, calm()) ?? { zoom: 1, x: 0, y: 0 };
      ctx!.setTransform(dpr * camera.zoom, 0, 0, dpr * camera.zoom, dpr * camera.x, dpr * camera.y);
      const baseDress = spectacle?.dress(presented, calm()) ?? presented;
      const dressed = flightActive && flight ? flight.dress(baseDress, shown, reading.flight) : baseDress;
      const heldAim = spread && foreseen?.risk && presented.aimPreview
        ? {...presented.aimPreview,target:foreseen.risk.aim,spread} : presented.aimPreview;
      const visibleAim = rangeHandoff ? rangeHandoff.apply(shown,heldAim,reducedMotion) : heldAim;
      const rendered = {
        ...dressed,
        aimPreview:visibleAim,
        ...(earnedCourtGame ? {earnedCourtGame} : {}),
        ...(nearPairChaser ? {nearPairChaser} : {}),
        ...(premiumVisualStamina && ballGuide === 'path' && !shown.ready && !shown.result ? { projectedFlightGuide: true as const } : {}),
        ...(a633ContactRisk && !reading.range ? {a633ContactRisk} : {}),
        // The Career World court shows the arc itself, from the strength that also lifts the arm.
        ...(a633Reach && !spectacle ? {a633Reach} : {}),
        ...(phoneCourt && careerStamina ? { energy: Object.fromEntries(shown.athletes.map(a => [a.id, a.staminaV1 ?? 1])) } : {}),
        ...(display.a633Cancelled && a633CancelledAt !== undefined && display.phase === 'live' && !point.result
          ? {a633CancelProgress:(point.tick-a633CancelledAt)/32} : {}),
        ...(readyServer ? { readyServer } : {}),
        ...(readyServeBox ? { readyServeBox } : {}),
        ...(renderedVenue ? { venue: renderedVenue, ordinaryCourtFx: true as const } : {}),
        ...(presentationCourt ? { ordinaryContactReadability: true as const } : {}),
        ...(enhancedCourt && joystick.engaged() && aimer.engaged() ? { quietCourtTags: true as const } : {}),
      };
      if (highlights && modeRef.current === 'set') {
        if (display.phase === 'live') highlights.sample(point.tick, rendered);
        if (display.phase === 'ended' && point.result && highlightedPoint !== point) {
          highlightedPoint = point;
          highlights.sample(point.tick, rendered);
          const clip = highlights.complete(point.events, point.hits, Boolean(display.criticalBeat || display.set?.winner));
          if (clip) setHighlight({ clip, pack, hallArt, stands: new CourtSpectacle(club, undefined, true) });
        }
      }
      renderer.render(ctx!, rendered, pack, width, height, stage, {
        ...(spectacle ? { spectacle: spectacle.layers(dressed, calm(), !reading.range) } : {}),
        ...(hall ? { paintedHall: true, hallArt } : {}), ...(phoneCourt ? {nameplateStage: visibleNameplateStage(stage,width,height,camera)} : {}), locale, reducedMotion, showContactOverlay: false, elapsedSec: shown.tick * STEP, ballNameplateGap, ballNameplateCutout: ballOnsetContrast, highContrastCourt: highContrastRef.current,
      });
      if (enhancedCourt && aimStick.current) {
        const ring = aimStick.current;
        const plate = renderer.heroNameplate;
        const clip = !ring.hidden && plate ? aimNameplateClip(plate, camera, parseFloat(ring.style.left), parseFloat(ring.style.top)) : '';
        if (ring.style.clipPath !== clip) ring.style.clipPath = clip;
      }
      if (audit && auditTick !== point.tick) {
        const trace = (p: PracticePoint) => JSON.stringify({ ...p.replayData(), result: p.result, athletes: p.athletes, ball: p.ball });
        const live = trace(point);
        audit.value = live;
        if (aimVersion) audit.dataset.aim = JSON.stringify({ command: point.aimCommand, preview: frame.aimPreview });
        if (point.result) audit.dataset.replay = String(live === trace(replayPoint(point.replayData())));
        else delete audit.dataset.replay;
        auditTick = point.tick;
      }
    }

    if (careerEntryRef.current && !loaded.current) {
      update({ phase: 'error' });
    } else loadPadelSpritePack(exhibitionRef.current?.equipment).then(loaded => {
      if (abort.signal.aborted) return;
      pack = loaded;
      // Reflect only the actual dressed bank loaded for this frozen court.
      if(loaded.worn?.shorts)courtCanvas.dataset.shortsTier=loaded.worn.shorts;else delete courtCanvas.dataset.shortsTier;
      if(loaded.worn?.shoes)courtCanvas.dataset.shoesTier=loaded.worn.shoes;else delete courtCanvas.dataset.shoesTier;
      if(loaded.modelRacketArt)courtCanvas.dataset.racketModelArt=loaded.modelRacketArt.model;else delete courtCanvas.dataset.racketModelArt;
      if(loaded.appearance)courtCanvas.dataset.appearanceKit=JSON.stringify(Object.fromEntries(Object.entries(loaded.appearance).filter(([,v])=>v).map(([k,v])=>[k,v!.id])));else delete courtCanvas.dataset.appearanceKit;
      update({ phase: 'ready' });
      raf = requestAnimationFrame(render);
      if (personalWarmup) controls.current?.start(sportingPractice ? loadedSetup?.sportingWarmupInitialFeed ?? 'reach' : 'reach');
      else if (academy) controls.current?.stopAcademy();
      else if (modeRef.current === 'match') controls.current?.startMatch();
      else if (modeRef.current === 'set') controls.current?.startSet();
      else if (frozenComparison) controls.current?.start(angleLabActive ? 'coverage' : 'reach');
      // Restore the same recorder and serve as normal, but don't let a loading
      // interruption auto-play it on resolution or on return to the window.
      if (readiness.holdLoadedCourt(display.phase, document.hidden)) pause();
      const byHand = ownSet && readControl() === 'manual';
      const keyPreferred = !byHand && phoneCourt && fastForward && recorder && readKeyPoints() && openingPace.current !== 3;
      const preferredPace = byHand ? 1 : openingPace.current === 3 ? 3 : rememberOrdinarySpeed ? readOrdinarySpeed() : 1;
      const optedIn = openingPace.current === 3;
      openingPace.current = undefined;
      if (preferredPace > 1 && fastForward && (recorder || quickMatch) && display.phase === 'ready' && !disposable?.checkpoint &&
          !transferred.current && !document.hidden) {
        playback.select(preferredPace, manualState());
        if (optedIn && rememberOrdinarySpeed) writeOrdinarySpeed(playback.speed);
        showPacing();
      }
      if (keyPreferred && display.phase === 'ready' && !transferred.current && !document.hidden) { keyOnly = true; paceKeyPoints(); }
      choosePace();
    }).catch(() => {
      if (!abort.signal.aborted) update({ phase: 'error' });
    });

    const options = { signal: abort.signal };
    if (audio) {
      const activate = (event: Event) => {
        if (event.isTrusted) audio.activate();
      };
      document.addEventListener('pointerup', activate, options);
      document.addEventListener('keydown', activate, options);
    }
    if (academy) window.addEventListener('storage', event => {
      if (!isAcademyStorageKey(event.key)) return;
      // A reset on another tab must not leave an in-progress lesson eligible.
      if (event.newValue === null && display.academyRun) controls.current?.stopAcademy();
      setAcademyProgress(readAcademy());
    }, options);
    window.addEventListener('blur', pause, options);
    window.addEventListener('pagehide', pause, options);
    bindCourtOrientationPause(window,window.screen.orientation,ordinaryPauseOwner,pause,abort.signal);
    document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); }, options);
    return () => {
      abort.abort();
      keepScreen?.(false);
      audio?.stop();
      if (matchFeel && hapticsRef.current) vibrate(0);
      audioSession.current = null;
      observer.disconnect();
      joystick.destroy();
      aimer.destroy();
      cancelAnimationFrame(raf);
      controls.current = null;
    };
  }, [ballNameplateGap, ballOnsetContrast, compareAudio, playtest, experience, heldAimAck, clubhouseHud, clubhousePressureCopy, holdOrdinarySettingsLoad, ordinaryPauseOwner, angleLabActive, angleLabSeed, rehearsal, shotRehearsal, selectedBuild, pairPlan, clubExhibition, clubRivalChoices, academy, personalWarmup, partnerRole, rushPractice, wornRacketModel, tunedWarmupPolicy, athleteIdentity, reachPrepTest, reachPrepWarmup, reachPrepFixed, reachPrepRehearsal, reachPrepCareer, sportingPractice, assistedManualTest, acceleratedHandoff, preserveShortMovement, generatedControlCourt, rememberOrdinarySpeed, premiumVisualStamina, manualServiceTest, manualServiceCareer, shotDrill, academyShot, enhancedCourt, contactReadoutCourt, englishShotDrill, scenarioTest, scenarioDemo, matchFeel, visualMatchFeel, ordinaryVisualMatchFeel]);

  useEffect(() => {
    if (compareAudio) audioSession.current?.configure(audioMode, muted ? 0 : volume / 100);
  }, [audioMode, muted, volume, compareAudio]);

  const exhibitionSetup = careerEntry ? loadedSetup?.setup : undefined;
  const rankedLabel=rankedCourt?rankedCourtLabel(rankedCourt,(en,ru)=>locale==='ru'?ru:en):undefined;
  const courtVenuePill = rankedLabel??(activeVenue
    ? (titleFinalVenue
      ? `${locale === 'ru' ? 'Финал титула' : 'Title Final'} · ${venueCourtLabel(titleFinalVenue, locale, false)}`
      : venueCourtLabel(activeVenue, locale, false))
    : undefined);
  const showExitNote = checkpointExit && hud.phase === 'paused' && !menuOpen && !finishing;
  const translated = (en: string, ru: string) => locale === 'ru' ? ru : en;
  const warmupPartnerName=partnerWarmupName(loadedSetup?.setup.partnerId,locale==='ru');
  const regularPracticeHref = '/practice/live?lang=' + locale;
  const pairPlanName = { net_pressure: translated('Net Pressure', 'Давление у сетки'), patient_defense: translated('Defend', 'Защита') };
  const otherPlan = pairPlan === 'net_pressure' ? 'patient_defense' : 'net_pressure';
  const skills = {
    volley: { title: translated('Volley rehearsal', 'Удар с лёта'), launch: translated('Rehearse a volley', 'Потренировать удар с лёта'), goal: translated('Meet the ball before it bounces.', 'Встречайте мяч до отскока.'), made: translated('Alex played a volley', 'Алекс сыграл с лёта') },
    glass: { title: translated('Back-glass rehearsal', 'Игра от заднего стекла'), launch: translated('Rehearse a glass return', 'Потренировать ответ от стекла'), goal: translated('Let the ball rebound off the glass before returning it.', 'Дождитесь отскока от стекла, затем верните мяч.'), made: translated('Alex returned off the glass', 'Алекс вернул мяч после стекла') },
    overhead: { title: translated('Overhead rehearsal', 'Удар над головой'), launch: translated('Rehearse an overhead', 'Потренировать удар над головой'), goal: translated('Get under the high feed for an overhead.', 'Займите позицию под высоким мячом для удара над головой.'), made: translated('Alex played an overhead', 'Алекс сыграл над головой') },
  } satisfies Record<ShotRehearsal, { title: string; launch: string; goal: string; made: string }>;
  const aimRisk = hud.rehearsalAimRisk;
  const riskSize = (value:number) => value.toLocaleString(locale,{maximumFractionDigits:2});
  const showCareerRisk = a633CareerRiskVisible({
    active: reachPrepCareer, phase: hud.phase, pace: pacing.speed, menu: menuOpen,
    priority: Boolean(hud.changeover || hud.gameBeat || hud.set?.fault || hud.set?.winner || finishing), hasRisk: Boolean(aimRisk),
  });
  const riskEdge = aimRisk?.overlapsSideWall && aimRisk.overlapsRearWall ? translated('May cross side and back boundaries', 'Возможен выход за боковую и заднюю границы')
    : aimRisk?.overlapsSideWall ? translated('May cross a side boundary', 'Возможен выход за боковую границу')
    : aimRisk?.overlapsRearWall ? translated('May cross the back boundary', 'Возможен выход за заднюю границу') : undefined;
  const advice = phoneCourt ? aimAdvice(aimRisk) : undefined;
  const buildName = { power: translated('Power build', 'Силовая сборка'), agility: translated('Agility build', 'Сборка на ловкость') };
  const otherBuild = selectedBuild === 'power' ? 'agility' : 'power';
  const paceNumber = (speed: number) => speed.toLocaleString(locale, { maximumFractionDigits: 2, minimumFractionDigits: 2 }) + ' ' + translated('m/s', 'м/с');
  const skill = academyShot==='lob'?{title:'Lob drill',goal:'Let the ball bounce. Hold aim down for a lob.',made:'Alex played a lob'}:academyShot==='smash'?{title:'Smash drill',goal:'Meet the high ball. Hold aim up for a smash.',made:'Alex played a smash'}:shotRehearsal && skills[shotRehearsal];
  const a633OverheadHelp = reachPrepTest && rehearsal === 'overhead' ? translated(
    'High ball: move into position, then hold your aim. The incoming ball decides the shot.',
    'Высокий мяч: займите позицию и удерживайте прицел. Тип удара зависит от мяча.',
  ) : undefined;
  const rehearsalHelp = scenarioTest && shotDrill ? scenarioDemo ? 'Watch. Do not touch the court.' : `Aim on the ${aimOnLeft ? 'left' : 'right'}. ${lessonLine(shotDrill,scenarioLevel,'how')}` : shotDrill ? `Aim on the ${aimOnLeft ? 'left' : 'right'}. Hold through the first hit.` : a633OverheadHelp ?? (pairPlan ? translated('Watch where Mateo covers when the opponents hit back. Try both team plans on the same feed.',
    'Посмотрите, где страхует Матео при ответе соперников. Сравните оба плана на одном мяче.') : skill && skill.goal + ' ' + translated('First contact counts. Aim on the right or watch Auto.', 'Считается первый удар. Прицельтесь справа или наблюдайте за автоигрой.'));
  const courtName = (name: string) => enhancedCourt ? firstCourtName(name) : name;
  const courtPair = (name: string) => enhancedCourt ? courtPairNames(name) : name;
  const returnName = (actor: ActorId) => courtName(glassReturnName(loadedSetup, actor, translated));
  const nearName = exhibitionSetup ? (athleteIdentity?.name ?? exhibitionSetup.athletes[0].name) + ' & ' + exhibitionSetup.athletes[1].name : t.near;
  const playerLabel = (actor: keyof typeof t.names) =>
    courtName((actor === 'alex' ? athleteIdentity?.name : undefined) ?? exhibition?.names?.[actor] ?? t.names[actor]);
  const farName = exhibitionSetup?.rivalName ?? t.far;
  const exhibitionNote = translated('Exhibition · no career rewards', 'Показательный сет · без наград карьеры');
  const clubExhibitionLabel = clubExhibition ? quickMatch ? 'Friendly set' : disposable?.loaded.veteranClubExhibitionV1===1 ? translated('Veteran exhibition · No rewards','Ветеранский сет · Без наград') : clubRivalChoices
    ? translated('Exhibition · Rival lob trial · No rewards', 'Показательный сет · Защитная свеча · Без наград')
    : translated('Exhibition · No rewards', 'Показательный сет · Без наград') : undefined;
  const score = disposable?.playtest || hud.set?.winner === 'near' ? `${hud.near}–${hud.far}` : `${hud.far}–${hud.near}`;
  const available = hud.phase !== 'loading' && hud.phase !== 'error';
  const live = hud.phase === 'live' || hud.phase === 'ready';
  // One header button. Settings live in the pause menu; where nothing can be paused
  // (loading, set over) the same place opens them directly.
  const canPause = available && !(hud.phase === 'ended' && (!disposable?.onFinish || Boolean(hud.set?.winner)));
  const toggleMenu = () => {
    if (!menuOpen) {
      if (holdOrdinarySettingsLoad) {
        if (controls.current) controls.current.pauseForSettings();
        else if (hud.phase === 'loading') settingsBeforeCourtControls.current = true;
      } else if (pauseForCourtSettings(hud.phase, Boolean(clubhouseHud && disposable?.onFinish && !hud.set?.winner))) {
        controls.current?.togglePause();
      }
    }
    setMenuOpen(o => !o);
  };
  const goldenPoint = clubhouseHud && Boolean(hud.set?.golden) &&
    (live || hud.phase === 'paused') && !finishing;
  const criticalStake = (showPointStakes || enhancedCourt) && (live || hud.phase==='paused') && !finishing ? criticalPointStake(hud.set) : undefined;
  const criticalLabel = criticalStake && (criticalStake.kind==='set' ? rankedChampionshipPoint(rankedCourt,criticalStake.side,translated) ?? (titleFinalVenue ? criticalStake.side==='near'?translated('Title point','Титул-бол'):translated('Rival title point','Титул-бол соперников') :criticalPointLabel(criticalStake,translated)) : phoneCourt && criticalStake.kind==='golden' && locale !== 'ru' ? DECIDING : criticalPointLabel(criticalStake,translated));
  const authority = live && hud.authority === 'auto' && hud.manualShot ? 'shot' : hud.authority;
  const recoveryActor = renderedVenue && hud.cue === 'recovery' ? hud.glassActor : undefined;
  const shotCueActor = renderedVenue && (hud.cue === 'lob' || hud.cue === 'bandeja' || hud.cue === 'smash') ? hud.shotActor : undefined;
  const showIntentInMode = !(clubhouseHud && isResolvedSwingCue(hud.cue));
  const handoff = manualHandoffReadout({ clubhouse: clubhouseHud, manualOnly: alone, phase: hud.phase, authority,
    speed: pacing.speed, speedEnabled: fastForward, cue: hud.cue, aimLabel: hud.aimLabel, racketPending: hud.manualShot });
  // Before service contact, the kernel fixes every athlete's position. A left thumb
  // is accepted for the following rally, not evidence that the server is moving.
  const englishCareerCourt = phoneCourt && ownSet && locale === 'en';
  // The court of the set is named before its first point only; later points keep one short line over the court.
  const firstPoint = Boolean(hud.set?.games.every(g => g === 0) && hud.set.points.every(p => Number(p) === 0));
  const idleLabel = englishCareerCourt && control !== 'manual' ? idleCourtControlLabel(control) : t.auto;
  const modeLabel = hud.phase === 'paused' ? t.paused : manualServiceCareer && hud.manualServeWindow && authority==='manual'
    ? hud.aimLabel ?? translated('Auto serve','Автоподача') : handoff.takeover ? t.takeover : authority === 'manual' ? translated('Manual move', 'Движение вручную')
    : live && showIntentInMode && hud.aimLabel ? hud.aimLabel : authority === 'shot' ? translated('Manual shot', 'Удар вручную') : idleLabel;
  const showFastTouchHint = fastAutoTouchHint({
    eligible: clubhouseHud && (disposable?.loaded.setup.champion === false || Boolean(titleFinalVenue)),
    phase: hud.phase, authority, speed: pacing.speed, speedEnabled: fastForward,
    blocked: pacing.locked || menuOpen || Boolean(hud.set?.winner), cue: hud.cue, aimLabel: hud.aimLabel,
  });
  const guidance = englishCareerCourt && control === 'assisted' ? `Drag on the ${aimOnLeft ? 'right' : 'left'} to move. Release for auto help.` : alone && locale === 'en' ? `Drag on the ${aimOnLeft ? 'right' : 'left'} to move. Lift your thumb to stop.` : aimOnLeft
    ? translated('Drag on the right to move. Release for Auto.','Ведите справа для движения. Отпустите для автоигры.')
    : translated('Drag on the left to move. Release for Auto.', 'Ведите слева для движения. Отпустите для автоигры.');
  const zoneGuide = experience && disposable?.aimVersion === HELD_FAMILY_V2;
  const guideVisible = playtest && live && (hud.firstPoint || (zoneGuide && hud.phase==='ready')) && authority==='auto' && !pacing.locked;
  const ownServiceGuide = Boolean(zoneGuide && manualServiceCareer && hud.manualServeWindow && guideVisible);
  // Keep the same two accepted gestures across the career, not just the three-point opener.
  // Later Auto-only sets stay quiet; the player can explicitly request the missing hint.
  const teaching = phoneCourt && Boolean(playtest && zoneGuide);
  const teachableRally = !englishCareerCourt || canTeachCourtGesture({ phase: hud.phase, serving: Boolean(hud.manualServeWindow), menu: menuOpen,
    result: Boolean(hud.result || hud.set?.winner), changeover: Boolean(hud.changeover) });
  const madeTouch = !live || !teachableRally || hud.manualServeWindow || menuOpen || hud.set?.winner ? undefined
    : hud.aimHolding || authority === 'shot' ? 'aim' : authority === 'manual' && !stick.current?.hidden ? 'run' : undefined;
  useEffect(() => { if (teaching && madeTouch) setTriedManual(true); }, [teaching, madeTouch]);
  const firstTouch = useFirstTouch(teaching, madeTouch);
  // Auto keeps the court clean. The first match in the other modes still teaches both gestures, one after the other.
  const showTactileIntro = !enhancedCourt || touchTips === true || control !== 'auto';
  const touchTipsOpen = showTactileIntro && touchLessonVisible(hud.set?.format, touchTips, triedManual);
  const touchVisible = teaching && touchTipsOpen && live && teachableRally && !hud.manualServeWindow && !menuOpen && !hud.set?.winner && Boolean(firstTouch.show || firstTouch.done);
  const firstAimInvitation = englishCareerCourt && control!=='manual' && teaching && live && !menuOpen && !pacing.locked &&
    authority==='auto' && !touchVisible && !hud.set?.winner && !hud.changeover &&
    (hud.phase==='ready'||hud.phase==='live') ? firstSetAimCue(disposable?.loaded.setup.seq,touchTips,triedManual,aimOnLeft,control) : undefined;
  const catalogueLegend = !ownServiceGuide && manualTechniqueLegend(disposable?.loaded.setup.manualServiceCareerV1,
    disposable?.loaded.setup.techniqueLoadoutV1,Boolean(rankedCourt) && !wholeCourt,locale==='ru');
  const serviceGestureHelp = aimOnLeft
    ? translated(`Auto serves without a touch. To serve yourself, drag on the left${phoneCourt ? '' : ' and hold until contact'}. Aim left or right; up for pace, down for safety.`,
      'Авто подаст без касания. Чтобы подать самому, потяните слева и держите до удара. Влево или вправо для направления, вверх для скорости, вниз для надёжности.')
    : translated(`Auto serves without a touch. To serve yourself, drag on the right${phoneCourt ? '' : ' and hold until contact'}. Aim left or right; up for pace, down for safety.`,
    'Авто подаст без касания. Чтобы подать самому, потяните справа и держите до удара. Влево или вправо для направления, вверх для скорости, вниз для надёжности.');
  const fixedCourtPreferenceNote = courtPreferenceNotice(localCourtPreferences,
    { aimOnLeft: prefersAimOnLeft, highContrast: highContrastCourt },
    { aimLayout: touchLayoutEnabled, contrast: allowCourtContrast }, translated);
  const firstCourtPreferenceNote = hud.firstPoint ? fixedCourtPreferenceNote : undefined;
  const holdAimGuide = zoneGuide && (inc2Enabled() || clubhousePressureCopy);
  const showAimHoldCue = heldAimHoldCue({
    ordinaryClubhouse: Boolean(renderedVenue),
    heldAimMode: holdAimGuide,
    phase: hud.phase,
    authority,
    aimHolding: Boolean(hud.aimHolding),
    cue: hud.cue,
  });
  const priority = liveReadoutPriority(hud.cue,
    Boolean(hud.aimLabel && (authority === 'manual' || clubhouseHud && hud.cue === 'softAngle')),
    clubhouseHud, showAimHoldCue);
  const showRallyCounter = liveRallyCounterVisible({
    ordinaryClubhouse: Boolean(renderedVenue), phase: hud.phase, shots: hud.shots, priority,
    aimLabel: hud.aimLabel, showAimHoldCue, releaseHint: handoff.releaseHint, cue: hud.cue,
  });
  const reachPrepReadout = reachPrepTest ? visibleReachPrepCue({
    phase: hud.phase, pace: pacing.speed, cue: hud.reachPrep, priority,
    hold: showAimHoldCue, release: handoff.releaseHint, fastTouch: showFastTouchHint,
    rallyCounter: showRallyCounter, changeover: Boolean(hud.changeover), menu: menuOpen,
  }) : undefined;
  const reachHeld = reachPrepTest && hud.reachHeld && hud.phase === 'live' && pacing.speed === 1 &&
    !menuOpen && !hud.changeover && !showFastTouchHint && !handoff.releaseHint && priority !== 'cue';
  const reachHeldText = hud.reachAim === 'lob' ? translated('Lob', 'Свеча')
    : hud.reachAim === 'pressure' ? translated('Pressure', 'Давление') : undefined;
  const reachMeter = reachHeld && hud.reachLevel !== undefined && <meter className="live-reach-preparation-meter"
    data-testid="a633-preparation-meter" min={0} max={10} value={hud.reachLevel}
    aria-label={translated('Shot preparation, not power', 'Подготовка удара, не сила')} />;
  const reachPrepText = {
    preparing: translated('Preparing return', 'Подготовка ответа'),
    committed: translated('Swing committed', 'Замах начат'),
    contact: translated('Ball reached', 'Контакт с мячом'),
  };
  const moveSlowed = reachHeld && hud.a633MoveSlowed;
  const moveSlowedText = translated('Movement slowed', 'Движение замедлено');
  const pressureIntentInCopy = reachPrepCareer || heldAimAck || clubhousePressureCopy;
  const appliedTechniqueMeta = hud.cue === 'appliedTechnique' ? techniqueCourtCueMeta(hud.appliedTechnique) : undefined;
  const holdAim = translated('Hold aim until contact', 'Держи прицел до удара');
  const swing = aimOnLeft
    ? (reachPrepTest ? translated(phoneCourt ? 'Left: tap to swing. Drag to aim, then let go: the aim stays until the hit. Tap to drop it.' : 'Left: tap to swing. Drag to prepare and aim. Return to center before the swing to cancel.',
      'Слева: касание — удар. Ведите, чтобы подготовить и направить удар. Вернитесь в центр до замаха, чтобы отменить.')
      : translated('Left: tap to swing or drag to aim. Hold until contact.', 'Слева: коснитесь для удара или ведите для прицела. Держите до контакта.'))
    : reachPrepTest
    ? translated(phoneCourt ? 'Tap to swing. Drag to aim, then let go: the aim stays until the hit. Tap to drop it.' : 'Tap to swing. Drag to prepare and aim. Return to center before the swing to cancel.',
        'Касание — удар. Ведите, чтобы подготовить и направить удар. Вернитесь в центр до замаха, чтобы отменить.')
    : holdAimGuide
    ? pressureIntentInCopy
      ? translated('Right: tap to swing. Aim ↑ for pressure or ↓ for a lob. Hold your aim until contact. Ease to center for short.', 'Справа: касание — замах. Для давления ведите вверх, для свечи — вниз. Держите прицел до удара. К центру — короче.')
      : translated('Right: tap to swing. Drag ↑ for drive or ↓ for lob, and hold your aim until contact. Ease to center for short.', 'Справа: тап — удар. Веди ↑ для драйва или ↓ для свечи и держи прицел до удара. К центру — короче.')
    : disposable?.aimVersion
    ? translated('Right: tap to swing, ↑ drive, ↓ lob. Ease to center for short.', 'Справа: тап — удар, ↑ драйв, ↓ свеча. К центру — короче.')
    : translated('Tap on the right to swing or hold to aim.', 'Справа коснитесь для удара или удерживайте для прицела.');
  // A first fault ends a PracticePoint, not a scored LiveSet point. Use the
  // non-scoring result copy in both HUDs.
  const feedbackLine = (playtest || hud.set?.fault === 'fault' || hud.result?.serviceFence) && hud.result ? pointFeedback(hud.result, hud.terminal, hud.set?.fault, enhancedCourt && exhibition?.names ? Object.fromEntries(Object.entries(exhibition.names).map(([id, name]) => [id, courtName(name)])) : exhibition?.names ?? {}, courtPair(farName), phoneCourt ? pointWords(translated) : translated,
    clubhouseHud && hud.cue === 'recoveryWin',hud.decisiveContact,hud.errorContact) : undefined;
  const outcomeSurface = pointOutcomeSurface({ clubhouse: clubhouseHud, canPause: Boolean(disposable?.onFinish),
    result: Boolean(hud.result), finishedSet: Boolean(hud.set?.winner), phase: hud.phase,
    menu: menuOpen, finishing: Boolean(finishing) });
  const pauseBrief = hud.phase === 'paused' && !menuOpen && !finishing && hud.set && !hud.set.winner
    ? frozenCourtBrief(clubhouseHud && Boolean(disposable?.onFinish), loadedSetup, translated, hud.changeoverPlan) : undefined;
  const pausePartner = frozenCourtPartner(Boolean(pauseBrief), loadedSetup);
  const ordinaryRecordedCourt = clubhouseHud && checkpointExit && Boolean(disposable?.unified) && !clubExhibition;
  const announceSettledScore = competitionReadout || (ordinaryRecordedCourt && disposable?.loaded.setup.champion === false &&
    disposable.loaded.setup.bo3Leg === undefined);
  const titleId = hud.set?.winner === 'near' && phoneCourt && disposable?.onFinish && !disposable.kind ? titleAtStake(disposable.loaded.setup, ownedTitles()) : undefined;
  const titleWord = titleId && (titleId.startsWith('club') ? translated('Title won', 'Титул взят') : translated('Cup won', 'Кубок взят'));
  const scoreSides = frozenScoreSides(ordinaryRecordedCourt, loadedSetup, translated('You', 'Вы'));
  const frozenCast = (hud.changeover || hud.set?.winner) && frozenCourtCast(
    Boolean(ordinaryRecordedCourt && courtVenue), loadedSetup, athleteIdentity) ||
    ((hud.changeover||hud.set?.winner)&&frozenRankedCourtCast(Boolean(ordinaryRecordedCourt&&rankedCourt?.generated),loadedSetup,athleteIdentity));
  const threePoints = hud.set?.format === 'points3';
  const pointsName = threePoints ? translated('First to 3', 'До 3 очков') : hud.set?.tieBreak ? t.tieBreakWord
    : goldenPoint ? translated('Golden point, winner takes the game', 'Золотое очко, победитель берёт гейм')
    : translated('Points', 'Очки');
  const spokenScore = threePoints && hud.set ? `${pointsName} ${hud.set.winner ? `${hud.near}–${hud.far}` : hud.set.points.join('–')}` : `${translated('Games', 'Геймы')} ${hud.near}–${hud.far}${
    hud.set && !hud.set.winner ? `, ${pointsName} ${hud.set.points.join('–')}` : ''}`;
  const resultStage = courtResultStage({ eligible: ordinaryRecordedCourt && Boolean(scoreSides),
    winner: Boolean(hud.set?.winner), rewardReady: Boolean(disposable?.rewardReady), phase: hud.phase,
    recovering: Boolean(finishing || menuOpen || disposable?.notice) });
  const compactResultHandoff = phoneCourt && Boolean(resultStage && scoreSides);
  const settledOutcome = announceSettledScore
    ? ordinaryLiveOutcome({ feedback: feedbackLine, setWinner: hud.set?.winner, resultStage, format: hud.set?.format }, translated)
    : undefined;
  const tournamentBeat=competitionReadout && hud.phase==='ended' && hud.set?.fault!=='fault'
    ? competitionBeat(hud.criticalBeat,hud.gameBeat,hud.set?.winner,translated) : undefined;
  // One stable score owner. Cue/aim changes and animation frames do not mutate
  // its text. A first fault remains unscored and a stale save is not an outcome.
  const spokenOutcome=competitionReadout ? (!finishing && !menuOpen &&
    (settledOutcome || criticalLabel) ? [tournamentBeat,settledOutcome ?? criticalLabel].filter(Boolean).join('. ') : undefined) : settledOutcome;
  function toggleCourtSound() {
    const enabled = !feedback;
    // Resume within the trusted gesture; effects may run too late on phones.
    audioSession.current?.configure('court', enabled ? 0.72 : 0);
    if (enabled) audioSession.current?.activate();
    setFeedback(enabled);
    disposable?.onExplicitFeedback?.(enabled);
  }
  function setCourtHaptics(enabled: boolean) {
    if (!canBuzz()) return;
    hapticsRef.current = enabled;
    setHaptics(enabled);
    writeComfort({ ...readComfort(), buzz: enabled });
    if (!enabled) vibrate(0);
  }
  const restart = (scenario: SportingWarmupFeed) => { setMenuOpen(false); controls.current?.start(scenario); };
  const introSetup = matchFeel && disposable && !disposable.kind && !disposable.checkpoint ? disposable.loaded.setup : undefined;
  const showIntro = useSetIntro(introSetup && introKey(introSetup),
    (hud.phase === 'ready' || hud.phase === 'live') && Boolean(hud.set) && firstPoint,
    menuOpen || Boolean(finishing || hud.result || hud.changeover || hud.aimHolding || hud.manualShot || control !== 'manual' && hud.authority !== 'auto'));
  const reason: Reason | undefined = visualMatchFeel && hud.result && outcomeSurface === 'court' && !hud.changeover
    ? { word: pointReasonWord(hud.result, hud.terminal, hud.set?.fault), won: hud.result.winner === 'near', fault: hud.set?.fault === 'fault' } : undefined;
  const lingeringReason = useReasonLinger(reason, menuOpen || Boolean(finishing || hud.changeover || hud.set?.winner) || hud.phase === 'paused');
  const equipmentTag = visualMode === 'premium-v1' && exhibition?.equipment
    ? `${exhibition.equipment.racket}:${exhibition.equipment.jersey}:${exhibition.equipment.overgrip}:${exhibition.equipment.wristband}`
    : undefined;
  const careerStaminaReadout = careerStamina && !menuOpen && !finishing && !hud.set?.winner
    ? <div className="unified-stamina unified-stamina-career" data-premium-stamina={premiumVisualStamina || undefined}>
        {englishCareerCourt && hud.phase === 'paused' ? (
          <div className="cn-pause-stamina-head" data-testid="pause-stamina-head">
            <strong>Stamina</strong>
            <span className="cn-pause-team-key" aria-hidden="true"><i data-team="near" />You · <i data-team="far" />Rivals</span>
          </div>
        ) : (
          <strong className={premiumVisualStamina ? 'sr-only' : undefined}>{translated('Stamina', 'Выносливость')}</strong>
        )}{' '}
        <output aria-live="off" ref={staminaOutput} data-testid="unified-stamina" data-short-names={englishCareerCourt && hud.phase === "paused" || undefined} data-stamina-grid={premiumVisualStamina || undefined} aria-label={translated('Match stamina by athlete', 'Выносливость по спортсменам')}>
          {premiumVisualStamina && STAMINA_ACTORS.map(id=><span key={id} data-stamina-actor={id} data-team={id==='alex'||id==='mateo'?'near':'far'}>
            <span className="live-stamina-values"><span data-stamina-name title={playerLabel(id)}>{englishCareerCourt && hud.phase === "paused" ? playerLabel(id).trim().split(/\s+/,1)[0] : playerLabel(id)}</span><span data-stamina-value>—</span></span>
            <meter min={0} max={100} value={0} aria-label={playerLabel(id)} />
          </span>)}
        </output>
      </div>
    : null;
  const suggestedPlan = unifiedAgency && !careerWorldPage() && hud.changeover
    ? (premiumVisualStamina ? hud.changeover.advice?.plan : observedTacticalOption(hud.changeover.readout, hud.changeover.activeStyle,hud.agencyScout)) : undefined;
  const compactControlMenu = phoneCourt && ownSet && locale === 'en';
  const thumbLayoutControl = menuOpen && touchLayoutEnabled && <fieldset className="live-practice-sound">
          <legend>{phoneCourt && locale === 'en' ? 'Left-handed aim' : translated('Touch controls','Сенсорное управление')}</legend>
          <button type="button" role="switch" className={englishCareerCourt ? "road10-thumb-switch" : undefined} data-testid="court-aim-left-switch"
            aria-label={phoneCourt && locale === 'en' ? 'Left-handed aim' : translated('Aim with left thumb','Прицел левым пальцем')} aria-checked={aimOnLeft}
            onClick={() => {
              const next=!aimOnLeft;
              aimOnLeftRef.current=next;
              setPrefersAimOnLeft(next);
              writeAimOnLeft(next);
            }}>
            {aimOnLeft ? translated('Aim: left · Move: right','Прицел слева · Ход справа')
              : translated('Move: left · Aim: right','Ход слева · Прицел справа')}
          </button>
        </fieldset>;
  const visualSettings = menuOpen && <>
        <fieldset><legend>{t.guide}</legend>
          {(['off', 'landing', 'path'] as const).map(g => <button key={g} type="button" aria-pressed={guide === g} onClick={() => setGuide(g)}>{t.guideNames[g]}</button>)}
        </fieldset>
        <fieldset><legend>{t.moments}</legend>
          {(['restrained', 'enhanced'] as const).map(m => <button key={m} type="button" aria-pressed={moments === m} onClick={() => setMoments(m)}>{t.momentNames[m]}</button>)}
        </fieldset>
  </>;
  return (
    <main className="live-practice"
      data-career-world={careerWorldPage() || undefined}
      data-closed-alpha-live={clubhouseHud && disposable?.unified && !personalWarmup &&
        typeof window !== 'undefined' && careerLifeEnabled(window.location) || undefined}
      data-manual-service-career={manualServiceCareer || undefined} data-manual-service-test={manualServiceTest || undefined} data-assisted-manual={assistedManualTest || undefined} data-accelerated-handoff={assistedManualTest && acceleratedHandoff || undefined} data-ranked-court-stage={rankedCourt?.tier} data-ranked-court-round={rankedCourt?.final?'final':rankedCourt?.tier==='league'?undefined:rankedCourt?'semi':undefined} data-ordinary-court-fx={Boolean(renderedVenue) || undefined} data-live-signal-clarity={ordinarySignalClarity || undefined} data-a633={reachPrepTest || undefined} data-a633-scenario={reachPrepTest ? rehearsal : undefined} data-a633-law={reachPrepFixed ? 'pilot' : reachPrepWarmup ? 'current' : reachPrepCareer ? 'career-test' : undefined} data-athlete-kit-color={athleteIdentity?.kitColor === 'original' ? undefined : athleteIdentity?.kitColor} data-title-final-court={Boolean(titleFinalVenue) || undefined} data-playtest={playtest || undefined} data-experience={experience || undefined} data-premium2={disposable?.premium2 || undefined} data-premium-hud={premiumHud || undefined} data-ux-direction={clubhouseHud ? 'clubhouse' : undefined} data-alpha-art={disposable?.loaded.setup.unifiedAlphaV1===1 || undefined} data-aim-version={rehearsal ? HELD_FAMILY_V2 : disposable?.aimVersion} lang={locale} data-phase={hud.phase} data-speed={fastForward ? pacing.speed : undefined} data-visual={visualMode} data-equipment={equipmentTag} data-menu={menuOpen} data-exhibition={careerEntry && !disposable || undefined} data-wave3={physicalCandidate ? racketVersion : undefined} data-soft-angle-a1={angleLabActive ? angleLab : undefined} data-volley-rehearsal={rehearsal === 'volley' || undefined} data-rehearsal={rehearsal} data-academy={academy || undefined} data-shot-drill={shotDrill} data-academy-journey={scenarioTest || undefined} data-academy-level={scenarioTest ? scenarioLevel : undefined} data-quick-match={quickMatch || undefined} data-court-feel={enhancedCourt || undefined} data-academy-run={hud.academyRun} data-own-warmup={personalWarmup || undefined} data-partner-warmup={partnerRole}>
      {announceSettledScore && <OrdinaryLiveAnnouncement outcome={spokenOutcome} score={spokenScore} />}
      {showHighlight && highlight && <CourtHighlight {...highlight}
        reduced={window.matchMedia('(prefers-reduced-motion: reduce)').matches}
        close={() => { setShowHighlight(false); highlightTrigger.current?.focus(); }} />}
      <div className="live-practice-court" inert={Boolean(finishing) || (clubhouseHud && menuOpen)} data-testid="live-practice-court" data-decisive={enhancedCourt && criticalStake ? criticalStake.side : undefined} ref={surface} aria-label={t.arena}>
        <canvas ref={canvas} aria-hidden="true" />
        <div className="live-practice-stick" ref={stick} hidden aria-hidden="true" />
        <div className="live-practice-stick live-practice-aim" ref={aimStick} hidden aria-hidden="true" />
        <div className="live-practice-hud-stack">
          {staminaMode && <div className="unified-stamina">
            <strong>{manualServiceTest ? translated('Manual service TEST · no rewards or save', 'Ручная подача TEST · без наград и сейва') : translated('Practice only · no rewards', 'Тренировка · без наград') + ' · E' + (staminaMode === 'control' ? '—' : staminaMode)}</strong>
            <output aria-live="off" ref={staminaOutput} data-testid="unified-stamina" aria-label={translated('Match stamina by athlete', 'Выносливость по спортсменам')} />
          </div>}
        <header className="live-practice-top" data-selective={selective || undefined}>
          <a href={disposable ? location.pathname + location.search : (rehearsal ? regularPracticeHref : locale === 'ru' ? '/?lang=ru' : '/')}
            onClick={disposable && (event => { event.preventDefault(); if (controls.current) controls.current.back();
              else if (!transferred.current) disposable.onBack(); })}
            aria-describedby={showExitNote ? 'inc2-exit-note' : undefined}
            aria-label={clubhouseHud && checkpointExit && !hud.set?.winner && (live || hud.phase === 'ended' || hud.phase === 'paused')
              ? translated('Pause and leave options', 'Пауза и варианты выхода') : personalWarmup ? disposable.returnTo==='racket-choice' ? translated('Back to racket choice', 'К выбору ракетки') : disposable.returnTo==='partner-choice'?translated('Back to partner choice','К выбору напарника'):translated('Back to Matchday', 'К подготовке матча') : clubExhibition ? quickMatch ? 'Back to Play' : translated('Back to rival profile', 'К профилю соперников') : disposable?.returnSurface === 'cup' ? translated('Back to Cup', 'К кубку') : rehearsal ? translated('Back to practice', 'К тренировке') : t.back}><ArrowLeft size={18} aria-hidden="true" /></a>
          {pairPlan || skill || partnerRole || sportingPractice ? <div className="live-practice-rehearsal-title">{partnerRole
            ? translated(`Practice with ${warmupPartnerName}`, `Тренировка в паре: ${warmupPartnerName}`)
            : freeRally ? (locale === 'en' ? 'General practice' : 'Practice rally') : sportingPractice ? projectedSportingRole ? translated(`Practice with ${projectedSportingPartnerName}`,`Тренировка: ${projectedSportingPartnerName}`) : translated('Your current build · practice','Текущая сборка · тренировка') : personalWarmup && !contactDrill ? translated('Your athlete · warm-up', 'Разминка своим атлетом') : pairPlan ? pairPlanName[pairPlan] : shotDrill ? (scenarioTest ? SHOT_NAME[shotDrill] + ' · ' + (scenarioDemo?'Watch Auto':SCENARIO_STAGE_NAME[scenarioLevel]) : SHOT_NAME[shotDrill]) : skill && skill.title}
            <small>{freeRally ? 'No score' : sportingPractice ? (hud.scenario==='glass' ? translated('Back-glass feed · ','Мяч от стекла · ') : hud.scenario==='coverage' ? translated('High-ball feed · ','Высокий мяч · ') : hud.scenario==='chase'?translated('Chase the wide ball · ','Догоните широкий мяч · '):hud.scenario==='volley'?translated('Net volley · ','Удар с лёта у сетки · '):projectedSportingRole==='cover'?translated('Partner returns · ','Принимает напарник · '):translated('Return of serve · ','Приём подачи · ')) : selectedBuild ? buildName[selectedBuild] + ' · ' : ''}{!freeRally && (shotDrill?(scenarioTest ? scenarioDemo?'Watch only · no stars':lessonLine(shotDrill,scenarioLevel,'court') : SHOT_HOW[shotDrill]):reachPrepFixed ? translated('Pilot · no rewards', 'Тест · без наград') : translated('No rewards', 'Без наград'))}</small></div> : <div className="live-practice-score" data-club-exhibition={clubExhibition || undefined} role={announceSettledScore ? 'group' : 'status'} aria-label={`${clubExhibitionLabel ? clubExhibitionLabel + ' · ' : ''}${translated('Your pair', 'Ваша пара')} (${nearName}) ${hud.near}, ${farName} ${hud.far}${(selective || premiumHud || announceSettledScore) && hud.set
            ? `, ${pointsName} ${hud.set.points.join('–')}` : ''}`}>
            {clubExhibitionLabel && <small className="live-club-exhibition-label" data-testid="live-club-exhibition-label">{clubExhibitionLabel}</small>}
            {premiumHud ? <PremiumScore paired={clubhouseHud} beat={clubhouseHud ? scoreBeat(hud.phase, hud.set, hud.result?.winner, hud.gameBeat) : undefined}
              serving={enhancedCourt && hud.set && !hud.set.winner ? servingSide(hud.set.server) : undefined}
              careerRival={englishCareerCourt && loadedSetup?.source === 'career' && !rankedCourt && !clubExhibition}
              own={scoreSides ? courtPair(scoreSides.own) : translated('You', 'Вы')} opponent={scoreSides?.opponent ? courtPair(scoreSides.opponent) : enhancedCourt ? courtPair(farName) : undefined} games={threePoints && hud.set && !hud.set.winner ? [Number(hud.set.points[0]), Number(hud.set.points[1])] : [hud.near, hud.far]} until={threePoints ? translated('First to 3', 'До 3 очков') : undefined}
              points={hud.set && !threePoints ? { values: hud.set.points, label: hud.set.tieBreak ? translated('TB', 'ТБ') : goldenPoint ? translated(phoneCourt ? DECIDING_SHORT : 'GP', 'ЗО') : translated('Pts', 'Очки'), tieBreak: hud.set.tieBreak, golden: goldenPoint } : undefined} />
              : <>
                <span className="live-practice-own-score">
                  <small aria-hidden="true">{translated('You', 'Вы')}</small>{hud.near}
                </span><i aria-hidden="true">–</i><span>{hud.far}</span>
                {hud.set && <small className="live-practice-points" data-tie={hud.set.tieBreak}>{hud.set.tieBreak ? (playtest ? translated('TB ', 'ТБ ') : t.tieBreakWord + ' ') : ''}{hud.set.points[0]}–{hud.set.points[1]}</small>}
              </>}
            {!playtest && <div data-mode={hud.authority} className="live-practice-authority" aria-label={hud.authority === 'auto' ? t.auto : t.manual}>
              <i aria-hidden="true" />{hud.authority === 'auto' ? '' : t.manual}
            </div>}
          </div>}
          <div className="live-practice-tools">
            {fastForward && !alone && <button type="button" className="live-practice-speed" data-testid="match-speed" data-speed={pacing.key ? 'key' : pacing.speed}
              disabled={!available || pacing.locked} aria-describedby="live-practice-speed-help"
              aria-label={pacing.locked ? t.speedLocked : pacing.key ? translated('Key points only: ordinary points pass quickly, key points play at 1×. Switch to 2×', 'Только важные очки: обычные проходят быстро, важные идут на 1×. Переключить на 2×')
                : phoneCourt && !quickMatch && pacing.speed === 1 ? translated('Auto speed 1×. Switch to key points only', 'Скорость авто 1×. Переключить на важные очки') : t.speedNext(pacing.speed)}
              onClick={() => controls.current?.cycleSpeed()}>{pacing.key ? <FastForward size={19} aria-hidden="true" /> : <>{pacing.speed}×</>}</button>}
            {pacing.key && !menuOpen && hud.phase !== 'paused' && !hud.set?.winner && <button type="button" className="cw-key-points" data-testid="cw-key-points" data-now={pacing.speed === 1 || undefined}
              onPointerDown={() => controls.current?.takeControl()} onClick={() => controls.current?.takeControl()}>
              <span>{pacing.speed === 1 ? translated('Take control', 'Берите игру') : translated('Key points · play all', 'Важные очки')}</span></button>}
            {canPause ? <button type="button" ref={pauseToolbar} aria-label={hud.phase === 'paused' ? t.resume : t.pause}
              onClick={() => controls.current?.togglePause(true)}>
              {hud.phase === 'paused' ? <Play size={17} aria-hidden="true" /> : <Pause size={17} aria-hidden="true" />}
            </button> : <button type="button" ref={menuTrigger} data-testid="court-settings-open" aria-label={t.menu} aria-expanded={menuOpen} onClick={toggleMenu}>
              <Settings size={17} aria-hidden="true" />
            </button>}
          </div>
        </header>
        {playtest && hud.set && !hud.set.winner && (live || hud.phase === 'paused') && (
          <div className="playtest-status" data-quiet-mode={englishCareerCourt && hud.phase === 'ready' && authority === 'auto' && !showFastTouchHint && !firstAimInvitation || undefined} role={competitionReadout ? 'group' : 'status'}>
            <span className="live-practice-authority" data-mode={hud.phase === 'paused' ? 'paused' : authority} data-auto-touch={showFastTouchHint || Boolean(firstAimInvitation) || undefined}>
              <i aria-hidden="true" />{firstAimInvitation ? <span data-testid="cw-first-aim-invite">{firstAimInvitation}</span> : showFastTouchHint ? <>
                <span className="live-practice-auto-default">{modeLabel}</span>
                <span className="live-practice-auto-touch">{englishCareerCourt && control === 'assisted' ? 'Assisted · Touch for 1×' : translated('Auto · Touch for 1× control', 'Авто · Касание: управление 1×')}</span>
              </> : modeLabel}
            </span>
            {courtVenuePill && hud.phase === 'ready' && (!englishCareerCourt || rankedCourt || firstPoint) && !clubExhibitionLabel && !(englishCareerCourt && !titleFinalVenue && Boolean(criticalStake)) && (
              <span className="live-court-venue-pill" data-testid={titleFinalVenue ? 'live-title-final-pill' : 'live-court-venue'} title={rankedCourt?venueCourtLabel(rankedCourt.venue,locale):undefined}>{courtVenuePill}</span>
            )}
            {(hud.phase === 'ready' || (hud.phase==='live' && hud.manualServeWindow)) && <span className="live-practice-serve">
              {clubhouseHud && hud.serveHandoff === hud.set.server && hud.set.attempt === 1
                ? translated(`New server · ${playerLabel(hud.set.server)}`,
                  `Смена подачи · ${playerLabel(hud.set.server)}`)
                : englishCareerCourt ? hud.set.attempt === 1 ? `${playerLabel(hud.set.server)} serves` : `${playerLabel(hud.set.server)} · 2nd serve`
                  : t.serves(playerLabel(hud.set.server), hud.set.attempt)}
              {hud.manualServeWindow&&(!showAimHoldCue&&!ownServiceGuide||ordinaryVisualMatchFeel&&Boolean(hud.aimLabel))&&<small data-testid="career-service-hint"> · {ordinaryVisualMatchFeel ? activeServeHint(Boolean(hud.aimLabel)) : translated('Hold aim or Auto','Держите прицел или Авто')}</small>}
            </span>}
            {phoneCourt && locale !== 'ru' && hud.phase === 'ready' && gameCount(hud.set) && <span className="live-court-venue-pill" data-testid="cw-game-count">{gameCount(hud.set)}</span>}
            {cupLeg && hud.phase==='ready' && <span className="live-court-venue-pill" data-testid="live-cup-set-number">{translated(`Set ${cupLeg} of 3`,`Сет ${cupLeg} из 3`)}</span>}
            {criticalStake && criticalLabel && <span className="live-rally-pill live-critical-stake" data-testid={criticalStake.kind==='set'?'live-set-point-cue':'live-critical-point-cue'} data-kind={criticalStake.kind} data-side={criticalStake.side}>{criticalLabel}</span>}
            {!criticalStake && !showPointStakes && renderedVenue && hud.phase === 'ready' && hud.set.setPoint && (
              <span className="live-rally-pill" data-testid="live-set-point-cue" data-side={hud.set.setPoint}>
                {rankedChampionshipPoint(rankedCourt,hud.set.setPoint,translated)??(hud.set.setPoint === 'near'
                  ? (titleFinalVenue ? translated('Title point', 'Титул-бол') : translated('Set point', 'Сетбол'))
                  : translated('Rival set point', 'Сетбол соперников'))}
              </span>
            )}
            {hud.phase === 'live' && priority === 'aim' && authority === 'manual' && !hud.manualServeWindow && <span>{hud.aimLabel}
              {moveSlowed && <span data-testid="a633-preparation-mobility"> · {moveSlowedText}</span>}</span>}
            {hud.phase === 'live' && priority === 'cue' && hud.cue && (
              <span className="live-practice-cue" data-tier={hud.cueTier ?? 'normal'} data-cue={(clubhouseHud || rushPractice) ? hud.cue : undefined}
                data-technique={hud.cue === 'appliedTechnique' ? hud.appliedTechnique : undefined}
                data-glass-actor={recoveryActor} data-shot-actor={shotCueActor}>{recoveryActor ? `${returnName(recoveryActor)} · ${t.recovery}`
                  : shotCueActor ? `${returnName(shotCueActor)} · ${t[hud.cue]}`
                  : hud.cue === 'partnerReturn' && exhibition?.names?.mateo
                    ? translated(`${courtName(exhibition.names.mateo)} kept it in play`, `${exhibition.names.mateo}: мяч в игре`)
                    : hud.cue === 'appliedTechnique' && hud.appliedTechnique
                      ? <>{ordinaryTechniqueName(hud.appliedTechnique, locale === 'ru')}
                          {hud.contactCue ? <span> · {hud.contactCue}</span> : appliedTechniqueMeta && <span> · {locale === 'ru' ? appliedTechniqueMeta.ruHint : appliedTechniqueMeta.enHint}</span>}
                        </> : hud.contactCue ?? ((phoneCourt && locale !== 'ru' && COURT_CUES[hud.cue]) || t[hud.cue])}</span>
            )}
            {showRallyCounter && <span className="live-rally-pill" data-testid="live-rally-counter">
              {translated(`${hud.shots} shots`, `${hud.shots} уд.`)}
            </span>}
            {reachPrepReadout && <span className="live-reach-prep-cue" data-testid="live-reach-prep-cue"
              data-cue-state={reachPrepReadout} aria-live="off">{reachPrepText[reachPrepReadout]}</span>}
            {reachPrepTest && hud.a633Cancelled && hud.phase === 'live' && !showAimHoldCue && !reachPrepReadout && !menuOpen && (
              <span className="live-aim-cancel-cue" data-testid="a633-cancel-cue" aria-live="off">
                {translated(phoneCourt ? aimAgain(aimOnLeft) : 'Aim cancelled', 'Прицел отменён')}
              </span>
            )}
            {/* On the Career World court the arc, the raised arm and the kept target say this without words. */}
            {showAimHoldCue && !phoneCourt && (
              <span className="live-aim-hold-cue" data-testid="live-aim-hold-cue" data-preparing={reachHeld || undefined}>
                {reachHeld && <i className="live-reach-held-mark" data-testid="live-reach-held-preparation" aria-hidden="true" />}{reachMeter}
                {moveSlowed && <span data-testid="a633-preparation-mobility">{moveSlowedText} · </span>}
                {reachHeld && reachPrepTest ? translated('Center to cancel', 'В центр: отмена') : translated('Hold until hit', 'Держите до удара')}
              </span>
            )}
            {handoff.releaseHint && <span>{translated('Release to return to Auto', 'Отпустите для автоигры')}</span>}
          </div>
        )}
        {showIntro && introSetup && <SetIntroCard intro={setIntro(introSetup, titleAtStake(introSetup, ownedTitles()), disposable && !disposable.kind ? disposable.setContext?.road : undefined)}
          ours={courtPair(nearName)} theirs={courtPair(farName)} rating={disposable && !disposable.kind ? disposable.setContext?.rating : undefined} />}
        {lingeringReason && <LingeringReason reason={lingeringReason} />}
        {(reachPrepWarmup || reachPrepFixed) && (reachPrepReadout || reachHeld) && <div className="playtest-status live-reach-prep-warmup">
          {reachHeld
            ? <span className="live-reach-prep-cue"><i className="live-reach-held-mark" data-testid="live-reach-held-preparation" aria-hidden="true" />{reachMeter}
                {reachHeldText && <>{reachHeldText} · </>}{translated('Center to cancel', 'В центр: отмена')}
                <small className="live-reach-geometry-note" data-testid="a633-reach-explanation">
                  {translated('Reach marks show distance only', 'Метки показывают только расстояние')}</small></span>
            : reachPrepReadout && <span className="live-reach-prep-cue" data-testid="live-reach-prep-cue"
                data-cue-state={reachPrepReadout}>{reachPrepText[reachPrepReadout]}</span>}
        </div>}
        {reachPrepCareer && !(phoneCourt && !sportingPractice) && hud.phase === 'ready' && !menuOpen && !finishing && <small
          className="live-a633-career-note" data-testid="a633-career-test">
          {sportingPractice ? translated('Practice only · no rewards','Только тренировка · без наград') : translated('Local career test', 'Локальный тест карьеры')}
        </small>}
        {showCareerRisk && aimRisk && (!phoneCourt || locale === 'ru' || advice) && <small className="live-a633-career-note" data-testid="a633-career-contact-risk"
          aria-live="off">
          {phoneCourt && locale !== 'ru' ? advice : translated(
            `Aim spread ±${riskSize(aimRisk.lateralHalfSpan)} m across · ±${riskSize(aimRisk.depthHalfSpan)} m deep`,
            `Разброс ±${riskSize(aimRisk.lateralHalfSpan)} м вбок · ±${riskSize(aimRisk.depthHalfSpan)} м вглубь`,
          )}{!(phoneCourt && locale !== 'ru') && riskEdge && <span> · {riskEdge}</span>}
          <span className="sr-only"> {translated('At contact; not where the ball landed.', 'В момент удара, не место отскока.')}</span>
        </small>}
        {live && careerStaminaReadout}
        {premiumVisualStamina && hud.changeoverOffer && !hud.changeover && !menuOpen &&
          !finishing && hud.phase==='ended' && !hud.set?.winner && (
          <button type="button" className="live-opt-in-plan" data-testid="live-open-break-plan"
            onPointerDown={event=>event.stopPropagation()} onClick={()=>controls.current?.openChangeover()}>
            {translated('Review tactics now','Обсудить тактику')}
          </button>
        )}
        {unifiedAgency && !menuOpen && !hud.changeover && !finishing && !hud.set?.winner &&
          !threePoints && hud.set?.format!=='games1' && hud.near+hud.far===0 && (hud.phase==='ready'||hud.phase==='live'&&!careerWorldPage()||hud.phase==='ended') && (
          <button type="button" className="live-opt-in-plan" data-testid="live-opt-in-plan" aria-pressed={willReviewPlan}
            onPointerDown={event=>event.stopPropagation()}
            onClick={()=>{willReviewPlanRef.current=!willReviewPlanRef.current;setWillReviewPlan(willReviewPlanRef.current);}}>
            {willReviewPlan ? translated('Tactics at break: on','Тактика в перерыве: вкл.')
              : translated(enhancedCourt ? 'Tactics after Game 1' : 'Ask about tactics after Game 1','Выбор тактики после 1-го гейма')}
            {!enhancedCourt && hud.phase==='ended' && hud.agencyScout && <small data-testid="live-scout-preview">{scoutPressureCopy(hud.agencyScout,returnName,translated)}</small>}
          </button>
        )}
        </div>
        {/* The first-touch tip owns the bottom of the court while it is up. */}
        {rivalHabit && !touchVisible && !menuOpen && !finishing && live && <div className="living-court-rail">
          {courtCall ? <span data-testid="court-call" data-speaker={courtCall.speaker}><b>{courtCall.speaker === 'partner' ? playerLabel('mateo') : 'Umpire'}</b> {courtCall.text}</span>
            : rallyReadout?.actor === 'partner'
              ? <span data-testid="court-partner-landing" data-speaker="partner"><b>{returnName('mateo')}</b> {rallyReadout.text}</span>
              : <span data-testid="court-rival-habit"><b>{rallyReadout?.namedRival ? returnName(rallyReadout.namedRival) : courtPair(farName)}</b> {rallyReadout?.text ?? rivalHabit.label}</span>}
        </div>}
        <div className="live-bottom-annotations">
          {hud.changeoverPlan && !(careerWorldPage() && (hud.phase === 'ended' || hud.phase === 'paused')) && <small className="live-changeover-current" data-testid="live-changeover-current" data-plan={hud.changeoverPlan}>
            {careerWorldPage() ? translated('Plan: ','План: ') + planWord(hud.changeoverPlan, translated, '') : hud.changeoverPlan === 'balanced' ? translated('Plan: Balanced','План: Баланс')
              : hud.changeoverPlan === 'net_pressure' ? translated('Plan: Net pressure','План: Давление у сетки')
              : translated('Plan: Defend','План: Оборона')}
          {careerWorldPage() ? netShift(hud.netFirst, hud.netSince, translated) && <span data-testid="live-net-shift">{' · '}{netShift(hud.netFirst, hud.netSince, translated)}</span>
            : unifiedAgency && hud.agencyAfter && <span data-testid="live-agency-observed">
            {' · '}{hud.agencyBefore ? translated(`Net contacts, prior rally → first later rally: ${hud.agencyBefore.netContacts}/${hud.agencyBefore.contacts} → ${hud.agencyAfter.netContacts}/${hud.agencyAfter.contacts}`,
              `Удары у сетки, розыгрыш до → после: ${hud.agencyBefore.netContacts}/${hud.agencyBefore.contacts} → ${hud.agencyAfter.netContacts}/${hud.agencyAfter.contacts}`) : translated(`Observed rally: ${hud.agencyAfter.netContacts}/${hud.agencyAfter.contacts} pair contacts within 3 m of net`,
              `Сыгранный розыгрыш: ${hud.agencyAfter.netContacts}/${hud.agencyAfter.contacts} ударов пары в 3 м от сетки`)}
            {club4ChangeoverTest&&hud.agencyAfterReply&&' · '+pairReplyCopy(hud.agencyAfterReply,returnName,translated)}
          </span>}
          </small>}
          {touchVisible && <FirstTouch {...firstTouch} aimOnLeft={aimOnLeft} alone={alone} />}
          {freeRally && !hud.practiceOver && !menuOpen && hud.phase !== 'loading' && <PracticeHint control={control} aimOnLeft={aimOnLeft} made={hud.practiceMade} />}
          {guideVisible && !teaching && !freeRally && (
            zoneGuide ? <div className="playtest-guidance court-zone-guide" role="img" aria-label={(ownServiceGuide ? serviceGestureHelp : guidance + ' ' + swing + (phoneCourt ? ' '+cornerLegend(locale==='ru').help : '') + (catalogueLegend ? ' '+catalogueLegend.help : '')) + (firstCourtPreferenceNote ? ' ' + firstCourtPreferenceNote : '')}
              data-aim-on-left={aimOnLeft || undefined}
              style={{ gridTemplateColumns: `${(aimOnLeft ? 1-MOVE_FRACTION : MOVE_FRACTION) * 100}% 1fr` }}>
              {ownServiceGuide ? <>
                <span><strong>{translated('Auto serve','Автоподача')}</strong>{translated('No touch needed','Без касания')}</span>
                <span><strong>{translated('Drag & hold','Потяните и держите')}</strong>{translated('↔ Aim · ↑ Fast · ↓ Safe','↔ Цель · ↑ Быстрее · ↓ Мягче')}</span>
              </> : <><span><strong><Move size={14} aria-hidden="true" />{translated('Drag to move', 'Веди для движения')}</strong>
                {alone && locale === 'en' ? 'Lift your thumb to stop. Your partner keeps the plan.' : phoneCourt ? translated('Release for Auto. Your partner keeps the plan.', 'Отпусти для Авто. Партнёр держит план.') : translated('Release for Auto', 'Отпусти для Авто')}</span>
              <span><strong>{holdAimGuide ? holdAim : translated('Drag to aim', 'Веди для прицела')}</strong>
                {phoneCourt ? <span className="cw-aim-legend"><AimDial /><span>↖ ↗ {cornerLegend(locale==='ru').short}</span></span> : (catalogueLegend && catalogueLegend.short) || (pressureIntentInCopy ? translated('↑ Pressure · ↓ Lob', '↑ Давление · ↓ Свеча') : translated('↑ Drive · ↓ Lob', '↑ Драйв · ↓ Свеча'))}</span></>}
              {firstCourtPreferenceNote && <small className="court-preference-note" data-testid="court-preference-notice">{firstCourtPreferenceNote}</small>}
            </div> :
            <div className="playtest-guidance">{alone && locale === 'en' ? guidance : experience
              ? aimOnLeft ? translated('Right: move · Left: aim · Release for Auto', 'Справа движение · Слева прицел · Отпустите для Авто')
                : translated('Left: move · Right: aim · Release for Auto', 'Слева движение · Справа прицел · Отпустите для Авто')
              : <>{guidance}<br />{swing}</>}
              {firstCourtPreferenceNote && <small className="court-preference-note" data-testid="court-preference-notice">{firstCourtPreferenceNote}</small>}
            </div>
          )}
        </div>
        {!shotDrill && !playtest && !freeRally && exhibitionSetup && !reachPrepWarmup && <span className="live-practice-exhibition">{disposable?.unified ? translated('Career set', 'Сет карьеры') : sportingPractice ? translated('Practice point · no reward','Тренировочное очко · без наград') : disposable ? translated('Disposable career set', 'Тестовый сет карьеры') : exhibitionNote}</span>}
        {scenarioTest && shotDrill && !scenarioDemo && scenarioLevel > 1 && (hud.phase === 'ready' || hud.phase === 'live') && <figure className="ac ac-court-goal" data-testid="academy-court-goal" aria-label={'Goal: ' + lessonLine(shotDrill, scenarioLevel, 'goal')}>
          <CourtPlan drill={shotDrill} level={scenarioLevel} small /><figcaption aria-hidden="true">Goal</figcaption></figure>}
        {hud.phase === 'loading' && <span className="live-practice-float" role="status">{t.loading}
          {fixedCourtPreferenceNote && <small className="court-preference-note" data-testid="court-preference-loading">{fixedCourtPreferenceNote}</small>}
        </span>}
        {hud.phase === 'ready' && !guideVisible && firstCourtPreferenceNote && <div className="playtest-guidance">
          <small className="court-preference-note" data-testid="court-preference-notice">{firstCourtPreferenceNote}</small>
        </div>}
        {!playtest && hud.set && !hud.set.winner && (hud.phase === 'ready' || hud.phase === 'live') && <span className="live-practice-serve" role="status">{t.serves(playerLabel(hud.set.server), hud.set.attempt)}{loaded.current ? ` · ${loaded.current.setup.rivalName}` : ''}</span>}
        {!playtest && !rehearsal && hud.phase === 'ready' && <span className="live-practice-float live-practice-hint">{manualServiceTest && hud.set?.server === 'alex' ? translated('Your serve: hold aim until contact, or leave Auto', 'Ваша подача: держите прицел до удара или оставьте Auto') : t.youMove}</span>}
        {rehearsal && !academy && hud.phase === 'ready' && <span className="live-practice-rehearsal-hint" data-testid={a633OverheadHelp ? "a633-overhead-prompt" : undefined}>{rehearsalHelp}</span>}
        {!playtest && !rehearsal && hud.phase === 'ready' && <span className="live-practice-aim-hint" aria-hidden="true">{manualServiceTest && hud.set?.server === 'alex' ? translated('Right: left/right place · up faster · down safer', 'Справа: влево/вправо цель · вверх быстрее · вниз надёжнее') : physicalCandidate ? (isPreparation(racketVersion) ? translated('Right: tap or hold · up direct · down lob', 'Справа: взмах или удержание · вверх удар · вниз свеча') : racketVersion === RACKET_HELD_V1 ? translated('Right: tap to swing · hold aim for contact', 'Справа: взмах · удерживать прицел для удара') : translated('Right: tap to swing · drag and release to aim', 'Справа: нажать для взмаха · направить и отпустить')) : t.aimHint}</span>}
        {hud.phase === 'paused' && !menuOpen && !disposable?.onFinish && <button type="button" className="live-practice-float live-practice-float-button"
          onClick={() => controls.current?.togglePause()}><Play size={15} aria-hidden="true" />{t.resume}</button>}
        {hud.phase === 'paused' && !menuOpen && !disposable?.onFinish && <button type="button" ref={menuTrigger} data-testid="court-settings-open"
          className="live-practice-float live-practice-float-button live-practice-float-settings" onClick={toggleMenu}><Settings size={15} aria-hidden="true" />Settings</button>}
        {hud.phase === 'error' && <button type="button" className="live-practice-float live-practice-float-button"
          onClick={() => location.reload()}>{t.reload}</button>}
        {!playtest && hud.cue && (hud.phase === 'live' || (hud.phase === 'ended' && hud.cueTier)) && <span className="live-practice-cue" data-tier={hud.cueTier ?? 'normal'}>{hud.phase === 'live' ? hud.contactCue ?? t[hud.cue] : t[hud.cue]}</span>}
        {partnerRole && !hud.result && <span className="live-practice-cue" data-testid="partner-warmup-role">
          {partnerRole === 'return' ? translated(`You receive. ${warmupPartnerName} covers.`, `Вы принимаете. ${warmupPartnerName} страхует.`)
            : translated(`${warmupPartnerName} receives. Move Alex to cover.`, `${warmupPartnerName} принимает. Двигайте Алекса для страховки.`)}
        </span>}
        {freeRally && hud.practiceOver && !menuOpen && <PracticeEnd ru={locale==='ru'} onAgain={() => controls.current?.practiceAgain()} onBack={() => controls.current?.back()} />}
        {!freeRally && !hud.changeover && !academy && hud.result && outcomeSurface === 'court' && <div className="live-practice-result" data-final={playtest ? hud.set?.winner : undefined}
          data-result-handoff={compactResultHandoff || undefined}
          data-set-outcome={renderedVenue && hud.set?.winner ? (hud.set.winner === 'near' ? 'win' : 'loss') : undefined}
          data-point-winner={ordinarySignalClarity && !hud.set?.winner && hud.set?.fault !== 'fault' ? hud.result.winner : undefined}
          data-point-outcome={enhancedCourt && !hud.set?.winner ? (hud.set?.fault === 'fault' || hud.set?.fault === 'double' || hud.result.reason === 'service_fault' ? 'fault'
            : hud.result.reason === 'second_bounce' && hud.terminal?.kind === 'winner' && hud.terminal.team === hud.result.winner ? 'winner' : 'error') : undefined}
          data-point-fault={premiumHud && !hud.set?.winner ? hud.set?.fault : undefined}
          data-game-beat={clubhouseHud && hud.phase === 'ended' ? hud.gameBeat : undefined} role={announceSettledScore ? undefined : 'status'}>
          {reason && <PointReason reason={reason} />}
          {enhancedCourt && courtCall?.speaker === 'umpire' && <small className="living-court-umpire" data-testid="court-call" data-speaker="umpire">Umpire · {courtCall.text}</small>}
          {tournamentBeat ? <small className="live-critical-beat" data-testid="live-competition-beat" data-side={hud.result.winner}>{tournamentBeat}</small> : !competitionReadout && premiumCriticalStakes && hud.criticalBeat && !(phoneCourt && hud.set?.winner) && <small className="live-critical-beat" data-testid="live-critical-point-beat" data-side={hud.criticalBeat.winner}>{criticalBeatLabel(hud.criticalBeat,translated)}</small>}
          {sportingPractice && hud.sportingPracticeSummary ? <>
            <strong data-testid="sporting-practice-result">{hud.result.winner==='near'?translated('Practice point won','Тренировочное очко выиграно'):translated('Practice point lost','Тренировочное очко проиграно')}</strong>
            {hud.firstPracticeContact ? <span data-testid="sporting-practice-first-contact">{practiceContactText(hud.firstPracticeContact)}</span>
              : <span>{translated(`Your contacts: ${hud.sportingPracticeSummary.contacts}`,`Ваши удары: ${hud.sportingPracticeSummary.contacts}`)}
              {hud.sportingPracticeSummary.lastSpeed!==undefined && <> · {translated('Last shot','Последний удар')} {paceNumber(hud.sportingPracticeSummary.lastSpeed)}</>}</span>}
            {hud.scenario==='reach'&&projectedSportingRole && <span data-testid="sporting-practice-partner-return" data-returner={hud.sportingPracticeSummary.firstReturner??'none'}>
              {hud.sportingPracticeSummary.firstReturner==='alex'?translated('You returned the serve','Вы приняли подачу'):hud.sportingPracticeSummary.firstReturner==='mateo'?translated(`${projectedSportingPartnerName} returned the serve`,`Подачу принял игрок: ${projectedSportingPartnerName}`):translated('No legal return on this feed','Не удалось принять подачу')}
              {' · '}{translated(`Partner contacts: ${hud.sportingPracticeSummary.partnerContacts}`,`Удары напарника: ${hud.sportingPracticeSummary.partnerContacts}`)}
            </span>}
            {hud.scenario==='chase' && <span data-testid="sporting-practice-chase">
              {hud.sportingPracticeSummary.firstContact ? translated(`First contact at ${Math.round(hud.sportingPracticeSummary.firstContact.stretch*100)}% of your reach`,`Первый удар: ${Math.round(hud.sportingPracticeSummary.firstContact.stretch*100)}% вашей дальности`) : translated('No contact: move towards the ball earlier.','Не достали мяч: начните движение раньше.')}
            </span>}
            {loadedSetup?.sportingWarmupFocus && hud.scenario===loadedSetup.sportingWarmupInitialFeed && <strong data-testid="sporting-practice-technique-focus"
              data-used={hud.sportingPracticeSummary.techniques.includes(loadedSetup.sportingWarmupFocus)}>
              {ordinaryTechniqueName(loadedSetup.sportingWarmupFocus,locale==='ru')} · {hud.sportingPracticeSummary.techniques.includes(loadedSetup.sportingWarmupFocus)
                ? hud.practiceTechniqueKph === undefined ? translated('Used at actual contact','Сработал при ударе')
                  : `Used at ${hud.practiceTechniqueKph} km/h` : translated('Not used on this rally','Не сработал в этом розыгрыше')}
            </strong>}
            <span data-testid="sporting-practice-techniques">{hud.sportingPracticeSummary.techniques.length
              ? translated('Used: ','Сработали: ')+hud.sportingPracticeSummary.techniques.map(id=>ordinaryTechniqueName(id,locale==='ru')).join(', ')
              : translated('No equipped technique used on this ball.','Оснащённые приёмы на этом мяче не сработали.')}</span>
            {aimRisk && <span data-testid="sporting-practice-risk">{translated(`Aim spread at contact: ±${riskSize(aimRisk.lateralHalfSpan)} m across · ±${riskSize(aimRisk.depthHalfSpan)} m deep`,
              `Разброс в момент удара: ±${riskSize(aimRisk.lateralHalfSpan)} м вбок · ±${riskSize(aimRisk.depthHalfSpan)} м вглубь`)}</span>}
            <small>{translated('Repeat this exact rally, or try the next variation. No career progress changed.',
              'Повторите этот розыгрыш или попробуйте следующий вариант. Прогресс карьеры не изменён.')}</small>
          </> : partnerRole ? <>
            <strong data-testid="partner-warmup-return" data-returner={hud.partnerReturner ?? 'none'}>
              {hud.partnerReturner === 'alex' ? translated('Alex made the return', 'Алекс вернул подачу')
                : hud.partnerReturner === 'mateo' ? translated(`Return by ${warmupPartnerName}`, `Подачу принял игрок: ${warmupPartnerName}`)
                : translated('No legal return on this feed', 'Подачу не удалось принять')}
            </strong>
            <span>{disposable?.notice}</span>
          </> : pairPlan ? <>
            <strong data-testid="pair-plan-result">{hud.pairReply
              ? translated(`Mateo at their first reply: ${hud.pairReply.partnerDepth.toLocaleString(locale, { maximumFractionDigits: 2 })} m from the net`,
                `Матео при первом ответе соперников: ${hud.pairReply.partnerDepth.toLocaleString(locale, { maximumFractionDigits: 2 })} м от сетки`)
              : translated('No opponent reply to compare', 'Соперники не ответили — сравнить нечего')}</strong>
            <span>{hud.result.winner === 'near' ? translated('Point won. ', 'Очко выиграно. ') : translated('Point lost. ', 'Очко проиграно. ')}{t.finish[hud.result.reason]}</span>
            <a className="live-practice-rehearsal-link" href={pairRehearsalHref(locale, otherPlan)}>
              {translated(`Same feed: ${pairPlanName[otherPlan]}`, `Тот же мяч: ${pairPlanName[otherPlan]}`)}
            </a>
          </> : scenarioTest && scenarioResult && shotDrill ? <AcademyResult drill={shotDrill} level={scenarioLevel} result={scenarioResult} demo={scenarioDemo}
            learning={Boolean(learning)} tierLimit={learning?.tierLimit} idle={scenarioIdle} done={[...new Set([...(learning?.done ?? []), ...courtStars])]} placement={hud.firstPracticePlacement}
            onAgain={() => controls.current?.start(hud.scenario)} onBack={() => controls.current?.back()}
            onNext={() => {
              const next = nextScenarioLevel(scenarioLevelRef.current);
              if (learning?.tierLimit !== undefined && next > learning.tierLimit) return;
              scenarioLevelRef.current = next; setScenarioLevel(next); controls.current?.start(hud.scenario);
            }} />
           : shotDrill && skill && hud.rehearsalContact ? <ShotDrillResult drill={shotDrill}
            star={shotAttempt.earned} previouslyLearned={shotAttempt.previouslyLearned} contact={hud.rehearsalContact} made={skill.made} firstContact={hud.firstPracticeContact} placement={hud.firstPracticePlacement}
            won={hud.result.winner==='near'} reason={hud.result.reason} onAgain={() => controls.current?.start(hud.scenario)} onBack={() => controls.current?.back()} play={personalWarmup?disposable.shotPlay:undefined} /> : skill && hud.rehearsalContact ? <>
            <strong data-testid="rehearsal-contact">
              {hud.rehearsalContact === 'no-contact' ? translated('Alex did not hit the ball', 'Алекс не коснулся мяча')
                : hud.rehearsalContact === 'missed' ? translated('Alex’s first shot missed the drill objective', 'Первый удар Алекса не соответствовал заданию')
                  : translated('First contact: ', 'Первый удар: ') + skill.made}
              {hud.rehearsalContact === 'aimed' && translated(' · Aim applied', ' · Прицел учтён')}
            </strong>
            {hud.practiceBuildResult && <span data-testid="practice-build-result">
              {translated('Shot', 'Удар')} {paceNumber(hud.practiceBuildResult.shotSpeed)} · {translated('Peak run before shot', 'Пиковая скорость до удара')} {paceNumber(hud.practiceBuildResult.approachSpeed)}
            </span>}
            {rushPractice && hud.rushPracticeApplied && <span data-testid="practice-net-rush-applied">
              {translated('Your equipped Net Rush was used on a return.', 'Ваш оснащённый приём сработал на возврате.')}
            </span>}
            {hud.wornRacketResult && <span data-testid="worn-racket-contact" data-contact={hud.wornRacketResult.kind}>
              {hud.wornRacketResult.kind === 'smash'
                ? translated(`Actual smash pace: ${paceNumber(hud.wornRacketResult.pace)}`, `Скорость мяча после смэша: ${paceNumber(hud.wornRacketResult.pace)}`)
                : hud.wornRacketResult.kind === 'glass'
                ? hud.wornRacketResult.landingError === undefined
                  ? translated('Return off the glass · no clean first bounce measured.', 'Возврат от стекла · чистый первый отскок не измерен.')
                  : translated(`Return off the glass · ${riskSize(hud.wornRacketResult.landingError)} m from the aim at first bounce.`,
                    `Возврат от стекла · первый отскок в ${riskSize(hud.wornRacketResult.landingError)} м от цели.`)
                : wornRacketModel === 'power'
                  ? translated('No smash on this ball. Try the high feed again.', 'Смэша не было. Попробуйте ещё раз на высоком мяче.')
                  : translated('No return after the glass. Let the ball rebound before hitting.', 'Не было возврата от стекла. Дождитесь отскока, прежде чем ударить.')}
            </span>}
            {hud.preparedOverhead && <span data-testid="a633-prepared-overhead" data-shot={hud.preparedOverhead}>
              {hud.preparedOverhead === 'smash' ? translated('Prepared smash', 'Подготовленный смэш')
                : translated('Prepared bandeja', 'Подготовленная бандеха')}
            </span>}
            {aimRisk && <span className="live-a633-aim-risk" data-testid="a633-after-contact-risk">
              <b>{translated('Target spread · at contact', 'Разброс цели в момент удара')}</b>
              <span>{translated(
                `Across ±${riskSize(aimRisk.lateralHalfSpan)} m · Depth ±${riskSize(aimRisk.depthHalfSpan)} m`,
                `Ширина ±${riskSize(aimRisk.lateralHalfSpan)} м · Глубина ±${riskSize(aimRisk.depthHalfSpan)} м`,
              )}</span>
              {riskEdge && <span data-testid="a633-target-edge">{riskEdge}</span>}
              <small>{translated('Not the recorded landing.', 'Это не место фактического отскока.')}</small>
            </span>}
            {personalWarmup && <span>{disposable.notice}</span>}
            <span data-testid="rehearsal-point-outcome">
              {hud.result.winner === 'near' ? translated('Point won. ', 'Очко выиграно. ') : translated('Point lost. ', 'Очко проиграно. ')}
              {t.finish[hud.result.reason]}
            </span>
          </> : feedbackLine ? <>
            {hud.set?.winner && <strong className="playtest-final" data-title={titleWord ? true : undefined} data-testid="live-set-result">
              {titleWord ?? outcomeWord(hud.set.winner === 'near', hud.set.format, translated)} · {score}
            </strong>}
            {!compactResultHandoff && renderedVenue && hud.set?.winner && exhibitionSetup && (
              <span className="live-set-meta" data-testid="live-set-summary-meta">
                {frozenCast ? <>{courtVenuePill && <span>{courtVenuePill}</span>}<FrozenCourtCast cast={frozenCast} shortNames={enhancedCourt} winner={hud.set.winner} t={translated}/></>
                  : <>{courtVenuePill ? `${courtVenuePill} · ` : ''}{courtPair(nearName)} vs {courtPair(farName)}</>}
              </span>
            )}
            <div data-testid="playtest-point">
              <strong>{feedbackLine.title}</strong>
              {feedbackLine.detail && <span>{feedbackLine.detail}</span>}
            </div>
          </> : <>
            <strong>{exhibitionSetup ? translated(hud.result.winner === 'near' ? 'Your pair wins the point' : 'Opponents win the point', hud.result.winner === 'near' ? 'Ваша пара выиграла очко' : 'Соперники выиграли очко') : hud.result.winner === 'near' ? t.nearWin : t.farWin}</strong>
            <span>{t.finish[hud.result.reason]}{hud.shots >= 15 ? ` · ${hud.shots} ${t.longRally}` : ''}</span>
            {hud.set?.fault && <strong>{hud.set.fault === 'double' ? t.doubleFault : t.faultNote}</strong>}
            {hud.set?.winner && <strong data-testid="live-set-result">{exhibitionSetup
              ? outcomeWord(hud.set.winner === 'near', hud.set.format, translated) + ' · ' + score
              : hud.set.winner === 'near' ? t.setWon(hud.near, hud.far) : t.setLost(hud.near, hud.far)}</strong>}
          </>}
          {hud.lesson && courtLesson() && <LessonNote lesson={courtLesson()!} state={hud.lesson} />}
          {hud.mate && <MateNote line={hud.mate} />}
          {hud.growth && <GrowthNote shot={hud.growth} />}
          {hud.matchWinner && <strong>{hud.matchWinner === 'near' ? t.matchWon(hud.near, hud.far) : t.matchLost(hud.near, hud.far)}</strong>}
          {clubExhibition && hud.set?.winner && <button type="button" data-testid="live-club-exhibition-return"
            onClick={() => controls.current?.back()}>
            {quickMatch ? 'Back to Play' : translated('Back to rival profile', 'К профилю соперников')}
          </button>}
          {scoreSides
            ? disposable && resultStage && <SetResultAction stage={resultStage} opening={disposable?.openingResult} ru={locale === 'ru'} onOpen={disposable.onBack} />
            : disposable?.rewardReady && hud.set?.winner && <button type="button" onClick={disposable.onBack}>
              {translated('View reward', 'Посмотреть награду')}
            </button>}
          {hud.set?.winner && highlight && <button type="button" ref={highlightTrigger}
            className="court-highlight-trigger" data-testid="court-highlight-open" onClick={() => setShowHighlight(true)}>
            Watch best rally
          </button>}
          {reachPrepFixed && (rehearsal === 'glass' || rehearsal === 'overhead') &&
            <a className="live-practice-rehearsal-link" data-testid="a633-other-scenario"
              href={practiceRehearsalHref(rehearsal === 'glass' ? 'overhead' : 'glass', locale) + '&a633=1'}>
              {rehearsal === 'glass' ? translated('Try the high ball', 'Попробовать высокий мяч') : translated('Try the back glass', 'Попробовать отскок от стекла')}
            </a>}
          {selectedBuild && shotRehearsal && <a className="live-practice-rehearsal-link" href={practiceRehearsalHref(shotRehearsal, locale, otherBuild)}>
            {translated(`Same feed: ${buildName[otherBuild]}`, `Тот же мяч: ${buildName[otherBuild]}`)}
          </a>}
          {sportingPractice && !freeRally && hud.phase==='ended' && hud.result && (hud.sportingPracticeRally?.ordinal??0)<MAX_PRACTICE_RALLY_ORDINAL && <button type="button" data-testid="sporting-practice-next-rally"
            onClick={()=>controls.current?.nextPractice()}>{translated('Next rally','Следующий розыгрыш')}</button>}
          {!shotDrill && !freeRally && (!disposable || personalWarmup) && (mode === 'scenario' || hud.matchWinner || hud.set?.winner) && <button type="button"
            data-testid={sportingPractice?'sporting-practice-repeat-rally':undefined} onClick={() => mode === 'set' ? controls.current?.startSet() : mode === 'match' ? controls.current?.startMatch() : controls.current?.start(hud.scenario)}><RotateCcw size={16} aria-hidden="true" />{mode === 'set' ? t.newSet : mode === 'match' ? t.newMatch : sportingPractice ? translated('Repeat this rally','Повторить этот розыгрыш') : rehearsal || partnerRole ? translated('Repeat feed', 'Повторить мяч') : t.playAgain}</button>}
        </div>}
        {hud.changeover && !menuOpen && hud.phase !== 'paused' && (
          <section className="live-practice-result live-changeover" data-testid="live-changeover" data-premium-break={premiumVisualStamina || undefined}>
            <strong>{translated('Changeover','Смена тактики')}</strong>
            {frozenCast && !premiumVisualStamina && <FrozenCourtCast cast={frozenCast} shortNames={enhancedCourt} t={translated}/>}
            {premiumVisualStamina ? <span>{club4ChangeoverTest?translated('One change · Auto positioning and shot choices','Одна смена · позиции и удары в Авто'):translated('One change allowed · Auto positioning only','Одна смена · только позиции в Авто')}</span> : <span>{translated('The first game is over. Keep your plan or change it once for the rest of the set.',
              'Первый гейм завершён. Оставьте план или смените его один раз до конца сета.')}</span>}
            {!premiumVisualStamina && hud.changeover.readout && (() => {
              const summary = gameOneChangeoverSummary(hud.changeover.readout, farName, translated);
              return summary ? <span className="live-changeover-read" data-testid="live-changeover-read">{summary}</span> : null;
            })()}
            {unifiedAgency && !premiumVisualStamina && <>
              {hud.agencyScout && <small data-testid="live-scout-rival">{scoutPressureCopy(hud.agencyScout,returnName,translated)}</small>}
              {hud.agencyPartner?.mateo ? <small data-testid="live-scout-partner">{pairContributionCopy(hud.agencyPartner,returnName,translated)}</small>:null}
              {(() => {
                const clue=opponentResponseCopy(hud.changeover.readout,hud.changeover.activeStyle,translated) ?? (suggestedPlan==='patient_defense' ? deepPressureResponseCopy(hud.agencyScout,hud.changeover.activeStyle,translated):undefined);
                return clue ? <span className="live-changeover-read" data-testid="live-agency-insight">{clue}</span> : null;
              })()}
              <small>{translated('Changes the pair’s Auto positioning. Manual input still takes priority.',
                'Меняет позицию пары в Авто. Ручной ввод по-прежнему важнее.')}</small>
            </>}
            {!premiumVisualStamina && (() => {
              const brief = isCombinedRpgMark(disposable?.loaded.setup.heroMasteryV1) ? d23RivalProfileBrief(farName, translated) : undefined;
              return brief ? <small className="live-changeover-profile" data-testid="live-changeover-profile">{brief}</small> : null;
            })()}
            {premiumVisualStamina && <p className="live-break-evidence" data-testid="live-agency-insight">
              {breakTacticalAdviceCopy(hud.changeover.advice,translated) ??
                translated('No clear reason to change. Keep your position or try another.',
                  'Нет явной причины менять тактику. Можно сохранить позицию или попробовать другую.')}
            </p>}
            {careerWorldPage() && <NetBars first={hud.netFirst} t={translated} />}
            <div className="live-changeover-actions">
              {premiumVisualStamina && <button type="button" data-testid="live-changeover-keep" disabled={hud.changeover.pending}
                onClick={() => controls.current?.chooseChangeover()}>
                {translated('Keep','Оставить')} {planWord(hud.changeover.activeStyle, translated, hud.changeover.activeStyle === 'attacking' ? translated('Net pressure','Давление у сетки')
                  : hud.changeover.activeStyle === 'defensive' ? translated('Defend','Оборону') : translated('Balanced','Баланс'))}
              </button>}
              {CHANGEOVER_PLANS.filter(plan=>!premiumVisualStamina||styleForPlan(plan)!==hud.changeover?.activeStyle).map(plan => <button key={plan} type="button" data-testid={`live-changeover-${plan}`}
                data-suggested={suggestedPlan === plan ? 'true' : undefined}
                disabled={hud.changeover?.pending || styleForPlan(plan) === hud.changeover?.activeStyle}
                onClick={() => controls.current?.chooseChangeover(plan)}>
                {planWord(plan, translated, plan === 'balanced' ? translated('Balanced','Баланс')
                  : plan === 'net_pressure' ? translated('Net pressure','Давление у сетки') : translated('Defend','Оборона'))}
                {unifiedAgency && <small>
                  {suggestedPlan === plan
                    ? <><strong>{translated('Option to try','Можно попробовать')}</strong>{' · '}</> : null}
                  {tacticalTradeoff(plan,translated)}
                </small>}
              </button>)}
              {!premiumVisualStamina && <button type="button" data-testid="live-changeover-keep" disabled={hud.changeover.pending}
                onClick={() => controls.current?.chooseChangeover()}>{translated('Keep plan','Оставить план')}</button>}
            </div>
            {premiumVisualStamina && <details className="live-break-facts">
              <summary>{translated('Game 1 observations','Наблюдения 1-го гейма')}</summary>
              {frozenCast && <FrozenCourtCast cast={frozenCast} shortNames={enhancedCourt} t={translated}/>}
              {hud.changeover.readout && (() => {
                const summary=gameOneChangeoverSummary(hud.changeover.readout,farName,translated);
                return summary ? <span data-testid="live-changeover-read">{summary}</span> : null;
              })()}
              {hud.agencyScout && <small data-testid="live-scout-rival">{scoutPressureCopy(hud.agencyScout,returnName,translated)}</small>}
              {hud.agencyPartner?.mateo ? <small data-testid="live-scout-partner">{pairContributionCopy(hud.agencyPartner,returnName,translated)}</small> : null}
              {(() => {
                const brief = isCombinedRpgMark(disposable?.loaded.setup.heroMasteryV1) ? d23RivalProfileBrief(farName, translated) : undefined;
                return brief ? <small data-testid="live-changeover-profile">{brief}</small> : null;
              })()}
              <small>{translated('Manual input still takes priority. No tactic guarantees a win.','Ручной ввод важнее. Тактика не гарантирует победу.')}</small>
            </details>}
            {hud.changeover.pending && <span role="status">{translated('Saving plan…','Сохраняем план…')}</span>}
          </section>
        )}
        {academy && !menuOpen && !hud.academyRun && (hud.phase === 'ready' || hud.phase === 'ended') &&
          <section className="live-practice-result glass-academy" aria-label={courtTitle} data-testid="glass-academy">
            <strong>{courtTitle}</strong>
            <span>{translated('Let it bounce off the floor and back glass. For a manual return, hold downward on the right through contact. No need to win.',
              'Дождись отскока от корта и заднего стекла. Для ручного возврата тяни вниз справа и держи до удара. Выигрывать не нужно.')}</span>
            <div role="status" data-testid="glass-academy-result" data-result={hud.academyResult}>
              {hud.academyResult === 'demo' ? translated('Auto showed a legal return.', 'Авто показало правильный возврат.')
                : hud.academyResult === 'manual' ? translated('Legal return. Your aim was applied.', 'Правильный возврат. Твой прицел сработал.')
                : hud.academyResult === 'no-command' ? translated('Legal return. To record a manual return, hold an aim on the right through contact.', 'Мяч возвращён. Чтобы отметить ручной удар, удерживай прицел справа до контакта.')
                : hud.academyResult === 'missed' ? translated('No legal back-glass return yet. Watch the bounce, then try again.', 'Возврата от заднего стекла пока нет. Посмотри на отскок и попробуй снова.')
                : hud.academyResult === 'not-saved' ? translated('Successful return, but this browser could not save it.', 'Мяч возвращён, но браузер не смог сохранить отметку.') : null}
              {academyResetProblem && translated('Could not clear local practice marks.', 'Не удалось удалить отметки.')}
            </div>
            <small data-testid="glass-academy-marks">
              {academyProgress.demo ? translated('Auto shown','Авто показано') : translated('Auto not seen','Авто не просмотрено')} · {' '}
              {academyProgress.manual ? translated('Manual return recorded','Ручной возврат отмечен') : translated('Manual return not recorded','Ручной возврат не отмечен')}
            </small>
            <div className="glass-academy-actions">
              <button type="button" data-testid="glass-academy-demo" onClick={() => controls.current?.startAcademy('demo')}>{translated('Watch Auto','Смотреть Авто')}</button>
              <button type="button" data-testid="glass-academy-manual" onClick={() => controls.current?.startAcademy('manual')}>{translated('Try with aim','Попробовать с прицелом')}</button>
              <a className="live-practice-rehearsal-link" href={practiceRehearsalHref('volley',locale)}>{translated('Try volleys','К ударам с лёта')}</a>
              <a className="live-practice-rehearsal-link" href={regularPracticeHref}>{translated('Classic practice','Обычная тренировка')}</a>
              {(academyProgress.demo || academyProgress.manual) && <button type="button" data-testid="glass-academy-clear"
                onClick={() => {
                  controls.current?.stopAcademy();
                  setAcademyResetProblem(!clearAcademy());
                  setAcademyProgress(readAcademy());
                }}>{translated('Clear local marks','Удалить отметки')}</button>}
            </div>
            <small>{translated('Optional · no rewards','Необязательно · без наград')}</small>
          </section>}
        {academy && hud.academyRun && !menuOpen && <button className="glass-academy-stop" type="button"
          data-testid="glass-academy-stop" onClick={() => controls.current?.stopAcademy()}>
          {translated('Stop drill','Остановить')}
        </button>}
        {fastForward && <span id="live-practice-speed-help" hidden>{t.speedHelp}</span>}
        {sportingPractice && !ordinarySportingPractice && available && !menuOpen && (hud.phase==='ready'||hud.phase==='ended') &&
          <div className="live-practice-scenarios" role="group" aria-label={translated('Practice feed','Тренировочный мяч')}>
            {(['reach','chase','glass','coverage','volley'] as const).map(feed=><button key={feed} type="button"
              data-testid={'sporting-practice-feed-'+feed} aria-pressed={feed===hud.scenario} onClick={()=>restart(feed)}>
              {feed==='reach'?(projectedSportingRole==='cover'?translated('Cover','Подстраховка'):translated('Return','Приём')):feed==='chase'?translated('Wide chase','Вдогонку'):feed==='glass'?translated('Back glass','От стекла'):feed==='coverage'?translated('High ball','Высокий мяч'):translated('Net volley','Удар с лёта')}
            </button>)}
          </div>}
        {sportingPractice && !freeRally && hud.sportingPracticeRally && <small className="live-practice-help" data-testid="sporting-practice-rally-information" data-rally={hud.sportingPracticeRally.ordinal+1}>
          {translated(`Rally ${hud.sportingPracticeRally.ordinal+1}`,`Розыгрыш ${hud.sportingPracticeRally.ordinal+1}`)}
          {hud.sportingPracticeRally.serve && <> · {hud.sportingPracticeRally.serverName} · {hud.sportingPracticeRally.serve.attempt===1?translated('first serve','первая подача'):translated('second serve','вторая подача')}</>}
        </small>}
        {!shotDrill && disposable?.notice && !finishing && <p role="status"  className="live-practice-help"
          data-testid={clubExhibition ? 'live-club-exhibition-notice' : undefined}>{disposable.notice}</p>}
        {hud.phase === 'error' && <p className="live-practice-help">{recordLimit
          ? (playtest && inc2Enabled() ? translated(...choiceCopy.stop) : playtest ? translated('Return to resume this set or choose a quick result.', 'Вернитесь, чтобы продолжить сет или выбрать быстрый результат.')
            : disposable ? translated('This rally exceeded the live recording limit. Return to resume or choose the canonical result.', 'Розыгрыш превысил лимит записи. Вернитесь, чтобы продолжить или выбрать обычный результат.') : translated('This set exceeded the recording limit. Restart the set.', 'Сет превысил лимит записи. Начните сет заново.'))
          : careerEntry && !exhibitionSetup ? translated('Open the exhibition from Play after loading your career.', 'Откройте показательный сет в разделе «Играть» после загрузки карьеры.') : t.error}</p>}
      </div>
      {disposable?.onFinish && hud.phase === 'paused' && !menuOpen && (
        <section className="live-finish" aria-label={t.paused}>
          {!finishing ? <>
            {clubhouseHud && <header className="clubhouse-court-heading" data-pause-partner={pausePartner && !(englishCareerCourt && renderedVenue && exhibitionSetup) ? true : undefined}>
              {!(englishCareerCourt && renderedVenue && exhibitionSetup) && <FrozenCourtPausePortrait partner={pausePartner} />}
              <span data-testid={pauseBrief ? 'frozen-court-brief' : undefined}>{pauseBrief ?? translated('Court break', 'Перерыв на корте')}</span>
              <strong>{titleFinalVenue ? translated('Title Final paused', 'Финал титула на паузе') : translated('Set paused', 'Сет на паузе')}</strong>
              {rankedLabel&&<small className="live-ranked-pause-stage">{rankedLabel}</small>}
              {renderedVenue && exhibitionSetup && (
                <div className="clubhouse-pause-matchup" data-testid="pause-matchup-cast">
                  <span className="clubhouse-pause-own-side">
                    {englishCareerCourt && <span className="clubhouse-pause-own-art" aria-hidden="true">
                      <HeroFace alt="" width={24} height={24} />
                      {pausePartner && <img data-testid="frozen-court-partner" src={pausePartner.src} alt="" width={24} height={24} />}
                    </span>}
                    <span className="clubhouse-pause-pair-label">{englishCareerCourt ? courtPair(nearName) : nearName}</span>
                  </span>
                  <span className="clubhouse-pause-vs" aria-hidden="true">vs</span>
                  <span className="clubhouse-pause-rival-side">
                    {rankedCourt?.generated?<span className="live-ranked-rival-crest" aria-hidden="true">{farName.split(' & ').map(name=>name.trim().charAt(0).toUpperCase()).join('')}</span>:<X3PairArt name={farName} variant="chip" className="clubhouse-pause-rival-art" />}
                    <span className="clubhouse-pause-pair-label">{courtPair(farName)}</span>
                  </span>
                </div>
              )}
              {careerWorldPage() && hud.changeoverPlan && <NetBars first={hud.netFirst} since={hud.netSince} t={translated} />}
              {outcomeSurface === 'pause' && feedbackLine &&
                <p className="clubhouse-paused-point" data-game-beat={hud.gameBeat}
                  data-point-fault={hud.set?.fault === 'fault' ? 'true' : undefined}>
                  <b>{feedbackLine.title}</b>{feedbackLine.detail && <span>{feedbackLine.detail}</span>}
                </p>}
            </header>}
            {careerStaminaReadout}
            {fixedCourtPreferenceNote && <p className="live-practice-help" data-testid="court-preference-paused">{fixedCourtPreferenceNote}</p>}
            <div className={englishCareerCourt ? "road10-pause-actions" : undefined} style={englishCareerCourt ? undefined : {display:"contents"}}>
              <button type="button" className="live-finish-resume" ref={pauseResume} onClick={() => controls.current?.togglePause(true)}>
              <Play size={16} aria-hidden="true"/>{t.resume}
            </button>
              {englishCareerCourt && activeVenue && experience && !compareAudio && disposable?.onExplicitFeedback && <ClubhouseSoundSwitch compact enabled={feedback} ru={false} onToggle={toggleCourtSound} testId="pause-quick-sound" />}
              {/* Beside Resume on the career court, so the pause card gets no taller on a small phone. */}
              <button type="button" ref={menuTrigger} className="live-finish-settings" data-testid="court-settings-open" aria-label="Settings" onClick={toggleMenu}>
                <Settings size={18} aria-hidden="true"/>{!englishCareerCourt && 'Settings'}
              </button>
            </div>
            {/* A cup is an event: Auto may play it, but it is seen to the end. */}
            {!hud.changeover && !(phoneCourt && disposable.loaded.setup.courtLawV1 === 2) && <>
              <button type="button" data-testid="finish-auto" aria-describedby="finish-note" onClick={() => controls.current?.finish()}>
                {translated('Finish automatically', 'Доиграть автоматически')}
              </button>
              <p id="finish-note">{translated('Auto plays the rest; result counts.', 'Авто доиграет этот сет. Результат пойдёт в зачёт.')}</p>
            </>}
            {showExitNote && (clubhouseHud ? <>
              <button type="button" ref={pauseLeave} aria-describedby="inc2-exit-note" onClick={() => controls.current?.leavePaused()}>
                {translated('Leave court', 'Покинуть корт')}
              </button>
              <p id="inc2-exit-note">{translated('Saved score kept; unfinished point restarts from serve.',
                'Игра продолжится с последнего сохранённого счёта. Незавершённый розыгрыш начнётся с подачи.')}</p>
            </> : <p id="inc2-exit-note">{translated(...choiceCopy.leaveSet)}</p>)}
            {!englishCareerCourt && activeVenue && experience && !compareAudio && disposable?.onExplicitFeedback && (
              <div className="clubhouse-pause-sound" data-testid="pause-quick-sound">
                <span>{translated('Court sound', 'Звук корта')}</span>
                <ClubhouseSoundSwitch enabled={feedback} ru={locale === 'ru'} onToggle={toggleCourtSound} />
              </div>
            )}
          </> : finishing === 'running' ? (
            <p role="status" ref={finishStatus} tabIndex={ordinaryPauseOwner ? -1 : undefined} data-testid="finish-status">{translated('Finishing and saving your set…', 'Доигрываем и сохраняем сет…')}</p>
          ) : <>
            <p role="alert">{finishing === 'resource_limit'
              ? translated('Rally limit reached. Reopen to resume from the last saved serve.', 'Лимит розыгрыша. Продолжите с последней сохранённой подачи.')
              : disposable.notice || (disposable.returnSurface === 'cup'
                ? translated('Could not confirm the result. Reopen the saved Cup.', 'Не удалось подтвердить результат. Откройте сохранённый кубок.')
                : translated('Could not confirm the result. Reopen the saved career.', 'Не удалось подтвердить результат. Откройте сохранённую карьеру.'))}</p>
            <button type="button" ref={finishReopen} data-testid="finish-reopen" onClick={disposable.onBack}>
              {disposable.returnSurface === 'cup' ? translated('Reopen Cup', 'Открыть кубок заново')
                : translated('Reopen career', 'Открыть карьеру заново')}
            </button>
          </>}
        </section>
      )}
      {menuOpen && <aside className="live-practice-menu" data-match-controls={phoneCourt && ownSet && locale === 'en' || undefined} aria-label={t.menu}
        role={clubhouseHud ? 'dialog' : undefined} aria-modal={clubhouseHud || undefined} onKeyDown={event => {
          if (event.key === 'Escape') { event.preventDefault(); dismissMenu(); return; }
          if (!clubhouseHud || event.key !== 'Tab') return;
          const focusable = [...event.currentTarget.querySelectorAll<HTMLElement>(
            'button:not(:disabled), input:not(:disabled), summary, [tabindex="0"]',
          )].filter(element => element.getClientRects().length && !element.closest('[inert], [hidden]'));
          const active = document.activeElement instanceof HTMLElement ? document.activeElement : null;
          const target = wrapCourtSettingsFocus(focusable, active, event.shiftKey);
          if (target) { event.preventDefault(); target.focus(); }
        }}>
        <div className="live-practice-menu-head">
          {clubhouseHud ? <div className="clubhouse-court-heading">
            <span>{translated('Court settings', 'Настройки корта')}</span>
            <h1>{courtTitle}</h1>
          </div> : <h1>{courtTitle}</h1>}
          <button type="button" ref={menuClose} aria-label={t.close} onClick={() => dismissMenu()}><X size={18} aria-hidden="true" /></button>
        </div>
        <ClubhouseSettingsOptions active={clubhouseHud} label={translated('Court options', 'Настройки игры')}>
        {phoneCourt && ownSet && locale === 'en' && <fieldset className="live-practice-sound"><legend>Control</legend><ControlChoice /></fieldset>}
        {compactControlMenu && thumbLayoutControl}
        <CourtPreferences compact={compactControlMenu}>
        {experience && !compareAudio && <fieldset className="live-practice-sound"><legend>{translated('Court sound', 'Звук корта')}</legend>
          {clubhouseHud && selective && disposable?.onExplicitFeedback ? <ClubhouseSoundSwitch enabled={feedback} ru={locale === 'ru'} onToggle={toggleCourtSound} />
            : <button type="button" role="switch" aria-label={translated('Court sound', 'Звук корта')} aria-checked={feedback}
                onClick={toggleCourtSound}>
              {feedback ? <Volume2 size={17} aria-hidden="true" /> : <VolumeX size={17} aria-hidden="true" />}
              {feedback ? translated('On', 'Вкл') : translated('Off', 'Выкл')}
            </button>}
        </fieldset>}
        {fixedCourtPreferenceNote && <p className="live-practice-help" data-testid="court-preference-settings">{fixedCourtPreferenceNote}</p>}
        {!compactControlMenu && thumbLayoutControl}
        {teaching && (firstTouch.show || firstTouch.done) && <fieldset className="live-practice-sound">
          <legend>Control tips</legend>
          <button type="button" role="switch" data-testid="court-touch-tips" aria-label="Show control tips" aria-checked={touchTipsOpen}
            onClick={() => setTouchTips(!touchTipsOpen)}>{touchTipsOpen ? 'On' : 'Off'}</button>
          <p className="live-practice-help">{alone ? 'Try the next gesture on court. Change Control here anytime.' : 'Learn the remaining drag on court. Auto is always available.'}</p>
        </fieldset>}
        {phoneCourt && <ComfortCourt ownSet={ownSet && locale !== 'en'}
          {...(matchFeel && !compareAudio && canBuzz() ? { buzz: haptics, onBuzz: setCourtHaptics } : {})} />}
        {allowCourtContrast && <fieldset className="live-practice-sound">
          <legend>{phoneCourt && locale === 'en' ? 'Clearer ball and pairs' : translated('High-contrast court', 'Высокий контраст корта')}</legend>
          <button
            type="button"
            role="switch"
            data-testid="court-high-contrast-switch"
            aria-label={phoneCourt && locale === 'en' ? 'Clearer ball and pairs' : translated('High-contrast court', 'Высокий контраст корта')}
            aria-checked={highContrastCourt}
            onClick={() => {
              const next = !highContrastCourt;
              highContrastRef.current = next;
              setHighContrastCourt(next);
              writeHighContrastCourt(next);
            }}
          >
            {highContrastCourt ? translated('On', 'Вкл') : translated('Off', 'Выкл')}
          </button>
          <p className="live-practice-help">
            {translated('Bolder ball rim and shape-coded pair tags.', 'Чёткий контур мяча и значки пар по форме.')}
          </p>
        </fieldset>}
        {compactControlMenu && visualSettings}
        </CourtPreferences>

        {angleLabActive && <p className="live-practice-help" data-testid="soft-angle-a1-practice">
          {translated('Soft Angle A1 · unrewarded practice', 'Мягкий угол A1 · тренировка без наград')} · {angleLab === 'adaptive'
            ? translated('Adaptive Auto; Manual stays ordinary.', 'Авто выбирает по ситуации; ручной удар остаётся обычным.')
            : translated('Ordinary comparison.', 'Сравнение: обычный удар.')}
        </p>}
        {rehearsal && <p className="live-practice-help">{rehearsalHelp}</p>}
        {offerRehearsal && !academy && <a className="live-practice-rehearsal-link"
          href={academyHref(locale)}>{translated('Academy: back glass','Академия: заднее стекло')}</a>}
        {offerRehearsal && !academy && !pairPlan && <fieldset className="live-practice-rehearsals"><legend>{translated('Shot rehearsal · no rewards', 'Тренировка ударов · без наград')}</legend>
          {(Object.keys(skills) as ShotRehearsal[]).filter(id => id !== rehearsal).map(id =>
            <a key={id} className="live-practice-rehearsal-link" href={practiceRehearsalHref(id, locale, selectedBuild)}>{skills[id].launch}</a>)}
          {rehearsal && <a className="live-practice-rehearsal-link" href={regularPracticeHref}>{translated('Back to practice', 'К тренировке')}</a>}
        </fieldset>}
        {offerRehearsal && !academy && !pairPlan && <fieldset className="live-practice-rehearsals">
          <legend>{translated('Compare builds · no rewards', 'Сравнение сборок · без наград')}</legend>
          <p className="live-practice-help">{translated(`Same feed and team, +${PRACTICE_BUDGET} practice points in one attribute. Watch Auto to compare like for like, or try your own input.`,
            `Одинаковый мяч и состав, +${PRACTICE_BUDGET} тренировочных очков в один атрибут. Сравните в автоигре или попробуйте ручное управление.`)}</p>
          {(['power', 'agility'] as const).filter(choice => choice !== selectedBuild).map(choice =>
            <a key={choice} className="live-practice-rehearsal-link"
              href={practiceRehearsalHref(shotRehearsal ?? 'overhead', locale, choice)}>{buildName[choice]}</a>)}
          {selectedBuild && shotRehearsal && <a className="live-practice-rehearsal-link"
            href={practiceRehearsalHref(shotRehearsal, locale)}>{translated('Standard rehearsal', 'Обычная тренировка')}</a>}
        </fieldset>}
        {offerRehearsal && !academy && <fieldset className="live-practice-rehearsals">
          <legend>{translated('Compare pair plans · no rewards', 'Сравнить планы пары · без наград')}</legend>
          <p className="live-practice-help">{translated('Same athletes, same ball. See how the plan changes where your partner covers.',
            'Те же спортсмены и тот же мяч. Посмотрите, как план меняет позицию партнёра.')}</p>
          {(['net_pressure', 'patient_defense'] as const).filter(plan => plan !== pairPlan).map(plan =>
            <a key={plan} className="live-practice-rehearsal-link" href={pairRehearsalHref(locale, plan)}>{pairPlanName[plan]}</a>)}
          {pairPlan && <a className="live-practice-rehearsal-link" href={regularPracticeHref}>{translated('Back to practice', 'К тренировке')}</a>}
        </fieldset>}
        {!manualServiceTest && !careerEntry && !rehearsal && <><div className="live-practice-scenarios" role="group" aria-label={t.choose}>
          {SCENARIOS.map(id => (
            <button key={id} type="button" data-scenario={id} aria-pressed={id === hud.scenario}
              disabled={!available} onClick={() => { if (id !== hud.scenario) restart(id); }}>
              {t.scenarios[id][0]}
            </button>
          ))}
        </div>
        <p className="live-practice-goal">{physicalCandidate && hud.scenario === 'reach' && params().get('drill') === 'attack' ? translated('Weak lob: position, prepare, attack.', 'Слабая свеча: позиция, подготовка, атака.') : physicalCandidate && hud.scenario === 'reach' && params().get('drill') === 'volley' ? translated('React with a compact volley.', 'Ответьте коротким ударом с лёта.') : t.scenarios[hud.scenario==='chase'||hud.scenario==='volley'?'reach':hud.scenario][1]}</p>
        <p className="live-practice-help">{physicalCandidate ? translated('Left: move. Right: tap for a swing, drag to aim. Without right input strokes stay automatic.', 'Слева: движение. Справа: взмах или прицел. Без правого стика удары автоматические.') : t.controls}</p>
        {physicalCandidate && !angleLabActive && loadedSetup && !disposable?.unified && <fieldset>
          <legend>{translated('Lob discovery', 'Освоение свечи')}</legend>
          <p className="live-practice-help" data-testid="wave3-lob-state">{lobLearned ? translated('Learned permanently in this practice profile.', 'Освоено навсегда в этом тренировочном профиле.') : lobMode === 'unlock' ? translated('Learn free to intentionally aim high. Natural lobs remain available.', 'Освойте бесплатно, чтобы намеренно направлять свечу. Обычные свечи доступны.') : translated('Downward aim already works. Discover the technique to recognize your progress.', 'Прицел вниз уже работает. Освойте технику, чтобы отметить прогресс.')}</p>
          {!lobLearned && <button type="button" disabled={!canDiscoverLob(loadedSetup.setup.athletes[0].permanent)} onClick={() => {
            const learned = discoverLob(localStorage, loadedSetup.setup.athletes[0].permanent);
            lobLearnedRef.current = learned;
            setLobLearned(learned);
          }}>{translated('Discover Lob', 'Освоить свечу')}</button>}
          {lobLearned && <button type="button" onClick={() => { setMode('scenario'); modeRef.current = 'scenario'; setMenuOpen(false); controls.current?.start('reach'); }}>{translated('Try in a rally', 'Попробовать в розыгрыше')}</button>}
        </fieldset>}
        <fieldset><legend>{t.modeTitle}</legend>
          {(['scenario', 'match', 'set'] as const).map(m => <button key={m} type="button" data-mode-choice={m} aria-pressed={mode === m}
            onClick={() => { setMode(m); modeRef.current = m; setMenuOpen(false); if (m === 'match') controls.current?.startMatch(); else if (m === 'set') controls.current?.startSet(); else controls.current?.start(hud.scenario); }}>{t.modeNames[m]}</button>)}
        </fieldset></>}
        {mode === 'match' && <p className="live-practice-help">{t.feedNote}</p>}
        {clubhouseHud ? <details className="clubhouse-court-help" onToggle={event => revealOpenedDetails(event.currentTarget)}>
          <summary>{translated('Controls and court guide', 'Управление и подсказки')}</summary>
          {phoneCourt && ownSet && locale === 'en' ? <div className="road13-court-guide" data-testid="road13-court-guide">
            {mode === 'set' && <div className="road13-guide-row">
              <strong>Format</strong>
              <p className="live-practice-help" data-testid="court-format-guide">{englishSetGuide(hud.set)}</p>
            </div>}
            <div className="road13-guide-row">
              <strong>Touch &amp; pace</strong>
              <p className="live-practice-help">{aimOnLeft
                ? 'Right: drag to move · Left: tap to swing, drag to aim (hold to place).'
                : 'Left: drag to move · Right: tap to swing, drag to aim (hold to place).'}{' '}
                {alone ? 'Lift to stop.' : 'Release anytime for Auto; speed button sets 1×–3× or Key points.'}</p>
            </div>
            <div className="road13-guide-row">
              <strong>Aim &amp; trail</strong>
              <p className="live-practice-help">Wider aim mark means more spread. Trail shows actual ball flight; Path previews the target arc.</p>
            </div>
          </div> : <>
            {mode === 'set' && <p className="live-practice-help" data-testid="court-format-guide">{locale === 'en' ? englishSetGuide(hud.set) : t.setNote}</p>}
            <p className="live-practice-help">{guidance} {swing} {!(alone && locale === 'en') && t.speedHelp}</p>
            <p className="live-practice-help">{translated('Dotted arc: intended shot path. The ball can travel differently.', 'Пунктир: намеченная траектория. Мяч может полететь иначе.')}</p>
          </>}
        </details> : <>
          {mode === 'set' && <p className="live-practice-help" data-testid="court-format-guide">{locale === 'en' ? englishSetGuide(hud.set) : t.setNote}</p>}
          {playtest && <p className="live-practice-help">{guidance} {swing} {t.speedHelp}</p>}
          {!playtest && exhibition && <p className="live-practice-help">{translated('Court art uses representative portraits and equipment.', 'На корте используются типовые изображения игроков и экипировки.')}</p>}
          {visualMode === 'premium-v1' && <p className="live-practice-help">{translated('Dotted arc: intended shot path. The ball can travel differently.', 'Пунктир: намеченная траектория. Мяч может полететь иначе.')}</p>}
        </>}
        {!compactControlMenu && visualSettings}
        {compareAudio ? <>
          <fieldset><legend>{translated('Court sound', 'Звук корта')}</legend>
            <button type="button" aria-pressed={audioMode === 'synth'} onClick={() => setAudioMode('synth')}>{translated('Original synth', 'Исходный звук')}</button>
            <button type="button" aria-pressed={audioMode === 'court'} onClick={() => setAudioMode('court')}>{translated('Court impacts', 'Звуки ударов')}</button>
            <button type="button" aria-pressed={muted} onClick={() => setMuted(value => !value)}>{translated('Mute', 'Без звука')}</button>
          </fieldset>
          <label className="live-practice-volume">
            {translated('Volume', 'Громкость')}
            <input type="range" min={0} max={100} value={volume} onChange={event => setVolume(Number(event.target.value))} />
          </label>
          {typeof navigator.vibrate === 'function' && <fieldset><legend>{translated('Racket haptics', 'Вибрация при ударе')}</legend>
            <button type="button" aria-pressed={haptics} onClick={() => setHaptics(value => !value)}>{haptics ? translated('On', 'Вкл') : translated('Off', 'Выкл')}</button>
          </fieldset>}
        </> : !experience && <fieldset><legend>{t.feedback}</legend>
          <button type="button" aria-pressed={feedback} onClick={() => {
            setFeedback(!feedback);
            disposable?.onExplicitFeedback?.(!feedback);
          }}>{feedback ? translated('On', 'Вкл') : translated('Off', 'Выкл')}</button>
        </fieldset>}
        {!playtest && <fieldset><legend>{t.pace}</legend>
          {PACES.map(p => <button key={p} type="button" aria-pressed={Number(p) === pace} onClick={() => setPace(Number(p))}>{t.paceNames[p]}</button>)}
        </fieldset>}
        {!rehearsal && frozenComparison && loadedSetup && <fieldset><legend>{translated('Career fixture', 'Карьерная конфигурация')}</legend>
          <p className="live-practice-help">{loadedSetup.source} · P {loadedSetup.setup.athletes[0].effective.power.toFixed(1)} · A {loadedSetup.setup.athletes[0].effective.agility.toFixed(1)} · C {loadedSetup.setup.athletes[0].effective.control.toFixed(1)}</p>
        </fieldset>}
        {!careerEntry && !frozenComparison && !staminaMode && <><fieldset className="live-practice-four"><legend>{t.buildTitle}</legend>
          {(Object.keys(BUILD_PRESETS) as Array<keyof typeof BUILD_PRESETS>).map(b => <button key={b} type="button" data-build={b} aria-pressed={alexBuild === b}
            onClick={() => setAlexBuild(b)}>{t.builds[b]}</button>)}
        </fieldset>
        {(['near', 'far'] as const).map(team => (
          <fieldset key={team}><legend>{t.styleTitle} · {team === 'near' ? t.styleNear : t.styleFar}</legend>
            {STYLES.map(st => <button key={st} type="button" data-style={`${team}-${st}`} aria-pressed={styles[team] === st}
              onClick={() => setStyles(prev => ({ ...prev, [team]: st }))}>{t.styleNames[st]}</button>)}
          </fieldset>
        ))}</>}
        </ClubhouseSettingsOptions>
        <div className="live-practice-menu-foot">
          {!disposable && !academy && <button type="button" disabled={!available} onClick={() => careerEntry || manualServiceTest ? controls.current?.startSet() : restart(hud.scenario)}><RotateCcw size={15} aria-hidden="true" />{t.restart}</button>}
          {!phoneCourt && <div className="live-practice-language" aria-label={locale === 'en' ? 'Language' : 'Язык'}>
            <button type="button" lang="en" aria-label="English" aria-pressed={locale === 'en'} onClick={() => setLocale('en')}>EN</button>
            <button type="button" lang="ru" aria-label="Русский" aria-pressed={locale === 'ru'} onClick={() => setLocale('ru')}>RU</button>
          </div>}
          <button type="button" disabled={holdOrdinarySettingsLoad && hud.phase === 'loading'}
            onClick={() => {
              dismissMenu(true);
              if (holdOrdinarySettingsLoad) controls.current?.resume();
              else if (hud.phase === 'paused') controls.current?.togglePause();
            }}><Play size={15} aria-hidden="true" />{t.resume}</button>
        </div>
      </aside>}
      {isProof && <output hidden ref={proof} data-testid="live-practice-proof" />}
    </main>
  );
}
