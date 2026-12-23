import { stageSetup } from '../livePractice/careerSetup';
import { committedComparedKit, gearReviewSlotContext } from './gearCompare';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { createArchiveCareer } from '../v10g/sportFirst';
import type { DeltaState } from '../w19/deltaEngine';
import { LivingResult } from './LivingResult';
import { purchasedKitReview } from './purchasedKitReview';
import { WaveX2Athlete } from './WaveX2Athlete';
import { CollectionMasteryProvider, earnedRecord } from '../collectionMastery/context';

const model = '1:overgrip:rare';
const state = createArchiveCareer(1000, 'sport-stable');
// Deterministic UI fixture of the earned item's real first-win schema, not new playthrough evidence.
state.matchSeq = 1;
state.archive!.owned = [model];
state.archive!.cases = [{ kind: 'earned', milestone: 'milestone:first-win', seq: 1, tier: 1,
  draws: [{ id: model, duplicate: false }], ppHalf: 14, cashCents: 0 }];
const noOp = () => {};
const en = (english: string) => english;
const ru = (_english: string, russian: string) => russian;

function result(opts: Partial<Parameters<typeof LivingResult>[0]> = {}) {
  return renderToStaticMarkup(<LivingResult state={state} ru={false} nextLive
    reward={{ source: 'live', scoreLabel: '5–3', rival: 'Mia & Leo', won: true, cashCents: 2000, xp: 24 }}
    t={en} busy={false} equipFailed={false} onEquip={noOp} onViewGear={noOp}
    onTrain={noOp} onNext={noOp} onHome={noOp} {...opts} />);
}
function gear(opts: Partial<Parameters<typeof WaveX2Athlete>[0]> = {}, b=false) {
  const view = <WaveX2Athlete state={state} playtest convergence ru={false} t={en} tab="equipment"
    focusSlot="overgrip" disabled={false} onTab={noOp} onEquip={noOp} onBuyCase={noOp} onTrainAxis={noOp}
    onToggleHomeProgram={noOp} onCancelHomeProgram={noOp} onStartCoach={noOp} onImproveAxis={noOp}
    onSelectSide={noOp} onInviteTrial={noOp} onSwitchPartner={noOp} onChoosePerk={noOp} {...opts} />;
  return renderToStaticMarkup(b ? <CollectionMasteryProvider value={{variant:2,record:earnedRecord('qa',undefined)}}>{view}</CollectionMasteryProvider> : view);
}
const target = { model, rival:'Nora & Sam', mode:'live', open:noOp } as const;

it('offers a review of a real upgrade alongside quick Equip and the existing Play next', () => {
  for (const [locale, t] of [[false, en], [true, ru]] as const) {
    const html = result({ onReviewUpgrade: noOp, ru: locale, t });
    expect(html).toContain('data-testid="px-equip-inline"');
    expect(html).toContain('data-testid="px-review-upgrade"');
    expect(html).toContain(locale ? 'Сравнить снаряжение' : 'Compare gear');
    const group = html.match(/<div[^>]*data-testid="result-gear-actions"[^>]*>(.*?)<\/div>/s)?.[1];
    expect(group).toBeDefined();
    expect(group).toMatch(/data-testid="px-equip-inline"[\s\S]*data-testid="px-review-upgrade"/);
    expect(html).toContain('data-testid="wx-reward-next"');
  }
  expect(result()).not.toContain('data-testid="px-review-upgrade"');
  expect(result()).not.toContain('data-testid="result-gear-actions"');
});

it('opens the earned model comparison directly and gives a named next route without requiring Equip', () => {
  const html = gear({ gearMatch: target });
  expect(html).toContain('data-testid="wx-compare-values"');
  expect(html).toContain(`data-testid="wx-equip-${model}"`);
  expect(html).toContain('Next: Nora &amp; Sam');
  expect(html).toContain('>Match setup</button>');
  const withItem: DeltaState = { ...state, archive: { ...state.archive!, equipped: { overgrip: model } } };
  const worn = gear({ gearMatch: target, state: withItem });
  expect(worn).not.toContain('data-testid="wx-compare-values"');
  expect(worn).toContain('data-testid="gear-return-matchday"');
});

it('does not offer gear return for unavailable kit, another slot, a committed match, or legacy route', () => {
  const unowned = { ...state, archive: { ...state.archive!, owned: [] } };
  const draft = { ...state, draft: {} as NonNullable<typeof state.draft> };
  for (const html of [gear(), gear({ gearMatch: target, focusSlot:'racket' }), gear({ gearMatch: target, state:unowned }),
    gear({ gearMatch: target, state:draft }), gear({ gearMatch:target, disabled:true }), gear({ gearMatch:target, tab:'training' })]) {
    expect(html).not.toContain('data-testid="gear-return-matchday"');
  }
});

it('does not turn a duplicate or an older Quick result into a new review route', () => {
  const quick = { source: 'canonical', won: true, scoreLabel: '5–3', rival: 'Mia & Leo', cashCents: 2000, xp: 24 } as const;
  expect(result({ reward: quick, onReviewUpgrade: noOp })).not.toContain('data-testid="px-review-upgrade"');
  const duplicate: DeltaState = { ...state, archive: { ...state.archive!,
    cases: [{ ...state.archive!.cases[0]!, draws: [{ id: model, duplicate: true }] }] } };
  expect(result({ state: duplicate, onReviewUpgrade: noOp })).not.toContain('data-testid="px-review-upgrade"');
});

it('describes just the real alternatives while keeping the worn slot bonus and earned comparison', () => {
  const worn = '1:overgrip:common';
  const view = gear({ experience: true, gearMatch: target, state: {
    ...state, archive: { ...state.archive!, owned: [worn, model], equipped: { overgrip: worn } },
  } });
  expect(view).toContain('data-club-kit="alternatives"');
  expect(view).toContain('Other owned options');
  expect(view).toContain('club-worn-bonuses');
  expect(view).toContain('data-testid="wx-compare-values"');
  expect(view).toContain('data-testid="gear-return-matchday"');
});

it('labels the same ordinary Quick destination after earned gear review, without requiring Equip', () => {
  for (const [isRussian, t] of [[false,en],[true,ru]] as const) {
    const html = gear({ gearMatch: { ...target, mode:'quick' }, ru:isRussian, t });
    expect(html).toContain('data-testid="gear-return-matchday"');
    expect(html).toContain('Nora &amp; Sam');
    expect(html).toContain(isRussian ? '>Подготовка к быстрому сету</button>' : '>Quick set setup</button>');
    expect(html).toContain(`data-testid="wx-equip-${model}"`);
  }
});

it('names whether the reviewed item is committed before returning to the same Matchday', () => {
  for (const [isRussian, t] of [[false,en],[true,ru]] as const) {
    for (const mode of ['live','quick'] as const) {
      const props = { gearMatch: { ...target, mode }, ru:isRussian, t };
      const before = gear(props);
      expect(before).toContain(isRussian ? 'Предмет только сравнивается' : 'Review only');
      expect(before).toContain(isRussian ? 'Сейчас надето' : 'Currently equipped');
      expect(before).not.toContain('data-kit-status="equipped"');
      const stateWithGear: DeltaState = { ...state, archive: { ...state.archive!, equipped: { overgrip: model } } };
      const after = gear({ ...props, state: stateWithGear });
      expect(after).toContain('data-kit-status="equipped"');
      expect(after).not.toContain(isRussian ? 'Предмет только сравнивается' : 'Review only');
      expect(after).toContain('data-testid="gear-return-matchday"');
    }
  }
});


it('keys earned Gear by review identity, not by the action availability during a save', () => {
  const source = readFileSync(new URL('./WaveX2CareerView.tsx', import.meta.url), 'utf8');
  const identity = source.match(/const gearReview = ([\s\S]+?)\n  const gearMatch =/)?.[1];
  expect(identity).toBeDefined();
  expect(identity).toMatch(/career === state.athlete.createdAtMs[\s\S]*seq === state.matchSeq[\s\S]*frontier === state.cleared[\s\S]*rival === trainingTarget.rivalName[\s\S]*champion === trainingTarget.champion[\s\S]*slot === focusSlot/);
  expect(identity).not.toMatch(/\b(?:gearReady|disabled|onReopen|problemText|pendingPlay)\b/);
  expect(source).toMatch(/const gearMatch = gearReady && gearReview/);
  expect(source).toMatch(/key=\{gearReview \? /);
});

it('offers the real new draw from a current purchased Sport receipt, including another selected slot', () => {
  // Deterministic UI receipt fixture, not live purchase evidence.
  const purchased: DeltaState = { ...state, archive: { ...state.archive!,
    cases: [{ kind: 'sport', seq: state.matchSeq, tier: 1, draws: [{ id: model, duplicate: false }], ppHalf: -24, cashCents: 0 }] } };
  for (const [isRussian, t] of [[false, en], [true, ru]] as const) {
    const html = gear({ state: purchased, focusSlot: 'racket', ru: isRussian, t, onReviewPurchasedKit: noOp });
    expect(html).toContain('data-testid="wx-review-purchased-kit"');
    expect(html).not.toMatch(/data-testid="wx-case-receipt" role="status"/);
    expect(html).toMatch(/role="status">[^<]+ · -12 PP<\/span>/);
    expect(html).toContain(isRussian ? 'Сравнить покупку' : 'Compare purchased gear');
    expect(html).not.toContain('data-testid="gear-return-matchday"');
  }
  const reviewed = gear({ state: purchased, gearMatch: { ...target, focusComparison: true }, onReviewPurchasedKit: noOp });
  expect(reviewed).toContain('data-kit-status="review"');
  expect(reviewed).toContain('data-testid="gear-return-matchday"');
  expect(reviewed).not.toContain('data-testid="wx-review-purchased-kit"');
  expect(reviewed).toContain('tabindex="-1" role="group"');
  expect(purchasedKitReview(purchased, model)).toBe(0);
  const same = purchased.archive!.cases[0]!;
  const withCase = (receipt: typeof same) => ({ ...purchased, archive: { ...purchased.archive!, cases: [receipt] } });
  for (const blocked of [state, {...purchased, matchSeq: 2},
    withCase({...same, ppHalf: 0}), withCase({...same, draws: [{id: model, duplicate: true}]}),
    {...purchased, draft: {} as NonNullable<DeltaState['draft']>},
    {...purchased, archive: {...purchased.archive!, owned: []}},
  ]) {
    expect(purchasedKitReview(blocked, model)).toBeUndefined();
    expect(gear({ state: blocked, onReviewPurchasedKit: noOp })).not.toContain('data-testid="wx-review-purchased-kit"');
  }
  const alreadyWorn: DeltaState = { ...purchased, archive: { ...purchased.archive!, equipped: {overgrip: model} } };
  for (const opts of [{disabled: true}, {state: alreadyWorn}])
    expect(gear({ state: purchased, onReviewPurchasedKit: noOp, ...opts })).not.toContain('data-testid="wx-review-purchased-kit"');
});

it('shows the whole Live build for an owned swap, without passing off a preview as worn or changing permanent rank', () => {
  const equipped = { ...state, archive: {...state.archive!, equipped:{racket:'1:racket:rare' as const}} };
  const props = {state:equipped, gearMatch:target, clubhouse:true, detailedKitTotals:true, convergenceGearRanks:{power:2}};
  for (const [locale, t] of [[false, en], [true, ru]] as const) {
    const view = gear({...props,ru:locale,t});
    expect(view).toContain(locale ? 'Параметры для Live: надето → если надеть' : 'Live inputs: worn → if equipped');
    expect(view).toMatch(/wx-compare-values[\s\S]*?growth-comparison-power[\s\S]*?<span>[6-9][\d.]* → <b>[6-9][\d.]*<\/b>/);
    expect(view).toContain('data-kit-status="review"');
    expect(gear({...props,clubhouse:false})).not.toContain('wx-compare-kit-label');
    expect(gear({...props, state:{...equipped,draft:{} as NonNullable<typeof state.draft>}}))
      .not.toContain('wx-compare-kit-label');
  }
});

it('never acknowledges an equip from a failed write or a different committed item', () => {
  expect(committedComparedKit(model, undefined)).toBe(false);
  expect(committedComparedKit(model, {overgrip:'1:overgrip:common'})).toBe(false);
  expect(committedComparedKit(model, {overgrip:model})).toBe(true);
});

it('opens the actual earned alternative in comparison rather than suggesting it replace the worn item', () => {
  const worn = '2:overgrip:rare';
  const awardState: DeltaState = { ...state, archive: { ...state.archive!, equipped: { overgrip: worn },
    owned: [model, worn] } };
  const score = { gamesPlayer: 5, gamesOpponent: 3, setsWonPlayer: 1, setsWonOpponent: 0 };
  const liveRecord = { setup: { ...stageSetup('advanced').setup, seq: state.matchSeq, rivalName: 'Mia & Leo' },
    outcome: { winner: 'near', finalScore: score } } as NonNullable<Parameters<typeof LivingResult>[0]['liveRecord']>;
  // Deterministic rendering fixture, not a claim that this item arrived from a new match.
  const p = { clubhouse: true, explainRewardSource: true, state: awardState, liveRecord, onReviewUpgrade: noOp };
  for (const [isRussian, t] of [[false, en], [true, ru]] as const) {
    const html = result({ ...p, t, ru: isRussian });
    expect(html).toContain('data-testid="px-review-earned-alternative"');
    expect(html).toContain(isRussian ? 'Сравнить с надетым' : 'Compare with worn gear');
    expect(html).not.toContain('data-testid="px-equip-inline"');
    expect(html).not.toContain('data-testid="px-view-gear"');
    expect(html).toContain('data-testid="wx-reward-next"');
  }
  for (const options of [{ liveRecord: undefined }, { problemText: 'Reopen' },
    { state: { ...awardState, archive: { ...awardState.archive!, owned: [worn] } } },
    { state: { ...awardState, archive: { ...awardState.archive!, equipped: {overgrip: model} } } },
  ] as Partial<Parameters<typeof LivingResult>[0]>[]) {
    expect(result({ ...p, ...options })).not.toContain('data-testid="px-review-earned-alternative"');
  }
});

it('shows separate worn and owned comparison plates without turning either kit image into a control', () => {
  const worn = '1:overgrip:common' as const;
  const stateWithKit: DeltaState = {...state, archive:{...state.archive!,owned:[worn,model],equipped:{overgrip:worn}}};
  const stage = (html: string) => html.match(/<section[^>]+data-testid="wx-compare-kit-art"[^>]*>[\s\S]+?<\/section>/)?.[0];
  const html = stage(gear({clubhouse:true, experience:true, gearMatch:target, state:stateWithKit}));
  expect(html).toContain('Worn now');
  expect(html).toContain('Owned alternative');
  expect(html).toContain('wx-compare-new-live-look');
  expect(html?.match(/alt=""/g)).toHaveLength(2);
  expect(html).not.toMatch(/<button/);
  expect(stage(gear({clubhouse:false, experience:true, gearMatch:target,state:stateWithKit}))).toBeUndefined();
  expect(stage(gear({clubhouse:true,experience:true,gearMatch:target,state:stateWithKit,ru:true,t:ru}))).toContain('В коллекции');
});


it('does not invalidate exact match review just because a different kit slot is being inspected',()=>{
  const shoe = '1:shoes:common';
  const before: DeltaState = { ...state, archive:{...state.archive!, owned:[model,shoe], equipped:{shoes:shoe}} };
  const unchanged = JSON.stringify(before);
  expect(gearReviewSlotContext(before,model,'overgrip','overgrip')).toEqual({viewingReview:true, worn:undefined, applied:false});
  expect(gearReviewSlotContext(before,model,'overgrip','shoes')).toEqual({viewingReview:false, worn:shoe, applied:false});
  expect(gearReviewSlotContext({...before,archive:{...before.archive!,equipped:{...before.archive!.equipped,overgrip:model}}},
    model,'overgrip','shoes')).toEqual({viewingReview:false,worn:shoe,applied:true});
  expect(JSON.stringify(before)).toBe(unchanged);
});

it('never retains the gear link after its authorized focus or reviewed ownership is gone',()=>{
  expect(gearReviewSlotContext(state,model,'shoes','overgrip')).toBeUndefined();
  expect(gearReviewSlotContext({...state,draft:{} as NonNullable<DeltaState['draft']>},model,'overgrip','shoes')).toBeUndefined();
  expect(gearReviewSlotContext({...state,tour:{active:{}} as NonNullable<DeltaState['tour']>},model,'overgrip','shoes')).toBeUndefined();
  expect(gearReviewSlotContext({...state,archive:{...state.archive!,owned:[]}},model,'overgrip','shoes')).toBeUndefined();
});

it('offers direct confirmed wear of an earned current upgrade without a prepared opponent, never a stale or protected action', () => {
  const purchased: DeltaState = { ...state, archive: { ...state.archive!, cases: [
    { kind:'sport',seq:state.matchSeq,tier:1,draws:[{id:model,duplicate:false}],ppHalf:-24,cashCents:0 }
  ] } };
  const options = {clubhouse:true, onConfirmKitFitting:async()=>true, state:purchased};
  expect(gear(options,true)).toContain('data-testid="cm-wear-now"');
  expect(gear(options,false)).not.toContain('data-testid="cm-wear-now"');
  expect(gear({...options,state:{...purchased,matchSeq:2}},true)).not.toContain('data-testid="cm-wear-now"');
  expect(gear({...options,state:{...purchased,draft:{} as NonNullable<DeltaState['draft']>}},true)).not.toContain('data-testid="cm-wear-now"');
  expect(gear({...options,disabled:true},true)).not.toContain('data-testid="cm-wear-now"');
  expect(gear({...options,state:{...purchased,archive:{...purchased.archive!,equipped:{overgrip:model}}}},true)).not.toContain('data-testid="cm-wear-now"');
});
