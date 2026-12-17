import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import { quickLobTrainingChoice } from './quickLobTrainingChoice';
import type { DeltaState } from '../w19/deltaEngine';

it('counts evaluated player-pair lob executions, not point winners or requested shots', () => {
  const saved = createArchiveCareer(1000,'sport-stable');
  const stroke = {pair:'player_pair',shot:'lob'};
  const event = (success: boolean, overrides = {}, shot = stroke) => ({
    winningPair:success?'opponent_pair':'player_pair',
    rally:{strokes:[shot]},
    causalExchange:{version:'causal_v4',calibration:{input:{natural:false}},net:{steps:[
      {actor:'player_pair',action:'lob',roll:{success},strokeIndex:0,...overrides},
    ],closing:{actor:'player_pair',action:'lob',roll:{success:true},strokeIndex:1}}},
  });
  const match = { winner:'opponent_pair', seed:`${saved.athlete.createdAtMs}:delta:2`, sportingEngine:'causal_v4', opponentName:'Bruno & Alba',
    finalScore:{setsWonOpponent:1,gamesPlayer:1,gamesOpponent:4},events:[
      event(true),event(false),event(false),event(true,{actor:'opponent_pair'}),
      event(true,{action:'smash'}),event(true,{}, {...stroke,shot:'volley'}),event(true,{strokeIndex:null}),
    ] };
  // Minimal recorded-event fixture, not a new played set.
  const state = {...saved, matchSeq:2,last:{match}} as unknown as DeltaState;
  expect(quickLobTrainingChoice(state,'quick:2')).toEqual({rival:'Bruno & Alba',succeeded:1,attempts:3});
  expect(quickLobTrainingChoice({...state,matchSeq:3},'quick:3')).toBeUndefined();
  expect(quickLobTrainingChoice(state,undefined)).toBeUndefined();
  expect(quickLobTrainingChoice(state,'quick:1')).toBeUndefined();
  expect(quickLobTrainingChoice(state,'live:2')).toBeUndefined();
  const short = {...state,last:{...state.last!,match:{...state.last!.match,events:state.last!.match.events.slice(0,2)}}};
  expect(quickLobTrainingChoice(short,'quick:2')).toBeUndefined();
});
