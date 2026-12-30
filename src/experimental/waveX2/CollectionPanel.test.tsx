import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { ARCHIVE_MODELS, equipArchiveModel, type ModelId } from '../bplus/archive';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { applyPastSeriesCase, pastSeriesCaseQuote, readPastSeriesReceipt } from './pastSeriesCase';
import { PastSeriesCasePanel } from './PastSeriesCasePanel';
import { CollectionPanel, collectionCompareReturnTarget, revealGearCollection } from './CollectionPanel';

const owned = '1:racket:rare';
const missing = '1:racket:epic';
const locked = '2:racket:common';
const fresh = createArchiveCareer(1796800400000, 'sport-stable');
// Synthetic authored ownership only. Match preparation uses the actual engine.
const inventory = { ...fresh, archive: { ...fresh.archive!, owned: [...fresh.archive!.owned, owned] as NonNullable<typeof fresh.archive>['owned'] } };
const prepared = prepareDeltaMatch(inventory, false, 'balanced');
const equipTag = (html: string) => html.match(/<button\b[^>]*data-testid="wx-col-equip"[^>]*>/)?.[0];

describe.each([false, true])('CollectionPanel living=%s', living => {
  it.each([false, true])('describes only real match locks, ru=%s', ru => {
    const model = (state: typeof fresh, picked: Parameters<typeof CollectionPanel>[0]['initialPicked'] = owned, disabled = false) =>
      renderToStaticMarkup(<CollectionPanel reveal living={living} state={state} ru={ru} disabled={disabled}
        t={(en, local) => ru ? local : en} onEquip={() => {}} initialOpen initialPicked={picked} />);
    const reason = ru ? 'Завершите или отмените сет, чтобы сменить экипировку.' : 'Finish or cancel this set before changing gear.';
    expect(prepared.draft).toBeTruthy();
    const waiting = model(prepared);
    expect(equipTag(waiting)).toMatch(/\bdisabled=""/);
    expect(waiting).toContain(reason);

    const available = model(inventory);
    expect(equipTag(available)).toBeDefined();
    expect(equipTag(available)).not.toContain('disabled');
    expect(available).not.toContain(reason);
    const globallyDisabled = model(inventory, owned, true);
    expect(equipTag(globallyDisabled)).toMatch(/\bdisabled=""/);
    expect(globallyDisabled).not.toContain(reason);

    const equipped = equipArchiveModel(inventory, owned, inventory.archive.revision);
    expect(equipped.archive?.equipped.racket).toBe(owned);
    for (const html of [model(prepared, missing), model(prepared, locked), model(prepareDeltaMatch(equipped, false, 'balanced'))]) {
      expect(equipTag(html)).toBeUndefined();
      expect(html).not.toContain(reason);
    }
  });
});

it('keeps the distinct genuine source class of an owned item when it is later drawn as a duplicate', () => {
  // Receipt shape/IDs from the recorded first win (overgrip) and Coastal title (jersey).
  const grip = '1:overgrip:rare';
  const jersey = '3:jersey:rare';
  const state: typeof fresh = {...fresh, cleared:3, archive:{...fresh.archive!, owned:[grip,jersey], equipped:{overgrip:grip}, cases:[
    {kind:'earned',milestone:'milestone:first-win',seq:1,tier:1,draws:[{id:grip,duplicate:false}],ppHalf:0,cashCents:0},
    {kind:'earned',milestone:'milestone:title:3',seq:13,tier:3,draws:[{id:jersey,duplicate:false}],ppHalf:0,cashCents:0},
    {kind:'sport',seq:13,tier:3,draws:[{id:jersey,duplicate:true}],ppHalf:0,cashCents:0},
  ]}};
  const render = (model: typeof grip | typeof jersey, ru = false, s = state) => renderToStaticMarkup(<CollectionPanel
    reveal living initialOpen initialPicked={model} state={s} ru={ru} t={(en,local)=>ru?local:en} disabled={false} onEquip={()=>{}} onSeeCases={()=>{}} />);
  expect(render(grip)).toContain('From your first-win case');
  expect(equipTag(render(grip))).toBeUndefined();
  expect(render(jersey,true)).toContain('Из кейса за клубный титул');
  expect(equipTag(render(jersey,true))).toBeDefined();
  expect(render(jersey,false,{...state,archive:{...state.archive!,owned:[grip]}})).not.toContain('wx-col-source');
  expect(render(jersey,false,{...state,archive:{...state.archive!,cases:state.archive!.cases.slice(2)}})).not.toContain('wx-col-source');
});

it('distinguishes an owned-series slot from a new basic-set slot, even when the new model is a possible equipment improvement', () => {
  const jersey = '3:jersey:common';
  const rare = '3:jersey:rare';
  const shoes = '3:shoes:common';
  const wrist = '3:wristband:rare';
  // Coastal archive snapshot shape; projected models are not owned or guaranteed draws.
  const s: typeof fresh = {...fresh, cleared:2, archive:{...fresh.archive!,
    owned:[jersey,shoes], equipped:{jersey}}};
  const render = (state = s, model: Parameters<typeof CollectionPanel>[0]['initialPicked'] = rare, ru = false) =>
    renderToStaticMarkup(<CollectionPanel reveal living initialOpen initialPicked={model} state={state}
      ru={ru} t={(en,local)=>ru?local:en} disabled={false} onEquip={()=>{}} onSeeCases={()=>{}} />);
  expect(render()).toContain('Basic set: Jersey already covered');
  expect(render()).toContain('Upgrade vs equipped');
  expect(render()).not.toContain('wx-col-equip');
  expect(render(s,wrist,true)).toContain('Базовый набор: первый предмет в слоте «Напульсник» · 2/6 → 3/6');
  expect(render(s,wrist,true)).toContain('Смотреть текущие кейсы') // see-cases is supplied by the live parent
});

it('offers full comparison for owned alternatives without implying that a future draw can be equipped', () => {
  const state: typeof fresh = {...inventory, archive:{...inventory.archive!,owned:[owned,'1:racket:common' as const],
    equipped:{racket:'1:racket:common' as const}}};
  type ParamsForCollection = Parameters<typeof CollectionPanel>[0];
  const render = (model: ParamsForCollection['initialPicked'] = owned, s = state, disabled = false, reviewSlot?: ParamsForCollection['reviewSlot']) => renderToStaticMarkup(<CollectionPanel
    reveal living initialOpen initialPicked={model} state={s} ru={false} t={en=>en} disabled={disabled}
    onEquip={()=>{}} onReviewOwned={()=>{}} reviewSlot={reviewSlot} />);
  expect(render()).toContain('Compare with worn kit');
  expect(render()).toContain('wx-col-equip');
  expect(render(owned,state,false,'shoes')).not.toContain('wx-col-review-owned');
  expect(render(owned,state,false,'racket')).toContain('wx-col-review-owned');
  for (const html of [render(missing),render(locked),render('1:racket:common'),render(owned,state,true),
    render(owned,{...state,draft:{rivalName:'Mia & Leo'}} as typeof state)]) expect(html).not.toContain('wx-col-review-owned');
});

it('returns to the exact collection item opener, falling back to the existing collection summary if it is gone', () => {
  const element = (ready = true) => ({
    isConnected:true,
    getClientRects: () => ready ? [{ width: 10, height: 10 }] : [],
    matches: () => false,
    closest: () => null,
    ownerDocument: {defaultView:{getComputedStyle:()=>({visibility:'visible'})}},
  });
  const summary = element() as unknown as HTMLElement;
  const opener = element() as unknown as HTMLButtonElement;
  expect(collectionCompareReturnTarget(opener, summary)).toBe(opener);
  expect(collectionCompareReturnTarget({...opener,isConnected:false} as HTMLButtonElement, summary)).toBe(summary);
  // An opener inside a closed details stays connected but has no layout box.
  expect(collectionCompareReturnTarget(element(false) as unknown as HTMLButtonElement, summary)).toBe(summary);
  expect(collectionCompareReturnTarget({...opener,matches:()=>true} as unknown as HTMLButtonElement, summary)).toBe(summary);
  expect(collectionCompareReturnTarget(undefined, element(false) as unknown as HTMLElement)).toBeNull();
  expect(collectionCompareReturnTarget(undefined, null)).toBeNull();
});

it('shows only recorded recent gear sources, separates duplicates and hides the panel off flag', () => {
  const s: typeof fresh = {...fresh, archive:{...fresh.archive!,
    owned:[owned], cases:[
      {kind:'earned',milestone:'milestone:first-win',seq:1,tier:1,draws:[{id:owned,duplicate:false}],ppHalf:0,cashCents:0},
      {kind:'sport',seq:2,tier:1,draws:[{id:owned,duplicate:true}],ppHalf:-24,cashCents:100},
    ],
  }};
  const render = (ru:boolean, recordedHistory:boolean) => renderToStaticMarkup(<CollectionPanel reveal living initialOpen
    state={s} ru={ru} t={(en,local)=>ru?local:en} disabled={false} onEquip={()=>{}} recordedHistory={recordedHistory} />);
  expect(render(false,true)).toMatch(/Recent case history.*From a Sport case.*Recorded at set #2.*Duplicate.*From your first-win case.*Recorded at set #1/s);
  expect(render(true,true)).toMatch(/Недавняя история кейсов.*Из спортивного кейса.*Дубликат.*Из кейса за первую победу/s);
  expect(render(false,false)).not.toContain('wx-collection-case-history');
});

it('does not open the generic Equipment collection by default', () => {
  const html = renderToStaticMarkup(<CollectionPanel living reveal state={inventory} ru={false}
    t={en => en} disabled={false} onEquip={() => {}} />);
  expect(html).toContain('wx-collection-summary');
  expect(html).not.toContain('wx-col-view-slot');
});

it('opens only the existing collection shelf and focuses its summary for a keyboard handoff', () => {
  const scroll = vi.fn();
  const focus = vi.fn();
  const summary = { isConnected: true, getClientRects: () => [{ width: 100, height: 44 }],
    matches: () => false, closest: () => null, ownerDocument: { defaultView: { getComputedStyle: () => ({visibility:'visible'}) } },
    scrollIntoView: scroll, focus };
  const details = { open:false, querySelector: (selector:string) => selector === 'summary' ? summary : null };
  const surface = { querySelector: (selector:string) => selector === 'details[data-testid="wx-collection"]' ? details : null } as unknown as HTMLElement;
  revealGearCollection(surface, true);
  expect(details.open).toBe(true);
  expect(scroll).toHaveBeenCalledWith({block:'center', behavior:'instant'});
  expect(focus).toHaveBeenCalledWith({preventScroll:true});
  focus.mockClear();
  details.open = false;
  revealGearCollection(surface, false);
  expect(details.open).toBe(true);
  expect(focus).not.toHaveBeenCalled();
  details.open = false;
  summary.isConnected = false;
  revealGearCollection(surface, true);
  expect(details.open).toBe(false);
});


it('reviews the earlier series without spending, and renders its saved purchase without issuing another',()=>{
  const s = {...fresh,cleared:2,archive:{...fresh.archive!,ppHalf:72,revision:14}};
  const open = vi.fn(async () => undefined);
  const render = (opts: Partial<Parameters<typeof CollectionPanel>[0]> = {}) => renderToStaticMarkup(<CollectionPanel
    living reveal initialOpen initialView="set" initialPicked="1:shoes:common" state={s} ru={false}
    t={(en)=>en} disabled={false} onEquip={()=>{}} openPastSeriesCase={open} {...opts} />);
  const before=render();
  expect(before).toContain('Review Sport case');
  expect(before).toContain('12 PP');
  expect(before).not.toContain('data-testid="wx-past-series-buy"');
  expect(render({initialPicked:'3:shoes:common'})).not.toContain('wx-past-series-case');
  expect(render({initialPicked:'4:shoes:common'})).not.toContain('wx-past-series-case');
  expect(render({openPastSeriesCase:undefined})).not.toContain('wx-past-series-case');
  const after = applyPastSeriesCase(s,pastSeriesCaseQuote(s,1)!);
  const restored = render({state:JSON.parse(JSON.stringify(after))});
  expect(restored).toContain('Latest saved case receipt');
  expect(restored).toContain('data-testid="wx-past-series-receipt"');
  expect(restored).not.toContain('data-testid="wx-past-series-buy"');
  expect(open).not.toHaveBeenCalled();
});

it('opens an eligible earlier item’s exact series review from By Slot, not a purchase or a promise for this item',()=>{
  const state={...fresh,cleared:2,archive:{...fresh.archive!,ppHalf:72,revision:14}};
  const open = vi.fn(async () => undefined);
  const show = (props:Partial<Parameters<typeof CollectionPanel>[0]> = {}) =>
    renderToStaticMarkup(<CollectionPanel living reveal initialOpen initialPicked="1:shoes:common" state={state} ru={false}
      t={en=>en} disabled={false} onEquip={()=>{}} openPastSeriesCase={open} {...props}/>);
  const trigger='data-testid="wx-col-review-past-case"';
  expect(show()).toContain(trigger);
  expect(show()).toContain('12 PP');
  expect(show()).not.toContain('data-testid="wx-past-series-buy"');
  for(const props of [
    {initialPicked:'3:shoes:common' as const}, {initialPicked:'4:shoes:common' as const}, {disabled:true},
    {openPastSeriesCase:undefined},
    {state:{...state,archive:{...state.archive,owned:[...state.archive.owned,'1:shoes:common' as const]}}},
    {state:{...state,archive:{...state.archive,ppHalf:23}}}, {state:prepareDeltaMatch(state,false,'balanced')},
    {state:{...state,tour:{active:{}} as NonNullable<typeof state.tour>}},
  ]) expect(show(props)).not.toContain(trigger);
  const quote=pastSeriesCaseQuote(state,1)!;
  const quoteMarkup=renderToStaticMarkup(<PastSeriesCasePanel state={state} tier={1} disabled={false} ru={false} t={en=>en}
    openCase={open} initialHandoff={{quote,keyboard:true}} />);
  expect(quoteMarkup).toContain('data-testid="wx-past-series-quote"');
  expect(quoteMarkup).toContain('no specific item is guaranteed');
  expect(renderToStaticMarkup(<PastSeriesCasePanel state={state} tier={2} disabled={false} ru={false} t={en=>en}
    openCase={open} initialHandoff={{quote,keyboard:true}} />)).not.toContain('data-testid="wx-past-series-quote"');
  expect(open).not.toHaveBeenCalled();
  const after=applyPastSeriesCase(state,quote);
  const receipt=readPastSeriesReceipt(after,quote)!;
  const draw=receipt.draws[0]!;
  expect(draw.duplicate).toBe(false);
  const restored=JSON.parse(JSON.stringify(after));
  expect(show({state:restored,initialView:'set',initialPicked:draw.id})).toContain(
    `data-testid="wx-col-model-${draw.id}" data-state="owned"`);
  const other=draw.id==='1:shoes:common' ? '1:wristband:epic' : '1:shoes:common';
  expect(show({state:restored,initialView:'set',initialPicked:other})).toContain(
    `data-testid="wx-col-model-${other}" data-state="past"`);
  expect(show({state:restored,initialView:'set',initialPicked:other})).toContain('Latest saved case receipt');
  expect(open).not.toHaveBeenCalled();
});

it('keeps the named past-series purchase target, gives a real reserve option, and distinguishes a finished pool', () => {
  const state={...fresh,cleared:2,archive:{...fresh.archive!,ppHalf:72,revision:14}};
  const open=vi.fn(async () => undefined);
  const keep=vi.fn();
  const quote=pastSeriesCaseQuote(state,1)!;
  const model='1:shoes:common';
  const render = (s=state, target: typeof ARCHIVE_MODELS[number]['id']=model, ru=false) => renderToStaticMarkup(<PastSeriesCasePanel state={s} tier={1}
    disabled={false} ru={ru} t={(en,local)=>ru?local:en} openCase={open} initialHandoff={{quote,keyboard:true,target}}
    onKeepTarget={keep} />);
  const initial=render();
  expect(initial).toContain('data-testid="wx-past-series-target"');
  expect(initial).toContain('You were looking for');
  expect(initial).toContain('data-testid="wx-past-series-keep"');
  expect(initial).toContain('Keep 36 PP');
  expect(initial).toContain('no specific item is guaranteed');
  expect(render(state,model,true)).toContain('Сохранить 36 PP');
  expect(render(state,'2:shoes:common')).not.toContain('data-testid="wx-past-series-target"');
  const complete={...state,archive:{...state.archive,owned:ARCHIVE_MODELS.filter(m=>m.tier===1).map(m=>m.id)}};
  const saturated=render(complete);
  expect(saturated).not.toContain('data-testid="wx-past-series-target"');
  expect(saturated).toContain('No new model remains in this series.');
  expect(open).not.toHaveBeenCalled();
  expect(keep).not.toHaveBeenCalled();
});

describe('real zero-PP path from a missing collection item', () => {
  const earlyWanted = '1:shoes:rare';
  const earlyOwned = '1:shoes:common';
  const lateWanted = '3:shoes:rare';
  const lateOwned = '4:shoes:common';
  const early = {...fresh, archive:{...fresh.archive!,owned:[earlyOwned] as typeof inventory.archive.owned,ppHalf:6}};
  const late={...fresh,cleared:4,archive:{...fresh.archive!,owned:[earlyOwned,lateOwned] as typeof inventory.archive.owned,ppHalf:226,
    equipped:{shoes:earlyOwned} as typeof inventory.archive.equipped}};
  const inspect = (state: typeof fresh, model:Parameters<typeof CollectionPanel>[0]['initialPicked'], opt:Partial<Parameters<typeof CollectionPanel>[0]>={})=> {
    const review = vi.fn();
    const equip=vi.fn();
    const buy=vi.fn();
    const html = renderToStaticMarkup(<CollectionPanel initialOpen initialPicked={model} living reveal state={state}
      ru={false} t={x=>x} disabled={false} onEquip={equip} onReviewOwned={review} openPastSeriesCase={buy} {...opt}/>);
    expect(review).not.toHaveBeenCalled();
    expect(equip).not.toHaveBeenCalled();
    expect(buy).not.toHaveBeenCalled();
    return html;
  };
  it('opens real owned comparison even before a case is affordable, and does not fake an equip or a draw',()=>{
    const html=inspect(early,earlyWanted);
    expect(html).toContain(`data-testid="wx-col-use-owned" data-model="${earlyOwned}"`);
    expect(html).toContain('Compare owned option');
    expect(html).toContain('0 PP');
    expect(html).not.toContain('data-testid="wx-col-equip"');
  });
  it('shows the actual later owned improvement alongside the original legal case path',()=>{
    const html=inspect(late,lateWanted);
    const match = html.match(/data-testid="wx-col-use-owned" data-model="[^"]+"/)?.[0];
    expect(match).toBe(`data-testid="wx-col-use-owned" data-model="${lateOwned}"`);
    expect(html).toContain('data-testid="wx-col-review-past-case"');
    expect(html).toContain('36 PP'); // unchanged tier-3 price
    expect(html).not.toContain('data-testid="wx-past-series-buy"');
  });
  it('never substitutes a future, weaker, tuned-racket or frozen item',()=>{
    const eq={...late,archive:{...late.archive,equipped:{shoes:lateOwned} as typeof late.archive.equipped}};
    const tuned={...late,archive:{...late.archive,owned:['1:racket:common'] as typeof late.archive.owned,
      racketChoiceV1:{} as NonNullable<typeof late.archive.racketChoiceV1>}};
    for (const html of [inspect(early,'2:shoes:common'),inspect(eq,lateWanted),inspect(tuned,'2:racket:common'),
      inspect(early,earlyWanted,{reviewSlot:'shorts'}),inspect(early,earlyWanted,{disabled:true}),
      inspect(prepareDeltaMatch(early,false,'balanced'),earlyWanted)]) expect(html).not.toContain('data-testid="wx-col-use-owned"');
  });
});

it.each([false, true])('keeps racket and grip independent from apparel coverage, ru=%s', ru => {
  const state: typeof fresh = {...fresh, archive:{...fresh.archive!,
    owned:['1:jersey:common','1:shoes:common','1:shorts:rare','1:racket:common'],
    equipped:{racket:'1:racket:common'}}};
  const html = renderToStaticMarkup(<CollectionPanel reveal living initialOpen initialView="set"
    initialPicked="1:racket:common" state={state} ru={ru} t={(en,local)=>ru?local:en} disabled={false} onEquip={()=>{}} />);
  expect(html).toContain(ru ? 'Одежда собрана: 2/4' : 'Apparel collected: 2/4');
  expect(html).toContain(ru ? 'Ракетка: Есть' : 'Racket: Owned');
  expect(html).toMatch(ru ? /(?:Обмотка|Овергрип): Нет/ : /(?:Overgrip|Grip): Not owned/);
  expect(html).toContain('alpha-item-identity');
  expect(html).toContain('/assets/unified-career/reward-common.webp');
  expect(html).not.toMatch(/Set bonus|Бонус комплекта|wx-col-equip/);
});

it.each([false, true])('shows progress for earned exact copies only on isolated mastery careers, ru=%s', ru => {
  const receipt = (id: typeof owned | '1:overgrip:rare', seq: number, pilot = true) => ({
    seq, tier: 1 as const, kind: 'sport' as const, ppHalf: 0, cashCents: 25,
    draws: [{id, duplicate: true}],
    masteryChest: pilot ? {version: 1 as const, pricePpHalf: 24, bonusPpHalf: 0} : undefined,
  });
  const view = (mastery: boolean, picked: Parameters<typeof CollectionPanel>[0]['initialPicked'], cap = false) => {
    const state: typeof fresh = {...inventory, archive: {...inventory.archive,
      equipmentMastery: mastery ? 1 : undefined,
      cases: [receipt(owned, 1, false), receipt('1:overgrip:rare', 2), receipt(owned, 3), receipt(owned, 4),
        ...Array.from({length: cap ? 10 : 0}, (_, i) => receipt(owned, i + 5))],
    }};
    return renderToStaticMarkup(<CollectionPanel reveal living initialOpen initialPicked={picked} state={state} ru={ru}
      t={(en, local)=>ru?local:en} disabled={false} onEquip={()=>{}} />);
  };
  const progress = view(true, owned);
  expect(progress).toContain('data-testid="alpha-item-mastery" data-level="2"');
  expect(progress).toContain(ru ? 'Уровень III: копии 1/2 · всего +7%' : 'Level 3: 1/2 copies · +7% total');
  expect(progress).toContain(ru ? '+4% к базовым бонусам предмета в обычном Live' : "+4% to this item&#x27;s base bonuses in ordinary Live");
  expect(view(true, owned, true)).toContain(ru ? 'Максимальный уровень' : 'Maximum level');
  expect(view(true, owned, true)).not.toContain('<progress');
  expect(view(false, owned)).not.toContain('alpha-item-mastery');
  expect(view(true, missing)).not.toContain('alpha-item-mastery');
});

it('reveals the nested premium wardrobe before checking whether the collection can be focused', () => {
  const outer = { open: false };
  const scroll = vi.fn(), focus = vi.fn();
  const summary = {
    isConnected: true, getClientRects: () => outer.open ? [{width:100,height:44}] : [],
    matches: () => false,
    closest: (selector:string) => selector === 'details.pv-wardrobe-disclosure' ? outer : null,
    ownerDocument: {defaultView:{getComputedStyle:()=>({visibility:'visible'})}},
    scrollIntoView: scroll, focus,
  };
  const shelf={open:false,querySelector:(selector:string)=>selector==='summary'?summary:null};
  const surface={querySelector:(selector:string)=>selector==='details[data-testid="wx-collection"]'?shelf:null} as unknown as HTMLElement;
  revealGearCollection(surface,true);
  expect(outer.open).toBe(true);
  expect(shelf.open).toBe(true);
  expect(focus).toHaveBeenCalledWith({preventScroll:true});
  outer.open=false; shelf.open=false; summary.isConnected=false;
  revealGearCollection(surface,true);
  expect(outer.open).toBe(false);
  expect(shelf.open).toBe(false);
});

it('opens and focuses the flat Court Noir shelf without a nonexistent summary', () => {
  const flat = { isConnected:true, getClientRects:()=>[{width:100,height:44}], matches:()=>false, closest:()=>null, ownerDocument:{defaultView:{getComputedStyle:()=>({visibility:'visible'})}}, scrollIntoView:vi.fn(), focus:vi.fn() };
  const surface = {querySelector:(selector:string)=>selector==='section[data-testid="wx-collection"]'?flat:null} as unknown as HTMLElement;
  revealGearCollection(surface,true);
  expect(flat.scrollIntoView).toHaveBeenCalledWith({block:'start',behavior:'instant'});
  expect(flat.focus).toHaveBeenCalledWith({preventScroll:true});
  flat.focus.mockClear();
  revealGearCollection(surface,false);
  expect(flat.focus).not.toHaveBeenCalled();
});

it('keeps an English Court Noir earlier case quote short and truthful: same cost, known balance, random prize, exact copies only',()=>{
  const state={...fresh,cleared:2,archive:{...fresh.archive!,ppHalf:58,revision:14,equipmentMastery:1 as const}};
  const quote=pastSeriesCaseQuote(state,1)!;
  const open=vi.fn(async()=>undefined);
  const html=renderToStaticMarkup(<PastSeriesCasePanel state={state} tier={1} disabled={false} ru={false} courtNoir t={en=>en}
    openCase={open} initialHandoff={{quote,keyboard:true}}/>);
  expect(html).toContain('data-testid="cn-case-contents"');
  expect(html).toContain('$0.25');
  expect(html).toContain('17 PP');
  expect(html).toContain('Have 29 PP · 17 PP left');
  expect(html).toContain('Specific item not guaranteed');
  expect(html).toContain('Buy and open · 12 PP');
  expect(html).toContain('Keep 29 PP');
  expect(html).toMatch(/<details[^>]*data-testid="cn-case-odds-drawer"[^>]*><summary[^>]*>[\s\S]*?Base rarity odds[\s\S]*?<\/summary>/);
  expect(html).toMatch(/data-testid="wx-past-series-keep"[\s\S]*?Keep 29 PP/);

  expect(html).not.toContain('One random item, guaranteed Cash and a chance of bonus PP. Exact duplicates');
  expect(html).not.toContain('Balance after full price');
  expect(open).not.toHaveBeenCalled();
});

it('puts the exact older-series target artwork beside its honest chance, before the optional base-odds drawer and purchase',()=>{
  const state={...fresh,cleared:2,archive:{...fresh.archive!,ppHalf:196,revision:14,equipmentMastery:1 as const,outfitPacing:2 as const,eligibleSets:30}};
  const quote=pastSeriesCaseQuote(state,1)!;
  const open=vi.fn(async()=>undefined);
  const render=(target: ModelId)=>
    renderToStaticMarkup(<PastSeriesCasePanel state={state} tier={1} disabled={false} ru={false} courtNoir t={en=>en}
      openCase={open} initialHandoff={{quote,keyboard:true,target}}/>);
  const html=render('1:wristband:common');
  const target=html.indexOf('data-testid="wx-past-series-target"'), odds=html.indexOf('data-testid="cn-case-odds-drawer"'), buy=html.indexOf('data-testid="wx-past-series-buy"');
  expect(target).toBeGreaterThan(-1);
  expect(html.slice(target,odds)).toContain('alpha-item-frame');
  expect(html.slice(target,odds)).toContain('Backyard Rally Wristband');
  expect(html.slice(target,odds)).toContain('Common');
  expect(html.slice(target,odds)).toContain('Tier 1');
  expect(html.slice(target,odds)).toContain('Wardrobe priority in the next case');
  expect(html.slice(target,odds)).toContain('Any new item:');
  expect(html.slice(target,odds)).toContain('at least ');
  expect(html.indexOf('Specific item not guaranteed')).toBeLessThan(target);
  expect(odds).toBeLessThan(buy);
  expect(html).toContain('Have 98 PP · 86 PP left');
  expect(html).toContain('Buy and open · 12 PP');
  expect(html).toContain('Keep 98 PP');
  expect(render('1:racket:common')).toContain('Not in the next case: another clothing piece has priority');
  expect(open).not.toHaveBeenCalled();
});
