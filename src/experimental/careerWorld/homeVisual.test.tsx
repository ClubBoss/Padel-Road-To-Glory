import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { configOf, freshInc } from '../incrementalV02/state';
import { freshLiving } from '../livingHome/rules';
import { ReadyCard, TrainingSheet } from '../livingHome/LivingHome';
import { ReputationCard } from '../careerReputation/ReputationCard';
import { homeEvolution } from '../waveX2/HomeEvolution';
import { HomeRoom, type HomeRoomLife } from './HomeRoom';
import { MomentCard } from './HomeMoment';
import { HomeGoals } from './CareerWorld';
import type { HorizonGoal } from '../waveX2/careerHorizonPlan';
import { HomeShop, RoomThings, DealCard } from './OffCourt';
import { signDeal } from './life';
import { freshWorldBlock } from './model';
import { NextHome } from './NextHome';
import { spendPlan } from './view';
import { tierCap, TRACKS } from '../incrementalV02/economy';

const t = (en: string) => en, ru = (_: string, value: string) => value;
const state = createDelta(0), inc = freshInc(state);
const life = (pose: NonNullable<HomeRoomLife['living']>['pose']): HomeRoomLife => ({ titles: [], bankCents: 0,
  living: { pose, part: 1, badge: <span>Timer</span>, says: 'Open training', kit: null } });
const room = (pose: NonNullable<HomeRoomLife['living']>['pose']) => renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} life={life(pose)} disabled={false} onGear={() => {}} onTrain={() => {}} t={t} noir />);

describe('truthful Home artwork and controls', () => {
  it('celebrates the new room, never the old room under a different name', () => {
    const next = homeEvolution(3, 4, false, true)!;
    const html = renderToStaticMarkup(<MomentCard moment={{kind:'move',tier:3}} inc={{...inc,tier:3}} onClose={() => {}} t={t} ru={false}/>);
    expect(html).toContain(next.name);
    expect(html).toContain(next.plate.src);
    expect(html).not.toContain(homeEvolution(2,4,false,true)!.plate.src);
  });
  it('shows an activity badge only for activity or rest, never the idle room', () => {
    expect(room('idle')).not.toContain('data-testid="lh-badge"');
    expect(room('rope')).toContain('data-testid="lh-badge"');
    expect(room('rest')).toContain('data-testid="lh-badge"');
  });
  it('keeps the Home decor shortcut named and accessible', () => {
    const html=renderToStaticMarkup(<RoomThings tier={0} world={freshWorldBlock()} disabled={false} onShop={() => {}} />);
    expect(html).toContain('aria-label="Things for your home"');
    expect(html).toContain('>Decor<');
  });
  it('lets a tired player see the rest status and optionally plan without starting another session', () => {
    const tired:DeltaState={...state,livingV1:{...freshLiving(),energyMs:0,tired:true}};
    const html=renderToStaticMarkup(<TrainingSheet state={tired} inc={inc} act={() => {}} disabled={false} courtNoir/>);
    expect(html).toContain('Matches stay open');
    expect(html).toContain('Choose a workout after waking');
    expect(html).toContain('data-testid="cn-lh-rest-plan"');
    expect(html).not.toMatch(/<details[^>]*data-testid="cn-lh-rest-plan"[^>]*open=""/);
    expect(html.match(/<button[^>]+data-testid="cn-lh-action"[^>]*>/)?.[0]).toMatch(/ disabled/);
    const ready=renderToStaticMarkup(<TrainingSheet state={{...state,livingV1:freshLiving()}} inc={inc} act={() => {}} disabled={false} courtNoir/>);
    expect(ready).not.toContain('cn-lh-rest-plan');
    expect(ready).toContain('Start training');
  });
  it('gives the true starting reputation a friendly Home label without changing the rank or Russian text', () => {
    const home={...inc,world:freshWorldBlock(),career:{v:1 as const,log:[],perks:[],projects:0}};
    const cards=(lang:boolean,local:boolean)=>renderToStaticMarkup(<ReputationCard state={state} inc={home} disabled={false} t={lang?ru:t} ru={lang} homeNoir={local}/>);
    expect(cards(false,true)).toContain('Local Newcomer');
    expect(cards(false,true)).toContain('data-rank="0"');
    expect(cards(false,false)).toContain('Unknown name');
    expect(cards(true,true)).toContain('Пока без имени');
  });
});

describe('second glance detail without losing exact Home actions',()=>{
  it('makes progress glanceable while retaining the complete requirements and lawful routes in one sheet',()=>{
    const ready={ask:{body:5,gear:1},body:4,weakest:'power' as const,gear:0,ready:false},go=()=>{};
    const html=renderToStaticMarkup(<ReadyCard title="Municipal title" ready={ready} wins={{have:0,need:2}} compactHome onTrain={go} onGear={go} onPlay={go} onGoals={go} bodyHelp="Every attribute must reach 5." gearHelp="12 more PP" earn={{label:'Win a case',open:go}}/>);
    expect(html).toContain('data-testid="lh-ready-summary"');
    expect(html).toContain('data-testid="lh-ready-sheet"');
    expect(html).toContain('Power 4/5');
    expect(html).toContain('Gear 0/1');
    expect(html).toContain('Wins 0/2');
    expect(html).toContain('Every attribute must reach 5.');
    expect(html).toContain('12 more PP');
    expect(html).toContain('data-testid="lh-earn-gear"');
  });
  it('distinguishes each station target, combined progress and actual affordable next purchase',()=>{
    const cap=tierCap(configOf(inc),inc.tier),total=cap*TRACKS.length;
    const local={...inc.local,power:1},i={...inc,local};
    const spend=spendPlan(state,i).find(x=>x.id==='home')!;
    const html=renderToStaticMarkup(<NextHome noir state={state} inc={i} spend={spend} act={()=>true} onBack={()=>{}}/>);
    expect(html).toContain('All 5 stations to Lv');
    expect(html).toContain(`1 of ${total}`);
    expect(html).toContain('Move cost');
    expect(html).toContain('After this');
    expect(html).toContain('aria-valuenow="1"');
    expect(html).toContain('completed; gold shows');
    expect(html).toContain('Or save');
    expect(html).toContain('Gym breakdown');
    const summaryStart = html.indexOf('data-testid="cw-next-summary-budget"');
    const breakdownStart = html.indexOf('class="cw-next-breakdown"');
    const moveCostPos = html.indexOf('Move cost');
    expect(summaryStart).toBeGreaterThan(0);
    expect(summaryStart).toBeLessThan(breakdownStart);
    expect(moveCostPos).toBeGreaterThan(breakdownStart);
  });
  it('shows sponsor identity, progress bar, tangible gift art and collect CTA in Court Noir', () => {
    const unlocked: DeltaState = { ...state, matchSeq: 12, wins: 8, cleared: 1, draft: null };
    const world = freshWorldBlock();
    const offersHtml = renderToStaticMarkup(<DealCard noir state={unlocked} inc={{ ...inc, world }} act={() => true} />);
    expect(offersHtml).toContain('data-noir=""');
    expect(offersHtml).toContain('Choose a sponsor');
    expect(offersHtml).toContain('One at a time');
    expect(offersHtml).toContain('Gift: 3 kept per brand');
    expect(offersHtml).toContain('cn-deal-offer-gift');
    expect(offersHtml).toContain('data-thing="fridge"');
    expect(offersHtml).toContain('data-thing="coffee"');
    expect(offersHtml).toContain('data-thing="socks"');
    expect(offersHtml).toContain('>Accept<');
    // A first offer carries no empty counters; they appear with the first kept contract.
    expect(offersHtml).not.toContain('Bond 0/5');
    expect(offersHtml).not.toContain('0/3 kept');
    const known = { ...signDeal(unlocked, undefined, 5_000, 'rayo')!, now: undefined, kept: { rayo: 1, globo: 1, doble: 1 } };
    const knownHtml = renderToStaticMarkup(<DealCard noir state={unlocked} inc={{ ...inc, world: { ...world, deals: known } }} act={() => true} />);
    expect(knownHtml).toContain('Bond ');
    expect(knownHtml).toContain('1/3 kept');
    const signed = signDeal(unlocked, undefined, 5_000, 'rayo') ?? signDeal(unlocked, undefined, 5_000, 'globo')!;
    const activeHtml = renderToStaticMarkup(<DealCard noir state={unlocked} inc={{ ...inc, world: { ...world, deals: signed } }} act={() => true} />);
    expect(activeHtml).toContain('data-testid="cn-deal-gift"');
    expect(activeHtml).toContain('cn-deal-bar');
    expect(activeHtml).toContain('Active contract');
    const keptDeals = { ...signed, now: { ...signed.now!, end: 'kept' as const } };
    const keptHtml = renderToStaticMarkup(<DealCard noir state={unlocked} inc={{ ...inc, world: { ...world, deals: keptDeals } }} act={() => true} />);
    expect(keptHtml).toContain('data-testid="cw-deal-collect"');
    expect(keptHtml).toContain('Contract kept');
  });
  it('exposes every decor category and exact affordability, without fake discounts',()=>{
    const poor={...state,wins:1,athlete:{...state.athlete,economy:{...state.athlete.economy,cashCents:2847}}};
    const html=renderToStaticMarkup(<HomeShop noir state={poor} inc={{...inc,world:freshWorldBlock()}} act={()=>true} onClose={()=>{}}/>);
    expect(html).toContain('data-testid="cn-decor-pet"');
    expect(html).toContain('data-testid="cn-decor-floor"');
    expect(html).toContain('data-testid="cn-decor-wall"');
    expect(html).toContain('$28.47');
    expect(html).toContain('Save $121.53 more');
    expect(html).toContain('Room preview');
    expect(html).toContain('cn-decor-tile-art');
    expect(html.match(/<button[^>]+data-testid="cw-shop-do"[^>]*>/)?.[0]).toContain('disabled');
  });
});

describe('Home status communicates the real activity rather than a generic timer', () => {
  it('names the active movement and opens existing training without another gameplay action', () => {
    const active=room('rope');
    expect(active).toContain('data-testid="cn-room-activity-name">Skipping rope');
    expect(active.match(/<button[^>]+data-testid="lh-badge"[^>]*>/)?.[0]).toContain('aria-label="Open training"');
    expect(room('rest')).toContain('data-testid="cn-room-activity-name">Resting');
    expect(room('idle')).not.toContain('cn-room-activity-name');
  });
});

it('offers one named earned-trophy control separate from the painted ledge in Court Noir',()=>{
  const markup=(titles:string[],noir:boolean)=>renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={null} life={{titles,bankCents:0}} disabled={false} onGear={()=>{}} onTrain={()=>{}} t={t} noir={noir}/>);
  const earned=markup(['club-0'],true);
  expect(earned.match(/data-testid="cw-room-trophies"/g)).toHaveLength(1);
  expect(earned).toContain('class="cw-ledge cn-room-trophy"');
  expect(earned).toContain('aria-label="Trophy cabinet: 1"');
  expect(earned).toContain('>Titles<');
  expect(earned).toContain('data-title="club-0"');
  expect(markup([],true)).not.toContain('cw-room-trophies');
  expect(markup(['club-0'],false)).not.toContain('cn-room-trophy');
});

it('names exact Home goal benefits and only exposes the existing Career selector route when eligible',()=>{
 const goal: HorizonGoal={id:'next-club', term:'career',route:'match',have:1,need:2,title:['Next title','Титул'],brings:['sponsor $24/h → $42/h · fame ×3 → ×4, wider clip reach','']};
 const render=(seq:number,choose:boolean,disabled=false,noir=true)=>renderToStaticMarkup(<HomeGoals noir={noir} canChoosePersonalGoal={choose} career={{goals:[goal,{...goal,id:'other',route:'gear'}]}} state={{...state,matchSeq:seq}} inc={{...inc,world:freshWorldBlock()}} routes={{career:()=>{},match:()=>{}}} disabled={disabled} t={t} ru={false}/>);
 const eligible=render(3,true);
 expect(eligible).toContain('<small>Income</small>');
 expect(eligible).toContain('Clip reach');
 expect(eligible).toContain('cn-home-choose-goal');
 expect(eligible).toContain('View only');
 expect(render(2,true)).not.toContain('cn-home-choose-goal');
 expect(render(3,false)).not.toContain('cn-home-choose-goal');
 expect(render(3,true,true)).not.toContain('cn-home-choose-goal');
 expect(render(3,true,false,false)).not.toContain('cn-home-choose-goal');
});

it('shows representative original room movement only for a genuinely running ordinary home program, and retains one direct training entry', async () => {
  const { ordinaryRoomExercise } = await import('./HomeRoom');
  const program = (axis: 'power' | 'agility' | 'control', running: boolean, leftMs = 30_000) => ({axis, running, leftMs, part: .5});
  expect(ordinaryRoomExercise(program('power', true))).toBe('pushups');
  expect(ordinaryRoomExercise(program('agility', true))).toBe('footwork');
  expect(ordinaryRoomExercise(program('control', true))).toBe('wall');
  expect(ordinaryRoomExercise(program('power', false))).toBeUndefined();
  expect(ordinaryRoomExercise(program('power', true, 0))).toBeUndefined();
  expect(ordinaryRoomExercise(undefined)).toBeUndefined();
  const show=(drill?:ReturnType<typeof program>)=>renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={<b>athlete</b>}
    disabled={false} ordinaryTraining onGear={()=>{}} onTrain={()=>{}} life={{titles:[],bankCents:0,drill}} t={t} noir />);
  const active=show(program('power',true));
  expect(active).toContain('data-exercise="pushups"');
  expect(active.match(/data-testid="cw-room-train-direct"/g)).toHaveLength(1);
  expect(active).toContain('0:30');
  expect(show(program('power',false))).not.toContain('data-exercise="pushups"');
  expect(show(program('power',false))).toContain('Paused');
  expect(show()).not.toContain('data-exercise="pushups"');
  expect(show()).toContain('data-testid="cw-room-train-direct"');
});

it('shows a real coach appointment on the ordinary room hotspot, not an invented home exercise, until earned effort is credited', async () => {
  const { ordinaryCoachStatus } = await import('./HomeRoom');
  const { initializeDevelopment, startCoach, advanceDevelopment, startHomeProgram, toggleHomeProgram } = await import('../v10c/development');
  const fresh = initializeDevelopment(state);
  const parked = toggleHomeProgram(startHomeProgram(fresh, 'agility', true));
  const active = startCoach(parked, 'power');
  const show = (s: DeltaState, ordinaryTraining = true) => renderToStaticMarkup(<HomeRoom tier={0} plate={null} hero={<b>athlete</b>}
    life={{titles:[],bankCents:0,coach:ordinaryCoachStatus(s),drill:s.development?.home ? {
      axis:s.development.home.axis,part:0,leftMs:s.development.home.remainingMs,running:false
    } : undefined}} disabled={false} ordinaryTraining={ordinaryTraining} onGear={()=>{}} onTrain={()=>{}} t={t} noir />);
  expect(show(active)).toContain('aria-label="Coach training, Power, 0:30 left. Open training"');
  expect(show(active)).toContain('data-running="true"');
  expect(show(active)).not.toContain('data-exercise="pushups"');
  expect(show(active)).not.toContain('data-exercise="footwork"');
  expect(show(advanceDevelopment(active, 12_000, false))).toContain('Coach 0:18');
  const { prepareDeltaMatch } = await import('../w19/deltaEngine');
  const pending = prepareDeltaMatch(active, false, 'balanced');
  expect(pending.draft).not.toBeNull();
  expect(ordinaryCoachStatus(pending)).toMatchObject({running:false,leftMs:30_000});
  expect(show(pending)).toContain('Coach paused');
  expect(show(pending)).not.toContain('data-running="true"');
  expect(ordinaryCoachStatus(advanceDevelopment(pending, 12_000, true))).toMatchObject({running:false,leftMs:30_000});
  const finished = advanceDevelopment(active, 30_000, false);
  expect(finished.development?.effort.power).toBe(24);
  expect(finished.development?.home?.paused).toBe(true);
  expect(show(finished)).not.toContain('Coach 0:');
  expect(show(finished)).toContain('Paused');
  expect(ordinaryCoachStatus(fresh)).toBeUndefined();
  expect(ordinaryCoachStatus({...active, livingV1:freshLiving()})).toBeUndefined();
  expect(show(active, false)).not.toContain('Coach 0:');
});

it('marks the real pending room delivery for a separate active-workout badge position in every home', () => {
  for(let tier=0;tier<8;tier++){
    const show=(boxed:boolean)=>renderToStaticMarkup(<HomeRoom tier={tier} plate={null} hero={null}
      life={{...life('pushups'), living:{...life('pushups').living!,boxed}}} disabled={false}
      onGear={()=>{}} onTrain={()=>{}} t={t} noir/>);
    expect(show(true)).toContain('data-boxed="true"');
    expect(show(true)).toContain('data-testid="lh-badge"');
    expect(show(false)).not.toContain('data-boxed=');
  }
});
