import { describe, expect, it } from 'vitest';
import { archiveBonus, freshArchive, type ArchiveCase, type ArchiveProgress } from './archive';
import { BASE_RACKET_V1, CONTROL_RACKET_V1, CONTROL_RACKET_V2, POWER_RACKET_V1, POWER_RACKET_V2,
  awardRacketChoiceV1, chooseRacketV1, isLiveRacketVariantV1, racketChoiceEnabled,
  racketModelsV1, readRacketChoiceV1, racketVariantDelta } from './racketChoiceV1';

const recordId = 'a71d2f3cb703b1';
const earned: ArchiveCase = { kind:'earned', milestone:'win:0:2', tier:1, seq:2,
  draws:[{id:'1:racket:common',duplicate:false}], ppHalf:6, cashCents:0 };
const before = freshArchive('sport-stable');
const after: ArchiveProgress = {...before, cases:[earned], owned:[BASE_RACKET_V1], ppHalf:6, revision:2};
const offer = () => awardRacketChoiceV1(before,after,2,recordId);

describe('one-for-one future earned racket choice', () => {
  it('holds the catalog budget precisely, never modifies the canonical bonus', () => {
    const delta = racketVariantDelta();
    expect(delta).toEqual({power:-20,agility:0,control:20});
    expect(delta.power + delta.agility + delta.control).toBe(0);
    expect(archiveBonus({racket:BASE_RACKET_V1})).toEqual({power:.9,agility:.25,control:.85});
  });

  it('offers only on one truly new nonduplicate ordinary earned receipt, not on stale or purchase input', () => {
    const offered = offer();
    expect(offered.racketChoiceV1).toEqual({version:1,caseIndex:0,seq:2,matchId:recordId});
    expect(offered.cases).toBe(after.cases);
    expect(offered.owned).toBe(after.owned);
    expect(offered.ppHalf).toBe(after.ppHalf);
    expect(offered.revision).toBe(after.revision);
    expect(awardRacketChoiceV1(after, after, 2, recordId)).toBe(after);
    expect(awardRacketChoiceV1({...before, owned:[BASE_RACKET_V1]}, after, 2, recordId)).toBe(after);
    const dup = {...after, cases:[{...earned,draws:[{id:BASE_RACKET_V1,duplicate:true}],cashCents:100}]};
    expect(awardRacketChoiceV1(before,dup,2,recordId)).toBe(dup);
    const purchased: ArchiveProgress = {...after, cases:[{...earned,kind:'sport',ppHalf:-24}]};
    expect(awardRacketChoiceV1(before,purchased,2,recordId)).toBe(purchased);
    expect(awardRacketChoiceV1(before, after, 3, recordId)).toBe(after);
    const wrongPath = {...after,cases:[{...earned,milestone:'milestone:title:1'}]};
    expect(awardRacketChoiceV1(before,wrongPath,2,recordId)).toBe(wrongPath);
  });

  it('chooses just once, supports the unchanged Standard fallback, and refuses stale revision or mark', () => {
    const offered = offer();
    expect(chooseRacketV1(offered,TEST_REVIEW,{model:CONTROL_RACKET_V1,revision:1})).toBe(offered);
    const control = chooseRacketV1(offered,TEST_REVIEW,{model:CONTROL_RACKET_V1,revision:2});
    expect(control.racketChoiceV1?.selected).toBe(CONTROL_RACKET_V1);
    expect(control.cases).toBe(offered.cases);
    expect(control.owned).toEqual([BASE_RACKET_V1]);
    expect(control.equipped).toBe(offered.equipped);
    expect(control.ppHalf).toBe(offered.ppHalf);
    expect(control.revision).toBe(offered.revision+1);
    expect(chooseRacketV1(control,TEST_REVIEW,{model:BASE_RACKET_V1,revision:3})).toBe(control);
    const standard = chooseRacketV1(offered,TEST_REVIEW,{model:BASE_RACKET_V1,revision:2});
    expect(standard.racketChoiceV1?.selected).toBe(BASE_RACKET_V1);
    expect(readRacketChoiceV1({...control.racketChoiceV1,version:2},control)).toBeUndefined();
    expect(readRacketChoiceV1({...control.racketChoiceV1,seq:1},control)).toBeUndefined();
  });

  it('requires one explicit isolated local route flag', () => {
    const q = new URLSearchParams('racketChoice1=1');
    expect(racketChoiceEnabled('/playtest','localhost',q)).toBe(true);
    expect(racketChoiceEnabled('/playtest','example.com',q)).toBe(false);
    expect(racketChoiceEnabled('/convergence/cup','localhost',q)).toBe(false);
    expect(racketChoiceEnabled('/playtest','localhost',new URLSearchParams('racketChoice1=1&racketChoice1=0'))).toBe(false);
  });

  it('only allows the deeper models on a new earned V2 offer and with explicit pilot authority', () => {
    const old = offer();
    const deeper = awardRacketChoiceV1(before, after, 2, recordId, 2);
    expect(deeper.racketChoiceV1).toEqual({version:2,issuedUnder:'integrated-rpg-v5',caseIndex:0,seq:2,matchId:recordId});
    expect(readRacketChoiceV1({...old.racketChoiceV1,version:2},old)).toBeUndefined();
    expect(racketModelsV1(true)).toEqual([BASE_RACKET_V1,CONTROL_RACKET_V1,POWER_RACKET_V1]);
    expect(racketModelsV1(true,2)).toEqual([BASE_RACKET_V1,CONTROL_RACKET_V2,POWER_RACKET_V2]);
    const select = {model:POWER_RACKET_V2,revision:2};
    expect(chooseRacketV1(old,TEST_REVIEW,select,true,true)).toBe(old);
    expect(chooseRacketV1(deeper,TEST_REVIEW,select,true)).toBe(deeper);
    expect(chooseRacketV1(deeper,TEST_REVIEW,select,false,true)).toBe(deeper);
    expect(isLiveRacketVariantV1(POWER_RACKET_V2,true)).toBe(false);
    expect(isLiveRacketVariantV1(POWER_RACKET_V2,true,true)).toBe(true);
    const applied=chooseRacketV1(deeper,TEST_REVIEW,select,true,true);
    expect(applied.racketChoiceV1?.selected).toBe(POWER_RACKET_V2);
    expect(applied.cases).toBe(after.cases);
    expect(applied.owned).toBe(after.owned);
    expect(applied.equipped).toBe(after.equipped);
    expect(applied.ppHalf).toBe(after.ppHalf);
    expect(readRacketChoiceV1(JSON.parse(JSON.stringify(applied.racketChoiceV1)),applied)).toEqual(applied.racketChoiceV1);
    expect(readRacketChoiceV1({...applied.racketChoiceV1,version:1},applied)).toBeUndefined();
    expect(awardRacketChoiceV1(deeper, applied, 2, recordId, 2)).toBe(applied);
    expect(chooseRacketV1(applied,TEST_REVIEW,{model:CONTROL_RACKET_V2,revision:applied.revision},true,true)).toBe(applied);
  });

  it('gives the new choices opposite fixed redistributions without touching legacy vectors', () => {
    expect(racketVariantDelta(CONTROL_RACKET_V1)).toEqual({power:-20,agility:0,control:20});
    expect(racketVariantDelta(POWER_RACKET_V1)).toEqual({power:20,agility:0,control:-20});
    expect(racketVariantDelta(CONTROL_RACKET_V2)).toEqual({power:-60,agility:0,control:60});
    expect(racketVariantDelta(POWER_RACKET_V2)).toEqual({power:60,agility:0,control:-60});
    expect(archiveBonus({racket:BASE_RACKET_V1})).toEqual({power:.9,agility:.25,control:.85});
  });
});
const TEST_REVIEW = {caseIndex:0,seq:2,matchId:recordId} as const;
