import {ordinaryMatchFeelProfile} from '../careerWorld/matchFeel';
import {earnedRatingPeak} from './ratingLedger';
import { ratedWorldChoices } from '../longTerm/ratedWorldChoices';
import { isClubPair } from './threePairRoster';
import { playerWords } from '../careerWorld/plainWords';
import { CAREER_REPUTATION_DB_SUFFIX, careerReputationFlag, unifiedPremiumSignature } from '../careerReputation/flag';
import { cupTitles } from '../careerReputation/model';
import { LIVING_HOME_DB_SUFFIX, livingHomeFlag } from '../livingHome/flag';
import { CAREER_WORLD_DB_SUFFIX, careerWorldFlag, careerWorldPage } from '../careerWorld/flag';
import { premiumVisualPilotEnabled } from '../premiumVisualPilot/flag';
import {veteranPartnerGrowth} from '../longTerm/partnerVeteranGrowth';
import { LONG_TERM_DB_SUFFIX, LONG_TERM_FLAG, longTermEnabled, premiumSport4Enabled } from "../longTerm/flag";
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { LongTermProvider, useLongTermWorld } from "../longTerm/context";
import { divisionPairs, rankedWorldView, rankedRoster } from "../longTerm/rankedWorld";
import { rankedCupView, rankedCupAccess, rankedRegionalCupAccess, rankedNationalCupAccess, rankedWorldCupAccess } from "../longTerm/rankedCup";
import { INCREMENTAL3_DB_SUFFIX, INCREMENTAL3_FLAG, ECONOMY_CHALLENGER_DB_SUFFIX, ECONOMY_CHALLENGER_FLAG, ECONOMY_PILOT_FLAG, LEGACY_ECONOMY_PILOT_FLAG, ECONOMY_PILOT_DB_SUFFIX } from "../economyPilot/profileMarker";
import { cashCommissionEnabled, CASH_COMMISSION_FLAG, CASH_COMMISSION_DB_SUFFIX, duplicateFocusEnabled, DUPLICATE_FOCUS_FLAG, DUPLICATE_FOCUS_DB_SUFFIX, assistedManualTransitionEnabled, ASSISTED_MANUAL_FLAG, ASSISTED_MANUAL_DB_SUFFIX, economyProfileEnabled, techniqueMasteryEnabled, TECHNIQUE_MASTERY_DB_SUFFIX, unifiedAlphaEnabled, CLUB_REVISIT_FLAG, CLUB_REVISIT_DB_SUFFIX, PREMIUM_JOURNEY_FLAG, PREMIUM_JOURNEY_DB_SUFFIX, EQUIPMENT_JOURNEY_FLAG, EQUIPMENT_JOURNEY_DB_SUFFIX, UNIFIED_A633_FLAG, UNIFIED_A633_V2_FLAG, UNIFIED_A633_V2_DB_SUFFIX, UNIFIED_ALPHA_FLAG, UNIFIED_ALPHA_DB_SUFFIX } from '../athleteMastery9/techniqueMasteryFlag';
import { longAthleteEnabled, LONG_ATHLETE_DB_SUFFIX, athleteDevelopmentEnabled, ATHLETE_DEVELOPMENT_DB_SUFFIX, ATHLETE_DEVELOPMENT_FLAG } from '../athleteMastery9/athleteDevelopmentFlag';
import { flatDrivePilotEnabled, FLAT_DRIVE_DB_SUFFIX } from '../athleteMastery9/flatDriveFlag';
import { EquipmentMasteryPanel } from '../bplus/EquipmentMasteryPanel';
import { equipmentMasteryEnabled, EQUIPMENT_MASTERY_DB_SUFFIX, outfitStylesEnabled, OUTFIT_STYLES_DB_SUFFIX, outfitPacingEnabled, OUTFIT_PACING_DB_SUFFIX } from '../bplus/equipmentMastery';
import { ELEMENT_TRAINING_DB_SUFFIX,ELEMENT_TRAINING_FLAG, elementTrainingEnabled } from '../talentV03/elementTrainingFlag';
import { A633_CAREER_FLAG, a633CareerEnabled } from '../livePractice/a633Career';
import { heroLookKey, readHeroLook } from '../heroLook/heroLook';
import { athleteDisplayNameKey, athleteKitColorKey, readAthleteDisplayName, readAthleteKitColor } from '../waveX2/athleteDisplayName';
import { staminaCareerEnabled } from '../livePractice/unifiedStamina';
import { racketChoiceEnabled } from '../bplus/racketChoiceV1';
import { clubhouseLiveRivalPlacementEnabled } from '../livePractice/opponentPolicyV1';
import { clubhouseLiveDepthPilotEnabled, clubhouseLiveHeroMasteryEnabled, clubhouseLiveIntegratedRpgEnabled, isCombinedRpgMark } from '../livePractice/heroMasteryV1';
import { trialResultEnabled, type VerifiedTrialPartner } from './verifiedTrialPartner';
import { CROWN_MASTERY_FLAG, canOpenCrownMastery, crownMasteryEnabled } from '../livingWorld7/crownMastery';
import { crownSeriesEnabled } from '../livingWorld7/postCrownSeries';
import { openingPace, sessionPaceEnabled } from '../waveX2/sessionPace';
import { changeoverPilotEnabled } from './liveChangeover';
import { completedTourJournalEnabled } from '../w19/tourJournal';
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { isLivingV05 } from '../livingCareerV05/livingV05';
import { earnedSp } from '../../lib/legacies/progression';
import { formatCashCents } from '../../core/economy/ledger';
import { mapNativeArchiveToEquipmentLoadout } from '../integratedMatch/contract';
import { HELD_FAMILY_V2 } from '../livePractice/joystick';
import type { LivePractice, DisposableLiveSet } from '../livePractice/LivePractice';
import { CONVERGENCE_SCALE, PHYSICAL_POWER_V1_SCALE, isPhysicalScale, setupBuilds, type ScaleId } from '../livePractice/sportingSetup';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import type { DeltaState } from '../w19/deltaEngine';
import type { UnifiedCareerView } from '../w19/DeltaView';
import { clubhouseUxEnabled, isLivingCareer, isProductIntegrity, LEGACIES_DB, LIVING_DB, PRODUCT_INTEGRITY_DB, writeLivingMute } from '../waveX2/livingSession';
import { piece, reachable } from '../waveX2/piece';
import { loadCourtView } from './courtViewLoad';
import { IdbAuthority } from './authority';
import { isExperienceQuickWins, isPremiumExperience, isMaximumCompletion, isGrandQuality, isQualityFloors, isProductWave1, isProductContinuous, isProductNext, isProductFollow, isProductJourneys, isProductOutcomes, PEX_OUTCOMES_CAREER_DB, PEX_JOURNEYS_CAREER_DB, PEX_FOLLOW_CAREER_DB, PEX_NEXT_CAREER_DB, PEX_CONTINUOUS_CAREER_DB, PEX_WAVE1_CAREER_DB, QUALITY_FLOORS_CAREER_DB, GRAND_QUALITY_CAREER_DB, COMPLETION_CAREER_DB, PREMIUM_EXPERIENCE_CAREER_DB, QUICK_WINS_CAREER_DB } from '../experienceQuickWins';
import { cupPresentationCarry, cupReturnToCareer } from '../convergenceCup/presentationCarry';
import { withPinnedRelease } from '../offlineRoute';
import { cupEntryBlock } from '../convergenceCup/legaciesCup';
import { CandidateCareer, canClaimManualMerge, deviceFull, canStartRankedWorld, cupRoad, leagueOpen, canCancelRankedWorld, canStartRankedCup, canCancelRankedCup, type CandidateAction, type CandidateSnapshot } from './candidateCareer';
import { settledLiveChangeover, settledLiveCup, verifiedFirstGlassLesson, verifiedLivePpBlock, verifiedRearGlassSetback } from './candidateSave';
import { preparedLiveSetup } from './deltaAdapter';
import { samePreparedCourt } from './currentCourt';
import { readCourtReturn, type CourtReturnOwner } from './courtReturn';
import { openTabCareer, rememberRestored, rememberTabCareer, reopenKnownCareer, type KnownCareer } from './reopenKnownCareer';
import { CareerRecoverySupport } from './CareerRecoverySupport';
import { CareerFile } from '../careerWorld/CareerFile';
import { EQUIPMENT_BALANCE_DB_SUFFIX,RARITY_POOL_DB_SUFFIX,RARITY_POOL_108_DB_SUFFIX,RARITY_POOL_TARGET_DB_SUFFIX,RARITY_POOL_INTEGER_DB_SUFFIX,RARITY_POOL_FOUR_AXES_DB_SUFFIX,RARITY_POOL_SMOOTH_DB_SUFFIX,RARITY_POOL_HIGH_COURT_DB_SUFFIX } from '../bplus/rarityPool';
import { ARENA_WIN_TOUR_TEST_DB_SUFFIX,ARENA_WIN_TOUR_TEST_PARAM,arenaWinTourTestRoute } from '../careerWorld/arenaWinTourTest';
import { RETURN_STREAK_DB_SUFFIX, returnStreakTest } from '../careerWorld/returnStreak';
import { CareerSwitch } from '../careerWorld/CareerSwitch';
import { careerFiles } from './careerFile';
import { checkpointScale, finishCareer } from './finishCareer';
import { restoreCheckpoint } from './isolation';
import { AutoFinisher } from './finishAuto';
import { LiveMatchRecorder, type LiveMatchRecord, type RecorderCheckpoint } from './record';
import './disposableCareer.css';
import { pageTop } from '../careerWorld/pageTop';
import { incExtension, type IncSave } from '../incrementalV02/extension';
import { configOf, incCurve, validInc } from '../incrementalV02/state';
import { inc2CareerDb, inc2Carry, inc2EcoV2Enabled, inc2Enabled, inc2Ladder } from '../incrementalV02/flag';
import { talent3Carry, talent3Enabled } from '../talentV03/flag';
import { RIVAL_IDENTITY_DB_SUFFIX, rivalIdentityTest } from '../careerWorld/rivalIdentity';
import { forfeitCrown, forfeitEnds, forfeitMeter, ratingStakesOf } from './ratedSave';
import { RATING_TEST_DB_SUFFIX, RATING_TEST_MARK, ratingTestRoute } from '../careerWorld/ratingTest';
import { ALPHA_TEST_MARK,alphaStorageSuffix,worldRatingTest,longWorldRatingTest,comparableWorldRatingTest,smoothComparableWorldRatingTest,explicitComparableWorldRatingTest,fairComparableWorldRatingTest,alphaTestRoute } from '../careerWorld/alphaTest';
import { ROAD_DB_SUFFIX, ROAD_MARK } from '../longTerm/preCrownRoad';
import { RoadProvider, type RoadView } from '../careerWorld/roadView';
import { careerRatingStakesVisible, ForfeitConfirm, ForfeitResult, RatingProvider, type ForfeitAsk, type ForfeitDone, type RatingView } from '../careerWorld/ratingView';

// Wave X.2 is opt-in (?ux=wave-x2): load it on demand so the default and Wave X.1 routes keep their bundle size.
// A Premium start must not download the two legacy presentation trees. The
// existing profile selection below remains the sole authority for which renders.
const DeltaView=lazy(()=>import('../w19/DeltaView').then(m=>({default:m.DeltaView})));
const WaveXCareerView=lazy(()=>import('../waveX/WaveXCareerView').then(m=>({default:m.WaveXCareerView})));
const WaveX2CareerView = piece(() => import('../waveX2/WaveX2CareerView').then(m => ({ default: m.WaveX2CareerView })));
// This legacy kit canvas is decorative; it must not pull court art into Home.
const AthleteEquipmentPreview = lazy(() => import('./AthleteEquipmentPreview').then(m => ({ default:m.AthleteEquipmentPreview }))
  .catch(() => ({ default:() => <></> })));
const importCourt = () => import('../livePractice/LivePractice').then(m => m.LivePractice);


/** `vite build --mode release`. */
declare const __PADEL_BUILD_ID__: string;
const RELEASE = import.meta.env.MODE === 'release';
/** The release page's own first picture (scripts/release-page.mjs), kept until the career is on screen. */
const Boot = () => <div className="boot" role="status"><img src="/assets/release/boot.webp" alt="" width={112} height={112} /><b>Padel: Road to Glory</b><i /></div>;
/** The set is saved; the browser may remember the failed download, so the page itself is opened again. */
const reopenCourtPage = () => void reachable(location.href).then(ok => { if (ok) location.reload(); });
export const UNIFIED_CAREER_DB = 'padel_wave9_unified_career_v1';
const scale = PHYSICAL_POWER_V1_SCALE;
const button = 'min-h-[44px] rounded-lg px-3 py-2 text-sm font-semibold padel-control';
const frame = 'min-h-[100dvh] max-w-[460px] mx-auto p-3 text-[var(--padel-paper)]';

type Court = Pick<DisposableLiveSet, 'loaded' | 'checkpoint' | 'openingPace' | 'athleteIdentity' | 'pauseOnMount' | 'setContext'> & { View: typeof LivePractice; reservation: number; scale: ScaleId; returnOwner?: CourtReturnOwner };
const trouble = (error: unknown): Problem => deviceFull(error) ? 'full' : 'unavailable';
/** How long the note about a refused action stays. */
const REFUSED_MS = 3_500;
type Problem = 'full' | 'stale' | 'unavailable' | 'rejected' | 'checkpoint' | 'court-load';

const PLAYTEST_DB = 'padel_wave_x4_playtest_v1';

const FINISH_DB = 'padel_finish_career_v1';

// Presentation only. A reload after the atomic claim but before paint can still show
// the committed receipt. This marker never issues a write or supplies any reward data.
function rememberReceipt(receiptKey: string, value?: string) {
  try {
    if (value) sessionStorage.setItem(receiptKey, value);
    else sessionStorage.removeItem(receiptKey);
  } catch { /* Optional tab-local presentation cache. */ }
}

export function UnifiedCareer({ playtest = false }: { playtest?: boolean }) {
  const q = new URLSearchParams(location.search);
  const exact=(key:string,value:string)=>q.getAll(key).length===1&&q.get(key)===value;
  const unified=unifiedPremiumSignature(q);
  if(q.has(ALPHA_TEST_MARK)&&(!RELEASE||!unified||!alphaTestRoute(q)))
    return <main role="alert">Invalid Unified Alpha TEST. No save was opened.</main>;
  if(q.has('athleteIntegrationTest')&&(!RELEASE||!exact('athleteIntegrationTest','1')||!unified||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||q.has('career')||q.has('livingHomeV1')||q.has('returnStreakTest')||q.has('rivalIdentityTest')||q.has('rarityPoolTest')||q.has('skillWebTest')||q.has('equipmentBalanceTest')||q.has(ARENA_WIN_TOUR_TEST_PARAM)||q.has(RATING_TEST_MARK)||q.has(ROAD_MARK)))return <main role="alert">Invalid isolated athlete integration TEST. No save was opened.</main>;
  if(q.has(ARENA_WIN_TOUR_TEST_PARAM)&&(!RELEASE||!arenaWinTourTestRoute(q)||q.has('career')||q.has('livingHomeV1')||q.has('rarityPoolTest')||q.has('returnStreakTest')||q.has('rivalIdentityTest')||q.has('equipmentBalanceTest')||q.has('skillWebTest')||q.has('athleteIntegrationTest')||q.has(RATING_TEST_MARK)||q.has(ROAD_MARK)))
    return <main role="alert">Invalid isolated Arena tournament TEST. No save was opened.</main>;
  if(q.has('equipmentBalanceTest')&&(!RELEASE||!exact('equipmentBalanceTest','1')||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||q.has('career')||q.has('returnStreakTest')||q.has('rivalIdentityTest')||q.has('rarityPoolTest')||q.has('skillWebTest')))return <main role="alert">Invalid isolated equipment balance TEST. No save was opened.</main>;
  if(q.has('skillWebTest')&&(!RELEASE||!exact('skillWebTest','1')||!unified||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||q.has('rarityPoolTest')||q.has('livingHomeV1')||q.has('returnStreakTest')||q.has('rivalIdentityTest')||q.has('equipmentBalanceTest')))return <main role="alert">Invalid isolated Skill Web TEST. No save was opened.</main>;
  if(q.has('rarityPoolTest') && (!RELEASE||!(exact('rarityPoolTest','1')||exact('rarityPoolTest','2')||exact('rarityPoolTest','3')||exact('rarityPoolTest','4')||exact('rarityPoolTest','5')||exact('rarityPoolTest','6')||exact('rarityPoolTest','7'))||!['localhost','127.0.0.1','[::1]'].includes(location.hostname)||q.has('career')||q.has('returnStreakTest')||q.has('rivalIdentityTest')))
    return <main role="alert">Invalid isolated rarity TEST. No save was opened.</main>;
  if((q.has(RATING_TEST_MARK)||q.has(ROAD_MARK)) && (!RELEASE||!unified||!ratingTestRoute(q)))
    return <main role="alert">Invalid isolated rating TEST. No save was opened.</main>;
  if ((q.has('club4ChangeoverV1')&&(!unified||!exact('club4ChangeoverV1','1'))) || (q.has('unifiedPremiumTestV1')&&(!unified||!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q))) ||
      (!unified && ((q.has('worldDraw1')&&q.has('rarityOverlapV1')) || (q.has('careerReputation1')&&q.has('racketRolesV1')))))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный единый профиль Premium TEST. Сохранение не открыто.':'Invalid Unified Premium TEST profile. No save was opened.'}</main>;
  if(q.has('worldDraw1')&&(!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q)||
      !exact('worldDraw1','1')||!exact('racketRolesV1','1')||!exact('regionalRotation1','1')||!exact('manualServiceCareer1',unified?'6':'5')||
      !exact('collectionMastery1','2')||!exact(LONG_TERM_FLAG,'7')))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль жеребьёвки National/World TEST. Сохранение не открыто.':'Invalid National/World draw TEST profile. No save was opened.'}</main>;
  if(q.has('rarityOverlapV1')&&(!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q)||
      [['rarityOverlapV1','1'],['racketRolesV1','1'],['collectionMastery1','2'],['regionalRotation1','1'],['manualServiceCareer1',unified?'6':'5']].some(([key,value])=>q.getAll(key!).length!==1||q.get(key!)!==value)))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль улучшения редкостей TEST. Сохранение не открыто.':'Invalid Rarity Overlap TEST profile. No save was opened.'}</main>;
  if(q.has('racketRolesV1')&&(!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q)||
      q.getAll('racketRolesV1').length!==1||q.get('racketRolesV1')!=='1'||q.getAll('collectionMastery1').length!==1||q.get('collectionMastery1')!=='2'))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль моделей ракеток TEST. Сохранение не открыто.':'Invalid Racket Roles TEST profile. No save was opened.'}</main>;
  if(q.has('regionalRotation1')&&(!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q)||
      q.getAll('regionalRotation1').length!==1||q.get('regionalRotation1')!=='1'||q.getAll('collectionMastery1').length!==1||q.get('collectionMastery1')!=='2'))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль ротации соперников TEST. Сохранение не открыто.':'Invalid Regional rotation TEST profile. No save was opened.'}</main>;
  if(q.get('manualServiceCareer1')==='6'&&(q.get('racketRolesV1')!=='1'||q.get('regionalRotation1')!=='1'))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный тестовый профиль выбора приёмов. Сохранение не открыто.':'Invalid Sporting Choice TEST profile. No save was opened.'}</main>;
  if(q.has('manualServiceCareer1')&&(!playtest||!unifiedAlphaEnabled(location.pathname,location.hostname,q)||!premiumSport4Enabled(q)||!longTermEnabled(q)||
      q.getAll('manualServiceCareer1').length!==1||!['1','2','3','4','5','6'].includes(q.get('manualServiceCareer1')??'')||q.getAll('collectionMastery1').length!==1||q.get('collectionMastery1')!=='2'))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль ручной подачи TEST. Сохранение не открыто.':'Invalid Manual Service TEST profile. No save was opened.'}</main>;
  // Runs after the Manual Service check above, so an accepted flag always has the exact isolated profile below it.
  if(careerReputationFlag(q)==='invalid')
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль «Репутация» TEST. Сохранение не открыто.':'Invalid Career Reputation TEST profile. No save was opened.'}</main>;
  if(careerWorldFlag(q)==='invalid')
    return <main role="alert">{q.get('lang')==='ru'?'Неверный профиль «Живая карьера» TEST. Сохранение не открыто.':'Invalid Career World TEST profile. No save was opened.'}</main>;
  if(livingHomeFlag(q)==='invalid')
    return <main role="alert">Invalid Living Home TEST profile. No save was opened.</main>;
  if((q.has("premiumSport41")&&(!playtest||!premiumSport4Enabled(q)||!unifiedAlphaEnabled(location.pathname,location.hostname,q)))||q.has("longTermRpg1") || (q.has(LONG_TERM_FLAG) && (!playtest || !longTermEnabled(q) || !unifiedAlphaEnabled(location.pathname,location.hostname,q))))
    return <main role="alert">{q.get("lang")==="ru"?"Неверный профиль Vision Long-Term TEST. Сохранение не открыто.":"Invalid Vision Long-Term TEST. No save was opened."}</main>;
  if ((q.has("premiumVisionControl1")||q.has("premiumSportingControl1")||q.has("premiumControlJourney1")||q.has("premiumMasteryJourney1")||q.has(EQUIPMENT_JOURNEY_FLAG)||q.has("specializationRebuild1")||q.has(PREMIUM_JOURNEY_FLAG)||q.has(CLUB_REVISIT_FLAG)||q.has(UNIFIED_A633_V2_FLAG) || q.has(CASH_COMMISSION_FLAG) || q.has(DUPLICATE_FOCUS_FLAG) || q.has(ASSISTED_MANUAL_FLAG) || q.has(UNIFIED_ALPHA_FLAG) || q.has(ECONOMY_PILOT_FLAG) || q.has(LEGACY_ECONOMY_PILOT_FLAG) || q.has(ECONOMY_CHALLENGER_FLAG) || q.has(INCREMENTAL3_FLAG)) && (!playtest || !unifiedAlphaEnabled(location.pathname,location.hostname,q)))
    return <main role="alert">{q.get('lang')==='ru'?'Неверный локальный профиль Closed Alpha. Сохранение не открыто.':'Invalid local Closed Alpha profile. No save was opened.'}</main>;
  return <UnifiedCareerProfile playtest={playtest} />;
}

const qHasClubRevisit=()=>new URLSearchParams(location.search).get(CLUB_REVISIT_FLAG)==='1';

function UnifiedCareerProfile({ playtest }: { playtest: boolean }) {
  const [unifiedAlpha] = useState(()=>unifiedAlphaEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [premiumJourney]=useState(()=>unifiedAlpha&&(new URLSearchParams(location.search).get(PREMIUM_JOURNEY_FLAG)==='3'?3 as const:new URLSearchParams(location.search).get(PREMIUM_JOURNEY_FLAG)==='2'?2 as const:new URLSearchParams(location.search).get(PREMIUM_JOURNEY_FLAG)==='1'));
  const [sportingControlJourney]=useState(()=>unifiedAlpha&&new URLSearchParams(location.search).get("premiumSportingControl1")==="1");
  const [visionControlJourney]=useState(()=>premiumJourney===3&&new URLSearchParams(location.search).get("premiumVisionControl1")==="1");
  const [visionLongTerm]=useState(()=>visionControlJourney&&longTermEnabled(new URLSearchParams(location.search))&&(new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='7'?7 as const:new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='6'?6 as const:new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='5'?5 as const:new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='4'?4 as const:new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='3'?3 as const:new URLSearchParams(location.search).get(LONG_TERM_FLAG)==='2'?2 as const:true));
  const [premiumSport4]=useState(()=>unifiedAlpha&&premiumSport4Enabled(new URLSearchParams(location.search)));
  // Collection Mastery TEST: voluntary upgrade target (1) or target with bounded protection (2), only on exact Vision Ranked Pro.
  const [collectionMastery]=useState<0|1|2>(()=>{const q=new URLSearchParams(location.search),v=q.get('collectionMastery1');return premiumSport4&&visionLongTerm===7&&q.getAll('collectionMastery1').length===1&&v==='2'?Number(v) as 1|2:0;});
  const [unifiedPremiumTestV1]=useState(()=>unifiedPremiumSignature(new URLSearchParams(location.search))?1 as const:undefined);
  const [club4ChangeoverV1]=useState(()=>unifiedPremiumTestV1===1&&new URLSearchParams(location.search).get('club4ChangeoverV1')==='1'?1 as const:undefined);
  const [rarityOverlapV1]=useState(()=>collectionMastery===2&&new URLSearchParams(location.search).get('rarityOverlapV1')==='1'?1 as const:undefined);
  const [worldDrawV1]=useState(()=>collectionMastery===2&&new URLSearchParams(location.search).get('worldDraw1')==='1'?1 as const:undefined);
  const [racketRolesV1]=useState(()=>collectionMastery===2&&new URLSearchParams(location.search).get('racketRolesV1')==='1'?1 as const:undefined);
  const [regionalRotationV1]=useState(()=>collectionMastery===2&&new URLSearchParams(location.search).get('regionalRotation1')==='1'?1 as const:undefined);
  const [manualServiceCareer]=useState<boolean|2|3|4|5|6>(()=>{const version=new URLSearchParams(location.search).get('manualServiceCareer1');return collectionMastery===2&&(version==='6'?6:version==='5'?5:version==='4'?4:version==='3'?3:version==='2'?2:version==='1');});
  const [careerReputation]=useState(()=>(unifiedPremiumTestV1===1||manualServiceCareer===3||manualServiceCareer===4)&&careerReputationFlag(location.search)==='on');
  const [controlJourney]=useState(()=>unifiedAlpha&&(visionControlJourney||sportingControlJourney||new URLSearchParams(location.search).get("premiumControlJourney1")==="1"));
  const [masteryJourney]=useState(()=>unifiedAlpha&&new URLSearchParams(location.search).get("premiumMasteryJourney1")==="1");
  const [equipmentJourney]=useState(()=>unifiedAlpha&&new URLSearchParams(location.search).get(EQUIPMENT_JOURNEY_FLAG)==="1");
  const [specializationRebuild]=useState(()=>Boolean(premiumJourney)&&new URLSearchParams(location.search).get("specializationRebuild1")==="1");
  const [clubRevisit]=useState(()=>unifiedAlpha&&qHasClubRevisit());
  const [cashCommission] = useState(()=>cashCommissionEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [duplicateFocus] = useState(()=>duplicateFocusEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [assistedManual] = useState(()=>assistedManualTransitionEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [economyPilot] = useState(()=>economyProfileEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [finishEnabled] = useState(() => playtest && new URLSearchParams(location.search).get('finish') === '1');
  const [beta] = useState(() => finishEnabled && new URLSearchParams(location.search).get('beta') === '1');
  const [living] = useState(() => isLivingCareer(beta, new URLSearchParams(location.search)));
  const [truthUi] = useState(() => isProductIntegrity(living, new URLSearchParams(location.search)));
  const [legacies] = useState(() => truthUi && new URLSearchParams(location.search).get('legacies') === '1');
  const [convergence] = useState(() => legacies && new URLSearchParams(location.search).get('convergence') === '1');
  const [closure] = useState(() => convergence && new URLSearchParams(location.search).get('closure') === '1');
  const [experience] = useState(() => closure && new URLSearchParams(location.search).get('experience') === '1');
  const quickWins = isExperienceQuickWins(experience, new URLSearchParams(location.search));
  const premium2 = isPremiumExperience(quickWins, new URLSearchParams(location.search));
  const complete = isMaximumCompletion(premium2, new URLSearchParams(location.search));
  const grand = isGrandQuality(complete, new URLSearchParams(location.search));
  const floors = isQualityFloors(grand, new URLSearchParams(location.search));
  const wave1 = isProductWave1(floors, new URLSearchParams(location.search));
  const continuous = isProductContinuous(wave1, new URLSearchParams(location.search));
  const pexNext = isProductNext(continuous, new URLSearchParams(location.search));
  const pexFollow = isProductFollow(pexNext, new URLSearchParams(location.search));
  const pexJourneys = isProductJourneys(pexFollow, new URLSearchParams(location.search));
  const pexOutcomes = isProductOutcomes(pexJourneys, new URLSearchParams(location.search));
  // V0.2 incremental slice: off by default; on only with the full outcomes chain + inc2=1, in its own disposable save.
  const [inc2] = useState(() => pexOutcomes && inc2Enabled());
  const [inc2V2] = useState(() => pexOutcomes && inc2EcoV2Enabled());
  const [talent3] = useState(() => convergence && talent3Enabled());
  const [athletePlan] = useState(() => {
    const query = new URLSearchParams(location.search);
    return closure && inc2V2 && query.getAll('athletePlan1').length === 1 && query.get('athletePlan1') === '1';
  });
  const [legacyChangeoverRequested] = useState(() => closure && inc2 && inc2V2 && clubhouseUxEnabled(location.pathname,
    new URLSearchParams(location.search), playtest && living && premium2 && convergence) &&
    changeoverPilotEnabled(new URLSearchParams(location.search)));
  // D23 Integrated Sporting RPG v1: one candidate composing hero mastery, rival profiles and racket models.
  const [integratedRpgV1] = useState(() => closure && inc2 && inc2V2 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest && living && premium2 && convergence) &&
    clubhouseLiveIntegratedRpgEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [integratedDepthPilot] = useState(() => integratedRpgV1 && clubhouseLiveDepthPilotEnabled(
    location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [staminaCareer] = useState(() => integratedDepthPilot && staminaCareerEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [crownMastery] = useState(() => staminaCareer && crownMasteryEnabled(
    location.pathname, location.hostname, new URLSearchParams(location.search)));
  const [a633Career] = useState(() => crownMastery && a633CareerEnabled(location.pathname, location.hostname, new URLSearchParams(location.search))
    ? unifiedAlpha && new URLSearchParams(location.search).get(UNIFIED_A633_V2_FLAG)==='1' ? 2 as const : true : false);
  const [elementTraining] = useState(() => crownMastery && !a633Career && elementTrainingEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  // An old pilot bookmark must not strip career features from the unified entry.
  const liveChangeover = legacyChangeoverRequested && !integratedRpgV1;
  const [heroMasteryV1] = useState(() => closure && inc2 && inc2V2 && !liveChangeover && !integratedRpgV1 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest && living && premium2 && convergence) &&
    clubhouseLiveHeroMasteryEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [rivalPlacementV1] = useState(() => closure && inc2 && inc2V2 && !liveChangeover && !heroMasteryV1 && !integratedRpgV1 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest && living && premium2 && convergence) &&
    clubhouseLiveRivalPlacementEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [racketChoiceV1] = useState(() => closure && inc2 && inc2V2 && !liveChangeover && !heroMasteryV1 && !rivalPlacementV1 && !integratedRpgV1 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest && living && premium2 && convergence) &&
    racketChoiceEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const baseDb = integratedRpgV1 ? inc2CareerDb() + (staminaCareer ? (crownMastery ? (a633Career ? '_d23_stamina_pilot_v1_career_mastery_a633_v1' : '_d23_stamina_pilot_v1_career_mastery_v1') : '_d23_stamina_pilot_v1') : integratedDepthPilot ? '_d23_depth_pilot_v1' : '_d23_rpg_v1') : racketChoiceV1 ? inc2CareerDb() + '_d23_racket_choice_v1' : heroMasteryV1 ? inc2CareerDb() + '_d23_hero_mastery_v1'
    : rivalPlacementV1 ? inc2CareerDb() + '_d23_rival_placement_v1' : liveChangeover ? inc2CareerDb() + '_live_changeover_v1' : inc2 ? inc2CareerDb() : pexOutcomes ? PEX_OUTCOMES_CAREER_DB : pexJourneys ? PEX_JOURNEYS_CAREER_DB : pexFollow ? PEX_FOLLOW_CAREER_DB : pexNext ? PEX_NEXT_CAREER_DB : continuous ? PEX_CONTINUOUS_CAREER_DB : wave1 ? PEX_WAVE1_CAREER_DB : floors ? QUALITY_FLOORS_CAREER_DB : grand ? GRAND_QUALITY_CAREER_DB : complete ? COMPLETION_CAREER_DB : premium2 ? PREMIUM_EXPERIENCE_CAREER_DB : quickWins ? QUICK_WINS_CAREER_DB : experience ? 'padel_legacies_experience_v1' : closure ? 'padel_legacies_closure_v1' : convergence ? 'padel_legacies_convergence_v1' : legacies ? LEGACIES_DB : truthUi ? PRODUCT_INTEGRITY_DB : living ? LIVING_DB : beta ? 'padel_grand_beta_v1' : finishEnabled ? FINISH_DB : playtest ? PLAYTEST_DB : UNIFIED_CAREER_DB;
  const [equipmentMastery]=useState(()=>crownMastery && (!a633Career || unifiedAlpha) && !elementTraining && equipmentMasteryEnabled(
    location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [outfitStyles] = useState(() => equipmentMastery && outfitStylesEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [outfitPacing] = useState(() => outfitStyles && outfitPacingEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [flatDrivePilot] = useState(() => crownMastery && !a633Career && !elementTraining && !equipmentMastery &&
    flatDrivePilotEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [techniqueMastery] = useState(() => crownMastery && (!a633Career || unifiedAlpha) && !elementTraining && (!equipmentMastery || unifiedAlpha) && !flatDrivePilot &&
    techniqueMasteryEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [athleteDevelopment] = useState(() => techniqueMastery &&
    athleteDevelopmentEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const [longAthlete] = useState(() => athleteDevelopment && longAthleteEnabled(location.pathname,location.hostname,new URLSearchParams(location.search)));
  const controlDb = baseDb + (unifiedAlpha ? UNIFIED_ALPHA_DB_SUFFIX + (visionControlJourney?'_vision_control_test_v1'+(visionLongTerm===7?(premiumSport4?'_vision_premium_sport4_v1'+(collectionMastery?'_collection_mastery_b_test_v1':''):'_vision_ranked_pro_v1'):visionLongTerm===6?'_vision_ranked_cup_v1':visionLongTerm===5?'_vision_ranked_event_v1':visionLongTerm===4?'_vision_prime_endurance_v1':visionLongTerm===3?'_vision_prime_physical_v1':visionLongTerm===2?'_vision_prime_sport_v1':visionLongTerm?LONG_TERM_DB_SUFFIX:''):sportingControlJourney?'_premium_sporting_control_test_v1':controlJourney?'_premium_control_test_v1':'')+(masteryJourney?'_premium_mastery_journey_test_v1':'')+(equipmentJourney?EQUIPMENT_JOURNEY_DB_SUFFIX:'') + (premiumJourney===3?'_vision_journey_test_v1':premiumJourney===2?'_premium_sporting_journey_test_v1':premiumJourney?PREMIUM_JOURNEY_DB_SUFFIX:'')+(specializationRebuild?'_specialization_rebuild_test_v1':'') + (clubRevisit?CLUB_REVISIT_DB_SUFFIX:'') + (a633Career===2 ? UNIFIED_A633_V2_DB_SUFFIX : '') + (cashCommission ? CASH_COMMISSION_DB_SUFFIX : '') + (duplicateFocus ? DUPLICATE_FOCUS_DB_SUFFIX : '') + (assistedManual ? ASSISTED_MANUAL_DB_SUFFIX : '') + (economyPilot ? ECONOMY_PILOT_DB_SUFFIX + (economyPilot === "rpg3" ? INCREMENTAL3_DB_SUFFIX : economyPilot === "challenger" ? ECONOMY_CHALLENGER_DB_SUFFIX : "") : "") : ((elementTraining ? ELEMENT_TRAINING_DB_SUFFIX : '') + (equipmentMastery ? EQUIPMENT_MASTERY_DB_SUFFIX : '') + (outfitStyles ? OUTFIT_STYLES_DB_SUFFIX : '') + (outfitPacing ? OUTFIT_PACING_DB_SUFFIX : '') + (flatDrivePilot ? FLAT_DRIVE_DB_SUFFIX : '') + (techniqueMastery ? TECHNIQUE_MASTERY_DB_SUFFIX : '') + (longAthlete ? LONG_ATHLETE_DB_SUFFIX : athleteDevelopment ? ATHLETE_DEVELOPMENT_DB_SUFFIX : '')));
  const [careerWorld]=useState(()=>careerReputation&&careerWorldFlag(location.search)==='on');
  const unifiedCareerWorldV1=careerWorld && unifiedPremiumTestV1===1 ? 1 as const : undefined;
  /** Living Home TEST: a new career of its own, in its own storage. */
  const [livingHome]=useState(()=>unifiedCareerWorldV1===1&&livingHomeFlag(location.search)==='on');
  const [streakTest]=useState(()=>RELEASE && unifiedCareerWorldV1===1 && !livingHome && returnStreakTest());
  /** Stable rival identity TEST: a new career of its own, in its own storage. Off without the mark in the address. */
  const [rivalTest]=useState(()=>unifiedCareerWorldV1===1 && !livingHome && !streakTest && rivalIdentityTest());
  /** Unified Alpha TEST: gear, skill web, collection, rating and road in one new career of its own (docs/unified-alpha-test.md). */
  const [alphaTest]=useState(()=>RELEASE&&unifiedCareerWorldV1===1&&!livingHome&&!streakTest&&!rivalTest&&alphaTestRoute());
  const [arenaWinTourTest]=useState(()=>RELEASE&&unifiedCareerWorldV1===1&&!livingHome&&!streakTest&&!rivalTest&&arenaWinTourTestRoute());
  const [rarityPoolTest]=useState(()=>{const q=new URLSearchParams(location.search);const flag=q.get('rarityPoolTest');return RELEASE&&unifiedCareerWorldV1===1&&!livingHome&&!streakTest&&!rivalTest?((alphaTest||q.get('athleteIntegrationTest')==='1'||q.get('equipmentBalanceTest')==='1')?8 as const:flag==='7'?7 as const:flag==='6'?6 as const:flag==='5'?5 as const:flag==='4'?4 as const:flag==='3'?3 as const:flag==='2'?2 as const:flag==='1'?1 as const:undefined):undefined;});
  /** Unified rating TEST: a new career with one earned rating under the W61 win-only tournament law, in its own storage. */
  const [ratedTest]=useState(()=>RELEASE && unifiedCareerWorldV1===1 && !livingHome && !streakTest && !rivalTest && (alphaTest || !rarityPoolTest && !arenaWinTourTest && ratingTestRoute()));
  const [roadTest]=useState(()=>alphaTest || ratedTest && new URLSearchParams(location.search).has(ROAD_MARK));
  const winTourLaw=arenaWinTourTest||ratedTest;
  const skillWeb=RELEASE&&unifiedCareerWorldV1===1?(alphaTest||new URLSearchParams(location.search).get('athleteIntegrationTest')==='1'?2 as const:new URLSearchParams(location.search).get('skillWebTest')==='1'?1 as const:undefined):undefined;
  const db=controlDb+(worldDrawV1?'_world_draw_test_v1':'')+(rarityOverlapV1?'_rarity_overlap_test_v1':'')+(racketRolesV1?'_racket_roles_test_v1':'')+(regionalRotationV1?'_regional_roster_rotation_test_v1':'')+(manualServiceCareer===6?'_sporting_choice_test_v1':manualServiceCareer===5?'_manual_catalogue_career_test_v1':manualServiceCareer===4?'_manual_glass_career_test_v1':manualServiceCareer===3?'_service_rules_career_test_v3':manualServiceCareer===2?'_service_fence_career_test_v2':manualServiceCareer?'_manual_service_career_test_v1':'')+(careerReputation?CAREER_REPUTATION_DB_SUFFIX:'')+(unifiedPremiumTestV1?'_unified_premium_test_v1':'')+(club4ChangeoverV1?'_club4_changeover_test_v1':'')+(careerWorld?CAREER_WORLD_DB_SUFFIX:'')+(unifiedCareerWorldV1?'_single_drill_v1':'')+(livingHome?LIVING_HOME_DB_SUFFIX:'')+(streakTest?RETURN_STREAK_DB_SUFFIX:'')+(rivalTest?RIVAL_IDENTITY_DB_SUFFIX:'')+(alphaTest?alphaStorageSuffix():(skillWeb===2?'_athlete_integration_test_v1':skillWeb?'_skill_web_test_v1':'')+(rarityPoolTest===8?EQUIPMENT_BALANCE_DB_SUFFIX:rarityPoolTest===7?RARITY_POOL_HIGH_COURT_DB_SUFFIX:rarityPoolTest===6?RARITY_POOL_SMOOTH_DB_SUFFIX:rarityPoolTest===5?RARITY_POOL_FOUR_AXES_DB_SUFFIX:rarityPoolTest===4?RARITY_POOL_INTEGER_DB_SUFFIX:rarityPoolTest===3?RARITY_POOL_TARGET_DB_SUFFIX:rarityPoolTest===2?RARITY_POOL_108_DB_SUFFIX:rarityPoolTest===1?RARITY_POOL_DB_SUFFIX:'')+(arenaWinTourTest?ARENA_WIN_TOUR_TEST_DB_SUFFIX:'')+(roadTest?ROAD_DB_SUFFIX:ratedTest?RATING_TEST_DB_SUFFIX:''));
  const receiptKey = db + ':pending-receipt';
  const [sessionPace] = useState(() => {
    const route = new URLSearchParams(location.search);
    return playtest && finishEnabled && inc2V2 && !liveChangeover && sessionPaceEnabled(location.pathname, route) &&
      clubhouseUxEnabled(location.pathname, route, living && premium2 && convergence);
  });
  const [clubSeries] = useState(() => !liveChangeover && finishEnabled && living && premium2 && convergence && inc2V2 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest) &&
    crownSeriesEnabled(location.pathname,location.search));
  const [signedTrial] = useState(() => !liveChangeover && finishEnabled && inc2V2 &&
    clubhouseUxEnabled(location.pathname,new URLSearchParams(location.search),playtest) &&
    trialResultEnabled(location.pathname,location.search));
  const [career] = useState(() => new CandidateCareer(new IdbAuthority(db), convergence, closure, inc2 ? incExtension(inc2Ladder(), inc2V2 ? 2 : 1, economyPilot, careerReputation, careerWorld, unifiedCareerWorldV1===1, livingHome, RELEASE && unifiedCareerWorldV1===1 && !livingHome,streakTest,RELEASE && unifiedCareerWorldV1===1 && !livingHome && !streakTest,rivalTest,RELEASE && unifiedCareerWorldV1===1 && !livingHome && !streakTest && !rivalTest,RELEASE && unifiedCareerWorldV1===1 && !livingHome && !streakTest && !rivalTest) : undefined, talent3 && inc2V2, athletePlan, { crownSeries: clubSeries, liveChangeover, signedTrial, heroMasteryV1, rivalPlacementV1, racketChoiceV1, integratedRpgV1, integratedDepthPilot, staminaCareer, crownMastery, a633Career, elementTrainingV1:elementTraining,equipmentMastery,outfitStyles,outfitPacing,flatDrivePilot,techniqueMastery,athleteDevelopment:unifiedAlpha?3:longAthlete?2:athleteDevelopment,economyPilot:Boolean(economyPilot),economyChallenger:economyPilot==="challenger",incremental3:economyPilot==="rpg3",duplicateFocus,cashCommission,clubRevisit,premiumJourney,specializationRebuild,equipmentJourney,masteryJourney,controlJourney,visionLongTerm,rankedRosterPolicy:premiumSport4?2:undefined,regionalRotationV1,racketRolesV1,rarityOverlapV1,...(unifiedCareerWorldV1===1&&!livingHome?{clubSeasonV1:1 as const}:{}),...(ratedTest?{ratingTestV1:1 as const,...(roadTest?{preCrownTestV1:1 as const}:{})}:{}),worldDrawV1,unifiedPremiumTestV1,club4ChangeoverV1,unifiedCareerWorldV1,...(rarityPoolTest?{rarityPoolV1:rarityPoolTest===8?7 as const:rarityPoolTest,...(rarityPoolTest===8?{equipmentBalanceV1:1 as const,taskRewardsFreshV1:1 as const,sportMasteryFreshV1:1 as const,...(alphaTest?{arenaWinTourTestV1:1 as const,unifiedAlphaTestV1:1 as const,...(comparableWorldRatingTest()?{ratingLaw:'world-comparable-elo' as const,...(fairComparableWorldRatingTest()?{comparableEconomy:3 as const}:explicitComparableWorldRatingTest()?{comparableEconomy:2 as const}:smoothComparableWorldRatingTest()?{comparableEconomy:1 as const}:{})}:longWorldRatingTest()?{ratingLaw:'world-long-ladder' as const}:worldRatingTest()?{ratingLaw:'world-ladder' as const}:{})}:{})}:{})}:RELEASE&&unifiedCareerWorldV1===1&&!livingHome&&!streakTest&&!rivalTest?{rarityPoolFreshV1:1 as const,taskRewardsFreshV1:1 as const,sportMasteryFreshV1:1 as const,...(winTourLaw?{arenaWinTourTestV1:1 as const}:{})}:{}),partnerGrowthV1:premiumSport4?1:undefined,...(collectionMastery?{upgradeTarget:collectionMastery}:{}),manualServiceCareer,skillWeb }));
  const [snapshot, setSnapshot] = useState<CandidateSnapshot>();
  const longTermView=useLongTermWorld(Boolean(visionLongTerm),db,snapshot?.save);
  // The view projects committed snapshots. Only the current authority revision can issue a write.
  const latest = useRef<CandidateSnapshot | undefined>(undefined);
  // Keep a read-only anchor when a failed write/return invalidates latest.
  // The same tab can reopen its observed Stamina career without creating a replacement.
  const knownCareer = useRef<KnownCareer | undefined>(undefined);
  const [court, setCourt] = useState<Court>();
  const [openingCourt, setOpeningCourt] = useState(false);
  const courtRequest = useRef<AbortController | undefined>(undefined);
  useEffect(() => () => { courtRequest.current?.abort(); }, []);

  const [focusDraftReturn, setFocusDraftReturn] = useState(false);
  // Drain completed serve attempts before reopening preparation or showing a reward.
  const queue = useRef(Promise.resolve());
  const [problem, setProblem] = useState<Problem>();
  useEffect(() => {
    if (problem !== 'court-load') return;
    window.addEventListener('online', reopenCourtPage);
    return () => window.removeEventListener('online', reopenCourtPage);
  }, [problem]);
  // A refused action has changed nothing, so its note goes away by itself and never keeps the other buttons shut.
  useEffect(() => {
    if (!unifiedCareerWorldV1 || problem !== 'rejected') return;
    const id = window.setTimeout(() => setProblem(now => now === 'rejected' ? undefined : now), REFUSED_MS);
    return () => window.clearTimeout(id);
  }, [problem]);
  const [busy, setBusy] = useState(true);
  const locked = useRef(true);
  // Presentation only. A case receipt omits PP paid on an eight-set boundary.
  const [resultPP, setResultPP] = useState<{ seq: number; gain: number }>();
  const [reward, setReward] = useState(false);
  const [freshRewardReservation, setFreshRewardReservation] = useState<number>();
  const [appliedTrial,setAppliedTrial] = useState<VerifiedTrialPartner>();
  const shownResult=snapshot?.save.result;
  useEffect(()=>{
    let current=true;
    const row=latest.current;
    if (!reward || !signedTrial || !row || row.save.result!==shownResult || problem) {
      setAppliedTrial(undefined);
      return;
    }
    void career.readAppliedTrial(row).then(fact=>{if(current) setAppliedTrial(fact);})
      .catch(()=>{if(current) setAppliedTrial(undefined);});
    return ()=>{current=false;};
  },[career,signedTrial,reward,shownResult,problem]);
  const query = new URLSearchParams(location.search);
  const ru = query.get('lang') === 'ru';
  const ux = playtest ? 'wave-x3' : query.get('ux');
  const waveX = ux === 'wave-x' || ux === 'wave-x2' || ux === 'wave-x3';
  const t = playerWords((en, translated) => ru ? translated : en, ru);

  function observeCareer(next: CandidateSnapshot) {
    latest.current = next;
    if (!staminaCareer) return;
    knownCareer.current = { row: next.row, save: { identity: next.save.identity } };
    rememberTabCareer(db,knownCareer.current);
  }

  function publish(next: CandidateSnapshot, atomicQuickRound = false) {
    const before = latest.current?.save.delta;
    const after = next.save.delta;
    if (playtest && before && (before.draft || atomicQuickRound) && after.matchSeq === before.matchSeq + 1 && before.archive && after.archive) {
      setResultPP({ seq: after.matchSeq, gain: (after.archive.ppHalf - before.archive.ppHalf) / 2 });
    }
    observeCareer(next);
    setSnapshot(next);
  }

  async function reopen() {
    setFreshRewardReservation(undefined);
    try {
      const recovered = staminaCareer
        ? await openTabCareer(career,db,knownCareer.current) : { current: await career.open() };
      if ('problem' in recovered) {
        latest.current = undefined;
        setProblem(recovered.problem);
        return;
      }
      const opened = recovered.current;
      publish(opened);
      if (finishEnabled) {
        const { result, delta } = opened.save;
        try {
          const marker = sessionStorage.getItem(receiptKey);
          setReward(!delta.draft && result?.source === 'live' &&
            marker === JSON.stringify([opened.save.identity, result.receipt.reservation, result.receipt.matchId]));
        } catch { setReward(false); }
      }
      setProblem(undefined);
    } catch (error) {
      latest.current = undefined;
      setProblem(trouble(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  useEffect(() => { void reopen(); }, []);
  useEffect(() => {
    if (court) return;
    document.documentElement.lang = ru ? 'ru' : 'en';
    document.title = (ru ? 'Живая карьера' : 'Live Career') + ' · Padel';
  }, [court, ru]);

  async function change(action: CandidateAction, clockOnly = false) {
    if (locked.current) return;
    if (!clockOnly) {
      locked.current = true;
      setBusy(true);
    }
    const pending = queue.current.then(async () => {
      const current = latest.current;
      if (!current || (action.type === 'develop' && current.save.delta.draft)) return;
      try {
        const result = await career.writeSnapshot(current, action, clockOnly ? undefined : Date.now());
        if (result.status === 'applied') {
          if (finishEnabled && (action.type === 'prepare' || action.type === 'prepare-ranked-world' || action.type === 'prepare-ranked-cup')) rememberReceipt(receiptKey);
          publish(result.snapshot, action.type === 'crown-series-round');
          if (!clockOnly) setProblem(undefined);
          return result.snapshot.save.delta;
        }
        if (result.status !== 'rejected') latest.current = undefined;
        if (!clockOnly || result.status !== 'rejected') setProblem('full' in result ? 'full' : result.status);
      } catch (error) {
        setProblem(trouble(error));
        latest.current = undefined;
      }
    });
    queue.current = pending.then(() => undefined);
    try {
      return await pending;
    } finally {
      if (!clockOnly) {
        locked.current = false;
        setBusy(false);
      }
    }
  }

  // Career World only: its save has one profile, so a file made here opens on every phone with the game.
  const [files] = useState(() => {
    if (!unifiedCareerWorldV1) return;
    const made = careerFiles(career, db, typeof __PADEL_BUILD_ID__ === 'string' ? __PADEL_BUILD_ID__ : '', (known, applyNotes) => {
      latest.current = undefined;
      rememberRestored(db, known);
      try { sessionStorage.removeItem(receiptKey); } catch { /* Then a mismatching receipt is ignored at start. */ }
      // The screens leave first, so none of them writes its notes of the replaced career over the restored ones.
      flushSync(() => setSnapshot(undefined));
      applyNotes();
      location.reload();
    });
    return { ...made, restore: async (found: Parameters<typeof made.restore>[0]) => {
      if (locked.current) return false;
      locked.current = true;
      await queue.current;
      if (await made.restore(found)) return true;
      locked.current = false;
      return false;
    } };
  });

  const hasSnapshot = Boolean(snapshot);
  const hasDraft = Boolean(snapshot?.save.delta.draft);
  useEffect(() => {
    if (!hasSnapshot || court || hasDraft) return;
    const tick = () => {
      if (!document.hidden) void change({ type: 'advance', now: Date.now() }, true);
    };
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [hasSnapshot, court, hasDraft]);

  async function settle(record: LiveMatchRecord, reservation: number) {
    if (finishEnabled) {
      const current = latest.current?.save;
      if (current?.reservation !== reservation || current.interrupted?.finished?.matchId !== record.matchId) return false;
      rememberReceipt(receiptKey, JSON.stringify([current.identity, reservation, record.matchId]));
      performance.mark('finish-settle-start');
    }
    // settleLiveAtomic verifies synchronously before its first IndexedDB await.
    const transaction = career.settle(record, reservation, Date.now());
    if (finishEnabled) performance.mark('finish-verify-end');
    const result = await transaction;
    if (finishEnabled) performance.mark('finish-settle-end');
    if (result.status === 'applied' || (result.status === 'duplicate' && result.applied)) {
      const recovered = staminaCareer
        ? knownCareer.current ? await reopenKnownCareer(career, knownCareer.current) : { problem: 'unavailable' as const }
        : { current: await career.open() };
      if ('problem' in recovered) {
        latest.current = undefined;
        setProblem(recovered.problem);
        return false;
      }
      const opened = recovered.current;
      if (finishEnabled) {
        performance.mark('finish-reopen-end');
        const committed = opened.save.result;
        if (opened.save.delta.draft || committed?.source !== 'live' ||
            committed.receipt.matchId !== record.matchId || committed.receipt.reservation !== reservation) {
          latest.current = undefined;
          setProblem('stale');
          return false;
        }
      }
      publish(opened);
      setProblem(undefined);
      return true;
    }
    if (staminaCareer && (result.status === 'orphaned' || result.status === 'conflict' ||
        result.status === 'superseded' || (result.status === 'pending' && result.reason === 'authority_missing'))) {
      latest.current = undefined;
      setProblem(result.status === 'pending' ? 'unavailable' : 'stale');
    } else setProblem('unavailable');
    return false;
  }

  function recordAttempt(reservation: number, checkpoint: RecorderCheckpoint, finished?: LiveMatchRecord) {
    const pending = queue.current.then(async () => {
      const current = latest.current;
      if (!current || current.save.reservation !== reservation) return false;
      const result = await career.writeSnapshot(current, { type: 'checkpoint', checkpoint, finished });
      if (result.status !== 'applied') {
        latest.current = undefined;
        setProblem('full' in result ? 'full' : result.status);
        return false;
      }
      observeCareer(result.snapshot);
      if (!finished) return true;
      const settled = await settle(finished, reservation);
      if (settled) setFreshRewardReservation(reservation);
      return settled;
    }).catch(error => {
      latest.current = undefined;
      setProblem(trouble(error));
      return false;
    });
    queue.current = pending.then(() => undefined);
    return pending;
  }

  /** Before the first playable moment of a rated set. A set already marked stays marked once. */
  function ratedStart(reservation: number) {
    const pending = queue.current.then(async () => {
      const current = latest.current;
      if (!current || current.save.reservation !== reservation) return false;
      if (!current.save.ratingV1 || current.save.ratingV1.open) return true;
      const result = await career.writeSnapshot(current, { type: 'rated-start', reservation });
      if (result.status !== 'applied') {
        latest.current = undefined;
        setProblem('full' in result ? 'full' : result.status);
        return false;
      }
      publish(result.snapshot);
      return true;
    }).catch(error => {
      latest.current = undefined;
      setProblem(trouble(error));
      return false;
    });
    queue.current = pending.then(() => undefined);
    return pending;
  }

  const [forfeitAsk, setForfeitAsk] = useState<ForfeitAsk>();
  const [forfeited, setForfeited] = useState<ForfeitDone>();
  async function forfeit({ reservation, setup }: ForfeitAsk) {
    const current = latest.current?.save, open = current?.ratingV1?.open;
    if (!current || !open || open.reservation !== reservation || open.setup !== setup) { setForfeitAsk(undefined); return; }
    const run = forfeitEnds(current), title = forfeitMeter(current), crown = forfeitCrown(current);
    const done = await change({ type: 'rated-forfeit', reservation, setup });
    setForfeitAsk(undefined);
    const entry = latest.current?.save.ratingV1?.log.at(-1);
    if (!done || entry?.t !== 'forfeit') return;
    rememberReceipt(receiptKey);
    setReward(false);
    setForfeited({ rating: entry.rating, change: entry.change, rival: entry.rival, run, title, crown });
  }

  function leaveCourt() {
    // The finished court is the stable surface while the receipt owner is
    // checked. No interim Home mount, only one explicit return request.
    const holdForResult = unifiedCareerWorldV1 === 1 && Boolean(court?.returnOwner &&
      !latest.current?.save.delta.draft && latest.current?.save.result?.source === 'live' &&
      latest.current.save.result.receipt.reservation === court.reservation);
    if (holdForResult && locked.current) return;
    setFocusDraftReturn(pexNext && !!document.activeElement?.matches(':focus-visible'));
    locked.current = true;
    setBusy(true);
    if (!holdForResult) setCourt(undefined);
    if (!court?.returnOwner) {
      void queue.current.then(async () => {
        await reopen();
        const reopened = latest.current?.save;
        const receipt = reopened?.result?.source === 'live' ? reopened.result.receipt : undefined;
        setReward(Boolean(receipt && !reopened?.delta.draft && (!finishEnabled || receipt.reservation === court?.reservation)));
      });
      return;
    }
    const owner = court.returnOwner;
    void (async () => {
      try {
        await queue.current;
        const returned = await readCourtReturn(career, owner, knownCareer.current ?? latest.current);
        if ('problem' in returned) {
          latest.current = undefined;
          setProblem(returned.problem);
          setReward(false);
          return;
        }
        publish(returned.current);
        setReward(returned.reward);
        setProblem(undefined);
      } catch (error) {
        latest.current = undefined;
        setProblem(trouble(error));
        setReward(false);
      } finally {
        if (holdForResult) setCourt(undefined);
        locked.current = false;
        setBusy(false);
      }
    })();
  }

  /** The set Quick has just played, for its label on the result. */
  const quickSet = useRef<number | undefined>(undefined);
  /** Career World TEST: Quick is the same set on the same court, played by Auto without showing it. Gear, partner, techniques and
   * rivals therefore count exactly as on court. False: this preparation has no court set, so the classic Quick settles it. */
  async function settleOnCourt(): Promise<boolean> {
    await queue.current;
    const current = latest.current?.save, setup = current?.delta.draft?.depthLawV1 === 1 ? preparedLiveSetup(current.delta, current.rpg) : null;
    if (!careerWorld || locked.current || !current?.reservation || !setup || current.interrupted?.finished) return false;
    const saved = current.interrupted?.checkpoint, restored = saved && restoreCheckpoint(saved, setup, CONVERGENCE_SCALE);
    if (saved && !restored) { setProblem('checkpoint'); return true; }
    locked.current = true;
    setBusy(true);
    try {
      if (!await ratedStart(current.reservation)) return true;
      const recorder = restored || new LiveMatchRecorder(setup, CONVERGENCE_SCALE), finisher = new AutoFinisher(recorder);
      if (await finisher.finish() !== 'finished') { setProblem('unavailable'); return true; }
      if (await recordAttempt(current.reservation, recorder.checkpoint(), finisher.record())) { quickSet.current = current.reservation; setReward(true); }
    } catch (error) {
      latest.current = undefined;
      setProblem(trouble(error));
    } finally {
      locked.current = false;
      setBusy(false);
    }
    return true;
  }

  async function recover(record: LiveMatchRecord, reservation: number) {
    if (locked.current || !latest.current || latest.current.save.reservation !== reservation) return;
    locked.current = true;
    setBusy(true);
    try {
      if (await settle(record, reservation)) setReward(true);
    } catch (error) {
      setProblem(trouble(error));
      latest.current = undefined;
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }

  const problemText = problem === 'stale' ? t('Career changed in another tab. Reopen to continue.', 'Карьера изменилась в другой вкладке. Откройте её заново.')
    : problem === 'full' ? t('This device has no free space, so nothing new was saved. Free some space and open the career again.', 'На устройстве нет места, новое не сохранилось. Освободите место и откройте карьеру снова.')
    : problem === 'unavailable' ? t('Could not access or verify this career.', 'Не удалось прочитать или проверить эту карьеру.')
    : problem === 'checkpoint' ? t('This live checkpoint could not be resumed. You can use the canonical result.', 'Не удалось продолжить живой сет. Можно выбрать обычный результат.')
    : problem === 'rejected' && unifiedCareerWorldV1 && (snapshot?.save.rankedWorldV1?.active || snapshot?.save.rankedCupV1?.active) ? 'Finish or leave your event first.'
    : problem === 'rejected' ? t('This action is unavailable right now.', 'Это действие сейчас недоступно.') : '';
  const save = snapshot?.save;
  const state = save?.delta;
  const draft = state?.draft;
  const finished = save?.interrupted?.finished;
  const checkpoint = save?.interrupted?.checkpoint;
  const liveResult = save?.result?.source === 'live' ? save.result : undefined;
  const rpgGain = closure && save?.rpg
    ? liveResult?.preparationRpg ? (liveResult.record.outcome.winner === 'near' ? 12 : 10)
      : save.result?.source === 'canonical' ? ((save.delta.last?.match.finalScore.gamesPlayer ?? 0) > (save.delta.last?.match.finalScore.gamesOpponent ?? 0) ? 12 : 10) : undefined
    : undefined;

  if (court) {
    const rewardReady = !draft && Boolean(liveResult);
    const View = court.View;
    return <View disposable={{
      loaded: court.loaded, checkpoint: court.checkpoint, openingPace: court.openingPace, athleteIdentity: court.athleteIdentity, pauseOnMount: court.pauseOnMount, setContext: court.setContext,
      ordinaryMatchFeel: ordinaryMatchFeelProfile({release:RELEASE,unifiedCareerWorld:unifiedCareerWorldV1===1,isolated:Boolean(livingHome||streakTest||rivalTest||alphaTest||rarityPoolTest||arenaWinTourTest||ratedTest||skillWeb||save?.ratingV1)}),
      physical: isPhysicalScale(court.scale), physicalScale: court.scale, fastForward: true, visualMode: 'premium-v1',
      experience,
      premium2,
      aimVersion: beta ? HELD_FAMILY_V2 : undefined,
      onExplicitFeedback: living ? enabled => writeLivingMute(!enabled, undefined, db) : undefined,
      onFinish: finishEnabled ? async (recorder, active) => {
        if (locked.current) return 'failed';
        locked.current = true;
        try {
          if (!await ratedStart(court.reservation)) return 'failed';
          await queue.current;
          const current = latest.current?.save;
          if (!current || current.reservation !== court.reservation || current.interrupted?.finished) return 'failed';
          const outcome = await finishCareer(recorder, active, current.interrupted?.checkpoint,
            (cp, record) => recordAttempt(court.reservation, cp, record));
          if (outcome === 'finished') {
            setReward(true);
            setCourt(undefined);
          }
          return outcome;
        } catch (error) {
          setProblem(trouble(error));
          return 'failed';
        } finally { locked.current = false; }
      } : undefined,
      unified: true, assistedManual,controlJourney,...(visionControlJourney?{acceleratedHandoff:true}:{}), playtest, rewardReady, openingResult: unifiedCareerWorldV1 === 1 && busy && rewardReady, changeoverPilot: liveChangeover,
      allowChangeover: isCombinedRpgMark(court.loaded.setup.heroMasteryV1),
      club4ChangeoverTest:club4ChangeoverV1===1,

      onAttempt: (checkpoint, record) => recordAttempt(court.reservation, checkpoint, record),
      ...(ratedTest ? { ratedStart: () => ratedStart(court.reservation) } : {}),
      onBack: leaveCourt,
      notice: problemText,
    }}/>;
  }
  if (draft && (openingCourt || problem === 'court-load')) {
    return <main className={frame}>
      <section className="space-y-3" aria-labelledby="court-open-title">
        <h1 id="court-open-title" className="text-lg font-semibold">{openingCourt ? t('Opening court', 'Открываем корт')
          : t('Court did not load', 'Корт не загрузился')}</h1>
        <p role={openingCourt ? 'status' : 'alert'}>{openingCourt
          ? t('Your saved set will be available if you go back.', 'Если вернуться, сохранённый сет останется доступен.')
          : t('Your saved set is unchanged. Check the connection and reopen it.', 'Сохранённый сет не изменился. Проверьте связь и откройте его заново.')}</p>
        <button type="button" className={button + ' sunny-primary'} autoFocus
          onClick={openingCourt ? abandonCourtOpening : reopenCourtPage}>
          {openingCourt ? t('Back to saved set', 'К сохранённому сету') : t('Reopen saved set', 'Открыть сохранённый сет заново')}
        </button>
      </section>
    </main>;
  }
  if (!state && staminaCareer && (problem === 'stale' || problem === 'unavailable')) return <main className={frame}>
    <CareerRecoverySupport t={t} problem={problem} profile={a633Career ? 'a633' : crownMastery ? 'career-mastery' : 'stamina'}
      onReopen={() => void reopen()} />
    {files && problem === 'unavailable' && <CareerFile files={files} recovery />}
    {RELEASE && livingHome && <CareerSwitch trial />}
  </main>;
  if (!state && RELEASE && !problemText) return <Boot />;
  if (!state) return <main className={frame}>
    {problemText ? <><p role="alert">{problemText}</p><button className={button} onClick={() => void reopen()}>{t('Reopen career', 'Открыть карьеру заново')}</button></>
      : <p role="status">{t('Opening live career…', 'Загрузка живой карьеры…')}</p>}
  </main>;

  const setup = draft ? preparedLiveSetup(state, save.rpg) : null;
  const cupBlocked = convergence ? cupEntryBlock(save, closure) : undefined;
  const disabled = busy || !latest.current;
  function mountCourt(current: CandidateSnapshot, presentation: { view: typeof LivePractice; interrupted: boolean }, bindReturn = false, faster?: 3) {
    const { save } = current;
    const { reservation, delta } = save;
    const setup = preparedLiveSetup(delta, save.rpg);
    const checkpoint = save.interrupted?.checkpoint;
    if (!reservation || !setup || save.interrupted?.finished) return;
    const courtScale = finishEnabled && checkpoint ? checkpointScale(setup, checkpoint) : convergence ? CONVERGENCE_SCALE : scale;
    if (!courtScale || (checkpoint && !restoreCheckpoint(checkpoint, setup, courtScale))) {
      setProblem('checkpoint');
      return;
    }
    setProblem(undefined);
    pageTop();
    setFocusDraftReturn(false);
    // Freeze presentation for this mount; do not add preferences to the recorded sporting setup.
    const name = crownMastery && !delta.draft?.arenaEvent ? readAthleteDisplayName(athleteDisplayNameKey(db, delta.athlete.createdAtMs)) : undefined;
    const kitColor = crownMastery && !delta.draft?.arenaEvent ? readAthleteKitColor(athleteKitColorKey(db, delta.athlete.createdAtMs)) : undefined;
    const look = careerWorldPage() ? readHeroLook(heroLookKey(db, delta.athlete.createdAtMs)) : undefined;
    setCourt({
      View:presentation.view, pauseOnMount:presentation.interrupted, reservation, checkpoint, scale: courtScale, openingPace: faster,
      athleteIdentity: name || kitColor || look ? { name, kitColor, ...(look ? { look } : {}) } : undefined,
      setContext: { road: delta.draft?.roadGameV1, rating: careerRatingStakesVisible(save.ratingV1, delta.cleared) ? ratingStakesOf(save) : undefined },
      returnOwner: bindReturn ? { row: current.row, identity: save.identity, reservation } : undefined,
      loaded: { setup, builds: setupBuilds(setup, courtScale), source: 'career',
        equipment: mapNativeArchiveToEquipmentLoadout(delta.draft?.archiveLoadout,setup.unifiedKitV1) },
    });
  }
  function abandonCourtOpening() {
    if (!courtRequest.current) return;
    courtRequest.current.abort();
    courtRequest.current = undefined;
    setOpeningCourt(false);
    setFocusDraftReturn(true);
    locked.current = false;
    setBusy(false);
  }
  function start(preparedPace?: DeltaState) {
    const expected = latest.current;
    if (!expected?.save.reservation || !setup || locked.current) return;
    const verifyOwnership = clubhouseUxEnabled(location.pathname, query, playtest && living && premium2 && convergence && Boolean(expected.save.rpg));
    const request = new AbortController();
    courtRequest.current = request;
    locked.current = true;
    setBusy(true);
    setOpeningCourt(true);
    void (async () => {
      try {
        // A failed asset import is not a failed save; leave the same reservation
        // and its ordinary Resume action in place, with no recorder mounted.
        const loaded = await loadCourtView(async () => {
          const View = await importCourt().catch(() => undefined);
          if (!View || request.signal.aborted) return undefined;
          if (!verifyOwnership) return { View, current: expected };
          await queue.current;
          return { View, current: await career.readExisting() };
        }, window, document, window.screen.orientation, request.signal);
        if (!loaded || request.signal.aborted || courtRequest.current !== request) return;
        const { view: opened, interrupted } = loaded;
        if (!opened) { setProblem('court-load'); return; }
        const presentation = { view:opened.View, interrupted };
        // Legacy surfaces retain their existing single-tab rule.
        if (!verifyOwnership) { mountCourt(expected, presentation); return; }
        const { current } = opened;
        const local = latest.current;
        if (!samePreparedCourt(expected, local) || !samePreparedCourt(local, current)) {
          latest.current = undefined;
          setProblem(current ? 'stale' : 'unavailable');
          return;
        }
        observeCareer(current);
        const pace = openingPace({ enabled:sessionPace, current:expected.save.delta, prepared:preparedPace,
          fresh:!expected.save.interrupted && !current.save.interrupted,
          ordinary:!setup.champion && !setup.bo3Leg && !current.save.delta.draft?.arenaEvent &&
            !current.save.delta.tour?.active && setup.frontierIndex < FRONTIERS.length - 1 &&
            isClubPair(setup.frontierIndex, setup.rivalName) });
        mountCourt(current, presentation, true, pace === 3 ? 3 : undefined);
      } catch (error) {
        if (!request.signal.aborted && courtRequest.current === request) {
          latest.current = undefined;
          setProblem(trouble(error));
        }
      } finally {
        if (!request.signal.aborted && courtRequest.current === request) {
          courtRequest.current = undefined;
          setOpeningCourt(false);
          locked.current = false;
          setBusy(false);
        }
      }
    })();
  }
  const preparation = draft ? <section className="padel-inset rounded-xl p-3 flex flex-col gap-3" data-testid="unified-preparation">
    <h2 className="font-bold">{t('Match preparation', 'Подготовка к матчу')}</h2>
    <Suspense fallback={null}><AthleteEquipmentPreview state={state} loadoutSource={draft.archiveLoadout} ru={ru} t={t}/></Suspense>
    {setup && !finished && <button type="button" className={button + ' sunny-primary'} disabled={disabled} onClick={() => start()}>
      {checkpoint?.attempts.length ? t('Resume live set', 'Продолжить живой сет') : t('Play live set', 'Сыграть живой сет')}
    </button>}
    {!setup && <p className="text-sm">{t('This format uses canonical scoring for its event objectives.', 'Для целей этого формата используется обычный результат.')}</p>}
    {finished && save.reservation !== null
      ? <button className={button + ' sunny-primary'} disabled={disabled} onClick={() => void recover(finished, save.reservation!)}>
        {t('Recover live result', 'Восстановить результат')}
      </button>
      : <button className={button} disabled={disabled} onClick={async () => {
        if (await change({ type: 'canonical' })) setReward(true);
      }}>{t('See canonical result', 'Посмотреть обычный результат')}</button>}
    {!finished && <button className={button} disabled={disabled} onClick={() => void change({ type: 'discard' })}>
      {t('Cancel preparation', 'Отменить подготовку')}
    </button>}
    {checkpoint?.attempts.length ? <p className="text-xs">{t('Completed points and serve attempts are saved. The active point restarts.', 'Сыгранные очки и подачи сохранены. Текущий розыгрыш начнётся заново.')}</p> : null}
  </section> : null;

  const score = liveResult?.record.outcome.finalScore ?? state.last?.match.finalScore;
  const cash = liveResult?.receipt.cashCents ?? state.last?.cashCents;
  const xp = liveResult?.receipt.xp ?? state.last?.xp;
  const rival = liveResult?.record.setup.rivalName ?? state.last?.match.opponentName;
  const result = score && cash !== undefined && xp !== undefined ? <section className="padel-inset rounded-xl p-3" data-testid="unified-result" data-source={save?.result?.source}>
    <h2 className="font-bold">{t('Latest set', 'Последний сет')} · {score.gamesPlayer}–{score.gamesOpponent}</h2>
    <p>{rival} · {liveResult ? t('Live', 'Живой') : t('Canonical', 'Обычный')}</p>
    <p>+{formatCashCents(cash)} · +{xp} XP</p>
  </section> : null;
  if (ru) query.delete('lang'); else query.set('lang', 'ru');
  const normalRoute = new URLSearchParams(location.search);
  normalRoute.delete('liveChangeover1');
  normalRoute.delete('racketChoice1');
  normalRoute.delete('rpgLive1');
  normalRoute.delete('rpgDepth1');
  normalRoute.delete('staminaCareer1');
  normalRoute.delete(A633_CAREER_FLAG);
  normalRoute.delete(UNIFIED_A633_FLAG);
  normalRoute.delete(UNIFIED_A633_V2_FLAG);
  normalRoute.delete(CLUB_REVISIT_FLAG);
  normalRoute.delete(PREMIUM_JOURNEY_FLAG);
  normalRoute.delete("premiumVisionControl1");
  normalRoute.delete(LONG_TERM_FLAG);
  normalRoute.delete("specializationRebuild1");
  normalRoute.delete(EQUIPMENT_JOURNEY_FLAG);
  normalRoute.delete("premiumMasteryJourney1");
  normalRoute.delete("premiumControlJourney1");
  normalRoute.delete("premiumSportingControl1");
  normalRoute.delete(ASSISTED_MANUAL_FLAG);
  normalRoute.delete(DUPLICATE_FOCUS_FLAG);
  normalRoute.delete(CASH_COMMISSION_FLAG);
  normalRoute.delete(ECONOMY_PILOT_FLAG);
  normalRoute.delete(LEGACY_ECONOMY_PILOT_FLAG);
  normalRoute.delete(ECONOMY_CHALLENGER_FLAG);
  normalRoute.delete(INCREMENTAL3_FLAG);
  normalRoute.delete(CROWN_MASTERY_FLAG);
  normalRoute.delete(ELEMENT_TRAINING_FLAG);
  normalRoute.delete(ATHLETE_DEVELOPMENT_FLAG);
  normalRoute.delete('equipment-mastery');
  if (unifiedAlpha) for (const flag of [UNIFIED_ALPHA_FLAG,UNIFIED_A633_FLAG,'longAthlete1','techniqueMastery1','outfitStyles1','outfitPacing2'])
    normalRoute.delete(flag);
  const normalCareerHref = location.pathname + (normalRoute.size ? '?' + normalRoute : '');
  const languageHref = RELEASE ? `/?${alphaTest ? 'unifiedAlphaTest=1&'+(comparableWorldRatingTest()?'worldComparableRatingTest='+(fairComparableWorldRatingTest()?'4':explicitComparableWorldRatingTest()?'3':smoothComparableWorldRatingTest()?'2':'1')+'&':longWorldRatingTest()?'worldLongRatingTest=1&':worldRatingTest()?'worldRatingTest=1&':'') : arenaWinTourTest ? 'arenaWinTourTest=1&' : skillWeb===2?'athleteIntegrationTest=1&':skillWeb?'skillWebTest=1&':rarityPoolTest===8?'equipmentBalanceTest=1&':rarityPoolTest ? `rarityPoolTest=${rarityPoolTest}&` : roadTest ? `${ROAD_MARK}=1&` : ratedTest ? 'ratingTest=1&' : livingHome ? 'career=living&' : streakTest ? 'returnStreakTest=1&' : ''}lang=${ru ? 'en' : 'ru'}` : location.pathname + (query.size ? '?' + query : '');
  const view: UnifiedCareerView = {
    state, disabled, preparation, result, languageHref, showReward: reward && Boolean(result),
    returnHome: () => setReward(false),
    prepare: async (...args) => { await change({ type: 'prepare', args }); },
    change: fn => change({ type: 'develop', change: fn }),
  };

  const progressionRelevant = careerRatingStakesVisible(save.ratingV1, save.delta.cleared);
  const ratingView: RatingView | undefined = save.ratingV1 ? { ledger: save.ratingV1, progressionRelevant,
    stakes: progressionRelevant ? ratingStakesOf(save) : undefined, disabled: busy, askForfeit: () => {
    const open = latest.current?.save.ratingV1?.open;
    if (open) setForfeitAsk({ reservation: open.reservation, setup: open.setup });
  } } : undefined;
  const roadView: RoadView | undefined = save.delta.roadV1 && save.ratingV1 ? { career: save.delta, rating: save.ratingV1.rating, ...(save.ratingV1.law==='world-comparable-elo'?{qualificationRating:earnedRatingPeak(save.ratingV1.log)}:{}), law:save.ratingV1.law, disabled,
    enter: kind => { void change({ type: 'road-enter', event: kind }); },
    play: plan => { void change({ type: 'prepare', road: true, args: [false, plan ?? 'balanced'] }); } } : undefined;

  if (waveX) {
    const liveCup = settledLiveCup(save);
    const rewardInfo = score && cash !== undefined && xp !== undefined ? {
      scoreLabel: `${score.gamesPlayer}–${score.gamesOpponent}`,
      rival: rival ?? '',
      source: (liveResult ? 'live' : 'canonical') as 'live' | 'canonical',
      ...(liveResult && quickSet.current === liveResult.receipt.reservation ? { quick: true as const } : {}),
      cashCents: cash,
      xp,
      won: score.gamesPlayer > score.gamesOpponent,
      champion: playtest && liveResult ? liveResult.record.setup.champion : Boolean(state.last?.champion),
      arenaEvent: liveCup?.event ?? state.last?.arenaEvent,
      ...(liveCup ? { liveCup } : {}),
    } : undefined;
    if (ux === 'wave-x2' || ux === 'wave-x3') {
      return <RoadProvider value={roadView}><RatingProvider value={ratingView}>
        {forfeitAsk && save.ratingV1 && <ForfeitConfirm ledger={save.ratingV1} ends={forfeitEnds(save)} title={forfeitMeter(save)} crown={forfeitCrown(save)} onKeep={() => setForfeitAsk(undefined)} onForfeit={() => forfeit(forfeitAsk)}/>}
        {forfeited && <ForfeitResult done={forfeited} onClose={() => setForfeited(undefined)}/>}
        <LongTermProvider value={longTermView}><CollectionMasteryProvider value={collectionMastery?{variant:collectionMastery,identity:save.identity,record:earnedRecord(save.identity,save.rankedCupV1)}:undefined}><Suspense fallback={RELEASE ? <Boot /> : living ? <main className={frame}><p role="status">{t('Opening your career…', 'Открываем карьеру…')}</p></main> : null}>
        {liveChangeover && !integratedRpgV1 && <aside role="note" className="cgx-diagnostic-strip" data-testid="changeover-pilot-notice">
          {t('Live changeover pilot · separate local career. Your normal save is untouched.', 'Пилот смены тактики · отдельная локальная карьера. Обычное сохранение не затронуто.')}
          {' '}<a href={normalCareerHref}>{t('Back to normal career','К обычной карьере')}</a>
        </aside>}
        {crownMastery && !RELEASE && <aside role="note" className="cgx-diagnostic-strip" data-testid="crown-mastery-profile">
          {careerWorld?t('Career World TEST · isolated career','«Живая карьера» TEST · отдельная карьера'):club4ChangeoverV1?t('Club 4 Tactics TEST · isolated career','Тактика клуба 4 TEST · отдельная карьера'):unifiedPremiumTestV1?t('Unified Premium TEST · isolated career','Единый Premium TEST · отдельная карьера'):careerReputation?t('Career reputation TEST · isolated career','«Репутация» TEST · отдельная карьера'):manualServiceCareer===6?t('Sporting Choice TEST · isolated career','Выбор приёмов TEST · отдельная карьера'):worldDrawV1?t('World draw TEST · isolated career','Жеребьёвка TEST · отдельная карьера'):rarityOverlapV1?t('Rarity Overlap TEST · isolated career','Сближение редкостей TEST · отдельная карьера'):racketRolesV1?t('Racket Roles TEST · isolated career','Модели ракеток TEST · отдельная карьера'):manualServiceCareer===5?t('Manual techniques TEST · isolated career','Ручные приёмы TEST · отдельная карьера'):manualServiceCareer===4?t('Manual Glass Counter TEST · isolated career','Ручная контратака от стекла TEST · отдельная карьера'):manualServiceCareer===3?t('Service rules TEST · isolated career','Правила подачи TEST · отдельная карьера'):manualServiceCareer===2?t('Service fence TEST · isolated career','Подача в ограду TEST · отдельная карьера'):manualServiceCareer?t('Manual Service TEST · isolated career','Ручная подача TEST · отдельная карьера'):premiumVisualPilotEnabled(collectionMastery || undefined,location.pathname,location.hostname,location.search)?t('Premium Visual TEST · isolated career','Premium Visual TEST · отдельная карьера'):collectionMastery?t('Collection Mastery B on Premium Sporting 4 TEST · separate save.','Collection Mastery B на Premium Sporting 4 TEST · отдельное сохранение.'):premiumSport4?t('Premium Sporting 4 TEST · fair rival styles, improved court and career loop.','Premium Sporting 4 TEST · разные стили соперников, улучшенные корт и карьера.'):visionLongTerm===7?t('Vision Ranked Pro TEST · earned world-class competition; ordinary rewards only.','Vision Ranked Pro TEST · заслуженный выход на мировой уровень; только обычные награды.'):visionLongTerm===6?t('Vision Ranked Championship TEST · authentic league and earned knockout competition; ordinary rewards only.','Vision Ranked Championship TEST · настоящая лига и заслуженный допуск в кубок; только обычные награды.'):visionLongTerm===5?t('Vision Ranked World TEST · genuine competition results and ordinary rewards; Prime sporting effects remain isolated.','Vision Ranked World TEST · настоящие результаты соревнований и обычные награды; спортивные эффекты Prime изолированы.'):visionLongTerm===4?t('Vision Prime Endurance TEST · bounded XP form and between-point recovery on ordinary Live; P/A/C form also in final-club Classic Quick; protected formats unchanged.','Vision Prime Endurance TEST · форма XP и восстановление между розыгрышами в обычном Live; форма СИЛ/ЛОВ/КОН также в Quick финального клуба; защищённые форматы без изменений.'):visionLongTerm===3?t('Vision Prime Physical TEST · bounded XP form on ordinary Live; existing Endurance and protected formats unchanged.','Vision Prime Physical TEST · ограниченная форма XP в обычном Live; выносливость и защищённые форматы без изменений.'):visionLongTerm===2?t('Vision Prime Sport TEST · XP form in ordinary Live only; existing Endurance and protected formats unchanged.','Vision Prime Sport TEST · форма XP в обычном Live; выносливость и защищённые форматы без изменений.'):visionLongTerm?t('Vision Long-Term RPG TEST · chest-earned gear, repeatable respec and simulated world; sporting control isolated.','Vision Long-Term RPG TEST · экипировка из сундуков, повторная перестройка и симуляция мира; управление в отдельном профиле.'):premiumJourney===3?t(visionControlJourney?'Vision Control TEST · chest-earned gear, RPG 3.0, A633 v2, champion returns and assisted handover.':'Vision Journey TEST · chest-earned gear, RPG 3.0, A633 v2 and champion returns.',visionControlJourney?'Vision Control TEST · экипировка из кейсов, RPG 3.0, A633 v2, возвращение чемпиона и помощь при переходе.':'Vision Journey TEST · экипировка из кейсов, RPG 3.0, A633 v2 и возвращение чемпиона.'):sportingControlJourney?t('Premium Sporting Control TEST · RPG 3.0, commissions, A633 v2 and first-touch assist; no focused Merge or rebuild.','Premium Sporting Control TEST · RPG 3.0, заказы, A633 v2 и помощь при первом переходе; без целевого Merge и перестройки.'):controlJourney?t('Premium Control TEST · first-touch handoff assist in Mastery Journey, isolated local career.','Premium Control TEST · помощь при первом переходе к ручному управлению; отдельная карьера.'):masteryJourney?t('Premium Mastery Journey TEST · equipment, rebuild, RPG 3.0, A633 v2 and champion returns.','Premium Mastery Journey TEST · экипировка, перестройка, RPG 3.0, A633 v2 и возвращение чемпиона.'):equipmentJourney?t('Equipment Mastery Journey TEST · earned Cash commissions, targeted Merge and champion returns.','Тест мастерства экипировки · заказы, целевое улучшение и возвращение чемпиона.'):specializationRebuild?t('Specialization Rebuild TEST · one deliberate Crown-era rebuild; separate career.','Specialization Rebuild TEST · одна осознанная перестройка после Короны; отдельная карьера.'):premiumJourney===2?t('Premium Sporting Journey TEST · A633 v2, RPG 3.0, commissions and champion club returns; separate local career.','Premium Sporting Journey TEST · A633 v2, RPG 3.0, заказы и возвращение чемпиона; отдельная локальная карьера.'):premiumJourney?t('Premium Journey TEST · RPG 3.0, earned Cash commissions and champion club returns; separate local career.','Premium Journey TEST · RPG 3.0, заказы за заработанные деньги и возвращение чемпиона в клубы; отдельная локальная карьера.'):clubRevisit?t('Club Revisit TEST · earlier earned rivals at Arena strength, separate local career.','Тест возвращения в клубы · знакомые соперники уровня Арены, отдельная локальная карьера.'):cashCommission ? t('Cash Commission TEST · separate RPG 3.0 career; commission missing non-Legendary models with earned Cash after Crown.','Тест заказов за деньги · отдельная карьера RPG 3.0; после Короны доступны недостающие нелегендарные модели.') : duplicateFocus ? t('Duplicate Focus TEST · separate RPG 3.0 career; a chosen owned item can earn targeted copies only to Merge III.','Тест целевых дубликатов · отдельная карьера RPG 3.0; выбранную вещь можно целево улучшать только до уровня III.') : assistedManual ? t('Assisted Manual Transition TEST · separate local career; ordinary profiles are unchanged.','Тест плавного перехода в ручное управление · отдельная локальная карьера; обычные профили не изменены.') : economyPilot === 'rpg3' ? t('RPG & Incremental 3.0 TEST · Peak Mastery after the stat cap, every home raises it; challenger economy. Separate local career; the current economy is unchanged.', 'RPG и Incremental 3.0 TEST · мастерство пика после предела характеристик, каждый дом поднимает его; экономика варианта. Отдельная локальная карьера; текущая экономика не изменена.') : economyPilot === 'challenger' ? t('Premium Economy challenger TEST · accessible Home, bounded trainers and earned PP; original sponsor income. Separate local career; the current economy is unchanged.', 'Premium Economy, вариант TEST · доступный дом, ограниченные тренажёры и заработанные PP; прежний доход спонсора. Отдельная локальная карьера; текущая экономика не изменена.') : economyPilot ? t('Premium Economy TEST · experimental Home, sponsorship and earned PP. Separate local career; the current economy is unchanged.', 'Premium Economy TEST · экспериментальный дом, спонсорство и заработанные PP. Отдельная локальная карьера; текущая экономика не изменена.') : unifiedAlpha ? a633Career===2 ? t('A633 v2 TEST · Agility changes movement and reach, not anticipation. Separate local career.','A633 v2 TEST · ловкость меняет движение и досягаемость, не реакцию. Отдельная локальная карьера.') : a633Career ? t('Unified A633 challenger · preparation, movement and angle risk with the same equipment and techniques. Separate local career.', 'Пилот Unified A633 · подготовка, движение и риск угла вместе с экипировкой и приёмами. Отдельная локальная карьера.') : t('Unified Closed Alpha · equipment, techniques and long athlete development share this separate local career.', 'Единая Closed Alpha · экипировка, приёмы и долгое развитие в одной отдельной локальной карьере.') : athleteDevelopment ? t('Athlete Development challenger · techniques and earned training after level 8 · separate local career. Your usual save is unchanged.',
             'Испытание «Развитие атлета» · приёмы и заработанные тренировки после 8 уровня · отдельная локальная карьера. Обычное сохранение не затронуто.')
           : elementTraining ? t('Element training after level cap · separate local career. Your usual save is unchanged.',
             'Тренировка стихий после максимального уровня · отдельная локальная карьера. Обычное сохранение не затронуто.')
           : t('Crown Mastery challenger · separate local career. Your M5 save is unchanged.',
             'Испытание после Короны · отдельная локальная карьера. Сохранение M5 не затронуто.')}
        </aside>}
        {integratedRpgV1 && !crownMastery && <aside role="note" className="cgx-diagnostic-strip" data-testid="integrated-rpg-notice">
          {t('Integrated sporting RPG candidate · separate local career. Your normal save is untouched.',
             'Кандидат спортивной RPG · отдельная локальная карьера. Обычное сохранение не затронуто.')}
          {' '}<a href={normalCareerHref}>{t('Back to normal career','К обычной карьере')}</a>
        </aside>}
        {racketChoiceV1 && <aside role="note" className="cgx-diagnostic-strip" data-testid="racket-choice-pilot-notice">
          {t('Earned racket pilot · separate local career. Your normal save is untouched.',
             'Пилот ракетки · отдельная локальная карьера. Обычное сохранение не затронуто.')}
          {' '}<a href={normalCareerHref}>{t('Back to normal career','К обычной карьере')}</a>
        </aside>}
        <WaveX2CareerView manualServiceCareerV1={save.manualServiceCareerV1===6?6:save.manualServiceCareerV1===5?5:undefined} mirroredServiceCareer={save.manualServiceCareerV1===3||save.manualServiceCareerV1===4||save.manualServiceCareerV1===5||save.manualServiceCareerV1===6} returnFromCup={!save.interrupted && cupReturnToCareer(location.search, experience && convergence && playtest)} conciseLossResult={floors} rematchPreparation={wave1} keyboardRouteFocus={continuous} detailedKitTotals={continuous} continuousCareerRoutes={continuous} preciseJournalRead={pexNext} honestJournalGoal={pexNext} nextTrainingUx={pexNext} safeDraftExit={pexNext} focusDraftReturn={pexNext && focusDraftReturn} truthfulSchoolDraft={pexFollow} truthfulTrainingDraft={pexFollow} preserveRematchPlan={pexJourneys} preserveDeclinedRematch={pexOutcomes}
        livingV05={isLivingV05(playtest, pexOutcomes, query)}
        uxVariant={ux}
        resultPP={resultPP?.seq === state.matchSeq ? resultPP.gain : undefined}
        livePpBlock={reward && inc2V2 && resultPP?.seq !== state.matchSeq ? verifiedLivePpBlock(save) : undefined}
        playtest={playtest}
        integrity={finishEnabled}
        beta={beta}
        living={living}
        truthUi={truthUi}
        presentationNamespace={db}
        chooseRacket={!equipmentMastery && (racketChoiceV1 || integratedRpgV1) && state.archive?.racketChoiceV1 && !state.archive.racketChoiceV1.selected
          ? model => { const a = state.archive!; void change({type:'choose-racket-v1',reviewed:a.racketChoiceV1!,model,revision:a.revision}); }
          : undefined}
        showRacketChoice={!equipmentMastery && (racketChoiceV1 || integratedRpgV1)}
        integratedRpg={integratedRpgV1} integratedDepthPilot={integratedDepthPilot} staminaCareer={staminaCareer}
        careerEvolution={crownMastery}
        elementTrainingV1={elementTraining || athleteDevelopment}
        athleteDevelopmentV1={athleteDevelopment}
        equipmentMasteryPanel={equipmentMastery && state.archive?.equipmentMastery ? <EquipmentMasteryPanel
          archive={state.archive} ru={ru} /> : undefined}
        applyMatchRecipe={crownMastery && save.rpg && state.archive && state.cleared === FRONTIERS.length && canOpenCrownMastery(save)
          ? async (recipe, rival) => Boolean(await change({
              type: 'apply-live-match-recipe', recipe, rival, career: save.identity,
              seq: state.matchSeq, archiveRevision: state.archive!.revision,
            }))
          : undefined}
        crownMastery={crownMastery && save.rpg && state.cleared === FRONTIERS.length ? {
          book: save.crownMastery, available: canOpenCrownMastery(save),
          start: () => { void change({ type: 'crown-mastery-start' }); },
          specialize: technique => change({type:'apply-live-specialization',technique}),
        } : undefined}
        closure={closure}
        experience={experience}
        premium2={premium2}
        complete={complete}
        rpgGain={rpgGain}
        newPoint={Boolean(experience && save.rpg && liveResult?.preparationRpg && earnedSp(save.rpg) > earnedSp(liveResult.preparationRpg))}
        cupBlocked={cupBlocked}
        startPreparedEarth={crownMastery && staminaCareer ? async () => {
          const before = latest.current?.save;
          if (!before || before.earth || before.delta.draft || before.interrupted) return;
          const delta = await change({type:'train-earth'});
          const after = latest.current?.save;
          if (delta && after?.delta === delta && after.identity === before.identity &&
              after.delta.matchSeq === before.delta.matchSeq) return after.earth?.id;
        } : undefined}
        convergence={convergence && save.rpg ? { rpg: careerWorldPage() && !save.rpg.techniqueCatalogueV2 ? { ...save.rpg, techniqueCatalogueV2: 1 } : save.rpg, earth: save.earth?.remaining, earthSessionId: save.earth?.id, athletePlan,
          act: action => { void change(action); },
          cup: !liveChangeover && !racketChoiceV1 && !integratedRpgV1 && cupBlocked === undefined ? withPinnedRelease('/convergence/cup?lang=' + (ru ? 'ru' : 'en') + (closure ? '&closure=1' : '') + (experience ? '&experience=1&finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1' : '') + (quickWins ? '&quickwins=1' : '') + (premium2 ? '&premium2=1' : '') + (complete ? '&complete=1' : '') + (grand ? '&grand=1' : '') + (floors ? '&floors=1' : '') + (wave1 ? '&wave1=1' : '') + (continuous ? '&continuous=1' : '') + (pexNext ? '&next=1' : '') + (pexFollow ? '&follow=1' : '') + (pexJourneys ? '&journeys=1' : '') + (pexOutcomes ? '&outcomes=1' : '') + inc2Carry(location.search) + talent3Carry(location.search) + cupPresentationCarry(location.search, experience, pexOutcomes), location.search) : undefined } : undefined}
        talent3={talent3}
        incremental={inc2 && validInc((save as IncSave).inc) ? { inc: (save as IncSave).inc!, cashCents: save.delta.athlete.economy.cashCents,
          act: op => change({ type: 'ext', op }), careerXp: save.rpg?.xp,
          curve: incCurve(configOf((save as IncSave).inc!), (save as IncSave).inc) } : undefined}
        signedTrialResult={reward && appliedTrial && liveResult?.record.matchId===appliedTrial.matchId ? {
          fact:appliedTrial,sign:()=>change({type:'sign-trial-partner',matchId:appliedTrial.matchId,partner:appliedTrial.tried}),
        } : undefined}
        firstGlassLesson={playtest && reward ? verifiedFirstGlassLesson(save) : undefined}
        rearGlassSetback={playtest && reward ? verifiedRearGlassSetback(save) : undefined}
        liveRecord={playtest ? liveResult?.record : undefined}
        readSettledChangeover={reward && liveResult && (liveChangeover || isCombinedRpgMark(liveResult.record.setup.heroMasteryV1)) ? (
          expected => {
            const current = latest.current?.save;
            return !locked.current && current?.delta === expected && current.result === liveResult
              ? settledLiveChangeover(current) : undefined;
          }
        ) : undefined}
        state={state}
        ru={ru}
        t={t}
        disabled={disabled}
        languageHref={languageHref}
        careerFiles={files}
        // A new main career already lives at home the trial's way, so it has no door to the trial.
        trial={RELEASE && unifiedCareerWorldV1 && !streakTest && !state.livingEnrolledV1 ? livingHome : undefined}
        canPlayLive={Boolean(setup)}
        checkpoint={checkpoint}
        finished={finished}
        rewardInfo={rewardInfo}
        showReward={reward && Boolean(rewardInfo)}
        freshReward={freshRewardReservation !== undefined && liveResult?.receipt?.reservation === freshRewardReservation}
        problemText={problemText}
        liveCheckpointProblem={problem === 'checkpoint' && Boolean(setup && save.rpg)}
        onReopen={!latest.current ? reopen : undefined}
        onDismissReward={prepared => {
          // A completed older operation must not acknowledge a newer receipt.
          if (prepared && latest.current?.save.delta !== prepared) return;
          if (finishEnabled) rememberReceipt(receiptKey);
          setFreshRewardReservation(undefined);
          setReward(false);
        }}
        onDevelop={fn => change({ type: 'develop', change: fn })}
        onRarityTarget={(save.delta.archive?.rarityPoolV1===3||save.delta.archive?.rarityPoolV1===4||save.delta.archive?.rarityPoolV1===5||save.delta.archive?.rarityPoolV1===6||save.delta.archive?.rarityPoolV1===7)&&canClaimManualMerge(save)?(id,revision)=>change({type:'rarity-target',id,revision}):undefined}
        onManualMerge={canClaimManualMerge(save) ? (id, level, revision) => change({ type: 'manual-merge-upgrade', id, level, revision }) : undefined}
        courtSideEnabled={talent3 && inc2V2}
        postCrownLive={integratedRpgV1 && !save.crownSeries?.active}
        clubRevisitEnabled={clubRevisit}
        combinedSportingWarmup={save.premiumJourneyV1===3?3:save.premiumJourneyV1===2}
        specializationRebuild={(specializationRebuild||visionLongTerm)?{blocked:Boolean(save.delta.draft||save.reservation!==null||save.interrupted||save.delta.tour?.active||save.delta.trialPartner||save.delta.sportResearch||save.crownSeries?.active||save.earth||save.delta.training||save.delta.development?.home||save.delta.development?.coach||save.delta.archive?.taskPPV1&&(save.delta.livingV1?.now||save.rankedCupV1?.active||save.rankedWorldV1?.active))}:undefined}
        rankedCompetition={(visionLongTerm===5||visionLongTerm===6||visionLongTerm===7)&&state.cleared>=FRONTIERS.length?{
          view:rankedWorldView(save.rankedWorldV1,save.identity,Boolean(cupRoad(save))),open:leagueOpen(save),
          canStart:canStartRankedWorld(save),canAbandon:canCancelRankedWorld(save),
          resume:Boolean(state.draft?.rankedEventV1),recoveryPending:Boolean(state.draft?.rankedEventV1&&finished),
          activeLegs:(save.rankedWorldV1?.active?.legs??[]).map(leg=>({rival:(save.rankedWorldV1!.active!.div?divisionPairs(save.identity,save.rankedWorldV1!.active!.ordinal,save.rankedWorldV1!.active!.div):rankedRoster()).find(p=>p.id===leg.rivalId)?.name??leg.rivalId,gamesFor:leg.gamesFor,gamesAgainst:leg.gamesAgainst,won:leg.won})),
          start:()=>change({type:'ranked-world-start'}),
          prepare:(ordinal,leg,plan,courtSideV1)=>change({type:'prepare-ranked-world',ordinal,leg,plan,courtSideV1}),
          abandon:ordinal=>change({type:'ranked-world-cancel',ordinal}),
        }:undefined}
        rankedCup={(visionLongTerm===6||visionLongTerm===7)&&state.cleared>=FRONTIERS.length?{
          ...(careerReputation?{titles:cupTitles(save.rankedCupV1)}:{}),view:rankedCupView(save.rankedCupV1,save.identity),access:rankedCupAccess(state,save.rankedWorldV1,cupRoad(save)),regionalAccess:rankedRegionalCupAccess(state,save.rankedWorldV1,save.rankedCupV1,save.regionalRotationV1,cupRoad(save)),
          canStart:canStartRankedCup(save),canStartRegional:canStartRankedCup(save,'regional'),canAbandon:canCancelRankedCup(save),
          ...(visionLongTerm===7?{nationalAccess:rankedNationalCupAccess(state,save.rankedWorldV1,save.rankedCupV1,save.worldDrawV1===1?3:premiumSport4?2:undefined,cupRoad(save)),worldAccess:rankedWorldCupAccess(state,save.rankedWorldV1,save.rankedCupV1,save.worldDrawV1===1?3:premiumSport4?2:undefined,cupRoad(save)),canStartNational:canStartRankedCup(save,'national',premiumSport4?2:undefined),canStartWorld:canStartRankedCup(save,'world',premiumSport4?2:undefined),startNational:()=>change({type:'ranked-cup-start',tier:'national'}),startWorld:()=>change({type:'ranked-cup-start',tier:'world'}),history:save.rankedCupV1?.completed,careerState:state,partnerForm:premiumSport4?(state.draft?state.draft.partnerGrowthV1:veteranPartnerGrowth(state,state.athlete.selectedPartnerId)):undefined}:{}),
          resume:Boolean(state.draft?.rankedCupEventV1),recoveryPending:Boolean(state.draft?.rankedCupEventV1&&finished),
          start:()=>change({type:'ranked-cup-start'}),startRegional:()=>change({type:'ranked-cup-start',tier:'regional'}),
          prepare:(ordinal,leg,plan,courtSideV1)=>change({type:'prepare-ranked-cup',ordinal,leg,plan,courtSideV1}),
          abandon:ordinal=>change({type:'ranked-cup-cancel',ordinal}),
        }:undefined}
        ratedWorld={(()=>{const view=ratedWorldChoices(save);return view?{view,prepare:(pairId,plan,courtSideV1)=>change({type:'prepare-rated-world',pairId,plan,courtSideV1})}:undefined;})()}
        clubRevisitWins={clubRevisit?save.clubRevisitWins:undefined}
        onPrepare={(champion, plan, arenaEvent, elite, ordinaryName, courtSideV1, postCrownLive, revisitClub, lateLive, crownCall) =>
          change({ type: 'prepare', args: [champion, plan, arenaEvent, elite, ordinaryName], courtSideV1, postCrownLive, revisitClub, lateLive, ...(crownCall ? { crownCall } : {}) })}
        onStartLive={start}
        sessionPace={sessionPace}
        crownSeries={clubSeries ? {
          book:save.crownSeries,
          start:first=>{ void change({type:'crown-series-start',first}); },
          play:async(id,rival,plan)=>{
            if (await change({type:'crown-series-round',id,rival,plan})) setReward(true);
          },
          cancel:id=>{ void change({type:'crown-series-cancel',id}); },
        } : undefined}
        onCanonical={async () => {
          if (careerWorld && await settleOnCourt()) return;
          const captureTour = finishEnabled && clubhouseUxEnabled(location.pathname, query,
            playtest && living && premium2 && convergence && Boolean(save.rpg)) && completedTourJournalEnabled(location.search);
          if (await change(captureTour ? { type: 'canonical', captureTour: true } : { type: 'canonical' })) setReward(true);
        }}
        onDiscard={() => change({ type: 'discard' })}
        onRecover={() => (finished && save.reservation !== null ? recover(finished, save.reservation) : Promise.resolve())}
      /></Suspense></CollectionMasteryProvider></LongTermProvider></RatingProvider></RoadProvider>;
    }
    return <Suspense fallback={null}><WaveXCareerView
      state={state}
      ru={ru}
      t={t}
      disabled={disabled}
      languageHref={languageHref}
      canPlayLive={Boolean(setup)}
      checkpoint={checkpoint}
      finished={finished}
      rewardInfo={rewardInfo}
      showReward={reward && Boolean(rewardInfo)}
      problemText={problemText}
      onReopen={!latest.current ? () => void reopen() : undefined}
      onDismissReward={() => setReward(false)}
      onDevelop={fn => change({ type: 'develop', change: fn })}
      onPrepare={(...args) => change({ type: 'prepare', args })}
      onStartLive={start}
      onCanonical={async () => { if (await change({ type: 'canonical' })) setReward(true); }}
      onDiscard={() => change({ type: 'discard' })}
      onRecover={() => (finished && save.reservation !== null ? recover(finished, save.reservation) : Promise.resolve())}
    /></Suspense>;
  }

  return <>
    {problemText && <div role="alert" className="max-w-[460px] mx-auto p-3 text-[var(--padel-paper)]">
      {problemText}
      {!latest.current && <button className={button} onClick={() => void reopen()}>{t('Reopen career', 'Открыть карьеру заново')}</button>}
    </div>}
    <Suspense fallback={RELEASE ? <Boot /> : <main className={frame}><p role="status">{t('Opening your career…','Открываем карьеру…')}</p></main>}><DeltaView playerEntry onBack={() => location.assign('/')} unified={view}/></Suspense>
  </>;
}
