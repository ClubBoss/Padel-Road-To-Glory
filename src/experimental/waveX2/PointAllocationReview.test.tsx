import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { allocate, creditSet, freshRpg, learnNetRush, netRushAccess, toggleNetRush } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { LegacyAthlete } from './LegacyAthlete';
import { PointAllocationReview, pointAllocationPreview, pointAllocationReceipt } from './PointAllocationReview';

const noop = () => {};
const delta = createArchiveCareer(1000,'sport-stable');
// Fixture mirrors the authenticated first-win's RPG input, not a fresh match receipt.
const earned = creditSet(freshRpg(),{id:'first-win-fixture',won:true});
const text = (en: string) => en;

describe('A permanent point has an explicit, truthful, optional review', () => {
  it('mirrors early Control 5→6, without auto-committing or promising that one spent point equips Soft Angle', () => {
    const before=JSON.stringify(earned);
    const p=pointAllocationPreview(earned,delta,'control')!;
    expect(p).toMatchObject({ axis:'control', current:5, after:6, remaining:0, angleAfter:'learn-no-point' });
    expect(JSON.stringify(earned)).toBe(before);
    const html=renderToStaticMarkup(<PointAllocationReview choice={p} onInvest={noop} onKeep={noop} t={text} />);
    expect(html).toContain('Control: development rank 0 → 1');
    expect(html).toContain('0 skill points left');
    expect(html).toContain('Learn Soft Angle for free');
    expect(html).toContain('Equipping still needs a free point');
    expect(html).toContain('Keep point');
    expect(html).not.toContain('Technique equipped');
  });
  it('separates the first earned Air rank from the next point needed to equip Net Rush', () => {
    const before = JSON.stringify(earned);
    const review = (rpg: typeof earned) => renderToStaticMarkup(<PointAllocationReview choice={pointAllocationPreview(rpg,delta,'agility')!}
      netRush onInvest={noop} onKeep={noop} t={text} />);
    expect(review(earned)).toContain('Learn Net Rush for free after investing. Equipping still needs another skill point.');
    const second = creditSet(earned, {id:'second-finished-set',won:false});
    expect(review(second)).toContain('One more free point equips it for Live.');
    expect(review({...earned,xp:160,ranks:{...earned.ranks,power:7}})).toContain('can learn Net Rush but cannot equip it');
    expect(review({...second,xp:35,ranks:{...second.ranks,control:1},learnedAngle:true,activeAngle:true}))
      .toContain('free the point used by Soft Angle');
    expect(JSON.stringify(earned)).toBe(before);
    const ranked = allocate(earned,'agility');
    expect(netRushAccess(ranked)).toBe(true);
    const learned = learnNetRush(ranked);
    expect(learned.learnedNetRush).toBe(true);
    expect(toggleNetRush(learned)).toBe(learned);
    expect(toggleNetRush(creditSet(learned,{id:'second-finished-set',won:false})).activeNetRush).toBe(true);
  });
  it('keeps equipped gear separate and flags loss of the final available point only when true', () => {
    const equipped={...delta,archive:{...delta.archive!,equipped:{overgrip:'1:overgrip:rare' as const}}};
    const cap={...earned,xp:182,ranks:{power:3,agility:3,control:1,endurance:0},learnedAngle:true};
    const p=pointAllocationPreview(cap,equipped,'control')!;
    expect(p.kit).toBeCloseTo(0.845,8);
    expect(p).toMatchObject({ current:6, after:7, remaining:0, finalPoint:true, angleAfter:'needs-point' });
    const html=renderToStaticMarkup(<PointAllocationReview choice={p} onInvest={noop} onKeep={noop} t={text} />);
    expect(html).toContain('Worn kit bonus +0.845 unchanged');
    expect(html).toContain('This build will have no free point left to equip Soft Angle');
    const active={...cap,ranks:{...cap.ranks,power:2},activeAngle:true};
    const allowed=pointAllocationPreview(active,equipped,'endurance')!;
    expect(allowed).toMatchObject({ current:0,after:1,kit:0,angleBefore:'equipped',angleAfter:'equipped' });
    expect(renderToStaticMarkup(<PointAllocationReview choice={allowed} onInvest={noop} onKeep={noop} t={text} />))
      .not.toContain('equip Soft Angle');
  });
  it('distinguishes Quick base-stat growth from Live point allocation, only in eligible Quick preparation', () => {
    const base={rpg:earned,delta,disabled:false,ru:false,act:noop};
    const en=renderToStaticMarkup(<LegacyAthlete {...base} ordinaryQuickPrep />);
    expect(en).toContain(`Quick base ranks: Power ${delta.athlete.axes.power} · Agility ${delta.athlete.axes.agility} · Control ${delta.athlete.axes.control}</strong>`);
    expect(en).toContain('Live stats below include development ranks and equipped kit.');
    expect(en).not.toContain('Base + kit.');
    expect(en).toMatch(/aria-describedby="[^"]+" aria-label="Invest a point: Fire/);
    expect(en).toContain('These points and Soft Angle do not affect Quick sets.');
    expect(en).toContain('Train Power, Agility or Control to build toward a base rank that Quick uses.');
    expect(renderToStaticMarkup(<LegacyAthlete {...base} ru ordinaryQuickPrep />)).toContain('Эти очки и «Мягкий угол» не влияют на быстрые сеты.');
    expect(renderToStaticMarkup(<LegacyAthlete {...base} />)).not.toContain('convergence-quick-prep');
    expect(renderToStaticMarkup(<LegacyAthlete {...base} delta={prepareDeltaMatch(delta,false,'balanced')} ordinaryQuickPrep />)).not.toContain('convergence-quick-prep');
    expect(renderToStaticMarkup(<LegacyAthlete {...base} disabled ordinaryQuickPrep />)).not.toContain('convergence-quick-prep');
  });
  it('won’t project a stale or forbidden purchase, and preserves legacy controls without opt-in', () => {
    expect(pointAllocationPreview(freshRpg(),delta,'power')).toBeNull();
    expect(pointAllocationPreview(earned,prepareDeltaMatch(delta,false,'balanced'),'power')).toBeNull();
    const base={rpg:earned,delta,disabled:false,ru:false,act:noop};
    const enabled=renderToStaticMarkup(<LegacyAthlete {...base} reviewPermanentAllocation />);
    expect(enabled.match(/aria-pressed="false"/g)).toHaveLength(4);
    expect(enabled).not.toContain('data-testid="allocate-confirm"');
    expect(renderToStaticMarkup(<LegacyAthlete {...base} />)).not.toContain('aria-pressed');
  });
});

it('links earned Attributes to the same prepared rival without starting a match or inventing one', () => {
  const base = {rpg:earned,delta,ru:false,disabled:false,act:noop,reviewPermanentAllocation:true};
  const preparedReturn = {rival:'Mia & Leo',mode:'quick' as const,open:noop};
  const quick = renderToStaticMarkup(<LegacyAthlete {...base} ordinaryQuickPrep preparedReturn={preparedReturn}/>);
  expect(quick).toContain('Prepared rival: Mia &amp; Leo');
  expect(quick).toContain('Back to Quick setup');
  expect(quick).toContain('These points and Soft Angle do not affect Quick sets.');
  const live = renderToStaticMarkup(<LegacyAthlete {...base} ru preparedReturn={{...preparedReturn,mode:'live'}}/>);
  expect(live).toContain('Выбранный соперник: Mia &amp; Leo');
  expect(live).toContain('К подготовке Live');
  for (const html of [
    renderToStaticMarkup(<LegacyAthlete {...base}/>),
    renderToStaticMarkup(<LegacyAthlete {...base} preparedReturn={preparedReturn} disabled/>),
    renderToStaticMarkup(<LegacyAthlete {...base} preparedReturn={preparedReturn} delta={prepareDeltaMatch(delta,false,'balanced')}/>),
  ]) expect(html).not.toContain('wx-attributes-prepared-return');
});

it('offers review of the actual Live technique alternative only when this allocation consumes its free point', () => {
  const activeOption = {...earned,ranks:{...earned.ranks},effort:{...earned.effort,control:30},learnedAngle:true};
  const spend = pointAllocationPreview(activeOption,delta,'agility')!;
  expect(spend).toMatchObject({angleBefore:'can-equip',angleAfter:'needs-point'});
  const render = (choice: typeof spend, ru = false) => renderToStaticMarkup(
    <PointAllocationReview choice={choice} onInvest={noop} onKeep={noop} onReviewTechnique={noop} t={(en,local)=>ru?local:en}/>);
  expect(render(spend)).toContain('Review Soft Angle for Live');
  expect(render(spend,true)).toContain('Посмотреть «Мягкий угол» для Live');
  // Already learns legally before allocation, not merely unlocked by the proposed spend.
  const learnable = pointAllocationPreview({...activeOption,learnedAngle:false},delta,'agility')!;
  expect(learnable).toMatchObject({angleBefore:'learn-and-equip',angleAfter:'learn-no-point'});
  expect(render(learnable)).toContain('allocate-review-technique');
  expect(render(pointAllocationPreview(earned,delta,'control')!)).not.toContain('allocate-review-technique');
  const twoPoints = creditSet(activeOption,{id:'second-test-set',won:true});
  expect(render(pointAllocationPreview(twoPoints,delta,'agility')!)).not.toContain('allocate-review-technique');
  expect(render(pointAllocationPreview({...twoPoints,activeAngle:true},delta,'agility')!)).not.toContain('allocate-review-technique');
  expect(pointAllocationPreview(activeOption,prepareDeltaMatch(delta,false,'balanced'),'agility')).toBeNull();
  expect(render(spend)).toContain('Keep point');
});

it('uses the same Clubhouse XP target meter without inventing an earned segment on Attributes', () => {
  const base = {rpg:earned,delta,ru:false,disabled:false,act:noop};
  const html = renderToStaticMarkup(<LegacyAthlete {...base} clubhouseCadence />);
  expect(html).toContain('data-testid="club-athlete-cadence-meter"');
  expect(html).toContain('role="progressbar"');
  expect(html).not.toContain('data-earned-segment');
  expect(renderToStaticMarkup(<LegacyAthlete {...base} />)).not.toContain('club-athlete-cadence-meter');
});

it('surfaces actionable Soft Angle and near-cap specialization cues only when eligible and unlocked', () => {
  const base = {delta, ru: false, disabled: false, act: noop, reviewPermanentAllocation: true};
  // Free Soft Angle learnable right after earning permanent Control + 1 set
  const learnable = {...earned, ranks: {...earned.ranks, control: 1}};
  const learnHtml = renderToStaticMarkup(<LegacyAthlete {...base} rpg={learnable} />);
  expect(learnHtml).toContain('data-testid="legacy-specialization-cue" data-kind="learn-free"');
  expect(learnHtml).toContain('data-testid="legacy-open-soft-angle"');

  // Learned Soft Angle with 1 free point -> horizontal attribute vs technique tradeoff
  const tradeoff = {...earned, xp: 30, ranks: {...earned.ranks, control: 1}, learnedAngle: true};
  const tradeHtml = renderToStaticMarkup(<LegacyAthlete {...base} rpg={tradeoff} />);
  expect(tradeHtml).toContain('data-testid="legacy-specialization-cue" data-kind="tradeoff"');

  // Near-cap with 0 permanent Control and 1 free point
  const nearCapNoControl = {...earned, xp: 182, ranks: {power: 4, agility: 3, control: 0, endurance: 0}};
  const nearHtml = renderToStaticMarkup(<LegacyAthlete {...base} rpg={nearCapNoControl} />);
  expect(nearHtml).toContain('data-testid="legacy-specialization-cue" data-kind="near-cap-control"');

  expect(renderToStaticMarkup(<LegacyAthlete {...base} rpg={{...nearCapNoControl, sets: 0}} />))
    .not.toContain('near-cap-control');

  // Negative checks: draft active, disabled, or non-opt-in hides cue
  expect(renderToStaticMarkup(<LegacyAthlete {...base} rpg={learnable} disabled />)).not.toContain('legacy-specialization-cue');
  expect(renderToStaticMarkup(<LegacyAthlete {...base} rpg={learnable} delta={prepareDeltaMatch(delta, false, 'balanced')} />)).not.toContain('legacy-specialization-cue');
  expect(renderToStaticMarkup(<LegacyAthlete {...base} rpg={learnable} reviewPermanentAllocation={false} />)).not.toContain('legacy-specialization-cue');
});

it('previews the actual earned Net Rush alternative to spending the last free point in EN/RU', () => {
  const eligible = learnNetRush(allocate(creditSet(earned,{id:'second-rush-set',won:false}),'agility'));
  const choice = pointAllocationPreview(eligible,delta,'power')!;
  const review = (state: typeof eligible, netRush = true, ru = false) => renderToStaticMarkup(
    <PointAllocationReview choice={pointAllocationPreview(state,delta,'power')!} netRush={netRush}
      onInvest={noop} onKeep={noop} onReviewNetRush={noop} t={(en,local)=>ru?local:en} />);
  expect(choice).toMatchObject({rushCompetes:true, remaining:0, rushTierBefore:1});
  expect(review(eligible)).toContain('Review Net Rush for Live');
  expect(review(eligible,true,true)).toContain('Вложение использует последнее свободное очко.');
  expect(review(eligible,true,true)).toContain('Посмотреть атаку у сетки для Live');
  expect(review(eligible,false)).not.toContain('allocate-review-net-rush');
  expect(review({...eligible,xp:35})).not.toContain('allocate-review-net-rush');
  expect(review({...eligible,learnedNetRush:undefined,ranks:{...eligible.ranks,agility:0,power:1}}))
    .not.toContain('allocate-review-net-rush');
  expect(eligible.activeNetRush).toBeUndefined(); // no preview reserves the point
});

it('exposes an equipped Net Rush tier transition only for a qualifying permanent investment', () => {
  const equipped = {...earned,xp:160,ranks:{power:1,control:1,agility:4,endurance:0},learnedNetRush:true,activeNetRush:true} as const;
  const review = (axis:'agility'|'power', ru = false) => renderToStaticMarkup(
    <PointAllocationReview choice={pointAllocationPreview(equipped,delta,axis)!} netRush
      onInvest={noop} onKeep={noop} onReviewNetRush={noop} t={(en,local)=>ru?local:en} />);
  expect(review('agility')).toContain('Net Rush tier 2 → 3: also stretched volleys.');
  expect(review('agility',true)).toContain('Атака у сетки: уровень 2 → 3');
  expect(review('agility')).not.toContain('allocate-review-net-rush');
  expect(review('power')).not.toContain('allocate-rush-tier-gain');
});

it('shows the impact and free lesson before a Noir Control investment without claiming equip', () => {
  const rpg = { ...earned, techniqueProfileV1: 'ordinary-techniques-v1' as const, techniqueOrdinaryMatch: earned.earnedSets[0] };
  const html = renderToStaticMarkup(<PointAllocationReview choice={pointAllocationPreview(rpg,delta,'control',true)!}
    compact onInvest={noop} onKeep={noop} t={text} />);
  expect(html).toContain('Tighter shot placement in Live');
  expect(html).toContain('Soft Angle lesson opens');
  expect(html).toContain('Learning is free. Equip needs another point.');
  expect(html.indexOf('allocate-confirm')).toBeLessThan(html.indexOf('Base, rank &amp; gear'));
});

it('shows a receipt only after the exact viewed rank and one-point change is durably observed on the same career', () => {
  const rpg = { ...earned, techniqueProfileV1: 'ordinary-techniques-v1' as const, techniqueOrdinaryMatch: earned.earnedSets[0] };
  const mark = { before:rpg, axis:'control' as const, career:delta.athlete.createdAtMs, set:delta.matchSeq };
  const next = allocate(rpg,'control');
  expect(typeof pointAllocationReceipt).toBe('function');
  expect(pointAllocationReceipt(mark,rpg,delta)).toBeNull();
  expect(pointAllocationReceipt(mark,allocate(rpg,'agility'),delta)).toBeNull();
  expect(pointAllocationReceipt(mark,next,{...delta, matchSeq:delta.matchSeq+1})).toBeNull();
  expect(pointAllocationReceipt(mark,{...next, xp:next.xp+1},delta)).toBeNull();
  expect(pointAllocationReceipt(mark,next,delta)).toMatchObject({axis:'control',rankBefore:0,rankAfter:1,remaining:0,lessons:['soft_angle']});
  expect(pointAllocationReceipt(mark,next,{...delta, trialPartner:'mateo'})).toMatchObject({lessons:[]});
});
