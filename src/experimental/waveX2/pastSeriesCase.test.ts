import { describe, it, expect } from 'vitest';
import { ARCHIVE_MODELS } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { applyPastSeriesCase, pastSeriesCaseEnabled, pastSeriesCaseQuote, readPastSeriesReceipt } from './pastSeriesCase';

function fixture() {
  const career = createArchiveCareer(924579, 'sport-stable');
  return {...career, cleared:2, matchSeq:10, archive:{...career.archive!,revision:14,ppHalf:72}};
}

describe('earlier-series cases use the existing archive transaction',()=>{
  it('gates the experiment to one exact positive flag on the playtest surface',()=>{
    expect(pastSeriesCaseEnabled('/playtest','?pastSeriesCase=1')).toBe(true);
    for (const unsafe of ['offline','localoffline','proof','entry','savekey']) {
      expect(pastSeriesCaseEnabled('/playtest','?pastSeriesCase=1&'+unsafe+'=1')).toBe(false);
    }
    for(const pair of [['/playtest',''],['/playtest','?pastSeriesCase=0'],['/playtest','?pastSeriesCase=1&pastSeriesCase=1'],['/delta','?pastSeriesCase=1']]) {
      expect(pastSeriesCaseEnabled(pair[0]!,pair[1]!)).toBe(false);
    }
  });
  it('quotes the old tier and exact balance, then independently recognizes the signed one-time receipt',()=>{
    const before=fixture();
    const quote=pastSeriesCaseQuote(before,1)!;
    expect(quote).toMatchObject({tier:1,cost:12,balanceHalf:72,revision:14,matchSeq:10});
    expect(readPastSeriesReceipt(before,quote)).toBeUndefined();
    const after=applyPastSeriesCase(before,quote);
    expect(after.archive).toMatchObject({ppHalf:48,revision:15,eligibleSets:before.archive.eligibleSets});
    expect(after.matchSeq).toBe(before.matchSeq);
    expect(after.cleared).toBe(before.cleared);
    expect(after.archive?.equipped).toEqual(before.archive.equipped);
    expect(readPastSeriesReceipt(JSON.parse(JSON.stringify(after)),quote)).toMatchObject({kind:'sport',tier:1,ppHalf:-24,seq:10});
    expect(applyPastSeriesCase(after,quote)).toBe(after);
  });
  it('keeps existing duplicate compensation and does not manufacture collection progress',()=>{
    const before=fixture();
    before.archive.owned=ARCHIVE_MODELS.map(model=>model.id);
    const quote=pastSeriesCaseQuote(before,1)!;
    const after=applyPastSeriesCase(before,quote);
    const receipt=readPastSeriesReceipt(after,quote)!;
    expect(receipt.draws[0]?.duplicate).toBe(true);
    expect(receipt.cashCents).toBeGreaterThan(0);
    expect(after.athlete.economy.cashCents).toBe(before.athlete.economy.cashCents+receipt.cashCents);
    expect(after.archive?.owned).toEqual(before.archive.owned);
    expect(after.archive?.ppHalf).toBe(48);
    expect(applyPastSeriesCase(after,quote)).toBe(after);
  });
  it('rejects direct current/future tier, no PP, wrong career, changed snapshot, active tour, and stale parallel confirmations',()=>{
    const before=fixture();
    for(const tier of [3,4] as const) expect(pastSeriesCaseQuote(before,tier)).toBeUndefined();
    expect(pastSeriesCaseQuote(fixture(),2)?.cost).toBe(24);
    expect(pastSeriesCaseQuote({...before,archive:{...before.archive,ppHalf:23}},1)).toBeUndefined();
    const quote = pastSeriesCaseQuote(before,1)!;
    const otherTierPurchase = applyPastSeriesCase(before,pastSeriesCaseQuote(before,2)!);
    for(const changed of [
      {...before,archive:{...before.archive,revision:15}},
      {...before,archive:{...before.archive,ppHalf:70}},
      {...before,matchSeq:11},
      {...before,cleared:3},
      {...before,athlete:{...before.athlete,createdAtMs:924580}},
      {...before,draft:{} as NonNullable<typeof before.draft>},
      {...before,tour:{active:{}} as NonNullable<typeof before.tour>},
      otherTierPurchase,
    ]) expect(applyPastSeriesCase(changed,quote)).toBe(changed);
    expect(readPastSeriesReceipt(otherTierPurchase,quote)).toBeUndefined();
    expect(applyPastSeriesCase(before,{...quote,cost:1})).toBe(before);
  });
});

it('confirms the genuine 1 PP pilot refund after deducting the full 12 PP price, with no duplicate commit',()=>{
  let verified=false, zero=false;
  for(let seed=1;seed<=64 && !(verified&&zero);seed++){
    const baseline=fixture();
    // Same scoped transaction fixture as the legacy quote tests, using its real seeded draw.
    const before={...baseline,athlete:{...baseline.athlete,createdAtMs:seed},
      archive:{...baseline.archive,equipmentMastery:1 as const}};
    const quote=pastSeriesCaseQuote(before,1)!;
    const after=applyPastSeriesCase(before,quote);
    const receipt=after.archive?.cases.at(-1);
    if(receipt?.masteryChest?.bonusPpHalf===0){
      expect(quote.cost).toBe(12);
      expect(receipt).toMatchObject({cashCents:25,ppHalf:-24,masteryChest:{pricePpHalf:24,bonusPpHalf:0}});
      expect(readPastSeriesReceipt(after,quote)).toEqual(receipt);
      expect(after.archive?.ppHalf).toBe(48);
      zero=true;
      continue;
    }
    if(receipt?.masteryChest?.bonusPpHalf!==2)continue;
    expect(after.archive?.ppHalf).toBe(50);
    expect(readPastSeriesReceipt(after,quote)).toEqual(receipt);
    expect(receipt).toMatchObject({cashCents:25,ppHalf:-22,masteryChest:{pricePpHalf:24,bonusPpHalf:2}});
    expect(applyPastSeriesCase(after,quote)).toBe(after);
    expect(readPastSeriesReceipt({...after,archive:{...after.archive!,ppHalf:48}},quote)).toBeUndefined();
    expect(readPastSeriesReceipt({...after,archive:{...after.archive!,ppHalf:52,
      cases:[{...receipt,ppHalf:-20,masteryChest:{...receipt.masteryChest,bonusPpHalf:4}}]}},quote)).toBeUndefined();
    expect(readPastSeriesReceipt({...after,archive:{...after.archive!,
      cases:[{...receipt,masteryChest:undefined}]}},quote)).toBeUndefined();
    verified=true;
  }
  expect({verified,zero}).toEqual({verified:true,zero:true});
});
