import type { MatchPlan } from '../../core/match/rallyTrace';
import type { CrownMastery } from '../livingWorld7/crownMastery';
import { suggestedCrownPlan } from '../livingWorld7/crownMastery';
import { CROWN_SERIES_RIVALS } from '../livingWorld7/postCrownSeries';
import { recordedSets } from '../livingWorld7/worldModel';
import { styleForPlan } from '../livePractice/sportingSetup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { DELTA_PLANS, type DeltaState } from '../w19/deltaEngine';
import { canReadPostCrownTacticalReview } from './postCrownTacticalReview';
import { developmentPreparationTarget, preparationChoice, sameOrdinaryLivePreparation, type PreparationTarget } from './rematchPreparation';
import type { WaveXRewardInfo } from '../waveX/WaveXCareerView';

type Ordinary = PreparationTarget & Readonly<{ development: 'live'; champion: false; plan: MatchPlan }>;
export type LateJourney = Readonly<{
  version: 1; matchId: string; origin: Ordinary; followUp?: Ordinary;
}>;
const key=(namespace:string) => namespace+':late-career-journey-v1';
const safe=(x:unknown)=>typeof x==='number' && Number.isSafeInteger(x) && x>=0;
const plan=(x:unknown):x is MatchPlan=>x==='balanced' || x==='net_pressure' || x==='patient_defense';
const id=(raw: unknown):raw is string=>typeof raw==='string' && /^[0-9a-f]{14}$/.test(raw);
function ordinary(target?: PreparationTarget): Ordinary | undefined {
  if (target?.development !== 'live' || target.champion !== false || !plan(target.plan) ||
      !safe(target.seq) || !safe(target.career) || !safe(target.frontier) ||
      !CROWN_SERIES_RIVALS.includes(target.rival) ||
      (target.side!==undefined && target.side!=='left' && target.side!=='right')) return;
  return {career:target.career,seq:target.seq,frontier:target.frontier,rival:target.rival,
    development:'live',champion:false,plan:target.plan,...(target.side?{side:target.side}:{})};
}
export function readLateJourney(namespace?:string, storage?:Pick<Storage,'getItem'>):LateJourney|undefined {
  if (!namespace) return;
  try {
    const raw=JSON.parse((storage ?? sessionStorage).getItem(key(namespace)) ?? 'null') as LateJourney|null;
    if (raw?.version!==1 || !id(raw.matchId)) return;
    const origin=ordinary(raw.origin), followUp=ordinary(raw.followUp);
    if (!origin || (raw.followUp!==undefined && (!followUp || !sameSeason(origin,followUp) || origin.rival===followUp.rival))) return;
    return {version:1,matchId:raw.matchId,origin,...(followUp?{followUp}:{})};
  } catch { /* Never a dependency of the career authority. */ }
}
export function writeLateJourney(namespace:string, journey:LateJourney, storage?:Pick<Storage,'setItem'>) {
  try { (storage ?? sessionStorage).setItem(key(namespace),JSON.stringify(journey)); } catch { /* No save change. */ }
}
function sameSeason(a:Ordinary,b:Ordinary) {
  return a.career===b.career && a.seq===b.seq && a.frontier===b.frontier;
}

export function beginLateJourney(state:DeltaState,reward:WaveXRewardInfo,record:LiveMatchRecord,credit:string|undefined,
  target:PreparationTarget):LateJourney|undefined {
  const origin=ordinary(target);
  if (!origin || origin.rival!==record.setup.rivalName ||
      styleForPlan(origin.plan)!==record.setup.styles.near ||
      origin.side!==record.setup.courtSideV1 ||
      !preparationChoice(state,origin,true,true) ||
      !canReadPostCrownTacticalReview(state,reward,record,credit)) return;
  return {version:1,matchId:record.matchId,origin};
}

export function currentLateJourney(state:DeltaState, journey:LateJourney | undefined,
  reward:WaveXRewardInfo|undefined, record:LiveMatchRecord|undefined, credit:string|undefined) {
  return journey && reward && record && journey.matchId===record.matchId &&
    beginLateJourney(state,reward,record,credit,journey.origin) ? journey : undefined;
}

export function lateJourneyObjective(state:DeltaState, journey:LateJourney, book?:CrownMastery) {
  const rival=CROWN_SERIES_RIVALS.find(name=>name!==journey.origin.rival);
  if (!rival || !preparationChoice(state,journey.origin,true,true)) return;
  const history=recordedSets(state,rival);
  const ownedBook=book?.career===String(state.athlete.createdAtMs) ? book : undefined;
  const round=ownedBook?.rounds.find(row=>row.rival===rival);
  // Prefer reusing a genuinely played contrasting plan; otherwise give the player
  // an editable natural alternative, not an asserted counter or a requirement.
  const plan = round?.plan && round.plan!==journey.origin.plan ? round.plan : suggestedCrownPlan(rival,journey.origin.plan);
  const side = round?.plan===plan ? round.side ?? journey.origin.side : journey.origin.side;
  const target=ordinary(developmentPreparationTarget(state,{rivalName:rival,champion:false},'live',plan,side,true));
  if (!target) return;
  const reason=history && history.lost>history.won ? 'trailing'
    : !round && ownedBook && ownedBook.rounds.length < 2 ? 'crown' : 'different-profile';
  return {target,reason};
}

/** A valid origin/journey is still required; a started or cancelled drill is
 * not enough to offer the next-choice route as an earned training follow-up. */
export function earnedLateJourneyObjective(state:DeltaState,journey:LateJourney|undefined,
  earth:{kind:string}|undefined,movement:{kind:string}|undefined,book?:CrownMastery) {
  const development=earth?.kind==='completed' ? 'earth' : movement?.kind==='completed' ? 'movement' : undefined;
  const objective=development && journey ? lateJourneyObjective(state,journey,book) : undefined;
  return development && objective ? {development,objective} as const : undefined;
}

type ReceiptJourneyOptions = Readonly<{
  sideEnabled: boolean; offerUnselected: boolean; explicitChoice?: boolean;
  saved?: LateJourney; prepared?: PreparationTarget; book?: CrownMastery;
}>;

/** Offer a contrasting familiar opponent from the actual last ordinary Live result.
 * This is a choice, not a reward for playing or a claim that a rank/plan caused the score.
 * An existing preparation wins unless it is this exact journey's opted-in follow-up. */
export function lateReceiptJourney(state:DeltaState,reward:WaveXRewardInfo|undefined,record:LiveMatchRecord|undefined,
  credit:string|undefined,opts:ReceiptJourneyOptions) {
  if (!reward || !record || opts.explicitChoice || (!opts.sideEnabled && record.setup.courtSideV1) ||
      !canReadPostCrownTacticalReview(state,reward,record,credit)) return;
  const played=DELTA_PLANS.find(plan=>styleForPlan(plan)===record.setup.styles.near);
  if (!played) return;
  const target=developmentPreparationTarget(state,{rivalName:record.setup.rivalName,champion:false},
    'live',played,record.setup.courtSideV1,true);
  const began=target && beginLateJourney(state,reward,record,credit,target);
  if (!began) return;
  const other=lateJourneyObjective(state,began,opts.book);
  const originRecord=recordedSets(state,began.origin.rival);
  const otherRecord=recordedSets(state,other?.target.rival);
  const historyLimit=state.matchSeq-(state.world?.importedSets ?? 0);
  if (!other || !originRecord || !otherRecord || originRecord.played+otherRecord.played>historyLimit ||
      (reward.won ? originRecord.won : originRecord.lost)<1) return;
  const pending=preparationChoice(state,opts.prepared,true,true);
  const saved=currentLateJourney(state,opts.saved,reward,record,credit);
  const retain=pending && saved?.followUp && saved.followUp.rival===other.target.rival &&
    sameOrdinaryLivePreparation(saved.followUp,opts.prepared);
  if (!retain && (pending || !opts.offerUnselected)) return;
  return {journey:retain && saved ? saved : began, objective:other, development:'played',
    previous:{won:reward.won,score:reward.scoreLabel}, otherRecord} as const;
}

/** A hint may be dismissed or edited; only the actual next verified receipt can
 * say the selected ordinary preparation was used. No claim about causation. */
export function recordedLateFollowUp(state:DeltaState, journey:LateJourney|undefined, reward:WaveXRewardInfo|undefined,
  record:LiveMatchRecord|undefined, credits:readonly string[]|undefined) {
  const follow=journey?.followUp;
  if (!journey || !follow || !reward || !record ||
      follow.career!==state.athlete.createdAtMs || state.matchSeq!==follow.seq+1 ||
      credits?.[follow.seq-1]!==journey.matchId || record.setup.rivalName!==follow.rival ||
      record.setup.styles.near!==styleForPlan(follow.plan) || record.setup.courtSideV1!==follow.side ||
      !canReadPostCrownTacticalReview(state,reward,record,credits?.at(-1))) return;
  return {rival:follow.rival,opening:follow.plan,score:reward.scoreLabel};
}
