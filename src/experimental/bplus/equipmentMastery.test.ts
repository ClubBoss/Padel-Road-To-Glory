import { expect,it } from 'vitest';
import { ARCHIVE_MODELS, ARCHIVE_SLOTS, archiveModel, archiveBonus, archivePurchaseAllowed,buyArchiveCase,
  freshArchive, initEquipmentMastery, type ArchiveLoadout, type ArchiveCase } from './archive';
import { masteryChest, masteryCopies, masteryLevel, masteryLoadoutBonus, masteryRate, upgradeBonus } from './equipmentMastery';
import { createArchiveCareer } from '../v10g/sportFirst';
import { enableExpandedLedgerOnFreshDelta } from '../incrementalV02/ledgerMigration';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { deserializeDelta, serializeDelta } from '../w19/deltaStorage';

it('applies identical thresholds to all eligible model IDs (six slots, all rarities); max surplus is inert',()=>{
  for(const model of ARCHIVE_MODELS){
    const c:ArchiveCase={tier:model.tier,seq:1,kind:'sport',draws:[{id:model.id,duplicate:true}],
      cashCents:25*model.tier,ppHalf:-24*model.tier,masteryChest:masteryChest(model.tier,false,99)};
    const result=Array.from({length:15},()=>c);
    const levels=Array.from({length:16},(_,i)=>masteryLevel(masteryCopies(result.slice(0,i)).get(model.id)??0));
    expect(levels).toEqual([1,2,2,3,3,3,4,4,4,4,5,5,5,5,5,5]);
    expect(masteryCopies([{...c,masteryChest:undefined}]).get(model.id)).toBeUndefined();
    expect(masteryCopies([{...c,draws:[{id:model.id,duplicate:false}]}]).get(model.id)).toBeUndefined();
  }
  expect([0,1,3,6,10,15].map(masteryRate)).toEqual([0,4,7,9,10,10]);
});

it('cap keeps all six highest-tier Common items weaker than all same-tier Rare I and mixed builds in between',()=>{
  const common=Object.fromEntries(ARCHIVE_SLOTS.map(x=>[x,`4:${x}:common`])) as ArchiveLoadout;
  const rare=Object.fromEntries(ARCHIVE_SLOTS.map(x=>[x,`4:${x}:rare`])) as ArchiveLoadout;
  const cases:ArchiveCase[]=Object.values(common).flatMap(id=>Array.from({length:15},()=>({tier:4,seq:1,kind:'sport',
    draws:[{id,duplicate:true}],cashCents:100,ppHalf:-96,masteryChest:masteryChest(4,false,99)})));
  const p={...freshArchive('sport-stable'),equipmentMastery:1 as const,cases};
  const extra=masteryLoadoutBonus(p,common,id=>archiveModel(id).bonus);
  expect(extra).toEqual({power:31,agility:57,control:64});
  const mixed={...common,racket:rare.racket};
  const mixedExtra=masteryLoadoutBonus(p,mixed,id=>archiveModel(id).bonus);
  expect(masteryLoadoutBonus(p,rare,id=>archiveModel(id).bonus)).toEqual({power:0,agility:0,control:0});
  for(const axis of ['power','agility','control'] as const){
    expect(archiveBonus(common)[axis]+extra[axis]/100).toBeLessThan(archiveBonus(rare)[axis]);
    expect(archiveBonus(mixed)[axis]+mixedExtra[axis]/100).toBeGreaterThan(archiveBonus(common)[axis]+extra[axis]/100);
    expect(archiveBonus(mixed)[axis]+mixedExtra[axis]/100).toBeLessThanOrEqual(archiveBonus(rare)[axis]+1e-10);
  }
  expect(upgradeBonus(archiveModel('4:racket:common').bonus,15)).toEqual(upgradeBonus(archiveModel('4:racket:common').bonus,10));
});

it('keeps real seeded earned draws and protection, validates one chest item and gross/net PP and Cash separately',()=>{
  const fresh=enableExpandedLedgerOnFreshDelta(createArchiveCareer(1796800400000,'sport-stable'));
  let old=fresh,trial=initEquipmentMastery(fresh);
  function auto(s:typeof fresh){return settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(s,canPlayChampion(s),'balanced'),'balanced'),'balanced');}
  for(let i=0;i<18;i++){old=auto(old);trial=auto(trial);}
  const a=old.archive!,b=trial.archive!;
  expect(b.cases.map(x=>x.draws)).toEqual(a.cases.map(x=>x.draws));
  expect(b.dry).toEqual(a.dry);
  expect(b.owned).toEqual(a.owned);
  expect(b.cases.length).toBeGreaterThan(1);
  expect(b.cases.every(x=>x.draws.length===1 && x.cashCents===25*x.tier && x.masteryChest?.pricePpHalf===0 &&
    [0,6*x.tier,14*x.tier].includes(x.masteryChest.bonusPpHalf) && x.ppHalf===x.masteryChest.bonusPpHalf)).toBe(true);
  expect(deserializeDelta(serializeDelta(trial))).toEqual(trial);
  expect(archivePurchaseAllowed(trial,1,{kind:'sport'},b.revision)).toBe(true);
  const bought=buyArchiveCase(trial,1,{kind:'sport'},b.revision),c=bought.archive!.cases.at(-1)!;
  expect(c).toMatchObject({cashCents:25,masteryChest:{pricePpHalf:24}});
  expect(c.ppHalf).toBe(c.masteryChest!.bonusPpHalf-24);
  expect(bought.archive!.ppHalf).toBeLessThan(b.ppHalf);
  expect(deserializeDelta(serializeDelta(bought))).toEqual(bought);
  expect(initEquipmentMastery(old)).toBe(old);
  expect(deserializeDelta(serializeDelta({...bought,archive:{...bought.archive!,cases:bought.archive!.cases.map((entry,idx)=>
    idx===b.cases.length?{...entry,cashCents:0}:entry)}}))).toBeNull();
});
