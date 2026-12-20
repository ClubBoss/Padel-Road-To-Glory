import { nextOrdinaryRacketTuning } from '../liveSettlement/deltaAdapter';
import { describe, expect, it } from 'vitest';
import { BASE_RACKET_V1, CONTROL_RACKET_V2, POWER_RACKET_V2 } from '../bplus/racketChoiceV1';
import { creditSet, freshRpg } from '../../lib/legacies/progression';
import { CandidateCareer } from '../liveSettlement/candidateCareer';
import { MemoryAuthority } from '../liveSettlement/authority';
import { incExtension } from '../incrementalV02/extension';
import { earnedRacketTrial, earnedRacketTrialEnabled } from './earnedRacketTrial';
import type { DeltaState } from '../w19/deltaEngine';

const matchId='c0ffee12345678';
const offer={version:2,issuedUnder:'integrated-rpg-v5',caseIndex:0,seq:1,matchId} as const;
const rpg=creditSet(freshRpg(),{id:matchId,won:true});

async function sample():Promise<DeltaState> {
  const career=new CandidateCareer(new MemoryAuthority(),true,true,incExtension('phase2-200',2));
  const {save:{delta}}=await career.open(1796800400000);
  // Unit fixture for validating the input shape, not an earned career or trial award.
  return {...delta,matchSeq:1,archive:{...delta.archive!,
    owned:[BASE_RACKET_V1],equipped:{},
    cases:[{kind:'earned',tier:1,seq:1,milestone:'milestone:first-win',draws:[{id:BASE_RACKET_V1,duplicate:false}],ppHalf:0,cashCents:0}],
    racketChoiceV1:offer}};
}

describe('bounded C2 earned offer trial',()=>{
  it('only enables on existing local V5 candidates',()=>{
    const enabled={pathname:'/playtest',hostname:'127.0.0.1',search:'?rpgLive1=1&rpgDepth1=1'};
    expect(earnedRacketTrialEnabled(enabled)).toBe(true);
    expect(earnedRacketTrialEnabled({...enabled,search:enabled.search+'&staminaCareer1=1'})).toBe(true);
    for (const other of [{hostname:'preview.example'}, {pathname:'/convergence/cup'},
      {search:'?rpgLive1=1'}, ...['proof','offline','localoffline','mode','entry','seed','rpgDepth1'].map(key=>({search:enabled.search+'&'+key+'=1'}))])
      expect(earnedRacketTrialEnabled({...enabled,...other})).toBe(false);
  });

  it('strictly projects just the two offered models without selecting, wearing or writing them',async()=>{
    const state=await sample(), before=structuredClone(state);
    const drive=earnedRacketTrial(state,rpg,offer,POWER_RACKET_V2)!;
    const precision=earnedRacketTrial(state,rpg,offer,CONTROL_RACKET_V2)!;
    expect(drive.setup).toMatchObject({racketVariantV1:POWER_RACKET_V2,champion:false,frontierIndex:0});
    expect(precision.setup).toMatchObject({racketVariantV1:CONTROL_RACKET_V2,champion:false,frontierIndex:0});
    expect(drive.setup.seed).toBe(precision.setup.seed);
    expect(drive.setup.opponentPolicyV1).toEqual(precision.setup.opponentPolicyV1);
    expect(drive.builds.alex?.racketProfileV2).toBe('power');
    expect(precision.builds.alex?.racketProfileV2).toBe('control');
    expect(drive.equipment).toEqual(precision.equipment);
    expect(drive.setup.staminaCareerV1).toBeUndefined();
    expect(earnedRacketTrial(state,rpg,offer,BASE_RACKET_V1)).toBeUndefined();
    expect(state).toEqual(before);
    expect(state.archive?.racketChoiceV1?.selected).toBeUndefined();
    expect(state.archive?.equipped.racket).toBeUndefined();
  });

  it('refuses stale, spent, malformed, unearned, or busy states',async()=>{
    const state=await sample(), archive=state.archive!;
    const invalid=[
      {...state,trialPartner:'partner_sofia' as const},
      {...state,draft:{} as NonNullable<DeltaState['draft']>},
      {...state,archive:{...archive,owned:[]}},
      {...state,archive:{...archive,cases:[]}},
      {...state,archive:{...archive,racketChoiceV1:{...offer,selected:POWER_RACKET_V2}}},
    ];
    for (const value of invalid) expect(earnedRacketTrial(value,rpg,offer,POWER_RACKET_V2)).toBeUndefined();
    expect(earnedRacketTrial(state,rpg,{...offer,matchId:'12345678901234'},POWER_RACKET_V2)).toBeUndefined();
    expect(earnedRacketTrial(state,{...rpg,earnedSets:[]},offer,POWER_RACKET_V2)).toBeUndefined();
    expect(earnedRacketTrial(state,rpg,{version:1,caseIndex:0,seq:1,matchId},POWER_RACKET_V2)).toBeUndefined();
  });
});

it('forecasts the active V5 tuning only on the worn earned ordinary Live setup',async()=>{
  const s=await sample(), archive=s.archive!;
  const live={rivalName:'Mia & Leo',ordinaryName:'Mia & Leo',champion:false,live:true};
  for (const model of [POWER_RACKET_V2,CONTROL_RACKET_V2] as const) {
    const empty={...s,archive:{...archive,racketChoiceV1:{...offer,selected:model}}};
    const worn={...empty,archive:{...empty.archive,equipped:{racket:BASE_RACKET_V1}}};
    expect(nextOrdinaryRacketTuning(worn,rpg,live,true)).toBe(model);
    expect(nextOrdinaryRacketTuning(empty,rpg,live,true)).toBeUndefined();
    for(const scope of [{live:false},{champion:true},{arenaEvent:'glass'},{elite:true},{ordinaryName:'Nora & Sam'}])
      expect(nextOrdinaryRacketTuning(worn,rpg,{...live,...scope},true)).toBeUndefined();
    expect(nextOrdinaryRacketTuning(worn,rpg,live,false)).toBeUndefined();
    expect(nextOrdinaryRacketTuning(worn,{...rpg,earnedSets:['wrong']},live,true)).toBeUndefined();
  }
});
