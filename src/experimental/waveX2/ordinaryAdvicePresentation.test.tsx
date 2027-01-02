import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach,expect,it,vi } from 'vitest';
import { careerWorldUrl } from '../../../scripts/career-world-profile.mjs';
import type { MatchPlan } from '../../core/match/rallyTrace';
import { createArchiveCareer } from '../v10g/sportFirst';
import { DELTA_ARENA_EVENTS,type DeltaState } from '../w19/deltaEngine';
import { freshWorldBlock } from '../careerWorld/model';
import { crownCall } from '../careerWorld/crown';
import { listOrder } from '../careerWorld/ladder';
import { rivalTendency } from '../careerWorld/matchupScout';
import { freshRoad } from '../longTerm/preCrownRoad';
import { WaveX2Matchday } from './WaveX2Matchday';
import { callIntent } from './waveX2Model';
import { LivingPlans,PLAN_LABELS } from './LivingPlans';

const noop=()=>undefined;
afterEach(()=>vi.unstubAllGlobals());

it('puts the existing Scout suggestion on the real selectable plan, without selecting it or adding a button',()=>{
  const base=createArchiveCareer(1000,'sport-stable');
  // Read-only ordinary Crown-call presentation fixture: active Arena tour under the existing rule.
  const state:DeltaState={...base,cleared:4,titles:4,matchSeq:130,localWins:0,
    arenaMedals:[...DELTA_ARENA_EVENTS],
    athlete:{...base.athlete,economy:{...base.athlete.economy,ledgerVersion:2}},
    tour:{completed:{styles:0,mastery:0},active:{format:'styles',rounds:[]}}};
  const pair=listOrder(String(state.athlete.createdAtMs)).find(p=>p.style==='agility'&&rivalTendency(p.name,p.style)?.style==='defensive')!;
  const world={...freshWorldBlock(state),crown:{n:1,from:state.matchSeq,run:0,best:0,met:{},holder:{v:1 as const,id:pair.id,name:pair.name,style:pair.style},lost:1}};
  const call=crownCall(state,world)!,intent=callIntent(state,call,true)!;
  expect(intent).toMatchObject({lateLive:true,rivalName:pair.name,call:{id:pair.id}});
  const url=careerWorldUrl();
  vi.stubGlobal('window',{location:url,matchMedia:()=>({matches:false})});
  vi.stubGlobal('location',url);
  const before=JSON.stringify({state,world}),onSelectPlan=vi.fn(),onPlay=vi.fn();
  const render=(plan:MatchPlan,over:Partial<Parameters<typeof WaveX2Matchday>[0]>={})=>renderToStaticMarkup(
    <WaveX2Matchday playtest living liveOnly clubhouse integratedSporting premiumProgram courtNoir
      state={state} crownDue={call} intent={intent} plan={plan} ru={false} t={en=>en} rivalMemory={()=><span>Pair history</span>}
      disabled={false} pending={false} canPlayLive={false}
      onSelectPlan={onSelectPlan} onPlay={onPlay} onQuick={noop} onStartLive={noop} onCanonical={noop}
      onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop} {...over}/>
  );
  const html=render('patient_defense');
  expect(html).toContain('Deep lobbers pressure defence');
  expect(html).toMatch(/aria-checked="true"[^>]*data-testid="wx-plan-patient_defense"/);
  expect(html).toMatch(/aria-checked="false"[^>]*data-testid="wx-plan-net_pressure"[^>]*data-suggested="true"/);
  expect(html.match(/data-testid="cw-plan-suggested"/g)).toHaveLength(1);
  expect(html).toContain('data-testid="cw-rival-open"');
  expect(html).toContain('Suggested plan');
  expect(html.match(/data-testid="wx-late-live"/g)).toHaveLength(1);
  expect(render('net_pressure')).not.toContain('cw-plan-suggested');
  expect(render('patient_defense',{disabled:true})).not.toContain('cw-plan-suggested');
  expect(render('patient_defense',{state:{...state,roadV1:freshRoad('ladder')}})).not.toContain('cw-plan-suggested');
  expect(onSelectPlan).not.toHaveBeenCalled();expect(onPlay).not.toHaveBeenCalled();
  expect(JSON.stringify({state,world})).toBe(before);
});

it('does not mark a locked or unrelated choice in reused LivingPlans',()=>{
  const props={plan:'patient_defense' as const,labels:PLAN_LABELS.en,onSelect:noop,t:(en:string)=>en};
  const show=(locked:boolean,suggested?:MatchPlan)=>renderToStaticMarkup(<LivingPlans {...props} locked={locked} suggested={suggested}/>);
  expect(show(false,'net_pressure')).toContain('data-suggested="true"');
  expect(show(true,'net_pressure')).not.toContain('cw-plan-suggested');
  expect(show(false)).not.toContain('cw-plan-suggested');
});
