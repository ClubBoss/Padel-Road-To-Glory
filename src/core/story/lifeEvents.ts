import { ACTIVITIES_CATALOG, PARTNERS_CATALOG } from '../../content/catalogs/gameCatalog';
import { activityDurationSec, canStartActivity, computeExpectedWorkPayCents, startActivity } from '../engine';
import type { AthleteState, LifeEventId, LifeChoiceRecord } from '../types';

interface LifeOption { id: string; label: string; activityId: string; }
interface LifeEvent { id: LifeEventId; minPlayed: number; title: string; options: readonly LifeOption[]; }
export const LIFE_EVENTS: readonly LifeEvent[] = [
  {id:'first_set',minPlayed:1,title:'After your first competitive set',options:[
    {id:'technique',label:'Work on your shots',activityId:'train_wall_drills'},
    {id:'recover',label:'Recover for the next set',activityId:'rest_bed_recovery'},
    {id:'earn',label:'Fund better equipment',activityId:'work_cafe_shift'},
  ]},
  {id:'first_season',minPlayed:3,title:'A new season, a new priority',options:[
    {id:'partner',label:'Practice with your partner',activityId:'train_partner_session'},
    {id:'strength',label:'Build overhead power',activityId:'train_strength_circuit'},
    {id:'footwork',label:'Improve court coverage',activityId:'train_park_run'},
  ]},
  {id:'club_contacts',minPlayed:6,title:'Getting known at the club',options:[
    {id:'club_shift',label:'Help at the pro shop',activityId:'work_proshop_desk'},
    {id:'partner',label:'Build your partnership',activityId:'train_partner_session'},
    {id:'courier',label:'Keep your independent job',activityId:'work_courier_run'},
  ]},
  {id:'life_balance',minPlayed:9,title:'Finding a rhythm outside the court',options:[
    {id:'home_recovery',label:'Take an evening at home',activityId:'rest_bed_recovery'},
    {id:'club_recovery',label:'Wind down with your teammate',activityId:'rest_club_social'},
    {id:'independent',label:'Keep earning independently',activityId:'work_courier_run'},
  ]},
  {id:'bigger_stage',minPlayed:12,title:'A bigger stage awaits',options:[
    {id:'technical',label:'Refine your shot selection',activityId:'train_wall_drills'},
    {id:'team',label:'Prepare your doubles pair',activityId:'train_partner_session'},
    {id:'power',label:'Train overhead stability',activityId:'train_strength_circuit'},
  ]},
  {id:'career_identity',minPlayed:18,title:'What kind of career are you building?',options:[
    {id:'mentor',label:'Work around the club',activityId:'work_proshop_desk'},
    {id:'independent',label:'Maintain an independent income',activityId:'work_courier_run'},
    {id:'team',label:'Focus on your partnership',activityId:'train_partner_session'},
  ]},
];
export function validLifeChoices(value: unknown): value is LifeChoiceRecord {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  return Object.entries(value).every(([id,choice])=>{
    const event=LIFE_EVENTS.find(e=>e.id===id);
    return Boolean(event && (choice==='pass' || event.options.some(o=>o.id===choice)));
  });
}
/** Only the current milestone is offered; old prompts cannot accumulate. */
export function currentLifeEvent(state: AthleteState): LifeEvent | undefined {
  if(!state.careerStarted) return undefined;
  const event=[...LIFE_EVENTS].reverse().find(e=>state.league.totalPlayed>=e.minPlayed);
  return event && !state.story.lifeChoices?.[event.id] ? event : undefined;
}
export function lifeEventMessage(state: AthleteState, event: LifeEvent): string {
  const partner=PARTNERS_CATALOG[state.selectedPartnerId]?.name ?? 'Your partner';
  if(event.id==='first_set') {
    const won=state.league.results.find(r=>r.ordinal===0)?.match.winner==='player_pair';
    return won ? 'Elena: A good start. What will you build on?' : 'Elena: Every first set teaches something. Choose your next step.';
  }
  if(event.id==='first_season') return partner+': A fresh season is coming. We could prepare together, or you can focus on your own game.';
  if(event.id==='life_balance')return partner+': We have played a lot lately. A quiet evening might be as useful as another session.';
  if(event.id==='bigger_stage')return state.story.cup?.titles?'Elena: You have earned a cup title. Build on that experience without rushing.':'Elena: The bigger events are within reach. Build a game you trust.';
  if(event.id==='career_identity')return partner+': We have come a long way. Keep the parts of this life that matter to you.';
  return 'Elena: People at the club recognize you now. You can help at the shop, train together, or keep your regular job.';
}
export function lifeOptionPreview(state: AthleteState, option: LifeOption) {
  const act=ACTIVITIES_CATALOG[option.activityId]!;
  return {durationSec:activityDurationSec(state,act), expectedPayCents:computeExpectedWorkPayCents(state,act.id),costCents:act.costCents,
    description:act.description, check:canStartActivity(state,act.id)};
}
export function chooseLifeEvent(state: AthleteState,eventId: LifeEventId,choiceId:string,nowMs:number):{state:AthleteState;error?:string} {
  const event=currentLifeEvent(state);
  if(!event || event.id!==eventId) return {state,error:'This opportunity has passed or was already chosen.'};
  if(state.activeActivity || state.activityQueue.length) return {state,error:'Finish your current plan first.'};
  const option=event.options.find(o=>o.id===choiceId);
  if(choiceId!=='pass'&&!option) return {state,error:'Unknown choice.'};
  const started=option?startActivity(state,option.activityId,nowMs):{state};
  if(started.error) return {state,error:started.error};
  return {state:{...started.state,story:{...started.state.story,lifeChoices:{...state.story.lifeChoices,[eventId]:choiceId}}}};
}
export function lifeJournal(state:AthleteState) {
  return LIFE_EVENTS.flatMap(e=>{
    const choice=state.story.lifeChoices?.[e.id];
    if(!choice) return [];
    return [{id:e.id,title:e.title,label:choice==='pass'?'Chose a different plan':e.options.find(o=>o.id===choice)?.label ?? 'Recorded choice'}];
  });
}
