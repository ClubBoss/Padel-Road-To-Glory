import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { playCareer } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { canPlayChampion, deltaRival, type DeltaState } from '../w19/deltaEngine';
import { MatchupEdge, matchupEdge } from './MatchupEdge';
const t=(en:string)=>en;
describe('Optional pre-Crown gap cue',()=>{
 it('uses a legal title opponent and exposes an optional focused training action as Classic guidance',async()=>{
  let wall:DeltaState|undefined;
  await playCareer(BASE_SEED,'returning','rpg3',35,'mixed',(raw,n)=>{if(n===35)wall=raw.delta},[35],.6,'top',undefined,false,2);
  const d=wall!,champion=canPlayChampion(d),rival=deltaRival(d,champion),next={champion,rivalName:rival.name,live:true};
  const m=matchupEdge(d,next)!; expect(m.lead.gap).toBeGreaterThanOrEqual(.5);
  const html=renderToStaticMarkup(<MatchupEdge state={d} next={next} t={t} onReview={()=>{}}/>);
  expect(html).toContain('Classic career comparison');expect(html).toContain('Live positioning and technique also matter');expect(html).toContain(`Review ${m.lead.en} training`);
  expect(matchupEdge(d,{...next,rivalName:'Somebody Else'})).toBeUndefined();
  expect(matchupEdge({...d,cleared:4},next)).toBeUndefined();
  expect(matchupEdge(d,{...next,champion:false})).toBeUndefined();
 },300_000)
});
