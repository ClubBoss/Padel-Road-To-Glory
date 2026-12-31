import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it } from 'vitest';
import { createDelta } from '../w19/deltaEngine';
import { freshInc } from '../incrementalV02/state';
import { freshLiving, ENERGY_MS } from '../livingHome/rules';
import { clubReadiness } from '../livingHome/demands';
import { ReturnSummaryCard } from './ReturnSummaryCard';
import { returnWorkoutOf } from './returnWorkout';
const base=createDelta(1000);
const state={...base,livingV1:{...freshLiving(),last:{drill:'footwork' as const,ms:ENERGY_MS,from:[2],to:[6],end:'tired' as const}},athlete:{...base.athlete,axes:{power:3,agility:6,control:5}}};
const inc=freshInc(base), summary={awayMs:86_400_000,lines:[{id:'training',en:'Footwork, 2 h. Agility 2 → 6',ru:''}]};
it('only recommends the accessible exercise for an actual unmet body requirement after a verified completed, rested workout',()=>{
 const need=clubReadiness(state)!;
 expect(returnWorkoutOf(state,inc,summary,need)).toEqual({drill:'pushups',label:'Train Push-ups',detail:'Power 3/5 for the next big match'});
 for(const other of [
   {...state,livingV1:{...state.livingV1,tired:true as const}},
   {...state,livingV1:{...state.livingV1,energyMs:0}},
   {...state,livingV1:{...state.livingV1,now:{drill:'wall' as const,ms:1,from:[5],carry:[0]}}},
   {...state,livingV1:{...state.livingV1,last:{...state.livingV1.last,end:'stopped' as const}}}
 ])expect(returnWorkoutOf(other,inc,summary,need)).toBeUndefined();
 expect(returnWorkoutOf(state,inc,{...summary,lines:[{id:'progress',en:'One win',ru:''}]},need)).toBeUndefined();
 expect(returnWorkoutOf(state,inc,summary,{...need,body:need.ask.body})).toBeUndefined();
 expect(returnWorkoutOf(state,inc,undefined,need)).toBeUndefined();
 expect(returnWorkoutOf(state,inc,summary,undefined)).toBeUndefined();
});
it('shows the actual workout and one suggested exercise, no new match action or automatic collection',()=>{
 const html=renderToStaticMarkup(<ReturnSummaryCard compact awayMs={86_400_000} lines={summary.lines} collectable={1200} onCollect={()=>{}} onRepeat={{...returnWorkoutOf(state,inc,summary,clubReadiness(state)!)!,run:()=>{}}} onClose={()=>{}} t={en=>en} ru={false}/>);
 expect(html).toContain('Footwork, 2 h. Agility 2 → 6');expect(html).toContain('Train Push-ups');expect(html).toContain('Power 3/5 for the next big match');
 expect(html.match(/data-testid="return-summary-repeat"/g)).toHaveLength(1);
 expect(html).not.toContain('return-summary-go');expect(html).not.toContain('return-summary-play');
});
