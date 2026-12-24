import { expect,it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { createArchiveCareer } from '../v10g/sportFirst';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { CONVERGENCE_SCALE } from '../livePractice/sportingSetup';
import type { LiveMatchRecord } from '../liveSettlement/record';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { TitleRematchScouting, titleRematchScoutingRecord, titleRematchPreparationTarget, titleOpeningPlan } from './RematchScouting';
import { preparationChoice, readPreparationTarget } from './rematchPreparation';
import { WaveX2Matchday } from './WaveX2Matchday';
import { matchIntent } from './waveX2Model';

const now = 1796800400000;
const state = { ...createArchiveCareer(now,'sport-stable'), matchSeq:33, localWins:2, cleared:3 };
const rival = FRONTIERS[3]!.champion.name;
const credit = 'last-credit';
const slot = now+':delta:33';
// Structural fixtures exercise eligibility; the protected signed-replay and native
// checks are separate and use an actual, settled title loss.
const record = { matchId:credit,slot,scale:CONVERGENCE_SCALE,kernelVersion:'live-kernel-convergence-side-v1',
  setup:{seed:slot,seq:33,frontierIndex:3,champion:true,rivalName:rival,styles:{near:'attacking'}},
  outcome:{winner:'far',finalScore:{setsWonPlayer:0,setsWonOpponent:1,gamesPlayer:1,gamesOpponent:4}}
} as unknown as LiveMatchRecord;
it('admits only the last credited protected final loss at the same still-eligible club',()=>{
  expect(titleRematchScoutingRecord(state,rival,record,credit)).toBe(record);
  expect(titleRematchScoutingRecord(state,'Mia & Leo',record,credit)).toBeUndefined();
  expect(titleRematchScoutingRecord(state,rival,record,'other')).toBeUndefined();
  expect(titleRematchScoutingRecord({...state,localWins:0},rival,record,credit)).toBeUndefined();
  expect(titleRematchScoutingRecord({...state,matchSeq:34},rival,record,credit)).toBeUndefined();
  expect(titleRematchScoutingRecord({...state,cleared:4},rival,record,credit)).toBeUndefined();
  expect(titleRematchScoutingRecord(prepareDeltaMatch(state,true,'balanced'),rival,record,credit)).toBeUndefined();
  expect(titleRematchScoutingRecord(state,rival,{...record,kernelVersion:'live-kernel-2'},credit)).toBeUndefined();
  expect(titleRematchScoutingRecord(state,rival,{...record,setup:{...record.setup,champion:false}},credit)).toBeUndefined();
  expect(titleRematchScoutingRecord(state,rival,{...record,outcome:{...record.outcome,winner:'near'}},credit)).toBeUndefined();
});
it('uses the beginning of the final not a later changeover and returns a normal title choice after reload',()=>{
  expect(titleOpeningPlan({...record,changeover:{version:1,afterAttempt:1,plan:'patient_defense'}})).toBe('net_pressure');
  const target=titleRematchPreparationTarget(state,rival,record,credit,'patient_defense')!;
  expect(target).toEqual({career:now,seq:33,frontier:3,rival,champion:true,plan:'patient_defense',development:'live'});
  expect(preparationChoice(state,readPreparationTarget('x',{getItem:()=>JSON.stringify(target)}),true)).toEqual({kind:'title'});
  expect(preparationChoice({...state,matchSeq:34},target,true)).toBeUndefined();
  expect(titleRematchPreparationTarget(state,rival,record,'stale','patient_defense')).toBeUndefined();
});
it('offers a review only on editable title preparation; ordinary and pending routes do not expose it',()=>{
  const noop=()=>undefined;
  const render=(title:boolean,pending=false)=>renderToStaticMarkup(<WaveX2Matchday playtest living liveOnly clubhouse integratedSporting
    state={state} intent={matchIntent(state,title?{kind:'title'}:{kind:'ordinary',name:FRONTIERS[3]!.ordinaryRivals[0]!.name})}
    disabled={false} pending={pending} canPlayLive={false} plan="balanced" ru={false} t={en=>en}
    latestSetCredit={credit} lastTitleScouting={record} onSelectPlan={noop} onPlay={noop} onQuick={noop}
    onStartLive={noop} onCanonical={noop} onDiscard={noop} onRecover={noop} onStartTour={noop} onCancelTour={noop}/>);
  expect(render(true)).toContain('Review the lost title set');
  expect(render(false)).not.toContain('wx-title-rematch-scouting');
  expect(render(true,true)).not.toContain('wx-title-rematch-scouting');
  expect(renderToStaticMarkup(<TitleRematchScouting record={record} plan="balanced" select={noop} t={(_en,ru)=>ru} ru/>)).toContain('Разобрать проигранный титульный сет');
});
