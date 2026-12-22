import { describe, expect, it } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { IncHomePanel } from './IncHomePanel';
import { creditCash, MS_PER_HOUR, provableIncRefundableCents } from '../../core/economy/ledger';
import { pilotMovePrice, pilotTrainerPrice, pilotTrainerYield } from '../../../scripts/economy-pilot/home';
import { createArchiveCareer } from '../v10g/sportFirst';
import { advanceDelta, type DeltaState } from '../w19/deltaEngine';
import { FRONTIERS } from '../w181/idleBattlerEngine';
import { startHomeProgram, creditEffort } from '../v10c/development';
import { digestOf } from '../liveSettlement/digest';
import { wrapCandidate } from '../liveSettlement/candidateSave';
import { advanceCandidate } from '../liveSettlement/candidateCareer';
import { freshRpg } from '../../lib/legacies/progression';
import { PHASE2_V2, PHASE2_ECONOMY_PILOT_V1 as pilot, TRACKS, price, movePrice, yieldAt, validIncConfig } from './economy';
import { incExtension, type IncSave } from './extension';
import {
  act, afterAdvance, audienceCentsH, configOf, CURRENT_PINS, freshInc, INC_ECONOMY_PILOT_CONFIG_ID as ID, incCurve,
  incProgression, moveQuote, passiveCapacity, reconcile, sponsorCentsH, trackYield, validInc, incompatibleIncHost,
} from './state';
import { enableExpandedLedgerOnFreshDelta } from './ledgerMigration';

const T0=1796800400000;
const marked=(delta:DeltaState):DeltaState=>({...delta,archive:{...delta.archive!,economyPilotV1:1} as DeltaState['archive']});
const cash=(h:IncSave)=>h.delta.athlete.economy.cashCents;
const prepare=(money=0,flag=true):IncSave=>{
  let delta=enableExpandedLedgerOnFreshDelta(createArchiveCareer(T0,'sport-stable'));
  if (flag) delta=marked(delta);
  if (money) delta={...delta,txSeq:1,athlete:{...delta.athlete,economy:creditCash(delta.athlete.economy,money,'delta:1:home-test').ledger}};
  return reconcile({...wrapCandidate(delta),rpg:freshRpg()},'phase2-200',2,flag);
};
const step=(h:IncSave,delta:DeltaState)=>reconcile({...h,delta},'phase2-200',2,true);

describe('Economy Pilot fresh Home state',()=>{
  it('matches the exact offline guarded curve at every ordinal without changing old configs',()=>{
    expect(validIncConfig(pilot)).toBe(true);
    expect(digestOf(pilot)).toBe(CURRENT_PINS[ID]);
    for(let g=0;g<200;g++){
      expect(price(pilot,g)).toBe(pilotTrainerPrice(PHASE2_V2,g));
      expect(yieldAt(pilot,g)).toBe(pilotTrainerYield(PHASE2_V2,g));
      expect(price(PHASE2_V2,g)).toBe(Math.floor(2000*1.06**g+0.5));
    }
    for(let t=0;t<8;t++) expect(movePrice(pilot,t)).toBe(pilotMovePrice(PHASE2_V2,t));
    expect(price(PHASE2_V2,0)).toBe(2000);
    expect(yieldAt(pilot,24)).toBe(4350);
    expect(yieldAt(PHASE2_V2,24)).toBe(7650);
  });
  it('binds route, archive mark, exact config and existing v2 ledger; mismatches are untouched',()=>{
    const p=prepare(), old=prepare(0,false);
    expect(p.inc!.configId).toBe(ID);
    expect(p.inc!.configPin).toBe(CURRENT_PINS[ID]);
    expect(configOf(p.inc!)).toBe(pilot);
    expect(old.inc!.configId).toBe('phase2-200-v2');
    expect(validInc(p.inc,p.delta,2,true)).toBe(true);
    expect(validInc(p.inc,old.delta,2,false)).toBe(false);
    expect(incompatibleIncHost(p,2)).toBe(true);
    expect(incompatibleIncHost(old,2,true)).toBe(true);
    expect(reconcile(p,'phase2-200',2)).toBe(p);
    expect(reconcile(old,'phase2-200',2,true)).toBe(old);
    expect(incExtension('phase2-200',2,true).incompatible!(old)).toBe(true);
    const bad={...p,inc:{...p.inc!,configPin:'bad'}};
    expect(reconcile(bad,'phase2-200',2,true)).toBe(bad);
    expect(()=>incExtension('control-160',2,true)).toThrow();
    const corrupt=freshInc(old.delta,'phase2-200',undefined,2,true);
    expect(validInc(corrupt,old.delta,2,true)).toBe(false);
  });
  it('debits exact prices atomically, requires all five tracks for a move and preserves their yield across the move',()=>{
    let s=prepare(1_000_000);
    const first=act(s,{op:'buy',track:'power',count:1},2,true)!;
    expect(cash(s)-cash(first)).toBe(600);
    expect(provableIncRefundableCents(first.delta.athlete.economy)).toBe(600);
    s=first;
    for(const track of TRACKS.slice(0,4))s=act(s,{op:'buy',track,count:'max'},2,true)!;
    expect(moveQuote(s.inc!)).toBeNull();
    expect(act(s,{op:'move'},2,true)).toBeNull();
    s=act(s,{op:'buy',track:'computer',count:'max'},2,true)!;
    const rates=TRACKS.map(t=>trackYield(s.inc!,t));
    const moved=act(s,{op:'move'},2,true)!;
    expect(cash(s)-cash(moved)).toBe(pilotMovePrice(PHASE2_V2,0));
    expect(moved.inc!.tier).toBe(1);
    expect(moved.inc!.spentCents).toBe(93675);
    expect(provableIncRefundableCents(moved.delta.athlete.economy)).toBe(moved.inc!.spentCents);
    expect(TRACKS.map(t=>trackYield(moved.inc!,t))).toEqual(rates);
    expect(validInc(moved.inc,moved.delta,2,true)).toBe(true);
  });
  it('credits a completed Home drill once using the guarded yield, not the old stacking multiplier',()=>{
    let h=prepare(1_000_000);
    h=act(h,{op:'buy',track:'power',count:24},2,true)!;
    expect(trackYield(h.inc!,'power')).toBe(4350);
    const started={...h,delta:startHomeProgram(h.delta,'power')};
    const prog=incProgression(pilot,started.inc);
    const advanced=advanceCandidate(started,T0+60_000,prog) as IncSave;
    const boosted=reconcile(afterAdvance(started,advanced),'phase2-200',2,true);
    const bonus=Math.floor(12*(4350-1000)/1000);
    expect(boosted.inc!.bonusEffort.power).toBe(bonus);
    const expected=creditEffort({...started.delta,development:{...started.delta.development!,home:null}},'power',12+bonus,incCurve(pilot));
    expect(boosted.delta.athlete.axes).toEqual(expected.athlete.axes);
    expect(boosted.delta.development!.effort).toEqual(expected.development!.effort);
    expect(afterAdvance(boosted,boosted).inc!.bonusEffort.power).toBe(bonus);
  });
  it('uses previous sponsor rate for elapsed time, caps one common bank at eight hours, and collects only once',()=>{
    const base=prepare();
    // Controlled, synthetic Crown/medal boundary fixture. Not a career-result witness.
    const crown={...base.delta,cleared:FRONTIERS.length,wins:10,titles:4};
    let h=reconcile({...base,delta:crown},'phase2-200',2,true);
    expect(sponsorCentsH(h.delta)).toBe(6000);
    const evolved=advanceDelta(h.delta,T0+MS_PER_HOUR,1,false,{autoCollect:false});
    h=step(h,{...evolved,arenaMedals:['glass'],matchSeq:1,wins:11,titles:5});
    expect(h.inc!.bankCents).toBe(6000);
    expect(h.delta.bankCents).toBe(0);
    expect(h.inc!.seen.sponsorBonusCentsH).toBe(1200);
    expect(sponsorCentsH(h.delta)).toBe(7200);
    const panel=(snapshot:IncSave,ru:boolean)=>renderToStaticMarkup(createElement(IncHomePanel,{
      prop:{inc:snapshot.inc!,cashCents:cash(snapshot),act:()=>undefined},
      state:snapshot.delta,ru,t:(en:string,translated:string)=>ru?translated:en,disabled:false,
    }));
    expect(panel(h,false)).toContain('data-testid="inc2-pilot-sponsor"');
    expect(panel(h,false)).toContain('$12/h per distinct earned achievement');
    expect(panel(h,true)).toContain('Достижения после Короны');
    expect(panel(prepare(0,false),false)).not.toContain('data-testid="inc2-pilot-sponsor"');
    const audience=audienceCentsH(h.inc!);
    h=step(h,advanceDelta(h.delta,T0+2*MS_PER_HOUR,1,false,{autoCollect:false}));
    expect(h.inc!.bankCents).toBe(6000+7200+audience);
    expect(h.delta.bankCents).toBe(0);
    h=step(h,advanceDelta(h.delta,T0+22*MS_PER_HOUR,1,false,{autoCollect:false}));
    expect(h.inc!.bankCents).toBe(passiveCapacity(h.inc!,h.delta));
    expect(h.inc!.bankCents).toBe((7200+audience)*8);
    expect(reconcile(h,'phase2-200',2,true).inc!.bankCents).toBe(h.inc!.bankCents);
    const collected=act(h,{op:'collect'},2,true)!;
    expect(cash(collected)-cash(h)).toBe(h.inc!.bankCents);
    expect(collected.inc!.bankCents).toBe(0);
    expect(act(collected,{op:'collect'},2,true)).toBeNull();
    expect(sponsorCentsH({...h.delta,archive:prepare(0,false).delta.archive})).toBe(6000);
  });
});
