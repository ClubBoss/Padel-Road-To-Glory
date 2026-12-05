import {describe,it,expect} from 'vitest';
import {createInitialAthleteState,allocateAxisPoint,canStartActivity,processClockTick,startActivity,recordCourtPreviewVisit} from '../../src/core/engine';
import {canOrderEquipment,orderEquipment} from '../../src/core/delivery/delivery';
import {homeId,moveHome,movingOptions} from '../../src/core/progression/housing';
import {nextLocalFixture,canPlayLocalFixture,playLocalFixture} from '../../src/core/match/localLeague';
import {cupEntryAvailable,cupFinished,eliteQualified,enterCup,playCup} from '../../src/core/match/regionalCup';
import {worldJourney,COASTAL_EXCHANGE,ARENA_EXCHANGE} from '../../src/core/world/worldJourney';
import {parseAndVerifyEnvelope,serializeEnvelope} from '../../src/adapters/storage/saveStorage';
import {isFeatureUnlocked} from '../../src/core/discovery/discovery';
import type {AthleteState,BackgroundId,PrimaryAxisId} from '../../src/core/types';
import type {MatchPlan} from '../../src/core/match/rallyTrace';
import {preparationPlan,startPreparationPlan} from '../../src/core/progression/preparation';

const policies:readonly {background:BackgroundId; focus:PrimaryAxisId; drill:string; plan:MatchPlan; racket:string; housing:'staged'|'direct'|'deferred'}[]=[
 {background:'cafe_runner',focus:'agility',drill:'train_park_run',plan:'patient_defense',racket:'racket_light_control',housing:'staged'},
 {background:'club_intern',focus:'control',drill:'train_wall_drills',plan:'balanced',racket:'racket_balanced_hybrid',housing:'direct'},
 {background:'weekend_recreational',focus:'power',drill:'train_strength_circuit',plan:'net_pressure',racket:'racket_heavy_power',housing:'deferred'},
];
const MATCH_BUDGET=24;
function run(policy:typeof policies[number],seed:number,mode:'baseline'|'lean'|'queued'|'manual_plan'='baseline'){
 const epoch=1765000000000+seed*100003;
 // This is the normal new-career state; only start confirmation is set here.
 let s:AthleteState={...createInitialAthleteState(policy.background,epoch),careerStarted:true};
 let elapsed=0,activities=0,recovery=0,training=0,work=0,cupMatches=0,activityStarts=0,plansStarted=0;
 let minCash=s.economy.cashCents,firstMatchSec:number|null=null,rentalSec:number|null=null,loftSec:number|null=null;
 let academyMatch:number|null=null,arenaMatch:number|null=null,resolvedMatch:number|null=null,firstTitleMatch:number|null=null;
 let coaching=false,delivered=false,firstCareerTitleSec:number|null=null;
 const check=()=>{
  expect(s.economy.cashCents).toBeGreaterThanOrEqual(s.economy.protectedLivingCents);
  minCash=Math.min(minCash,s.economy.cashCents);
  expect(s.economy.cashCents).toBe(s.economy.lifetimeEarnedCents-s.economy.lifetimeSpentCents);
 };
 const activity=(id:string,kind:'recovery'|'training'|'work')=>{
  expect(canStartActivity(s,id).allowed,id).toBe(true);
  const r=startActivity(s,id,s.lastTickAtMs);
  expect(r.error,id).toBeUndefined();
  const end=r.state.activeActivity!.endsAtMs;
  elapsed+=(end-s.lastTickAtMs)/1000;
  s=processClockTick(r.state,end);
  expect(s.activeActivity).toBeNull();
  expect(s.lastActivityReceipt?.activityId).toBe(id);
  activities++;activityStarts++;if(kind==='recovery')recovery++;else if(kind==='training')training++;else work++;
  check();
 };
 // Real recovery actions only; do not reset meters or grant resources.
 const prepare=()=>{
  const energy=mode==='baseline'?65:45, nutrition=mode==='baseline'?65:45, fatigue=mode==='baseline'?30:50;
  for(let n=0;n<12;n++){
   if(s.readiness.energy<energy)activity('rest_bed_recovery','recovery');
   else if(s.readiness.fatigue>fatigue)activity('rest_stretch_walk','recovery');
   else if(s.readiness.nutrition<nutrition)activity('eat_pantry_bowl','recovery');
   else return;
  }
  throw Error('Bounded recovery could not reach ready state');
 };
 const prepareLeague=()=>{
  if(mode==='queued'||mode==='manual_plan'){
   const plan=preparationPlan(s,'fresh');
   if(plan&&plan.activities.every(id=>id.startsWith('rest_')||id.startsWith('eat_'))){
    if(mode==='manual_plan'){
     plansStarted++;
     for(const id of plan.activities)activity(id,'recovery');
     expect(s.readiness).toEqual(plan.readiness);
     return;
    }
    const started=startPreparationPlan(s,'fresh',s.lastTickAtMs);
    expect(started.error).toBeUndefined();
    const saved=parseAndVerifyEnvelope(serializeEnvelope(started.state,s.lastTickAtMs)).state!;
    expect(saved).not.toBeNull();
    const done=processClockTick(saved,s.lastTickAtMs+plan.seconds*1000);
    expect(done.readiness).toEqual(plan.readiness);
    expect(done.activeActivity).toBeNull();expect(done.activityQueue).toHaveLength(0);
    s=done;elapsed+=plan.seconds;activities+=plan.activities.length;recovery+=plan.activities.length;activityStarts++;plansStarted++;check();
    return;
   }
  }
  prepare();
 };
 const spend=()=>{
  let n=0;
  while(s.unspentAxisPoints>0){
   const keys:PrimaryAxisId[]=['power','agility','control'];
   const target=keys.find(k=>s.axes[k]+2<Math.max(...keys.map(x=>s.axes[x])))??policy.focus;
   const r=allocateAxisPoint(s,target);expect(r.error).toBeUndefined();s=r.state;
   if(++n>100)throw Error('Unexpected point count');
  }
 };
 const reload=()=>{
  const loaded=parseAndVerifyEnvelope(serializeEnvelope(s,s.lastTickAtMs)).state;
  expect(loaded).not.toBeNull();
  expect(loaded?.league).toEqual(s.league);expect(loaded?.economy).toEqual(s.economy);
  expect(loaded?.axes).toEqual(s.axes);expect(loaded?.skills).toEqual(s.skills);
  expect(loaded?.story).toEqual(s.story);s=loaded!;check();
 };
 const move=(id:'rental'|'loft')=>{
  const option=movingOptions(s).find(x=>x.id===id);
  if(!option?.check.allowed)return;
  const r=moveHome(s,id);expect(r.error).toBeUndefined();s=r.state;check();
  if(id==='rental')rentalSec=elapsed;else loftSec=elapsed;
 };
 const order=()=>{
  if(!canOrderEquipment(s,policy.racket).allowed)return;
  const r=orderEquipment(s,policy.racket,s.lastTickAtMs);expect(r.error).toBeUndefined();s=r.state;check();
 };
 // Work-first, training-first and gear-first choices without preloaded funds.
 if(policy.housing==='staged'){activity('work_cafe_shift','work');move('rental');}
 if(policy.housing==='deferred')order();
 prepare();activity('train_wall_drills','training');
 expect(isFeatureUnlocked(s,'court_preview')).toBe(true);
 s=recordCourtPreviewVisit(s);spend();
 for(let ordinal=0;ordinal<MATCH_BUDGET;ordinal++){
  // Two intentional drills per set; no adaptive unlimited training until victory.
  prepare();activity(policy.drill,'training');
  prepare();activity(ordinal%3===0?'train_wall_drills':ordinal%3===1&&s.reputation>=1?'train_partner_session':policy.drill,'training');
  if(ordinal%2===0){
   prepare();const job=canStartActivity(s,'work_club_clinic').allowed?'work_club_clinic':'work_cafe_shift';
   activity(job,'work');if(job==='work_club_clinic')coaching=true;
  }
  if(policy.housing==='direct'||policy.housing==='staged'||ordinal>=12)move('loft');
  if(policy.housing!=='staged'||homeId(s)!=='spare_room')order();
  delivered=s.ownedItemIds.includes(policy.racket);
  const journey=worldJourney(s);
  if(journey.open&&!journey.visited){
   prepare();activity(COASTAL_EXCHANGE,'training');academyMatch=s.league.totalPlayed;reload();
  }
  if(journey.champion&&!journey.arenaVisited){
   prepare();activity(ARENA_EXCHANGE,'training');arenaMatch=s.league.totalPlayed;reload();
  }
  if(worldJourney(s).resolved&&resolvedMatch===null)resolvedMatch=s.league.totalPlayed;
  spend();prepareLeague();
  // Actual career settlement, not a practice match or a synthetic result.
  const fixture=nextLocalFixture(s);expect(canPlayLocalFixture(s,fixture.id)).toBeUndefined();
  const r=playLocalFixture(s,fixture.id,s.lastTickAtMs,ordinal,policy.plan);
  expect(r.receipt).toBeDefined();s=r.state;check();
  expect(playLocalFixture(s,fixture.id,s.lastTickAtMs,ordinal,policy.plan).state).toBe(s);
  if(firstMatchSec===null)firstMatchSec=elapsed;
  // One legitimate cup entry per eligible season; never reroll or inject a title.
  if(s.league.totalPlayed%3===0&&cupEntryAvailable(s)){
   const entered=enterCup(s,eliteQualified(s)?'elite':'regional');expect(entered.error).toBeUndefined();s=entered.state;
   for(let n=0;n<3&&!cupFinished(s.story.cup!.latest);n++){
    prepare();spend();const edition=s.story.cup!.latest;
    const result=playCup(s,edition.season,edition.results.length,s.lastTickAtMs,policy.plan);
    expect(result.receipt).toBeDefined();s=result.state;cupMatches++;check();
    if((s.story.cup?.titles??0)>0&&firstTitleMatch===null){firstTitleMatch=s.league.totalPlayed;firstCareerTitleSec=elapsed;}
   }
  }
  if(s.league.totalPlayed%3===0)reload();
 }
 // Retain a fixed match budget even after story or title completion.
 expect(s.league.totalPlayed).toBe(MATCH_BUDGET);
 expect(firstMatchSec).not.toBeNull();
 expect(coaching).toBe(true);
 expect(delivered).toBe(true);
 expect(homeId(s)).toBe('loft');
 return {background:policy.background,seed,mode,simulatedActivitySec:elapsed,activities,activityStarts,plansStarted,recovery,training,work,
  matches:s.league.totalPlayed,wins:s.league.totalWins,cupMatches,cupTitles:s.story.cup?.titles??0,eliteTitles:s.story.cup?.eliteTitles??0,
  firstMatchSec,rentalSec,loftSec,academyMatch,arenaMatch,resolvedMatch,firstTitleMatch,firstCareerTitleSec,
  home:homeId(s),cashCents:s.economy.cashCents,minCash,axes:s.axes,careerLevel:s.careerLevel,
  skillLevels:Object.fromEntries(Object.entries(s.skills).map(([id,v])=>[id,v.level])),coaching,delivered};
}
describe('W12 earned complete career audit',()=>{
 it('runs nine bounded careers with ordinary actions and no injected growth or rerolls',()=>{
  const results=policies.flatMap(p=>[0,1,2].map(seed=>run(p,seed)));
  console.log('W12_EARNED_CAREER_MATRIX',JSON.stringify(results));
  expect(results).toHaveLength(9);
  expect(results.every(r=>r.minCash>=5000&&r.matches===MATCH_BUDGET)).toBe(true);
  // Qualification and titles are measured, not forced to pass. Report misses as design evidence.
 });
});

// These two checks each simulate at least 18 complete careers.
const multiCareerTimeoutMs = 15_000;

describe('W12 paired preparation comparison',()=>{
 it('measures lean preparation and existing optional queues against identical starting careers',()=>{
  const results=policies.flatMap(p=>[0,1,2].flatMap(seed=>(['baseline','lean','queued'] as const).map(mode=>run(p,seed,mode))));
  const summaries=(['baseline','lean','queued'] as const).map(mode=>{
   const rows=results.filter(r=>r.mode===mode);
   const sum=(key:'activities'|'activityStarts'|'plansStarted'|'recovery'|'simulatedActivitySec'|'wins'|'cupMatches')=>rows.reduce((n,r)=>n+r[key],0);
   return {mode,careers:rows.length,activities:sum('activities'),starts:sum('activityStarts'),plans:sum('plansStarted'),recovery:sum('recovery'),seconds:sum('simulatedActivitySec'),wins:sum('wins'),cupMatches:sum('cupMatches'),arena:rows.filter(r=>r.arenaMatch!==null).length,story:rows.filter(r=>r.resolvedMatch!==null).length,elite:rows.filter(r=>r.eliteTitles>0).length,minCash:Math.min(...rows.map(r=>r.minCash))};
  });
  console.log('W12_PREPARATION_COMPARISON',JSON.stringify(summaries));
  expect(results).toHaveLength(27);
  expect(summaries[1]!.recovery).toBeLessThan(summaries[0]!.recovery);
  expect(summaries[2]!.plans).toBeGreaterThan(0);
  expect(results.every(r=>r.minCash>=5000&&r.matches===24)).toBe(true);
 }, multiCareerTimeoutMs);
});

describe('W12 isolated grouping experiment',()=>{
 it('preserves identical earned outcomes when the same planned recovery is grouped',()=>{
  let manual=0,grouped=0,plans=0,seconds=0,wins=0,titles=0;
  for(const p of policies)for(const seed of [0,1,2]){
   const a=run(p,seed,'manual_plan'),b=run(p,seed,'queued');
   const {mode:am,activityStarts:as,...aOutcome}=a;
   const {mode:bm,activityStarts:bs,...bOutcome}=b;
   expect(bOutcome).toEqual(aOutcome);
   manual+=as;grouped+=bs;plans+=b.plansStarted;seconds+=b.simulatedActivitySec;wins+=b.wins;titles+=Number(b.eliteTitles>0);
  }
  expect(grouped).toBeLessThan(manual);
  console.log('W12_ISOLATED_GROUPING',JSON.stringify({careersPerMode:9,manual,grouped,plans,seconds,wins,eliteTitleCareers:titles}));
 }, multiCareerTimeoutMs);
});
