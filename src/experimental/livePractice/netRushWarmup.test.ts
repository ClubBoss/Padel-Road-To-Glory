import {expect,it} from 'vitest';
import {allocate, creditSet, freshRpg, learnNetRush, toggleNetRush} from '../../lib/legacies/progression';
import {incExtension} from '../incrementalV02/extension';
import {MemoryAuthority} from '../liveSettlement/authority';
import {CandidateCareer} from '../liveSettlement/candidateCareer';
import {netRushWarmup,ordinaryNetRushWarmup} from './netRushWarmup';
import {CONVERGENCE_SCALE, executionForSetup} from './sportingSetup';
import {RACKET_D23_RPG_V5} from './simulation';

const earned=[1,2,3,4,5].reduce((s,id)=>creditSet(s,{id:String(id),won:false}),freshRpg());
const learned=learnNetRush([1,2,3].reduce(s=>allocate(s,'agility'),earned));
const equipped=toggleNetRush(learned);
const late = async () => ({...(await new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2),true).open(1000)).save.delta,cleared:4,titles:4,matchSeq:5});
it('opens an isolated standard volley with only the genuinely equipped Net Rush tier',async()=>{
  const eligible = await late();
  const loaded=netRushWarmup(eligible,equipped,'Santi & Clara','net_pressure');
  expect(loaded?.source).toBe('intermediate');
  expect(loaded?.setup.progression).toEqual({angle:false,endurance:0,tendency:'net_attacker',mastery:{rush:2}});
  expect(loaded?.builds.alex?.progression).toEqual(loaded?.setup.progression);
  expect(executionForSetup(loaded!.setup,CONVERGENCE_SCALE)).toBe(RACKET_D23_RPG_V5);
  expect(loaded?.setup.racketVariantV1).toBeUndefined();
  expect(loaded?.setup.staminaCareerV1).toBeUndefined();
});
it('never creates access from a target name alone, stale budget, unequipped technique, or reserved play',async()=>{
  const eligible = await late();
  expect(netRushWarmup(eligible,learned,'Santi & Clara','net_pressure')).toBeUndefined();
  expect(netRushWarmup(eligible,earned,'Santi & Clara','net_pressure')).toBeUndefined();
  expect(netRushWarmup(eligible,equipped,'Santi & Clara','balanced')).toBeUndefined();
  expect(netRushWarmup(eligible,equipped,'Mia & Leo','net_pressure')).toBeUndefined();
  expect(netRushWarmup({...eligible,matchSeq:6},equipped,'Santi & Clara','net_pressure')).toBeUndefined();
  expect(netRushWarmup({...eligible,trialPartner:'partner_sofia'},equipped,'Santi & Clara','net_pressure')).toBeUndefined();
});
it('offers the same real Net Rush feed before Crown on an admitted ordinary Live choice only',async()=>{
  const ready={...await late(),cleared:0,titles:0};
  const ordinary={rivalName:'Mia & Leo',ordinaryName:'Mia & Leo',champion:false,live:true};
  expect(ordinaryNetRushWarmup(ready,equipped,ordinary,'net_pressure')?.builds.alex?.progression)
    .toMatchObject({tendency:'net_attacker',mastery:{rush:2}});
  for(const flag of [{champion:true},{live:false},{arenaEvent:'glass'},{ordinaryName:'Santi & Clara'}, {elite:true}])
    expect(ordinaryNetRushWarmup(ready,equipped,{...ordinary,...flag},'net_pressure')).toBeUndefined();
  expect(ordinaryNetRushWarmup(ready,learned,ordinary,'net_pressure')).toBeUndefined();
  expect(ordinaryNetRushWarmup(ready,equipped,ordinary,'patient_defense')).toBeUndefined();
});
