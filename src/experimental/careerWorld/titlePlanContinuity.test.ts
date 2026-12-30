import { describe, expect, it } from 'vitest';
import { createDelta, type DeltaState } from '../w19/deltaEngine';
import { freshWorldBlock, type SetFact, type WorldBlock } from './model';
import { matchIntent } from '../waveX2/waveX2Model';
import { titlePlanContinuity } from './coach';
const d = {...createDelta(1950),cleared:2,localWins:2,matchSeq:21};
const rival = 'Valeria & Tomas';
const fact: SetFact = {seq:21,live:true,rival,won:false,gamesFor:0,gamesAgainst:4,champion:true,ranked:false,veteran:false,plan:'balanced'};
const seen=(run:number):WorldBlock=>({...freshWorldBlock(d),rivals:{[rival]:{first:[13,0,1,4],last:[21,0,0,4],run,plans:{balanced:[0,8]}}}});
const target = matchIntent(d,{kind:'title'});
describe('Repeated current title loss guidance',()=>{
 it('reuses the earned counter suggestion without changing the selected plan',()=>{
  expect(target?.rivalName).toBe(rival);
  expect(titlePlanContinuity(d,seen(-8),fact,target,'balanced')).toMatchObject({plan:'net_pressure',choice:{kind:'title'}});
  expect(titlePlanContinuity(d,seen(-8),fact,target,'net_pressure')).toBeUndefined();
 });
 it('stays quiet on first loss, Quick, stale/other target, competition, or changed result',()=>{
  for(const f of [{...fact,live:false},{...fact,seq:20},{...fact,won:true},{...fact,ranked:true},{...fact,veteran:true},{...fact,champion:false}] as SetFact[])expect(titlePlanContinuity(d,seen(-8),f,target,'balanced')).toBeUndefined();
  expect(titlePlanContinuity(d,seen(-1),fact,target,'balanced')).toBeUndefined();
  expect(titlePlanContinuity(d,{...seen(-8),seq:20},fact,target,'balanced')).toBeUndefined();
  expect(titlePlanContinuity({...d,draft:{} as NonNullable<DeltaState['draft']>},seen(-8),fact,target,'balanced')).toBeUndefined();
  expect(titlePlanContinuity(d,seen(-8),{...fact,event:'glass'},target,'balanced')).toBeUndefined();
  expect(titlePlanContinuity(d,seen(-8),fact,{...target!,champion:false},'balanced')).toBeUndefined();
  expect(titlePlanContinuity(d,seen(-8),fact,{...target!,rivalName:'Other'},'balanced')).toBeUndefined();
 });
});
