import { expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { incExtension } from '../incrementalV02/extension';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { advanceDevelopment, DEVELOPMENT_CAP, HOME_MS, startHomeProgram } from '../v10c/development';
import { createArchiveCareer } from '../v10g/sportFirst';
import { preparationChoice, readPreparationTarget, writePreparationTarget } from '../waveX2/rematchPreparation';
import { CrownMasteryCard } from './CrownMasteryCard';
import type { CrownMastery, CrownMasteryRound } from './crownMastery';
import { crownTrainingRecall } from './crownTrainingRecall';

const time=1796800400000;
const seed=incExtension('phase2-200',2).prepareInitial!(wrapCandidate(createArchiveCareer(time,'sport-stable'))).delta;
const round:CrownMasteryRound={rival:'Bruno & Alba',matchId:'b36f2bc2b0ff0e',seq:13,plan:'patient_defense',side:'right',angle:0,rush:2};
const book:CrownMastery={version:1,career:String(time),startedAfter:12,rounds:[round]};
const state={...seed,cleared:4,titles:4,matchSeq:15,world:{...seed.world!,rivals:{[round.rival]:{played:2,won:1}}}};
const rpg={earnedSets:[...Array.from({length:12},()=>'prior'),round.matchId,'later','latest']};
const options={sideEnabled:true,earthAvailable:true};
const recall=()=>crownTrainingRecall(state,book,round,rpg,options);

it('opens an older earned Crown opening for movement, and restores the same named Live setup after a lawful drill',()=>{
  const before=JSON.stringify(state);
  const review=recall()!;
  expect(review).toMatchObject({axis:'agility',target:{seq:15,rival:round.rival,plan:round.plan,side:round.side,development:'live',champion:false}});
  let value:string|null=null;
  writePreparationTarget('test',review.target,{setItem:(_,item)=>{value=item;},removeItem:()=>{value=null;}});
  const restored=readPreparationTarget('test',{getItem:()=>value});
  const trained=advanceDevelopment(startHomeProgram(state,'agility'),HOME_MS,false);
  expect(trained.development?.effort.agility).toBeGreaterThan(state.development?.effort.agility ?? 0);
  expect(trained.athlete.economy.cashCents).toBe(state.athlete.economy.cashCents);
  expect(trained.archive).toEqual(state.archive);
  expect(trained.draft).toBe(state.draft);
  expect(preparationChoice(trained,restored,true,true)).toEqual({kind:'ordinary',name:round.rival});
  expect(JSON.stringify(state)).toBe(before);
});

it('keeps competing prep, paid or active programs, stale winning evidence and protected scope out',()=>{
  const {target}=recall()!;
  for (const remembered of [{...target,development:'quick' as const},{...target,side:'left' as const},
    {...target,plan:'balanced' as const},{...target,rival:'Santi & Clara'}])
    expect(crownTrainingRecall(state,book,round,rpg,{...options,remembered})).toBeUndefined();
  for (const altered of [startHomeProgram(state,'agility'), {...state,trialPartner:'partner_lucas'},
    {...state,draft:{} as NonNullable<typeof state.draft>}, {...state,sportResearch:'durable-arena' as const}])
    expect(crownTrainingRecall(altered,book,round,rpg,options)).toBeUndefined();
  expect(crownTrainingRecall(state,{...book,career:'other'},round,rpg,options)).toBeUndefined();
  expect(crownTrainingRecall(state,book,round,{earnedSets:[]},options)).toBeUndefined();
  expect(crownTrainingRecall(state,book,{...round},rpg,options)).toBeUndefined();
});

it('uses existing Endurance availability if capped, and adds one English or Russian action only for a qualifying winner',()=>{
  const capped={...state,athlete:{...state.athlete,axes:{...state.athlete.axes,agility:DEVELOPMENT_CAP}}};
  expect(crownTrainingRecall(capped,book,round,rpg,options)?.axis).toBe('endurance');
  expect(crownTrainingRecall(capped,book,round,rpg,{...options,earthAvailable:false})).toBeUndefined();
  for (const ru of [false,true]) {
    const render=(available:boolean)=>renderToStaticMarkup(<CrownMasteryCard book={book} available={available} ru={ru}
      t={(en,ruText)=>ru?ruText:en} start={()=>{}} prepare={()=>{}}
      training={{axis:()=>recall()?.axis,open:()=>{}}} />);
    expect(render(true)).toMatch(/data-testid="crown-mastery-train" data-rival="Bruno &amp; Alba" data-axis="agility"/);
    expect(render(true).split('data-testid="crown-mastery-train"')).toHaveLength(2);
    expect(render(false)).not.toContain('data-testid="crown-mastery-train"');
    expect(render(true).split('data-testid="crown-mastery-prepare"')).toHaveLength(3);
  }
});
