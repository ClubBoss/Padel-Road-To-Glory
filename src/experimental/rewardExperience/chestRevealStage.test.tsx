import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';
import { localCareerUrl } from '../../../scripts/local-career-profile.mjs';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, expect, it, vi } from 'vitest';
import { archivePurchaseAllowed, buyArchiveCase, freshArchive, initEquipmentMastery, type ArchiveCase, type ArchiveProgress } from '../bplus/archive';
import { masteryChest } from '../bplus/equipmentMastery';
import { createArchiveCareer } from '../v10g/sportFirst';
import { canPlayChampion, lockDeltaTactic, prepareDeltaMatch, settleDeltaMatch } from '../w19/deltaEngine';
import { ReceiptDraws } from '../waveX2/GearDecision';
import { ChestRevealStage, isPaidChestRevealFresh, paidChestRevealRequest, paidCaseRevealPages } from './ChestRevealStage';

afterEach(() => vi.unstubAllGlobals());

const t = (en:string) => en;
const id = '1:shoes:common';
const repeated:ArchiveCase = {tier:1,kind:'sport',seq:4,draws:[{id,duplicate:true}],cashCents:25,ppHalf:-24,
  masteryChest:masteryChest(1,false,99)};
const purchased:ArchiveCase = {...repeated,draws:[{id,duplicate:false}]};
function stage(receipt:ArchiveCase, archive:ArchiveProgress, fresh:boolean, ru=false) {
  const local = (en:string,russian:string)=>ru?russian:en;
  return renderToStaticMarkup(<ChestRevealStage receipt={receipt} archive={archive} title={local('Equipment case','Кейс снаряжения')} fresh={fresh} ru={ru} t={local}>
    <ReceiptDraws receipt={receipt} archive={archive} equipped={{}} ru={ru} t={local} compact />
    <button>Next</button>
  </ChestRevealStage>);
}

it('uses exact persisted purchase evidence after real earned PP, not a pending, stale or foreign receipt', () => {
  const request={kind:'sport'} as const;
  let state=initEquipmentMastery(createArchiveCareer(1796800400000,'sport-stable'));
  expect(paidChestRevealRequest(state,request,1)).toBeUndefined();
  for(let i=0;i<160 && state.archive!.ppHalf<48;i++) {
    state=settleDeltaMatch(lockDeltaTactic(prepareDeltaMatch(state,canPlayChampion(state),'balanced'),'balanced'),'balanced');
  }
  expect(archivePurchaseAllowed(state,1,request,state.archive!.revision)).toBe(true);
  const pending=paidChestRevealRequest(state, request, 1);
  const committed=buyArchiveCase(state,1,request,state.archive!.revision);
  const receipt=committed.archive!.cases.at(-1)!;
  expect(isPaidChestRevealFresh(state,pending,receipt)).toBe(false);
  expect(isPaidChestRevealFresh(committed,pending,receipt)).toBe(true);
  expect(isPaidChestRevealFresh(committed,undefined,receipt)).toBe(false);
  expect(isPaidChestRevealFresh(committed,pending,{...receipt})).toBe(false);
  const second=buyArchiveCase(committed,1,request,committed.archive!.revision);
  expect(second).not.toBe(committed);
  expect(isPaidChestRevealFresh(second,pending,second.archive!.cases.at(-1))).toBe(false);
  expect(isPaidChestRevealFresh({...committed,athlete:{...committed.athlete,createdAtMs:42}},pending,receipt)).toBe(false);
});

it('keeps amounts and Continue immediately available, with exact fresh versus restored and reduced-motion states', () => {
  const receipts=[purchased,{...repeated}];
  const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,cases:receipts,owned:[id]};
  vi.stubGlobal('window',{location:{search:''},matchMedia:()=>({matches:true})});
  const opening=stage(receipts[1]!,archive,true);
  expect(opening).toContain('data-chest-phase="anticipation"');
  expect(opening).toContain('rx-chest-skip');
  expect(opening).toContain('data-outcome="promoted"');
  expect(opening).toContain('<button>Next</button>');
  expect(opening.match(/Guaranteed chest Cash/g)).toHaveLength(1);
  expect(opening.match(/Case price: 12 PP/g)).toHaveLength(1);
  expect(stage(receipts[1]!,archive,false)).not.toContain('rx-chest-skip');
  expect(stage({...receipts[1]!},archive,true)).not.toContain('rx-chest-skip');
  vi.stubGlobal('window',{location:{search:''},matchMedia:()=>({matches:false})});
  const staticRu=stage(receipts[1]!,archive,true,true);
  expect(staticRu).toContain('data-chest-phase="revealed"');
  expect(staticRu).not.toContain('rx-chest-skip');
  expect(staticRu).toContain('Гарантированные деньги из кейса');
});

it('never labels a historic compensated duplicate as Merge and never retroactively promotes a dated receipt', () => {
  const old:ArchiveCase={...repeated,masteryChest:undefined,ppHalf:0};
  const cases=[purchased,...Array.from({length:11},()=>({...repeated}))];
  const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,cases,owned:[id]};
  const history=stage(old,archive,false);
  expect(history).not.toContain('data-outcome="promoted"');
  expect(history).not.toContain('Guaranteed chest Cash');
  expect(history).not.toContain('Merge Copy');
  expect(stage(cases[2]!,archive,false)).toContain('data-outcome="progress"');
  expect(stage(cases[11]!,archive,false)).toContain('No additional sporting power');
  const plain=renderToStaticMarkup(<ChestRevealStage enabled={false} receipt={old} ru={false} t={t} title="Disabled"><button>Original</button></ChestRevealStage>);
  expect(plain).toBe('<button>Original</button>');
});

it('promotes the actual single receipt to a visual prize, not a copied payout or guessed level', () => {
  const cases=[purchased,{...repeated}, {...repeated}, {...repeated}];
  const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,cases,owned:[id]};
  vi.stubGlobal('window',{location:localCareerUrl({profile:'full',unifiedAlpha:true}),matchMedia:()=>({matches:false})});
  const promoted=stage(cases[3]!,archive,false);
  expect(promoted).toContain('data-prize-spotlight="true"');
  expect(promoted.match(/data-model="1:shoes:common"/g)).toHaveLength(1);
  expect(promoted.match(/Guaranteed chest Cash/g)).toHaveLength(1);
  expect(promoted).toContain('4% → +7%');
  expect(promoted).toContain('data-current="true">III');
  expect(promoted).toContain('<button>Next</button>');
  expect(promoted).not.toContain('rx-chest-skip');
  expect(stage(cases[2]!,archive,false)).not.toContain('rx-merge-level-track');
});


it('shows the local B chest as already credited only for the matching saved receipt', () => {
  const archive:ArchiveProgress={...freshArchive('sport-stable'),cases:[purchased]};
  vi.stubGlobal('window',{location:{pathname:'/playtest',hostname:'localhost',search:'?visualPilot1=1'},matchMedia:()=>({matches:false})});
  for(const ru of [false,true]) {
    const local=(en:string, russian:string)=>ru?russian:en;
    const render=(variant:1|2, receipt:ArchiveCase)=>renderToStaticMarkup(
      <CollectionMasteryProvider value={{variant,record:earnedRecord('test',undefined)}}>
        <ChestRevealStage receipt={receipt} archive={archive} title="Case" ru={ru} t={local}><button>Next</button></ChestRevealStage>
      </CollectionMasteryProvider>);
    const html=render(2,purchased);
    expect(html).toContain('data-premium-chest-pilot="true"');
    expect(html).toContain(ru?'Уже начислено':'Already credited');
    expect(html.match(/<button>Next<\/button>/g)).toHaveLength(1);
    expect(render(2,{...purchased})).not.toContain('data-premium-chest-pilot');
    expect(render(1,purchased)).not.toContain('data-premium-chest-pilot');
  }
});

it('lets a single saved case item tell its outcome without duplicating its badge or payout', () => {
  const archive:ArchiveProgress={...freshArchive('sport-stable'),cases:[purchased],owned:[id]};
  const url=localCareerUrl({profile:'full',unifiedAlpha:true});
  vi.stubGlobal('window',{location:new URL(url.href + '&visualPilot1=1'),matchMedia:()=>({matches:false})});
  const html=renderToStaticMarkup(<CollectionMasteryProvider value={{variant:2,record:earnedRecord('test',undefined)}}>
    <ChestRevealStage receipt={purchased} archive={archive} title="Sport case" ru={false} t={t} compact>
      <ReceiptDraws receipt={purchased} archive={archive} equipped={{}} ru={false} t={t} compact />
    </ChestRevealStage>
  </CollectionMasteryProvider>);
  expect(html).toContain('data-prize-spotlight="true"');
  expect(html).toContain('data-premium-chest-pilot="true"');
  expect(html).not.toContain('rx-outcome-tag');
  expect(html).toContain('New gear');
  expect(html).toContain('Case price: 12 PP');
  expect(html.match(/Guaranteed chest Cash/g)).toHaveLength(1);
});


it('shows a historic paid receipt as a settled Court Noir summary rather than replaying a reward or spend',()=>{
  const archive:ArchiveProgress={...freshArchive('sport-stable'),equipmentMastery:1,cases:[purchased],owned:[id]};
  const html=renderToStaticMarkup(<ChestRevealStage receipt={purchased} archive={archive} title="Sport case" ru={false} t={t} compact courtNoirPaid fresh={false}>
    <ReceiptDraws receipt={purchased} archive={archive} equipped={{}} ru={false} t={t} compact />
    <button>Compare purchased gear</button>
  </ChestRevealStage>);
  expect(html).toContain('data-testid="cn-paid-receipt"');
  expect(html).toContain('data-page="summary"');
  expect(html).not.toContain('cn-paid-skip');
  expect(html).toContain('Case price: 12 PP');
  expect(html.match(/Guaranteed chest Cash/g)).toHaveLength(1);
  expect(html).toContain('Compare purchased gear');
});

it('sequences the actual paid draw, gross Cash and bonus PP rather than the net payment',()=>{
  const receipt:ArchiveCase={...purchased,ppHalf:-14,masteryChest:{...purchased.masteryChest!,bonusPpHalf:10,pricePpHalf:24}};
  expect(paidCaseRevealPages(receipt)).toEqual([{kind:'item',index:0},{kind:'cash',amount:25},{kind:'pp',amount:10},{kind:'summary'}]);
  expect(paidCaseRevealPages({...receipt,masteryChest:{...receipt.masteryChest!,bonusPpHalf:0},ppHalf:-24})).toEqual([{kind:'item',index:0},{kind:'cash',amount:25},{kind:'summary'}]);
});
