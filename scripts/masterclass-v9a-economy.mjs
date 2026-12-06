import assert from 'node:assert/strict';
import {mkdir,writeFile} from 'node:fs/promises';
import { advanceDelta, buyDeltaGear, canPlayChampion, collectDelta, createDelta, DELTA_AXES, DELTA_CAP_MS,
  effectiveAxes, equipDeltaEdition, gearLimit, improveDeltaAxis, improveDeltaEdition, improveDeltaHome,
  playDeltaMatch, queueDeltaReviews, startDeltaStudy } from '../src/experimental/w19/deltaEngine.ts';
import { earnedFrames, enableEarnedFrames, equipClubFrame, frameValue, settleCareerAwards } from '../src/experimental/v9a/earnedFrames.ts';
import { CARBON_REWARD_FRAMES, CLUB_FRAMES, isClubFrame } from '../src/experimental/v9a/equipment.ts';

const hour = 3600000;
const minute = 60000;
const seeds = Array.from({length:12},(_,i)=>1765100000000+i*787);
const variants = [
  {id:'single-cash', batch:false, earned:false},
  {id:'batch-cash', batch:true, earned:false},
  {id:'single-earned', batch:false, earned:true},
  {id:'batch-earned', batch:true, earned:true},
];
const policies = [
  {id:'court-first', sets:3, reviewGroups:1, homeFirst:false},
  {id:'home-first', sets:2, reviewGroups:2, homeFirst:true},
  {id:'low-activity', sets:1, reviewGroups:1, homeFirst:false},
];
const metrics = (s) => ({cashCents:s.athlete.economy.cashCents,xp:s.xp,housing:s.housing,gear:s.gearLevel,
  axes:{...s.athlete.axes},effective:effectiveAxes(s),cleared:s.cleared,wins:s.wins,sets:s.matchSeq,
  frames:earnedFrames(s)?.prizes.length??0,equipped:s.clubFrame ?? s.workshop?.active ?? 'original', bankCents:s.bankCents});
const output = process.env.V9A_OUTPUT ?? 'artifacts/masterclass-v9a';
await mkdir(output,{recursive:true});

function simulate(seed,variant,policy) {
  let state = createDelta(seed);
  if (variant.earned) state = enableEarnedFrames(state,'direct');
  const activity = {starts:0, reviews:0, studyXp:0, cashSpent:0, equipmentBuys:0, homeBuys:0, duplicateCashRetained:0, duplicateExchangeAvoided:0, exchangedCents:0};
  const preferred = ['control','attack','balanced'][seeds.indexOf(seed)%3];
  const desiredPlan = preferred === 'attack' ? 'net_pressure' : preferred === 'control' ? 'patient_defense' : 'balanced';
  const milestones = [];
  const horizons = {};
  const firstHour = {};
  let firstTitleMatch;
  let firstLossSet;
  let firstRecoverySet;
  let offline = {cash:0,xp:0,sets:0};
  const spend = (fn) => {
    const old = state;
    state = fn(state);
    activity.cashSpent += old.athlete.economy.cashCents-state.athlete.economy.cashCents;
    return old !== state;
  };
  const film = () => {
    if (variant.batch) {
      state=queueDeltaReviews(state);
      activity.starts++;
    }
    for (let i=0;i<3;i++) {
      if (!variant.batch) {
        state=startDeltaStudy(state);
        activity.starts++;
      }
      const before = state.xp;
      state=advanceDelta(state,state.clockMs+state.study.remainingMs);
      activity.studyXp += state.xp-before;
      activity.reviews++;
    }
    assert.equal(state.study,null);
  };
  const play = () => {
    const before = state;
    state = settleCareerAwards(before,playDeltaMatch(before,canPlayChampion(before),desiredPlan));
    if (state.cleared === 1 && before.cleared === 0) firstTitleMatch = state.matchSeq;
    if (state.last.match.winner === 'opponent_pair' && firstLossSet === undefined) firstLossSet=state.matchSeq;
    if (firstLossSet !== undefined && !firstRecoverySet && state.matchSeq>firstLossSet && state.last.match.winner==='player_pair') firstRecoverySet=state.matchSeq;
    const prize = earnedFrames(state)?.prizes.at(-1);
    if (prize?.seq===state.matchSeq) {
      activity.exchangedCents+=prize.exchangedCents;
      if (prize.duplicate) {
        activity.duplicateCashRetained += state.last.cashCents;
        activity.duplicateExchangeAvoided += frameValue(prize.event);
      }
      const profile = isClubFrame(prize.item) ? CLUB_FRAMES[prize.item].profile : CARBON_REWARD_FRAMES[prize.item].profile;
      if (profile===preferred || (milestones.length===0 && state.clubFrame===undefined)) {
        state=isClubFrame(prize.item) ? equipClubFrame(state,prize.item) : equipDeltaEdition(state,prize.item);
      }
      milestones.push({seq:state.matchSeq,elapsedMinutes:(state.clockMs-seed)/minute,cleared:state.cleared,item:prize.item,
        event:prize.event,duplicate:prize.duplicate,exchangedCents:prize.exchangedCents});
    }
    state=advanceDelta(state,state.clockMs + minute);
    const ranked = [...DELTA_AXES].sort((a,b)=>state.athlete.axes[a]-state.athlete.axes[b]);
    state=improveDeltaAxis(state,ranked[0]);
  };

  // First-hour checkpoints use simulated time and identical starter policies.
  for (const checkpoint of [5,15,30,60]) {
    const end = seed + checkpoint*minute;
    film();
    while (state.clockMs + minute <= end) play();
    state=advanceDelta(state,end);
    firstHour[checkpoint]={...metrics(state),...activity};
  }
  // One observed absence. No queued start after the player's prior batch ends.
  const before = metrics(state);
  const returned = advanceDelta(state,state.clockMs+3*DELTA_CAP_MS);
  assert.ok(returned.bankCents <= (state.wins ? 48000 : 0));
  const started = (variant.batch ? queueDeltaReviews : startDeltaStudy)(state);
  const offWithReview = advanceDelta(started,state.clockMs+3*DELTA_CAP_MS);
  offline={cash:returned.bankCents-before.bankCents,xp:returned.xp-before.xp,sets:returned.matchSeq-before.sets,
    activeReviewXp:offWithReview.xp-state.xp,activeReviewStopped:offWithReview.study===null};
  assert.equal(offline.activeReviewXp,(variant.batch?3:1)*started.study.xp);
  state=returned;

  for (let day=2;day<=90;day++) {
    state=collectDelta(advanceDelta(state,seed+(day-1)*24*hour+hour));
    if (policy.id!=='low-activity' || day%3!==0) {
      for (let i=0;i<policy.reviewGroups;i++) film();
      for (let i=0;i<policy.sets;i++) play();
      const considerHome = () => {
        if ((state.cleared > 0 || policy.homeFirst) && state.housing < 3 && spend(improveDeltaHome)) {
          activity.homeBuys++;
          return true;
        }
        return false;
      };
      if (!(policy.homeFirst && considerHome())) {
        if (state.gearLevel<gearLimit(state) && spend(s=>buyDeltaGear(s,1))) activity.equipmentBuys++;
        else if (!policy.homeFirst) considerHome();
      }
      if (state.cleared>=2 && day%4===0) {
        const carbon = preferred==='attack'?'overhead':'placement';
        if (spend(s=>improveDeltaEdition(s,carbon))) activity.equipmentBuys++;
        if (state.workshop?.[carbon]!==undefined && !state.clubFrame) state=equipDeltaEdition(state,carbon);
      }
    }
    if ([7,30,90].includes(day)) horizons[day]={...metrics(state),...activity};
  }
  return {seed,variant:variant.id,policy:policy.id,preferred,firstHour,horizons,milestones,offline,firstTitleMatch,firstLossSet,firstRecoverySet};
}
const careers = seeds.flatMap(seed=>policies.flatMap(policy=>variants.map(variant=>simulate(seed,variant,policy))));
for (let i=0;i<careers.length;i+=4) {
  for (const [single,batch] of [[careers[i],careers[i+1]],[careers[i+2],careers[i+3]]]) {
    for (const day of [7,30,90]) {
      const {starts:manualStarts,...manual}=single.horizons[day];
      const {starts:batchStarts,...queued}=batch.horizons[day];
      assert.deepEqual(queued,manual);
      assert.equal(3*batchStarts,manualStarts);
    }
    assert.deepEqual(single.milestones,batch.milestones);
  }
}
const mean = a => Math.round(a.reduce((a,b)=>a+b,0)/a.length);
const aggregates = Object.fromEntries(variants.map(variant=>{
  const group = careers.filter(run=>run.variant===variant.id);
  const day90 = name => mean(group.map(run=>run.horizons[90][name]));
  const earned = group.flatMap(run=>run.milestones);
  return [variant.id,{careers:group.length,firstFrameMinutes:earned.length?mean(group.map(run=>run.milestones[0].elapsedMinutes)):null,
    duplicates:earned.filter(prize=>prize.duplicate).length,prizes:earned.length,
    firstTitleSets:mean(group.map(run=>run.firstTitleMatch)),
    recoveredAfterLoss:group.filter(run=>run.firstRecoverySet).length,
    cashD90:day90('cashCents'),xpD90:day90('xp'),winsD90:day90('wins'),setsD90:day90('sets'),
    homeBuysD90:day90('homeBuys'),equipmentBuysD90:day90('equipmentBuys'),
    reviewStartsD90:day90('starts'),reviewsD90:day90('reviews'),exchangedD90:day90('exchangedCents'),
    duplicateCashRetainedD90:day90('duplicateCashRetained'),duplicateExchangeAvoidedD90:day90('duplicateExchangeAvoided'),
    maxedAttributesD90:group.filter(run=>Object.values(run.horizons[90].axes).every(v=>v===30)).length}];
}));
// Fixed-state crossover. Each frame and plan faces the same known rivals and seed.
const crossover = {};
for (const plan of ['balanced','net_pressure','patient_defense']) {
  const results = {};
  for (const matchup of ['club','glass','title']) {
    results[matchup] = {};
    for (const frame of ['original',...Object.keys(CLUB_FRAMES)]) {
      let wins = 0;
      for (const seed of seeds) {
        const state = {...createDelta(seed),matchSeq:matchup==='glass'?1:0,localWins:matchup==='title'?2:0,
          ...(frame==='original'?{}:{clubFrame:frame})};
        if (playDeltaMatch(state,matchup==='title',plan).last.match.winner==='player_pair') wins++;
      }
      results[matchup][frame] = {wins,sets:seeds.length};
    }
  }
  crossover[plan] = results;
}
const report={status:'PASS',scope:'Accelerated natural-start simulation. Auto and manual schedule identical reviews and matches under a matched policy. These are not elapsed browser sessions.', seeds,policies,aggregates,crossover,careers};
await writeFile(output+'/economy.json',JSON.stringify(report,null,2));
console.log(JSON.stringify(aggregates,null,2));
