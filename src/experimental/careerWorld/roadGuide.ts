import { arenaCopy } from './alphaArenaLabels';
import type { MatchPlan } from '../../core/match/rallyTrace';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import type { NextMatch } from '../waveX2/waveX2Model';
import type { DeltaState } from '../w19/deltaEngine';
import { deltaFrontier } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CUP_GATE } from '../longTerm/rankedCup';
import { previouslyMetVeterans, canPrepareClubRevisit } from '../road8/clubRevisit';
import { gearGuidance,earnedGearRoute,type RewardRoute } from '../livingHome/gearGuidance';
import { readiness,stageAsk,fairRatingAdmission } from '../livingHome/demands';
import { crownCall } from './crown';
import { LIST_MARK,LIST_ROUNDS,listDue,pairList } from './ladder';
import { worldMastery } from './worldRivalReadout';
import { arenaStep } from './arenaStep';
import { CUP_CHAIN,seasonEvents,type SeasonSources,type SeasonEventId } from './season';
import type { WorldBlock } from './model';
import { DIVISION_ROMAN } from './view';

type GuideContext=Readonly<{ season:SeasonSources; plan:MatchPlan; waitingCases?:number; allowVeteran?:boolean; listOffer?:Readonly<{rivalName:string; list?:number}>; callOffer?:NextMatch|null }>;
export type RoadGuideContext=GuideContext;
const NAME={open:'Open Cup',regional:'Regional Cup',national:'National Cup',world:'World Cup',league:'World League'} as const;
const line=(text:string)=>[arenaCopy(text),text] as const;
/** Existing goal and route fields only. Nothing here enters, equips, pays, grants or schedules. */
const goal=(id:string,title:string,route:HorizonGoal['route'],have=0,need=1,extra:Partial<HorizonGoal>={}):HorizonGoal=>
  ({id,title:line(title),term:'season',route,have,need,...extra});
const awardRoute=(reward:RewardRoute,base:HorizonGoal):HorizonGoal=>{
  if(reward.kind==='tour')return {...base,route:'match',arena:'choose',brings:line('Earn PP through eligible Arena tour sets')};
  if(reward.kind==='medal')return {...base,route:'match',choice:{kind:'cup',event:reward.event},brings:line('Win the unearned Arena medal and case')};
  return {...base,route:'match',choice:{kind:'ordinary',name:reward.name},brings:line(reward.caseOnWin?`Earn a case by beating ${reward.name}`:`Play ${reward.name} for career PP`)};
};

const starCount=(m:WorldBlock['rivals'][string]|undefined)=>
  !m?0:Number((m.plans.balanced?.[0]??0)>0)+Number((m.plans.net_pressure?.[0]??0)>0)+Number((m.plans.patient_defense?.[0]??0)>0)+Number(m.best?.[3]===0);

/** Lawful, worthwhile alternatives while waiting between Crown calls: never claims a repeat grants a new case. */
function waitingAlternative(d:DeltaState,world:WorldBlock|undefined,waiting:HorizonGoal,waitingCases?:number,allowVeteran=false):HorizonGoal{
  if(waitingCases&&waitingCases>0){
    return {...waiting,route:'gear',earnedCase:true,brings:line(`Open ${waitingCases} earned case${waitingCases===1?'':'s'} while waiting`)};
  }
  const ordinary=deltaFrontier(d).ordinaryRivals.map(r=>({name:r.name,veteran:undefined as {club:number;rival:string}|undefined}));
  const veterans=allowVeteran?previouslyMetVeterans(d).filter(v=>canPrepareClubRevisit(d,v.club,v.rival)).map(v=>({name:v.rival,veteran:{club:v.club,rival:v.rival}})):[];
  const pool=[...veterans,...ordinary];
  if(world){
    const memOf=(name:string)=>Object.hasOwn(world.rivals,name)?world.rivals[name]:undefined;
    // 1. Settle an active losing streak (2+ in a row) while the next Crown pair travels.
    const grudge=pool.map(p=>({...p,mem:memOf(p.name)})).filter(p=>p.mem&&p.mem.run<=-2)
      .sort((a,b)=>a.mem!.run-b.mem!.run||b.mem!.last[0]-a.mem!.last[0])[0];
    if(grudge){
      const note=`Answer ${grudge.name} while waiting (${-grudge.mem!.run} losses in a row) · no new case promised`;
      return grudge.veteran?{...waiting,veteran:grudge.veteran,brings:line(note)}:{...waiting,choice:{kind:'ordinary',name:grudge.name},brings:line(note)};
    }
    // 2. Chase unfinished Rival Book stars across earlier-club veterans and Arena pairs.
    const unfinished=pool.map(p=>({...p,stars:starCount(memOf(p.name))})).filter(p=>p.stars<4);
    if(unfinished.length){
      const bestStars=Math.min(...unfinished.map(p=>p.stars));
      const tied=unfinished.filter(p=>p.stars===bestStars);
      const pref=tied.some(p=>p.veteran)?tied.filter(p=>p.veteran):tied;
      const pick=pref[d.matchSeq%pref.length]!;
      const note=pick.veteran?`Veteran rivalry: ${pick.name} (${pick.stars}/4 stars) · no new case promised`:`Rival Book: ${pick.name} (${pick.stars}/4 stars) · no new case promised`;
      return pick.veteran?{...waiting,veteran:pick.veteran,brings:line(note)}:{...waiting,choice:{kind:'ordinary',name:pick.name},brings:line(note)};
    }
  }
  const rivals=deltaFrontier(d).ordinaryRivals, name=rivals[d.matchSeq%rivals.length]!.name;
  return {...waiting,choice:{kind:'ordinary',name},brings:line(`Play ${name} while waiting · no new case promised`)};
}

/** Finish the sporting event already entered instead of proposing an unrelated locked action.
 * A saved ambition remains untouched, and takes precedence again at the next free selection. */
export function resumableRoad(state:DeltaState,ctx:RoadGuideContext):HorizonGoal|undefined{
  if(state.cleared<FRONTIERS.length)return;
  const active=ctx.season.active;
  if(active){
    const name=active.id==='league'&&active.division?`World League ${DIVISION_ROMAN[active.division]}`:NAME[active.id];
    return goal(active.id==='league'&&active.division?`resume-league-${active.division}`:`resume-cup-${active.id}`,`Continue ${name}`,'cup',active.leg,2,{tier:active.id,brings:line(`Next: ${active.next} · ${active.id==='league'?`set ${active.leg+1}/2`:active.leg?'final':'semi-final'}`)});
  }
  const step=arenaStep(state);
  // Matchday may legally offer a due Crown call before the still-open Arena tour.
  // Read the actual projected encounter, never infer a new call from the tour calendar.
  const call=ctx.callOffer;
  if(step?.tour && call?.call && !call.list && !call.arenaEvent && !call.champion) {
    const title=call.guest ? `Old friends: ${call.rivalName}` : call.crownTaken ? `Take back your Crown: ${call.rivalName}` : `Crown set: ${call.rivalName}`;
    return goal('crown-before-tour',title,'match',0,1,{choice:{kind:'call'},pair:call.rivalName,
      brings:line(`${step.tour.name} also active · ${step.tour.won}/${step.tour.of} rounds won`)});
  }
  if(step?.tour)return goal(`resume-arena-${step.event}`,step.winsLeft?`${step.line}`:`Continue ${step.tour.name}`,'match',step.tour.won,step.tour.of,{arena:'resume',brings:line(step.winsLeft?'Qualify for the next round':step.cup)});
}

/** The next pair of the list while no pair has come for the Crown: the same set Home and Match open. */
function listStep(d:DeltaState,world:WorldBlock|undefined,waiting:HorizonGoal,wait:number,offer:RoadGuideContext['listOffer']):HorizonGoal|undefined{
  const row=listDue(d,world);
  // The Match projection owns eligibility, including profile, active events and current title priority.
  if(!row || offer?.list!==row.no || offer.rivalName!==row.pair.name)return;
  // A set of the list does not count for the Crown, so the bar is the list's own next mark of ten.
  const list=pairList(d,world)!;
  const from=Math.floor(list.beaten/LIST_MARK)*LIST_MARK;
  return row&&{...waiting,id:`list-${waiting.id}`,title:line(`Next on your list: ${row.pair.name}`),choice:{kind:'call'},pair:row.pair.name,
    from,have:list.beaten,need:Math.min(row.of,from+LIST_MARK),
    brings:line(`${d.archive?.rarityPoolV1===7 ? worldMastery(row)??'World rivals' : `Pair ${row.no} of ${row.of}`} · Crown challenger in ${wait} set${wait===1?'':'s'}`)};
}

/** Another lawful set while the list leads: a rivalry to answer or a book still open. Only offered beside a list step. */
export function sideRoad(d:DeltaState,world:WorldBlock|undefined,ctx:RoadGuideContext,main:HorizonGoal|undefined):HorizonGoal|undefined{
  if(!main?.id.startsWith('list-'))return;
  const base={...main,id:'side-road',pair:undefined,choice:undefined};
  const reward=earnedGearRoute(d,ctx.plan);
  const other=reward?.kind==='ordinary'&&reward.caseOnWin&&reward.name!==main.pair
    ? awardRoute(reward,base) : waitingAlternative(d,world,base,0,ctx.allowVeteran);
  const name=other.veteran?.rival??(other.choice&&'name' in other.choice?other.choice.name:undefined);
  return name&&name!==main.pair?other:undefined;
}

/** Once the League is complete, keep the existing World rivals mastery visible and actionable.
 * Only the exact Matchday encounter can supply a Prepare action. Other careers, active events,
 * explicit different opponents and completed lists keep their existing goal order.
 */
function afterLeagueGoal(d:DeltaState,world:WorldBlock|undefined,ctx:RoadGuideContext):HorizonGoal|undefined {
  if(!d.roadV1?.field||!world||d.draft||d.tour?.active||ctx.season.active)return;
  const list=pairList(d,world), offered=ctx.callOffer;
  if(!list?.next||!offered?.call||offered.champion||offered.arenaEvent)return;
  const row=list.next, progress=`Round ${list.round}/${LIST_ROUNDS} · ${list.beaten}/${list.of} pairs`;
  if(offered.list===row.no&&offered.call.id===row.pair.id&&offered.call.style===row.pair.style&&offered.rivalName===row.pair.name&&listDue(d,world)?.pair.id===row.pair.id){
    const mastery=worldMastery(row);
    return goal('world-list-next',`Next on your list: ${row.pair.name}`,'match',list.beaten,list.of,{
      choice:{kind:'call'},pair:row.pair.name,brings:line(`Round ${list.round}/${LIST_ROUNDS}${mastery?` · ${mastery}`:''}`),
    });
  }
  const call=crownCall(d,world);
  if(offered.list!==undefined||!call||call.wait!==0||offered.call.id!==call.pair.id||offered.call.style!==call.pair.style||offered.rivalName!==call.pair.name)return;
  const title=call.guest?`Old friends: ${call.pair.name}`:call.taken?`Take back your Crown: ${call.pair.name}`:`Crown set: ${call.pair.name}`;
  return goal('world-list-between',title,'match',0,1,{choice:{kind:'call'},pair:call.pair.name,
    brings:line(`World rivals · ${progress}; the list resumes between calls`)});
}

/** The next lawful step toward a chosen title or the World League. Reads the real access flags,
 * readiness requirements and already-earned reward opportunities. An optional Arena visit is
 * recommended only for a useful medal/eligible PP or an explicitly entered tour. */
export function roadGuide(d:DeltaState,world:WorldBlock|undefined,ctx:RoadGuideContext,target?:SeasonEventId):HorizonGoal|undefined{
  if(d.cleared<FRONTIERS.length||d.draft)return;
  const {season,plan}=ctx, division=season.road?.division;
  const requested=target??(season.titles.world?'league':'world');
  if(requested!=='league'&&season.titles[requested])return;
  if(requested==='league'&&division?.div===0)return target===undefined&&division.open&&CUP_CHAIN.every(c=>season.titles[c])?afterLeagueGoal(d,world,ctx):undefined;
  const until=requested==='league'?CUP_CHAIN:CUP_CHAIN.slice(0,CUP_CHAIN.indexOf(requested)+1);
  const tier=until.find(t=>!season.titles[t])??'league';
  if(tier==='league'&&!division?.div)return;
  const label=tier==='league'?`World League ${DIVISION_ROMAN[division!.div as 1|2|3]}`:NAME[tier];
  const prefix=`road-${tier}`;
  if(season.can.includes(tier))return goal(tier==='league'?`league-${division!.div}`:`cup-${tier}`,tier==='league'?`${label}: win sets (${division!.have}/${division!.need})`:`Enter the ${label}`,'cup',tier==='league'?division!.have:0,tier==='league'?division!.need:1,{tier,brings:line('Choose your entry and play the earned matches')});

  const ratingGate=season.road?.ratingGate;
  if(tier!=='league'&&ratingGate?.tier===tier&&season.access[tier]?.ready===false&&season.access[tier]?.reason==='rating-required'){
    // Do not choose a weaker pair, claim a promised point gain or redirect to Arena defence.
    // Open the existing Match screen; the actual frozen opponent/stakes still belong to it.
    return goal(`rating-${tier}`,`Reach rating ${ratingGate.need} for ${label}`,'match',Math.min(ratingGate.have,ratingGate.need),ratingGate.need,{brings:line(`Current rating ${ratingGate.current} · Best qualification rating ${ratingGate.have}`)});
  }
  const defended=season.road?.defended;
  const crownRequired=tier!=='league'&&season.access[tier]?.ready===false&&season.access[tier]?.reason==='defences-required';
  if(crownRequired&&defended!==undefined&&defended<CUP_GATE[tier]){
    const call=crownCall(d,world),base=goal(`crown-${tier}`,`Win sets for your Crown (${defended}/${CUP_GATE[tier]})`,'match',defended,CUP_GATE[tier]);
    if(call?.wait===0&&!call.guest)return {...base,choice:{kind:'call'},brings:line(`Defend the Crown against ${call.pair.name}`)};
    // The player can train or earn rewards while waiting; don't pretend a repeat is a new case.
    const useful=earnedGearRoute(d,plan);
    const richReward=useful&&(useful.kind!=='ordinary'||useful.caseOnWin)?useful:undefined;
    const wait=call?.wait??0,crown=wait?`Next challenger in ${wait} set${wait===1?'':'s'}`:'Advance toward the next Crown challenge';
    const waiting={...base,title:line(crown)};
    // Match already resolves priority between the official list, title and Arena.
    // Optional gear/reward work must not silently redirect Career's primary match.
    const listed=wait?listStep(d,world,waiting,wait,ctx.listOffer):undefined;
    if(listed)return listed;
    if(richReward)return awardRoute(richReward,waiting);
    if(call?.guest)return {...waiting,title:line(`A returning pair: ${call.pair.name}`),choice:{kind:'call'},brings:line('An optional visit while the next Crown challenger arrives; no Crown win or new case promised')};
    return waitingAlternative(d,world,waiting,ctx.waitingCases,ctx.allowVeteran);
  }
  if(d.livingV1&&d.archive?.arenaWinTourTestV1!==1&&!fairRatingAdmission(d)){
    const stage=tier==='league'?division!.div as 1|2|3:tier, r=readiness(d,stageAsk(stage));
    if(r.body<r.ask.body)return goal(`${prefix}-${r.weakest}`,`${label}: train ${r.weakest} to ${r.ask.body}`,'home',r.body,r.ask.body,{panel:'drill',brings:line('Use the existing home training')});
    if(r.gear<r.ask.gear){
      const advice=gearGuidance(d,r.ask.gear,plan,ctx.waitingCases),base=goal(`${prefix}-gear`,`${label}: kit strength ${r.gear}/${r.ask.gear}`,'gear',r.gear,r.ask.gear);
      if(advice?.kind==='waiting')return {...base,brings:line(`Open ${advice.count} earned case${advice.count===1?'':'s'} first`)};
      if(advice?.kind==='compare')return {...base,gearSlot:advice.slot,brings:line(`Compare your owned ${advice.slot} · +${advice.gain} kit points`)};
      if(advice?.kind==='upgrade')return {...base,gearSlot:advice.slot,brings:line(`Upgrade your ${advice.slot} · +${advice.gain} kit points`)};
      if(advice?.kind==='case'){
        if(advice.route)return awardRoute(advice.route,{...base,brings:line(`Case: ${advice.balance}/${advice.price} PP`)});
        return {...base,brings:line(`${d.archive?.rarityPoolV1===7?'Sport':'Current series'} case: ${advice.balance}/${advice.price} PP`)};
      }
      return base;
    }
  }
  const qualified=tier==='league'?Boolean(division?.open):Boolean(season.access[tier]?.ready);
  if(qualified&&season.blocker==='drill'){
    return goal(`${prefix}-drill`,`Finish or stop training for ${label}`,'home',0,1,{panel:'drill',brings:line('Training holds ranked entry; check qualification again when it ends')});
  }
  const acc=tier!=='league'?season.access[tier]:undefined;
  if(acc?.ready===false&&(acc.reason==='veteran-roster-required'||acc.reason==='veteran-unavailable')){
    return goal(prefix,`Check ${label} qualification`,'cup',0,1,{tier,
      brings:line('Not enough earlier-club pair records; revisits do not add new eligible pairs')});
  }
  // Admission may also wait for a veteran roster or another existing restriction. The actual
  // Season card carries the precise reason; don't tell a player that an unavailable event is open.
  const event=seasonEvents(season).find(e=>e.id===tier);
  return goal(prefix,`Check ${label} qualification`,'cup',0,1,{tier,...(event?.need?{brings:event.need}:{})});
}
