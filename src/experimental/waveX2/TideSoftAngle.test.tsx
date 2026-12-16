import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { freshRpg, type RpgState } from '../../lib/legacies/progression';
import { MemoryAuthority } from '../liveSettlement/authority';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { incExtension } from '../incrementalV02/extension';
import type { DeltaState } from '../w19/deltaEngine';
import { LegacyPier, tideSoftAngleDecision } from './LegacyPier';
import { matchIntent, type NextMatch } from './waveX2Model';

const noOp = () => {};
const baseActions = { onTrain:noOp, onMatch:noOp, canMatch:true, trainingActive:false };
async function fresh() {
  const career = new CandidateCareer(new MemoryAuthority(), true, true, incExtension('phase2-200', 2), true);
  return (await career.open(1797000000000)).save.delta;
}
function render(state:DeltaState, rpg:RpgState, ru=false, optIn=true, intent:NextMatch | null=matchIntent(state)) {
  const decision = optIn ? tideSoftAngleDecision(state,rpg,intent) : undefined;
  return renderToStaticMarkup(<LegacyPier state={state} ru={ru} premiumStory tideActions={{
    ...baseActions, ...(decision?{softAngle:{...decision, open:noOp}}:{})
  }}/>);
}
const firstWin: RpgState = {...freshRpg(), sets:1, xp:12, ranks:{power:0,agility:0,control:1,endurance:0}};
// Semantic fields from genuine seq4/04-reloaded.json b320f552…; no attempt played or fabricated.
const equipped: RpgState = {...freshRpg(),sets:4,xp:44,ranks:{power:0,agility:0,control:1,endurance:0},
  learnedAngle:true,activeAngle:true};

it('shows the first live set or permanent Water prerequisite without promising a technique from just a gesture', async () => {
  const state=await fresh();
  const newJourney=render(state,freshRpg());
  expect(newJourney).toContain('Complete one eligible career set');
  expect(newJourney).not.toContain('Complete one Live set');
  expect(newJourney).toContain('data-testid="tide-soft-angle-review"');
  // A high Delta Control from training is still not the separate RPG rank used by angleAccess.
  const trained = { ...state, athlete: { ...state.athlete, axes: { ...state.athlete.axes, control: 9 } } };
  const noInvestment = {...firstWin,ranks:freshRpg().ranks};
  const untrained=render(trained,noInvestment,true);
  expect(untrained).toContain('Вложите 1 очко атлета в Контроль');
  expect(untrained).toContain('Тренировки развивают Контроль, но этот приём не открывают.');
  expect(render(trained,noInvestment)).toContain('Drills improve Control but don’t unlock this technique');
  expect(untrained).not.toContain('Гарантированный');
});

it('separates the P01 free learn from spending another equip point, in both languages', async () => {
  const state=await fresh();
  const en=render(state,firstWin);
  expect(en).toContain('Learn for free');
  expect(en).toContain('No free point to equip it');
  expect(en).toContain('can shorten a prepared short diagonal volley');
  expect(en).toContain('Review Soft Angle');
  expect(en).not.toContain('Athlete → Training.');
  const ru=render(state,firstWin,true);
  expect(ru).toContain('Изучить можно бесплатно');
  expect(ru).toContain('Нет свободного очка для оснащения');
});

it('shows the reversible point cost, equipped state and current finite ceiling without assuming a shot occurred', async () => {
  const state=await fresh();
  expect(render(state,{...equipped,activeAngle:false})).toContain('Equip for 1 point; unequip to get it back');
  expect(render(state,equipped)).toContain('Equipped for eligible Live sets');
  expect(render(state,equipped,true)).toContain('Оснащён для доступных сетов Live');
  const capped={...equipped,activeAngle:false,xp:160,ranks:{...equipped.ranks,power:7}};
  const cappedHtml=render(state,capped);
  expect(cappedHtml).toContain('All attribute points are already invested');
  expect(cappedHtml).not.toContain('Save the next point');
});

it('does not promise a permanent Control point when the complete existing budget is already allocated elsewhere', async () => {
  const state=await fresh();
  const otherAxes:RpgState={...freshRpg(),xp:160,sets:16,ranks:{power:4,agility:4,control:0,endurance:0}};
  const en=render(state,otherAxes);
  expect(en).toContain('Soft Angle is unavailable for this build');
  expect(en).not.toContain('Invest 1 point in Control');
  expect(en).not.toContain('next point');
  const ru=render(state,otherAxes,true);
  expect(ru).toContain('«Мягкий угол» недоступен в этой сборке');
  expect(ru).not.toContain('Вложите 1 очко');
});

it('keeps a valid technique based on historical eligible career sets and never activates a legacy route', async () => {
  const activeFromOlderRecord:RpgState={...equipped,xp:22,sets:2,earnedSets:['quick:1','quick:2']};
  expect(render(await fresh(),activeFromOlderRecord)).toContain('Equipped for eligible Live sets');
  const legacy=new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',1),false);
  const old=(await legacy.open(1797000000000)).save.delta;
  expect(render(old,activeFromOlderRecord)).not.toContain('data-testid="tide-soft-angle-review"');
});

it('leaves the old Tide lesson off, outside supported Live intent, or while an actual draft locks changes', async () => {
  const state=await fresh();
  expect(render(state,firstWin,false,false)).toContain('Athlete → Training.');
  const stuck={...state,draft:{champion:false,rivalName:'Mia & Leo'} as NonNullable<DeltaState['draft']>};
  const unsupported=[
    render(state,firstWin,false,true,null),
    render(state,firstWin,false,true,{champion:false,rivalName:'Quick',live:false}),
    render(state,firstWin,false,true,{champion:false,rivalName:'Stale pair',ordinaryName:'Stale pair',live:true}),
    render(stuck,firstWin),
    render({...state,cleared:4},firstWin),
    render({...state,archive:undefined},firstWin),
  ];
  for(const html of unsupported) expect(html).not.toContain('data-testid="tide-soft-angle-review"');
});
