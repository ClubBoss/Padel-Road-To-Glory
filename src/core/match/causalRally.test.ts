import {describe,expect,it} from 'vitest';
import {resolveCausalRally,validCausalExchange,type CausalAction} from './causalRally';
import {validRecordedMatch} from './recordedMatchValidation';
import {createSportFirst} from '../../experimental/v10g/sportFirst';
import {careerVariant} from '../../experimental/v8c/variant';
import {prepareDeltaMatch,settleDeltaMatch,playDeltaMatch} from '../../experimental/w19/deltaEngine';
import {serializeDelta,deserializeDelta} from '../../experimental/w19/deltaStorage';
import {equipAccessory} from '../../experimental/v10h/athleteKit';
import type {ReturnSetup} from './returnSetup';
import type {RallyPair} from './rallyTrace';

const axes={power:8,agility:8,control:8};
const sample=(requested:CausalAction,index:number,quality:ReturnSetup['quality']='deep',player=axes,signature?:{perkId:string;baseAxis:number})=>{
  const server:RallyPair='opponent_pair';
  const opening={version:'return_v1' as const,receivingPair:'player_pair' as const,quality};
  const x=resolveCausalRally({seed:'test',index,server,opening,requested,player,rival:axes,condition:0,fatigue:0,chemistry:45,natural:true,signature});
  expect(validCausalExchange(x.exchange,x.rally,x.winningPair,opening,x.exchange.action,'test',index)).toBe(true);
  return x;
};
describe('MC VIII bounded causal sport proof',()=>{
  it('records deterministic actual execution and only attempts a smash on a short lob',()=>{
    let smashes=0,conversions=0,returned=0;
    for(let i=0;i<256;i++){
      const x=sample('smash',i);
      expect(sample('smash',i)).toEqual(x);
      if(x.exchange.action==='smash'){
        smashes++;
        expect(x.exchange.openingLob?.success).toBe(false);
        if(x.exchange.execution.success){conversions++;expect(x.exchange.finish).toBe('smash_converted');}
        else{returned++;expect(x.rally.strokes.length).toBeGreaterThan(4);}
      }
      expect(sample('smash',i,'short').exchange.action).not.toBe('smash');
    }
    expect(smashes).toBeGreaterThan(0);expect(conversions).toBeGreaterThan(0);expect(returned).toBeGreaterThan(0);
  });
  it('deep lob retreats the opposing pair; shallow lob gives an actual overhead opening',()=>{
    const deep=Array.from({length:50},(_,i)=>sample('lob',i,'short')).find(x=>x.exchange.execution.success)!;
    const shallow=Array.from({length:50},(_,i)=>sample('lob',i,'short')).find(x=>!x.exchange.execution.success)!;
    expect(deep.exchange.position).toBe('retreat');expect(deep.rally.strokes[3]?.to).toBe('left_back');
    expect(deep.rally.strokes[4]?.shot).toBe('bandeja');
    expect(shallow.rally.strokes[4]?.shot).toBe('smash');
    expect(deep.exchange.closing!.probability).toBeLessThan(shallow.exchange.closing!.probability);
  });
  it('glass retrieval continues the rally; failed retrieval is a distinct forced branch',()=>{
    const xs=Array.from({length:100},(_,i)=>sample('glass_return',i,'short'));
    expect(xs.some(x=>x.exchange.execution.success&&x.winningPair==='opponent_pair')).toBe(true);
    expect(xs.some(x=>x.exchange.execution.success&&x.winningPair==='player_pair')).toBe(true);
    expect(xs.some(x=>x.exchange.finish==='retrieval_failed'&&x.exchange.strokeIndex===null&&x.rally.strokes.length===3)).toBe(true);
    expect(xs.every(x=>!x.exchange.execution.success||x.rally.strokes.length>=5)).toBe(true);
  });
  it('changes conditional execution for relevant axes and the existing signature without changing fixed draws',()=>{
    const base=sample('lob',1,'short'),strong=sample('lob',1,'short',{...axes,control:12});
    const signature=sample('lob',1,'short',axes,{perkId:'perk_precision_lob',baseAxis:8});
    expect(strong.exchange.execution.probability).toBeGreaterThan(base.exchange.execution.probability);
    expect(signature.exchange.execution.probability).toBeGreaterThan(base.exchange.execution.probability);
    expect(signature.exchange.execution.roll).toBe(base.exchange.execution.roll);
    const irrelevant=sample('lob',1,'short',axes,{perkId:'perk_glass_retriever',baseAxis:8});
    expect(irrelevant.exchange).toEqual(base.exchange);
  });
  it('isolates save keys and freezes deterministic legal opening, kit and exactly-once settlement',()=>{
    const v=careerVariant('?sportfirst=4'),old=careerVariant('?sportfirst=3');
    expect(v.key).not.toBe(old.key);expect(v.causal).toBe(true);expect(old.causal).toBe(false);
    expect(careerVariant(v.languageHref(false).split('?')[1]!).key).toBe(v.key);
    const s=createSportFirst(1796600000800,true,true,true);
    const a=prepareDeltaMatch(s,false,'balanced'),b=prepareDeltaMatch(s,false,'balanced');
    expect(a).toEqual(b);expect(a.draft).not.toBeNull();
    const m=a.draft!.choices.balanced;
    expect(m.events.some(e=>e.causalExchange)).toBe(true);
    expect(Object.values(a.draft!.choices).every(validRecordedMatch)).toBe(true);
    const r=deserializeDelta(serializeDelta(a));expect(r).toEqual(a);
    expect(equipAccessory(a,'shoe-start',a.athleteKit!.revision)).toBe(a);
    const settled=settleDeltaMatch(r!,'balanced');
    expect(settled.matchSeq).toBe(1);expect(settleDeltaMatch(settled,'balanced')).toBe(settled);
    expect(deserializeDelta(serializeDelta(settled))).toEqual(settled);
    expect(playDeltaMatch(s,false,'balanced','balanced')).toEqual(settled);
    const base=prepareDeltaMatch(createSportFirst(1796600000800,true,true),false,'balanced');
    expect(base.draft!.choices.balanced.events.every(e=>!e.causalExchange)).toBe(true);
  });
  it('rejects removed and falsified causal records on reload',()=>{
    const s=prepareDeltaMatch(createSportFirst(1796600000800,true,true,true),false,'balanced');
    const m=s.draft!.choices.balanced;
    const events=m.events.map(e=>e.causalExchange?{...e,causalExchange:undefined}:e);
    expect(validRecordedMatch({...m,events})).toBe(false);
    const altered=m.events.map(e=>e.causalExchange?{...e,causalExchange:{...e.causalExchange,execution:{...e.causalExchange.execution,roll:1}}}:e);
    expect(validRecordedMatch({...m,events:altered})).toBe(false);
  });
});
