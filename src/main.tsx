import {createRoot} from 'react-dom/client';
import './index.css';
import { isExperienceQuickWins, isPremiumExperience, isMaximumCompletion, isGrandQuality, isQualityFloors, isProductWave1, isProductContinuous, isProductNext, isProductFollow, isProductJourneys, isProductOutcomes, PEX_OUTCOMES_CAREER_DB, PEX_JOURNEYS_CAREER_DB, PEX_FOLLOW_CAREER_DB, PEX_NEXT_CAREER_DB, PEX_CONTINUOUS_CAREER_DB, PEX_OUTCOMES_CUP_DB, PEX_JOURNEYS_CUP_DB, PEX_FOLLOW_CUP_DB, PEX_NEXT_CUP_DB, PEX_CONTINUOUS_CUP_DB, PEX_WAVE1_CAREER_DB, PEX_WAVE1_CUP_DB, QUALITY_FLOORS_CAREER_DB, QUALITY_FLOORS_CUP_DB, GRAND_QUALITY_CAREER_DB, GRAND_QUALITY_CUP_DB, COMPLETION_CAREER_DB, PREMIUM_EXPERIENCE_CAREER_DB, QUICK_WINS_CAREER_DB } from './experimental/experienceQuickWins';
import { cupPresentationCarry, cupReturnCarry } from './experimental/convergenceCup/presentationCarry';
import { withPinnedRelease } from './experimental/offlineRoute';
import { inc2CareerDb, inc2Carry, inc2CupDb, inc2Query } from './experimental/incrementalV02/flag';
import { talent3Carry } from './experimental/talentV03/flag';
import { recoverNextRouteBoot } from './experimental/routeBootRecovery';

// Preserve the authoritative working-main route and save namespace (`bplus-sport-hybrid-art`) at root;
// isolated experimental saves (`?sportfirst=bplus-sport-integrated-match`) remain independently recoverable.
const entryUrl = new URL(window.location.href);
if (entryUrl.searchParams.has('localoffline')) {
  void import('./experimental/completionOffline').then(({enableCompletionOffline})=>enableCompletionOffline(entryUrl));
}
const disposableCareer = entryUrl.pathname === '/' && entryUrl.searchParams.get('liveCareer') === '1';
if (entryUrl.pathname === '/' && !disposableCareer && !entryUrl.searchParams.has('sportfirst')) {
  entryUrl.searchParams.set('sportfirst', 'bplus-sport-hybrid-art');
  if (!entryUrl.searchParams.has('premium')) entryUrl.searchParams.set('premium', '1');
  window.history.replaceState(window.history.state, '', entryUrl);
}

const root = createRoot(document.getElementById('root')!);
const playtest = entryUrl.pathname === '/playtest' || entryUrl.pathname === '/playtest/';
if (playtest || entryUrl.pathname === '/career/live' || entryUrl.pathname === '/career/live/') {
  void import('./experimental/liveSettlement/UnifiedCareer').then(({ UnifiedCareer }) => root.render(<UnifiedCareer playtest={playtest} />)).catch(error => recoverNextRouteBoot(root, entryUrl, 'career', error));
} else if (entryUrl.pathname === '/convergence/cup') {
  const ru = entryUrl.searchParams.get('lang') === 'ru';
  const closure = entryUrl.searchParams.get('closure') === '1';
  const experience = closure && entryUrl.searchParams.get('experience') === '1' &&
    ['finish','beta','living','integrity','legacies','convergence'].every(key => entryUrl.searchParams.get(key) === '1');
  const quickWins = isExperienceQuickWins(experience, entryUrl.searchParams);
  const premium2 = isPremiumExperience(quickWins, entryUrl.searchParams);
  const complete = isMaximumCompletion(premium2, entryUrl.searchParams);
  const grand = isGrandQuality(complete, entryUrl.searchParams);
  const floors = isQualityFloors(grand, entryUrl.searchParams);
  const wave1 = isProductWave1(floors, entryUrl.searchParams);
  const continuous = isProductContinuous(wave1, entryUrl.searchParams);
  const pexNext = isProductNext(continuous, entryUrl.searchParams);
  const pexFollow = isProductFollow(pexNext, entryUrl.searchParams);
  const pexJourneys = isProductJourneys(pexFollow, entryUrl.searchParams);
  const pexOutcomes = isProductOutcomes(pexJourneys, entryUrl.searchParams);
  const returnUrl = '/playtest?finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1&lang='+(ru?'ru':'en')+(closure?'&closure=1':'')+(experience?'&experience=1':'')+(quickWins?'&quickwins=1':'')+(premium2?'&premium2=1':'')+(complete?'&complete=1':'')+(grand?'&grand=1':'')+(floors?'&floors=1':'')+(wave1?'&wave1=1':'')+(continuous?'&continuous=1':'')+(pexNext?'&next=1':'')+(pexFollow?'&follow=1':'')+(pexJourneys?'&journeys=1':'')+(pexOutcomes?'&outcomes=1':'')+inc2Carry(entryUrl.search)+talent3Carry(entryUrl.search)+cupPresentationCarry(entryUrl.search, experience, pexOutcomes)+cupReturnCarry(entryUrl.search, experience);
  const inc2 = pexOutcomes && inc2Query(entryUrl.search);
  void import('./experimental/convergenceCup/LegacyCourt').then(({LegacyCourt}) =>
    root.render(<LegacyCourt continuous={continuous} journeyCupReturn={pexJourneys} explicitCupOutcome={pexOutcomes} experience={experience} quickWins={quickWins} premium2={premium2} complete={complete} closure={closure} isolatedCupDb={inc2 ? inc2CupDb(entryUrl.search) : pexOutcomes ? PEX_OUTCOMES_CUP_DB : pexJourneys ? PEX_JOURNEYS_CUP_DB : pexFollow ? PEX_FOLLOW_CUP_DB : pexNext ? PEX_NEXT_CUP_DB : continuous ? PEX_CONTINUOUS_CUP_DB : wave1 ? PEX_WAVE1_CUP_DB : floors ? QUALITY_FLOORS_CUP_DB : grand ? GRAND_QUALITY_CUP_DB : undefined} sourceDb={inc2 ? inc2CareerDb(entryUrl.search) : pexOutcomes ? PEX_OUTCOMES_CAREER_DB : pexJourneys ? PEX_JOURNEYS_CAREER_DB : pexFollow ? PEX_FOLLOW_CAREER_DB : pexNext ? PEX_NEXT_CAREER_DB : continuous ? PEX_CONTINUOUS_CAREER_DB : wave1 ? PEX_WAVE1_CAREER_DB : floors ? QUALITY_FLOORS_CAREER_DB : grand ? GRAND_QUALITY_CAREER_DB : complete ? COMPLETION_CAREER_DB : premium2 ? PREMIUM_EXPERIENCE_CAREER_DB : quickWins ? QUICK_WINS_CAREER_DB : experience ? "padel_legacies_experience_v1" : closure ? "padel_legacies_closure_v1" : "padel_legacies_convergence_v1"}
      returnUrl={withPinnedRelease(returnUrl, entryUrl.search, 'destination')}/>)).catch(error => recoverNextRouteBoot(root, entryUrl, 'cup', error));
} else if (entryUrl.pathname === '/finish-auto' || entryUrl.pathname === '/finish-auto/') {
  void import('./experimental/finishAuto/FinishAutoDemo').then(({ FinishAutoDemo }) => root.render(<FinishAutoDemo />));
} else if (disposableCareer) {
  void import('./experimental/liveSettlement/DisposableCareer').then(({ DisposableCareer }) => root.render(<DisposableCareer />));
} else if (entryUrl.pathname === '/practice/live' || entryUrl.pathname === '/practice/live/') {
  void import('./experimental/livePractice/LivePractice').then(({ LivePractice }) => root.render(<LivePractice />));
} else {
  // The legacy shell and its store should not be in a playtest/court boot request.
  void import('./App').then(({App}) => root.render(<App />));
}
