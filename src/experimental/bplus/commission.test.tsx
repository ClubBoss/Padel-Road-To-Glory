import { expect, it } from 'vitest';
import { refundIncCash } from '../../core/economy/ledger';
import { renderToStaticMarkup } from 'react-dom/server';
import { archiveModel, commissionAllowed, commissionArchiveModel, commissionOptions, commissionPrice, validArchive, type ModelId } from './archive';
import { CollectionPanel } from '../waveX2/CollectionPanel';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';
import type { DeltaState } from '../w19/deltaEngine';
import { masteryCopies } from './equipmentMastery';
import { legendaryDryCases, archivePurchaseAllowed, buyArchiveCase } from './archive';
import { MemoryAuthority } from '../liveSettlement/authority';
import { rawBindsEconomyPilot } from '../liveSettlement/candidateSave';
import { newGame } from '../../../scripts/economy-pilot/playable';
import { BASE_SEED } from '../../../scripts/economy-pilot/trace';
import { playCareer } from '../../../scripts/economy-pilot/playable';

async function at(sets: number, profile: 'rpg3' | 'challenger' = 'rpg3',commission=true) {
  let last: DeltaState | undefined;
  await playCareer(BASE_SEED, 'returning', profile, sets, 'mixed', async (save, n) => { if (n === sets) last = save.delta; }, [sets], .6, 'top',undefined,commission);
  return last!;
}
const rich = (s: DeltaState, cents: number): DeltaState => ({ ...s, athlete: { ...s.athlete, economy: { ...s.athlete.economy,
  cashCents: s.athlete.economy.cashCents + cents, lifetimeEarnedCents: s.athlete.economy.lifetimeEarnedCents + cents } } });

it('commissions a chosen missing model for Cash after the Crown in 3.0 only, and the save replays', async () => {
  const crowned = await at(300);
  expect(crowned.cleared).toBe(4);
  const options = commissionOptions(crowned);
  expect(options.length).toBeGreaterThan(0);
  expect(options.every(id => archiveModel(id).grade !== 'legendary' && !crowned.archive!.owned.includes(id))).toBe(true);
  const id = options.find(id=>commissionAllowed(crowned,id,crowned.archive!.revision))!, price = commissionPrice(id);
  expect([1, 2, 3, 4].map(t => commissionPrice((t+':racket:common') as ModelId))).toEqual([150_000, 300_000, 600_000, 1_200_000]);
  expect(commissionPrice('1:racket:rare')).toBe(300_000);expect(commissionPrice('1:racket:epic')).toBe(600_000);
  const s = crowned; // Actual reducer-earned Cash. No grant for the purchase.
  const before = s.athlete.economy;
  const after = commissionArchiveModel(s, id, s.archive!.revision);
  expect(after.archive!.owned).toContain(id);
  expect(after.athlete.economy.cashCents).toBe(before.cashCents - price);
  expect(after.athlete.economy.lifetimeSpentCents).toBe(before.lifetimeSpentCents + price);
  expect(after.archive!.ppHalf).toBe(s.archive!.ppHalf);
  expect(after.archive!.dry).toEqual(s.archive!.dry);
  expect(after.archive!.cases.at(-1)).toMatchObject({ kind: 'commission', model: id, paidCents: price, ppHalf: 0, cashCents: 0 });
  expect(legendaryDryCases(after.archive!,4)).toBe(legendaryDryCases(s.archive!,4));
  expect(masteryCopies(after.archive!.cases)).toEqual(masteryCopies(s.archive!.cases));
  expect(validArchive(after)).toBe(true);
  // Actual durable infrastructure refund (not commission refund): net principal
  // falls with lifetime spend, leaving the exact commission debit disjoint.
  const auth=after.athlete.economy.incAuthority!;
  const refunded=refundIncCash(after.athlete.economy,auth.spentCents-auth.refundedCents,'commission-regression-refund');
  expect(refunded.applied).toBe(true);
  expect(validArchive({...after,athlete:{...after.athlete,economy:refunded.ledger}})).toBe(true);
  const beforeAuth=before.incAuthority!;
  const beforeRefund=refundIncCash(before,beforeAuth.spentCents-beforeAuth.refundedCents,'base-rpg3-refund');
  const baseArchive={...s.archive!};delete baseArchive.cashCommissionV1;
  expect(beforeRefund.applied).toBe(true);
  expect(validArchive({...s,archive:baseArchive,athlete:{...s.athlete,economy:beforeRefund.ledger}})).toBe(true);
  const eligible=[1,2,3,4].find(t=>archivePurchaseAllowed(s,t as 1,{kind:'sport'},s.archive!.revision)) as 1|undefined;
  if(eligible){
    const original=buyArchiveCase(s,eligible,{kind:'sport'},s.archive!.revision).archive!.cases.at(-1)!;
    const alternative=buyArchiveCase(after,eligible,{kind:'sport'},after.archive!.revision).archive!.cases.at(-1)!;
    expect(alternative.masteryChest).toEqual(original.masteryChest);expect(alternative.cashCents).toBe(original.cashCents);expect(alternative.ppHalf).toBe(original.ppHalf);
  }
  expect(deserializeDelta(serializeDelta(after))).not.toBeNull();
  // Stale revision, owned model, Legendary, insufficient Cash: refused unchanged.
  expect(commissionArchiveModel(after, id, s.archive!.revision)).toBe(after);
  expect(commissionArchiveModel(after, options[1]!, s.archive!.revision)).toBe(after);
  const legendary = '4:racket:legendary' as ModelId;
  expect(commissionAllowed(rich(crowned, 9_000_000), legendary, crowned.archive!.revision)).toBe(false);
  const poor = { ...crowned, athlete: { ...crowned.athlete, economy: { ...crowned.athlete.economy, cashCents: 0 } } };
  expect(commissionArchiveModel(poor, id, poor.archive!.revision)).toBe(poor);
  // Tampered receipts fail replay.
  const tampered = (patch: object) => ({ ...after, archive: { ...after.archive!, cases: [...after.archive!.cases.slice(0, -1), { ...after.archive!.cases.at(-1)!, ...patch }] } });
  expect(validArchive(tampered({ paidCents: 1 }) as DeltaState)).toBe(false);
  expect(validArchive(tampered({txSeq:1}) as DeltaState)).toBe(false);
  expect(validArchive({...after,athlete:{...after.athlete,economy:before}})).toBe(false);
  expect(validArchive(tampered({ model: '4:racket:legendary', draws: [{ id: '4:racket:legendary', duplicate: false }] }) as DeltaState)).toBe(false);
  expect(validArchive({ ...after, archive: { ...after.archive!, incremental3V1: undefined } } as DeltaState)).toBe(false);
  // Not before the Crown, not in other profiles.
  const early = await at(5);
  expect(commissionOptions(rich(early, 9_000_000))).toEqual([]);
  const base={...after,archive:{...after.archive!,cashCommissionV1:undefined}};
  expect(commissionOptions(base)).toEqual([]);expect(validArchive(base)).toBe(false);
  expect(commissionOptions({...s,archive:{...s.archive!,duplicateFocusV1:1}})).toEqual([]);
  // The Gear collection offers it on a selected missing model, EN and RU.
  const panel = (st: DeltaState, ru: boolean) => renderToStaticMarkup(<CollectionPanel living state={st} ru={ru} t={(en, r) => ru ? r : en}
    disabled={false} onEquip={() => undefined} onCommission={() => undefined} initialOpen initialPicked={id}/>);
  expect(panel(s, false)).toMatch(/data-testid="wx-col-commission"[^>]*>Commission for \$[\d,.]+/);
  expect(panel(s, false)).toContain('No case, no chance');
  const setView = renderToStaticMarkup(<CollectionPanel living state={s} ru={false} t={en => en} disabled={false} onEquip={() => undefined}
    onCommission={() => undefined} initialOpen initialView="set" initialPicked={id}/>);
  expect(setView).toMatch(/Commission: choose a missing non-Legendary model here from \$[\d,.]+ of earned Cash \(\d+ left\)/);
  expect(panel(s, true)).toContain('Заказать за');
  expect(panel(poor, false)).toMatch(/more Cash needed/);
  expect(panel(after,false)).toContain('Commissioned with Cash');
  expect(renderToStaticMarkup(<CollectionPanel living state={s} ru={false} t={en => en} disabled={false} onEquip={() => undefined} initialOpen initialPicked={id}/>))
    .not.toContain('wx-col-commission');
}, 300_000);

it('binds the new marker to a separate candidate, never base RPG3 or duplicate focus',async()=>{
  const auth=new MemoryAuthority(),candidate=await newGame(auth,'rpg3',false,true).open(BASE_SEED);
  expect(candidate.save.delta.archive?.cashCommissionV1).toBe(1);
  expect(rawBindsEconomyPilot(candidate.row.payload,'rpg3',false,true)).toBe(true);
  expect(rawBindsEconomyPilot(candidate.row.payload,'rpg3')).toBe(false);
  expect(rawBindsEconomyPilot(candidate.row.payload,'rpg3',true)).toBe(false);
  expect(rawBindsEconomyPilot(candidate.row.payload,'rpg3',true,true)).toBe(false);
  await expect(newGame(auth,'rpg3').open(BASE_SEED)).rejects.toThrow();
  expect(()=>newGame(new MemoryAuthority(),'rpg3',true,true)).toThrow();
});
