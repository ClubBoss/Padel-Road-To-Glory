import type { SettledCup } from '../liveSettlement/objectives';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { DELTA_ARENA_EVENTS, DELTA_PLANS, DELTA_ARENA_OBJECTIVE_VERSION, deltaArenaRival, deltaCupObjective, deltaTourAllowedPlans, deltaTourUnlocked,
  type DeltaArenaEvent, type DeltaArenaObjectiveVersion, type DeltaState } from '../w19/deltaEngine';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';
import { livingArenaAvailable, matchIntent, nextMatch, type MatchChoice, type NextMatch, type T } from './waveX2Model';

/** Copy of the versioned objective contract for pre-match disclosure only.
 * Settlement always uses deltaCupObjective; the measured receipt below reads
 * its actual targets and observations, not these copy thresholds. */
export function arenaObjectiveCopy(event: DeltaArenaEvent, version: DeltaArenaObjectiveVersion, t: T, live = false) {
  if (event === 'overhead') return { metric:live ? t('Smash winners','Виннеры смэшем') : t('Smash or vibora winners','Виннеры смэшем или виборой'), target:3, comparison:'at_least' as const };
  if (event === 'glass') return {metric:version===1 ? t('Won rallies of 6 shots or more','Выигранные розыгрыши от 6 ударов')
    : version===2 ? t('Glass-return winners','Виннеры от стекла')
      : t('Won points after successful glass recovery','Выигранные очки после успешного возврата от стекла'),
    target:3,comparison:'at_least' as const};
  return version===1 ? {metric:t('Unforced errors','Невынужденные ошибки'),target:2,comparison:'at_most' as const}
    : {metric:version===2 ? t('Lob or bandeja winners','Виннеры свечой или бандехой')
      : t('Won points after a successful lob or bandeja winner','Выигранные очки после успешной свечи или виннера бандехой'),
      target:4,comparison:'at_least' as const,errorLimit:2};
}
function condition(event:DeltaArenaEvent,version:DeltaArenaObjectiveVersion,t:T,live:boolean) {
  const rule=arenaObjectiveCopy(event,version,t,live);
  return `${rule.metric}: ${rule.comparison==='at_least'?'≥':'≤'} ${rule.target}`+
    ('errorLimit' in rule ? ` · ${t('Unforced errors','Невынужденные ошибки')}: ≤ ${rule.errorLimit}` : '');
}

/** The exact selected Cup or already-frozen Quick draft, not a forecast or
 * new competition choice. Ordinary Live and unavailable Cup routes stay out. */
export function arenaMatchdayBrief(state:DeltaState,event:DeltaArenaEvent|undefined,intent:NextMatch|null|undefined,
  rival:string,t:T):string|undefined {
  if (!event||state.cleared!==FRONTIERS.length||!state.world?.functional||state.archive?.mode!=='sport-stable'||state.sportResearch) return;
  const draft=state.draft,tour=state.tour?.active;
  const elite=Boolean(draft?draft.arenaElite:intent?.elite);
  if (elite!==Boolean(tour?.elite)||deltaArenaRival(event,elite,state.eliteCalibration).name!==rival) return;
  if (draft ? (!draft.champion||draft.arenaEvent!==event||draft.rivalName!==rival||
      draft.frontierIndex!==FRONTIERS.length-1||draft.seq!==state.matchSeq+1)
    : (!livingArenaAvailable(state)||!intent?.champion||intent.live||intent.arenaEvent!==event||intent.rivalName!==rival)) return;
  const version=draft ? draft.arenaObjectiveVersion??1 : state.sportingEngine?3:DELTA_ARENA_OBJECTIVE_VERSION;
  // On court the kernel plays no vibora, so only a smash counts there.
  const live=Boolean(intent?.lateLive||draft?.lateLiveV1);
  if (tour&&state.archive?.arenaWinTourTestV1===1) return tour.rounds.some(r=>r.event===event)?'Round already won. This set is not part of your run.': 'Win to advance. A loss ends this run.';
  if (tour?.format==='mastery') {
    if (tour.rounds.some(round=>round.event===event))
      return t('This round already counted. Replaying it adds no tour round.','Этот раунд уже засчитан. Повтор не добавит раунд тура.');
    return t('To count this tour round, win the set','Для зачёта раунда тура выиграйте сет')+' · '+condition(event,version,t,live);
  }
  if (tour&&!live) return; // existing Styles plan disclosure remains authoritative
  if (!elite&&!state.arenaMedals?.includes(event)) return live ? t('First medal: win this set.','Первая медаль: выиграйте этот сет.') : t('First medal: win this Quick set.','Первая медаль: выиграйте этот быстрый сет.');
  if (!state.arenaMastery?.includes(event))
    return t('Optional mastery: win the set','Мастерство по желанию: выиграйте сет')+' · '+condition(event,version,t,live);
}

/** A canonical Cup score belonging to this exact current receipt, including
 * a loss. Never derive an objective from a bare win or a previous match. */
export function canonicalArenaReceipt(state:DeltaState,reward:WaveXRewardInfo) {
  const event=reward.arenaEvent,last=state.last;
  if (state.draft||state.matchSeq<1||state.cleared!==FRONTIERS.length||!last||!event||
      !DELTA_ARENA_EVENTS.includes(event)||reward.source!=='canonical'||!reward.champion||
      !last.champion||last.advanced||last.arenaEvent!==event||
      last.match.seed!==`${state.athlete.createdAtMs}:delta:${state.matchSeq}`||
      (last.match.winner==='player_pair')!==reward.won||
      (last.match.finalScore.gamesPlayer>last.match.finalScore.gamesOpponent)!==reward.won||
      last.match.opponentName!==reward.rival||
      deltaArenaRival(event,Boolean(last.arenaElite),state.eliteCalibration).name!==reward.rival||
      last.cashCents!==reward.cashCents||last.xp!==reward.xp||
      reward.scoreLabel!==`${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`) return;
  return {event,last};
}

/** The same receipt for a cup played on court: the score and the objective both come from its verified replay. */
export function liveArenaReceipt(state:DeltaState,reward:WaveXRewardInfo):SettledCup|undefined {
  const cup=reward.liveCup;
  return cup&&reward.source==='live'&&reward.champion&&reward.arenaEvent===cup.event&&!state.draft&&state.cleared===FRONTIERS.length&&
    deltaArenaRival(cup.event,cup.elite,state.eliteCalibration).name===reward.rival?cup:undefined;
}
export function arenaObjectiveReceipt(state:DeltaState,reward:WaveXRewardInfo,firstMedal:boolean,eliteMasteryFinal:boolean,t:T) {
  const live=liveArenaReceipt(state,reward);
  if (live) {
    if (firstMedal||!state.arenaMedals?.includes(live.event)||
        !live.mastered&&state.arenaMastery?.includes(live.event)&&state.tour?.active?.format!=='mastery'&&!eliteMasteryFinal) return;
    return objectiveLine(live.event,3,live.measured.value,live.measured.achieved,live.measured.errors,reward.won,t,true);
  }
  const receipt=canonicalArenaReceipt(state,reward);
  if (!receipt||firstMedal||!state.arenaMedals?.includes(receipt.event)) return;
  const {event,last}=receipt;
  if (!last.arenaMastered&&state.arenaMastery?.includes(event)&&state.tour?.active?.format!=='mastery'&&!eliteMasteryFinal) return;
  const version=last.arenaObjectiveVersion??1;
  const measured=deltaCupObjective(event,last.match,version);
  return objectiveLine(event,version,measured.value,measured.achieved,measured.errors,reward.won,t);
}
function objectiveLine(event:DeltaArenaEvent,version:DeltaArenaObjectiveVersion,value:number,achieved:boolean,errors:number|undefined,won:boolean,t:T,live=false) {
  const copy=arenaObjectiveCopy(event,version,t,live);
  const text=`${copy.metric}: ${value} (${copy.comparison==='at_least'?'≥':'≤'} ${copy.target})`+
    ('errorLimit' in copy?` · ${t('Unforced errors','Невынужденные ошибки')}: ${errors} (≤ ${copy.errorLimit})`:'');
  return {achieved,text,status:achieved?t('Sporting objective met','Игровая цель выполнена')
    :t('Sporting objective not met','Игровая цель не выполнена'),
    ...(won?{}:{requiresWin:t('A set win is required.','Нужна победа в сете.')})};
}


/** The current tour's next genuinely playable setup, even after closing Result
 * or reopening the app. No saved navigation hint or inferred entitlement is
 * required. A preferred event is kept only while it can still count. */
export function activeArenaTourResume(state:DeltaState,preferred?:DeltaArenaEvent,preferredPlan?:MatchPlan) {
  const active=state.tour?.active,last=state.last;
  if(!active||!arenaRouteContext(state)||!deltaTourUnlocked(state))return;
  // A last match belongs to this career/sequence; it supplies orientation,
  // never any claim that a newly started tour counted this historic result.
  const exact=last?.match.seed===`${state.athlete.createdAtMs}:delta:${state.matchSeq}`?last:undefined;
  const previousEvent=exact?.arenaEvent&&Boolean(exact.arenaElite)===Boolean(active.elite)?exact.arenaEvent:undefined;
  const turn=eligibleTourRound(state,preferred??previousEvent);
  if(!turn)return;
  const prior=exact?.match.tacticalShift??exact?.match.plan;
  const ordinaryRetry=exact&&!exact.champion&&!exact.arenaEvent&&exact.match.winner==='opponent_pair'?exact.match.opponentName:undefined;
  return buildArenaContinuation(state,turn.event,turn.plans,turn.event===previousEvent,
    preferred===turn.event?preferredPlan:turn.event===previousEvent||ordinaryRetry?prior:undefined,ordinaryRetry);
}
function arenaRouteContext(state:DeltaState){
  return !state.draft&&state.cleared===FRONTIERS.length&&!state.sportResearch&&state.archive?.mode==='sport-stable'&&Boolean(state.world?.functional);
}
function eligibleTourRound(state:DeltaState,preferred?:DeltaArenaEvent){
  if(!state.tour?.active)return;
  const events=preferred?[preferred,...DELTA_ARENA_EVENTS.filter(event=>event!==preferred)]:DELTA_ARENA_EVENTS;
  return events.map(event=>({event,plans:deltaTourAllowedPlans(state.tour!,event,state.archive?.arenaWinTourTestV1===1)})).find(entry=>entry.plans.length);
}
function buildArenaContinuation(state:DeltaState,nextEvent:DeltaArenaEvent,plans:readonly MatchPlan[],retry:boolean,prior?:MatchPlan,ordinaryRetry?:string){
  const active=state.tour?.active;
  const progress={tour:active?.format,count:active?.rounds.length,elite:Boolean(active?.elite),career:state.athlete.createdAtMs,seq:state.matchSeq};
  if(!livingArenaAvailable(state)){
    const intent=ordinaryRetry?matchIntent(state,{kind:'ordinary',name:ordinaryRetry})??nextMatch(state):nextMatch(state);
    if(!intent||intent.live||intent.champion||intent.arenaEvent||!intent.ordinaryName)return;
    const choice:MatchChoice={kind:'ordinary',name:intent.ordinaryName};
    const plan=ordinaryRetry===intent.ordinaryName&&prior&&DELTA_PLANS.includes(prior)?prior:'balanced';
    return {...progress,kind:'qualifier' as const,event:nextEvent,rival:intent.rivalName,retry:false,plan,choice,qualifyingWins:Math.min(2,state.localWins)};
  }
  const choice:MatchChoice={kind:'cup',event:nextEvent};
  const intent=matchIntent(state,choice);
  if(!intent?.champion||intent.live||intent.arenaEvent!==nextEvent||Boolean(intent.elite)!==Boolean(active?.elite))return;
  const plan=prior&&plans.includes(prior)?prior:plans.includes('balanced')?'balanced':plans[0];
  if(!plan)return;
  return {...progress,kind:'cup' as const,event:nextEvent,rival:intent.rivalName,plan,retry,choice,plans};
}

/** A navigation offer only: exact settled Cup or ordinary qualifying result
 * from the active tour. Cup wins consume the two qualifying wins; the player
 * must earn them again before the next Cup becomes playable. */
export function arenaResultContinuation(state:DeltaState,reward:WaveXRewardInfo) {
  if (reward.source==='live') {
    const cup=liveArenaReceipt(state,reward), touring=state.tour?.active;
    if(cup?.eliminated)return;
    // A court set belongs here only when it was a cup, or a qualifying set of the open tour.
    if (!arenaRouteContext(state)||!cup&&(!touring||reward.champion||reward.arenaEvent)||touring&&!deltaTourUnlocked(state)||cup&&cup.elite!==Boolean(touring?.elite)) return;
    const round=eligibleTourRound(state,cup?.event);
    const event=touring?round?.event:cup&&!reward.won?cup.event:DELTA_ARENA_EVENTS.find(e=>!state.arenaMedals?.includes(e));
    return event?buildArenaContinuation(state,event,round?.plans??DELTA_PLANS,event===cup?.event,undefined,cup||reward.won?undefined:reward.rival):undefined;
  }
  const receipt=canonicalArenaReceipt(state,reward);
  const active=state.tour?.active,last=state.last;
  if(!last||!arenaRouteContext(state))return;
  const qualifierReceipt=active&&reward.source==='canonical'&&!reward.champion&&!reward.arenaEvent&&!last.champion&&!last.arenaEvent&&!last.advanced&&
    last.match.seed===`${state.athlete.createdAtMs}:delta:${state.matchSeq}`&&last.match.opponentName===reward.rival&&
    (last.match.winner==='player_pair')===reward.won&&(last.match.finalScore.gamesPlayer>last.match.finalScore.gamesOpponent)===reward.won&&
    reward.cashCents===last.cashCents&&reward.xp===last.xp&&reward.scoreLabel===`${last.match.finalScore.gamesPlayer}–${last.match.finalScore.gamesOpponent}`&&
    matchIntent(state,{kind:'ordinary',name:reward.rival})?.ordinaryName===reward.rival;
  if(!receipt&&!qualifierReceipt)return;
  if(receipt&&Boolean(last.arenaElite)!==Boolean(active?.elite))return;
  if(active&&!deltaTourUnlocked(state))return;
  const turn=eligibleTourRound(state,receipt?.event);
  if(active&&!turn)return;
  const nextEvent=turn?.event??(receipt&&!reward.won?receipt.event:DELTA_ARENA_EVENTS.find(e=>!state.arenaMedals?.includes(e)));
  if(!nextEvent)return;
  const retry=nextEvent===receipt?.event;
  const ordinaryRetry=!reward.won&&qualifierReceipt?reward.rival:undefined;
  const prior=retry||ordinaryRetry?last.match.tacticalShift??last.match.plan:undefined;
  return buildArenaContinuation(state,nextEvent,turn?.plans??DELTA_PLANS,retry,prior,ordinaryRetry);
}
