import type { MatchPlan } from '../../core/match/rallyTrace';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import type { DeltaState } from '../w19/deltaEngine';
import { deltaFrontier } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CUP_GATE } from '../longTerm/rankedCup';
import { gearGuidance,earnedGearRoute,type RewardRoute } from '../livingHome/gearGuidance';
import { readiness,stageAsk } from '../livingHome/demands';
import { crownCall } from './crown';
import { arenaStep } from './arenaStep';
import { CUP_CHAIN,seasonEvents,type SeasonSources,type SeasonEventId } from './season';
import type { WorldBlock } from './model';
import { DIVISION_ROMAN } from './view';

type GuideContext=Readonly<{ season:SeasonSources; plan:MatchPlan; waitingCases?:number }>;
export type RoadGuideContext=GuideContext;
const NAME={open:'Open Cup',regional:'Regional Cup',national:'National Cup',world:'World Cup',league:'World League'} as const;
const line=(text:string)=>[text,text] as const;
/** Existing goal and route fields only. Nothing here enters, equips, pays, grants or schedules. */
const goal=(id:string,title:string,route:HorizonGoal['route'],have=0,need=1,extra:Partial<HorizonGoal>={}):HorizonGoal=>
  ({id,title:line(title),term:'season',route,have,need,...extra});
const awardRoute=(reward:RewardRoute,base:HorizonGoal):HorizonGoal=>{
  if(reward.kind==='tour')return {...base,route:'match',arena:'choose',brings:line('Earn PP through eligible Arena tour sets')};
  if(reward.kind==='medal')return {...base,route:'match',choice:{kind:'cup',event:reward.event},brings:line('Win the unearned Arena medal and case')};
  return {...base,route:'match',choice:{kind:'ordinary',name:reward.name},brings:line(reward.caseOnWin?`Earn a case by beating ${reward.name}`:`Play ${reward.name} for career PP`)};
};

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
  if(step?.tour)return goal(`resume-arena-${step.event}`,step.winsLeft?`${step.line}`:`Continue ${step.tour.name}`,'match',step.tour.won,step.tour.of,{arena:'resume',brings:line(step.winsLeft?'Qualify for the next round':step.cup)});
}

/** The next lawful step toward a chosen title or the World League. Reads the real access flags,
 * readiness requirements and already-earned reward opportunities. An optional Arena visit is
 * recommended only for a useful medal/eligible PP or an explicitly entered tour. */
export function roadGuide(d:DeltaState,world:WorldBlock|undefined,ctx:RoadGuideContext,target?:SeasonEventId):HorizonGoal|undefined{
  if(d.cleared<FRONTIERS.length||d.draft)return;
  const {season,plan}=ctx, division=season.road?.division;
  const requested=target??(season.titles.world?'league':'world');
  if(requested!=='league'&&season.titles[requested])return;
  if(requested==='league'&&division?.div===0)return;
  const until=requested==='league'?CUP_CHAIN:CUP_CHAIN.slice(0,CUP_CHAIN.indexOf(requested)+1);
  const tier=until.find(t=>!season.titles[t])??'league';
  if(tier==='league'&&!division?.div)return;
  const label=tier==='league'?`World League ${DIVISION_ROMAN[division!.div as 1|2|3]}`:NAME[tier];
  const prefix=`road-${tier}`;
  if(season.can.includes(tier))return goal(tier==='league'?`league-${division!.div}`:`cup-${tier}`,tier==='league'?`${label}: win sets (${division!.have}/${division!.need})`:`Enter the ${label}`,'cup',tier==='league'?division!.have:0,tier==='league'?division!.need:1,{tier,brings:line('Choose your entry and play the earned matches')});

  const defended=season.road?.defended;
  const crownRequired=tier!=='league'&&season.access[tier]?.ready===false&&season.access[tier]?.reason==='defences-required';
  if(crownRequired&&defended!==undefined&&defended<CUP_GATE[tier]){
    const call=crownCall(d,world),base=goal(`crown-${tier}`,`Win sets for your Crown (${defended}/${CUP_GATE[tier]})`,'match',defended,CUP_GATE[tier]);
    if(call?.wait===0&&!call.guest)return {...base,choice:{kind:'call'},brings:line(`Defend the Crown against ${call.pair.name}`)};
    // The player can train or earn rewards while waiting; don't pretend a repeat is a new case.
    const useful=earnedGearRoute(d,plan);
    const wait=call?.wait??0,crown=wait?`Next challenger in ${wait} set${wait===1?'':'s'}`:'Advance toward the next Crown challenge';
    const waiting={...base,title:line(crown)};
    if(useful)return awardRoute(useful,waiting);
    if(call?.guest)return {...waiting,title:line(`A returning pair: ${call.pair.name}`),choice:{kind:'call'},brings:line('An optional visit while the next Crown challenger arrives; no Crown win or new case promised')};
    const rivals=deltaFrontier(d).ordinaryRivals, name=rivals[d.matchSeq%rivals.length]!.name;
    return {...waiting,choice:{kind:'ordinary',name},brings:line(`Play ${name} while waiting · no new case promised`)};
  }
  if(d.livingV1){
    const stage=tier==='league'?division!.div as 1|2|3:tier, r=readiness(d,stageAsk(stage));
    if(r.body<r.ask.body)return goal(`${prefix}-${r.weakest}`,`${label}: train ${r.weakest} to ${r.ask.body}`,'home',r.body,r.ask.body,{panel:'drill',brings:line('Use the existing home training')});
    if(r.gear<r.ask.gear){
      const advice=gearGuidance(d,r.ask.gear,plan,ctx.waitingCases),base=goal(`${prefix}-gear`,`${label}: kit strength ${r.gear}/${r.ask.gear}`,'gear',r.gear,r.ask.gear);
      if(advice?.kind==='waiting')return {...base,brings:line(`Open ${advice.count} earned case${advice.count===1?'':'s'} first`)};
      if(advice?.kind==='compare')return {...base,gearSlot:advice.slot,brings:line(`Compare your owned ${advice.slot} · +${advice.gain} kit points`)};
      if(advice?.kind==='case'){
        if(advice.route)return awardRoute(advice.route,{...base,brings:line(`Case: ${advice.balance}/${advice.price} PP`)});
        return {...base,brings:line(`Current series case: ${advice.balance}/${advice.price} PP`)};
      }
      return base;
    }
  }
  // Admission may also wait for a veteran roster or another existing restriction. The actual
  // Season card carries the precise reason; don't tell a player that an unavailable event is open.
  const event=seasonEvents(season).find(e=>e.id===tier);
  return goal(prefix,`Check ${label} qualification`,'cup',0,1,{tier,...(event?.need?{brings:event.need}:{})});
}
