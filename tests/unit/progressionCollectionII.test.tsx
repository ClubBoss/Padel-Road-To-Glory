import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { archiveBonus, settleArchiveMatch, type ArchiveCase } from '../../src/experimental/bplus/archive';
import { focusBlock, ppSetProgress, setOutcome } from '../../src/experimental/waveX2/economyCopy';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import { newGame } from '../../scripts/economy-pilot/playable';
import { MemoryAuthority } from '../../src/experimental/liveSettlement/authority';
import type { DeltaState } from '../../src/experimental/w19/deltaEngine';
import { ReceiptDraws } from '../../src/experimental/waveX2/GearDecision';
import { CollectionPanel, collectionState, collectionSummary } from '../../src/experimental/waveX2/CollectionPanel';
import { ARCHIVE_MODELS, ARCHIVE_SLOTS, equipArchiveModel } from '../../src/experimental/bplus/archive';
import { WaveX2Home } from '../../src/experimental/waveX2/WaveX2Home';
import { WaveX2Athlete, type X2AthleteTab } from '../../src/experimental/waveX2/WaveX2Athlete';
import { compareToEquipped, worthEquipping } from '../../src/experimental/waveX2/gearCompare';
import type { T } from '../../src/experimental/waveX2/waveX2Model';

const now = 1796800400007;
const en: T = text => text;
const ru: T = (_, text) => text;
const noop = () => {};
type Id = ArchiveCase['draws'][number]['id'];

function withArchive(owned: Id[], equipped: Partial<Record<string, Id>>, extra: Partial<NonNullable<DeltaState['archive']>> = {}): DeltaState {
  const s = createArchiveCareer(now, 'sport-stable');
  return { ...s, archive: { ...s.archive!, owned, equipped, ...extra } };
}
const athlete = (state: DeltaState, tab: X2AthleteTab = 'equipment', t: T = en) => renderToStaticMarkup(
  <WaveX2Athlete state={state} playtest ru={t === ru} t={t} disabled={false} tab={tab}
    onTab={noop} onEquip={noop} onBuyCase={noop} onTrainAxis={noop} onToggleHomeProgram={noop} onCancelHomeProgram={noop}
    onBuyHomeEquipment={noop} onStartCoach={noop} onImproveAxis={noop} onSelectSide={noop} onInviteTrial={noop} onSwitchPartner={noop} onChoosePerk={noop} />,
);
const receipt = (draws: ArchiveCase['draws'], cashCents = 0, kind: 'earned' | 'sport' = 'earned'): ArchiveCase => ({
  ...(kind === 'earned' ? { kind: 'earned' as const, milestone: 'test' } : { kind: 'sport' as const }), seq: 0, tier: 1, draws, ppHalf: 0, cashCents,
});

describe('Stage 1 · replacement comparison', () => {
  it('classifies starter, upgrade, weaker, equal and equipped from per-axis bonuses only', () => {
    expect(compareToEquipped({}, '1:racket:common').verdict).toBe('starter');
    expect(compareToEquipped({ racket: '1:racket:common' }, '1:racket:rare').verdict).toBe('upgrade');
    expect(compareToEquipped({ racket: '1:racket:rare' }, '1:racket:common').verdict).toBe('weaker');
    // Tier 1 Pro and Tier 2 Rally share the same scale: no sporting change, never an upgrade label.
    expect(compareToEquipped({ racket: '1:racket:epic' }, '2:racket:common').verdict).toBe('equal');
    expect(compareToEquipped({ racket: '1:racket:epic' }, '1:racket:epic').verdict).toBe('equipped');
    const c = compareToEquipped({ racket: '1:racket:common' }, '1:racket:rare');
    expect(c.deltas).toEqual({ power: 0.27, agility: 0.075, control: 0.255 });
    expect(worthEquipping('weaker')).toBe(false);
    expect(worthEquipping('equal')).toBe(false);
    expect(worthEquipping('upgrade')).toBe(true);
  });
  it('agrees with the canonical loadout bonus after a swap', () => {
    const before = { racket: '1:racket:common' as Id };
    const after = { racket: '2:racket:rare' as Id };
    const c = compareToEquipped(before, '2:racket:rare');
    const gain = archiveBonus(after), base = archiveBonus(before);
    for (const a of ['power', 'agility', 'control'] as const) expect(c.deltas[a]).toBeCloseTo(gain[a] - base[a], 3);
  });
  it('labels each draw by identity and shows aggregate duplicate Cash once', () => {
    const html = renderToStaticMarkup(<ReceiptDraws receipt={receipt([
      { id: '1:racket:common', duplicate: true }, { id: '1:shoes:rare', duplicate: true }, { id: '1:jersey:rare', duplicate: false },
    ], 1234)} equipped={{ racket: '1:racket:common', jersey: '1:jersey:epic' }} ru={false} t={en} />);
    expect(html.match(/data-testid="wx-reward-item"/g)).toHaveLength(3);
    expect(html.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
    expect(html.match(/\$12\.34/g)).toHaveLength(1);
    expect(html).toContain('Already owned · equipped');
    expect(html).toContain('data-verdict="weaker"');
    expect(html).toContain('Added to collection · weaker than equipped');
    expect(html).not.toMatch(/Upgrade vs equipped/);
    expect(html).toContain('−0.105 AGI');
  });
  it('shows a starter delta and an upgrade in Russian without a summed rating', () => {
    const html = renderToStaticMarkup(<ReceiptDraws receipt={receipt([{ id: '1:shoes:common', duplicate: false }])} equipped={{}} ru t={ru} />);
    expect(html).toContain('Первый для слота');
    expect(html).toContain('0 СИЛ · +1 ЛОВ · +0.25 КОН');
    expect(html).not.toContain('wx-duplicate-cash');
  });
  it('Gear shows the replacement verdict per owned model and keeps weaker items equippable', () => {
    const html = athlete(withArchive(['1:racket:rare', '1:racket:common', '2:racket:common'], { racket: '1:racket:rare' }));
    expect(html).toContain('data-testid="wx-equip-1:racket:common"');
    expect(html.match(/data-verdict="weaker"/g)).toHaveLength(1);
    expect(html.match(/data-verdict="upgrade"/g)).toHaveLength(1);
    expect(html).not.toMatch(/data-testid="wx-equip-1:racket:common"[^>]*disabled/);
  });
  it('keeps a purchase receipt in Gear until the next set', () => {
    const bought = receipt([{ id: '1:racket:common', duplicate: true }], 500, 'sport');
    const html = athlete(withArchive(['1:racket:common'], { racket: '1:racket:common' }, { cases: [{ ...bought, ppHalf: -24 }] }));
    expect(html).toContain('data-testid="wx-case-receipt"');
    expect(html).toContain('Sport case opened · -12 PP');
    expect(html.match(/data-testid="wx-duplicate-cash"/g)).toHaveLength(1);
    expect(html).toMatch(/\+\$5(\.00)?<!-- --> · <!-- -->added to Cash|\+\$5(\.00)? · added to Cash/);
    const later = athlete({ ...withArchive(['1:racket:common'], {}, { cases: [bought] }), matchSeq: 1 });
    expect(later).not.toContain('wx-case-receipt');
  });
});

describe('Stage 2 · economy comprehension', () => {
  const counted = (s: DeltaState): DeltaState => settleArchiveMatch(s, { ...s, matchSeq: s.matchSeq + 1 }, undefined, 'career');
  it.each([[0, 0, ''], [2, 1, '1'.repeat(16)], [1, 0, '1'.repeat(11)]])('projects the next 8-set PP block exactly (cleared %i)', (cleared, carryHalf, bits) => {
    let s: DeltaState = { ...withArchive([], {}, { eligibility: bits, eligibleSets: bits.length, carryHalf }), cleared, matchSeq: bits.length };
    const before = ppSetProgress(s)!;
    const start = s.archive!.ppHalf;
    for (let i = 0; i < before.toGo; i++) s = counted(s);
    expect(s.archive!.ppHalf - start).toBe(2 * before.nextBlockPP);
    expect(s.archive!.eligibleSets! % 8).toBe(0);
  });
  it('explains why Focus is unavailable without enabling it', () => {
    const stable = withArchive([], {}, { ppHalf: 999 });
    expect(focusBlock(stable, 'racket')).toBe('mode');
    const focus = { ...stable, archive: { ...stable.archive!, mode: 'focus' as const } };
    expect(focusBlock(focus, 'racket')).toBeUndefined();
    expect(focusBlock({ ...focus, archive: { ...focus.archive, owned: ['1:racket:rare'] } }, 'racket')).toBe('owned');
    expect(focusBlock({ ...focus, archive: { ...focus.archive, ppHalf: 2 } }, 'racket')).toBe('pp');
    const html = athlete(withArchive([], {}, { ppHalf: 999 }));
    expect(html).toMatch(/data-testid="wx-buy-targeted-case"[^>]*disabled/);
    expect(html).toContain('data-reason="mode"');
    expect(html).toContain('Focus cases are unavailable.');
    expect(athlete(stable, 'equipment', ru)).toContain('Целевые кейсы недоступны.');
  });
  it('shows counted-set progress, PP sources and the sport cost in Gear (EN/RU)', () => {
    const html = athlete(withArchive([], {}, { eligibility: '101', eligibleSets: 2, carryHalf: 2 }));
    expect(html).toContain('Counted sets 2/8 · next +4 PP at Tier 1');
    expect(html).toContain('Sport case: one Tier 1 item for 12 PP. A duplicate pays Cash instead.');
    expect(html).toContain('Replays and scoreless sets still pay Cash and XP, but no PP.');
    expect(html).toContain('12 PP more for a sport case.');
    const r = athlete(withArchive([], {}, { eligibility: '101', eligibleSets: 2, carryHalf: 2 }), 'equipment', ru);
    expect(r).toContain('Зачётные сеты 2/8 · затем +4 PP на уровне 1');
  });
  it('does not promise counted-set PP in the fresh explicit-only fair v4 Gear', async () => {
    const {save}=await newGame(new MemoryAuthority(),'rpg3',false,false,2,true,true,true,true,false,true,false,false,false,true,{
      sportMasteryFreshV1:1,arenaWinTourTestV1:1,ratingTestV1:1,preCrownTestV1:1,rarityPoolV1:7,equipmentBalanceV1:1,skillWeb:2,
      unifiedAlphaTestV1:1,ratingLaw:'world-comparable-elo',roadField:'ladder',comparableEconomy:3,
    }).open(now);
    expect(save.delta.archive?.comparableEconomyV1?.v).toBe(3);
    expect(ppSetProgress(save.delta)).toBeUndefined();
    const html=athlete(save.delta);
    expect(html).toContain('data-testid="rk-buy-case"');
    expect(html).not.toContain('data-testid="wx-pp-sets"');
    expect(html).not.toMatch(/Counted sets|every 8 sets|Every 8 counted sets/);
  });
  it('separates XP Raise from free effort and the shared free coach', () => {
    const html = athlete(withArchive([], {}), 'training');
    expect(html).toContain('Same permanent +1 two ways: Raise spends');
    expect(html).toContain('Coach is free: 30s, +24 effort, 2 visits shared by all skills, one back each hour.');
  });
  it('labels the settled set as counted, practice or scoreless from the eligibility history', () => {
    const base = withArchive([], {}, { eligibility: '1', eligibleSets: 1 });
    expect(setOutcome({ ...base, matchSeq: 1, last: { archiveReward: 'career' } as DeltaState['last'] })).toEqual({ kind: 'counted', remainder: 1, awarded: 0 });
    const miss = withArchive([], {}, { eligibility: '0', eligibleSets: 0 });
    expect(setOutcome({ ...miss, matchSeq: 1, last: { archiveReward: 'practice' } as DeltaState['last'] })?.kind).toBe('practice');
    expect(setOutcome({ ...miss, matchSeq: 1, last: { archiveReward: 'shutout' } as DeltaState['last'] })?.kind).toBe('shutout');
  });
});

describe('Stage 3 · collection in Gear', () => {
  const panel = (state: DeltaState, view: 'slot' | 'set' = 'slot', picked?: Id, t: T = en) => renderToStaticMarkup(
    <CollectionPanel state={state} ru={t === ru} t={t} disabled={false} onEquip={noop} initialOpen initialView={view} initialPicked={picked} />);
  it('projects the one real archive: 84 models, 14 exact-rarity sets, 4 basic sets', () => {
    expect(ARCHIVE_MODELS).toHaveLength(84);
    expect(collectionSummary(withArchive([], {}))).toEqual({ owned: 0, total: 84, prestige: 0, prestigeTotal: 14, basic: 0 });
    const basic: Id[] = ['1:racket:common', '1:shoes:rare', '1:jersey:epic', '1:shorts:common', '1:overgrip:common', '1:wristband:rare'];
    expect(collectionSummary(withArchive(basic, {})).basic).toBe(1);
    expect(collectionSummary(withArchive(basic, {})).prestige).toBe(0);
    const rally: Id[] = ['1:racket:common', '1:shoes:common', '1:jersey:common', '1:shorts:common', '1:overgrip:common', '1:wristband:common'];
    expect(collectionSummary(withArchive(rally, {}))).toMatchObject({ prestige: 1, basic: 1, owned: 6 });
  });
  it('distinguishes equipped, owned, obtainable, past-tier and locked models', () => {
    const s = { ...withArchive(['2:racket:rare', '2:racket:common'], { racket: '2:racket:rare' }), cleared: 1 };
    expect(collectionState(s, '2:racket:rare')).toBe('equipped');
    expect(collectionState(s, '2:racket:common')).toBe('owned');
    expect(collectionState(s, '2:racket:epic')).toBe('missing');
    expect(collectionState(s, '1:racket:rare')).toBe('past');
    expect(collectionState(s, '3:racket:legendary')).toBe('locked');
  });
  it('is one closed Gear disclosure that renders nothing heavy until opened', () => {
    const html = athlete(withArchive(['1:racket:common'], { racket: '1:racket:common' }));
    expect(html.match(/data-testid="wx-collection"/g)).toHaveLength(1);
    expect(html).toContain('1/84');
    expect(html).not.toContain('wx-col-model-');
    expect(html).not.toMatch(/data-testid="wx-collection"[^>]*open/);
  });
  it('slot view lists racket first with all 14 racket models and truthful states', () => {
    const html = panel({ ...withArchive(['1:racket:common', '1:racket:rare'], { racket: '1:racket:rare' }) });
    expect(html.indexOf('wx-col-slot-racket')).toBeLessThan(html.indexOf('wx-col-slot-shoes'));
    expect(html.match(/data-testid="wx-col-model-\d:racket:/g)).toHaveLength(14);
    expect(html).toContain('data-testid="wx-col-model-1:racket:rare" data-state="equipped"');
    expect(html).toContain('data-testid="wx-col-model-1:racket:common" data-state="owned"');
    expect(html).toContain('data-testid="wx-col-model-1:racket:epic" data-state="missing"');
    expect(html).toContain('data-testid="wx-col-model-4:racket:legendary" data-state="locked"');
    expect(html).toContain('Racket 2/14');
  });
  it('set view shows a 3x2 exact-rarity grid with Basic and Prestige counts', () => {
    const owned: Id[] = ['1:racket:common', '1:shoes:rare', '1:jersey:common'];
    const html = panel(withArchive(owned, {}), 'set');
    expect(html).toContain('data-testid="wx-col-set" data-tier="1" data-grade="common"');
    expect(html.match(/data-testid="wx-col-model-1:\w+:common"/g)).toHaveLength(6);
    expect(html).toContain('data-testid="wx-col-basic" data-count="3"');
    expect(html).toContain('data-testid="wx-col-grade-common" data-count="2"');
    expect(html).not.toContain('wx-col-grade-legendary');
    expect(html).toContain('Prestige set · exact rarity: Rally 2/6');
    expect(html).toContain('Crown 0/24 · locked');
  });
  it('inspects honestly: only owned models can be equipped, art claims stay shared or stats-only', () => {
    const s = withArchive(['1:racket:common', '1:shoes:common'], { racket: '1:racket:common' });
    const owned = panel(s, 'slot', '1:shoes:common');
    expect(owned).toContain('data-testid="wx-col-equip"');
    expect(owned).toContain('Slot icon · stats only');
    const worn = panel(s, 'slot', '1:racket:common');
    expect(worn).not.toContain('wx-col-equip');
    expect(worn).toContain('shared court look for this line, not unique');
    const missing = panel(s, 'slot', '1:racket:epic');
    expect(missing).not.toContain('wx-col-equip');
    expect(missing).toContain('data-verdict="upgrade"');
    expect(missing).not.toContain('<img');
    // An empty slot gets no "first for this slot" line on a model you do not own: the bonus line already shows it.
    expect(panel(s, 'slot', '1:shoes:rare')).not.toContain('wx-col-delta');
    expect(panel(s, 'slot', '1:shoes:rare')).not.toContain('First for this slot');
    const weaker = panel(withArchive(['1:racket:common', '1:racket:epic'], { racket: '1:racket:epic' }), 'slot', '1:racket:common');
    expect(weaker).toContain('Weaker than equipped');
    expect(weaker).not.toContain('Added to collection');
    const locked = panel({ ...s, draft: {} as DeltaState['draft'] }, 'slot', '1:shoes:common');
    expect(locked).toMatch(/data-testid="wx-col-equip"[^>]*disabled/);
    expect(panel(s, 'set', undefined, ru)).toContain('Базовый набор');
  });
});

describe('Stage 4 · orientation', () => {
  const home = (state: DeltaState) => renderToStaticMarkup(
    <WaveX2Home state={state} playtest ru={false} t={en} disabled={false} busyPlay={false}
      onPlay={noop} onOpenMatchday={noop} onOpenWardrobe={noop} onOpenTraining={noop} onUpgradeHome={noop} onCollect={noop} />);
  it('marks Train only when an XP Raise is affordable, and keeps Play one tap', () => {
    const s = withArchive([], {});
    const poor = home({ ...s, xp: 0 });
    expect(poor).not.toContain('data-raise-ready');
    const rich = home({ ...s, xp: 999 });
    expect(rich).toContain('data-raise-ready="yes"');
    expect(rich).toContain('Train · +1 ready');
    expect(rich.match(/data-testid="wx-home-play"/g)).toHaveLength(1);
    expect(home({ ...s, xp: 999, draft: {} as DeltaState['draft'] })).not.toContain('data-raise-ready');
  });
});

describe('Grand quality · all six collection slots', () => {
  it.each(ARCHIVE_SLOTS)('projects owned, worn, missing, past and future identities for %s', slot => {
    const common = `1:${slot}:common` as Id;
    const rare = `1:${slot}:rare` as Id;
    const epic = `1:${slot}:epic` as Id;
    const future = `2:${slot}:common` as Id;
    const s = withArchive([common, rare], { [slot]: common });
    expect(collectionState(s, common)).toBe('equipped');
    expect(collectionState(s, rare)).toBe('owned');
    expect(collectionState(s, epic)).toBe('missing');
    expect(collectionState(s, future)).toBe('locked');
    const rev = s.archive!.revision;
    expect(equipArchiveModel(s, future, rev)).toBe(s);
    expect(equipArchiveModel(s, rare, rev - 1)).toBe(s);
    const swapped = equipArchiveModel(s, rare, rev);
    expect(collectionState(swapped, rare)).toBe('equipped');
    expect(collectionState(swapped, common)).toBe('owned');
    expect(equipArchiveModel(swapped, rare, swapped.archive!.revision)).toBe(swapped);
    for (const a of ['power', 'agility', 'control'] as const) {
      expect(archiveBonus(swapped.archive!.equipped)[a] - archiveBonus(s.archive!.equipped)[a])
        .toBeCloseTo(compareToEquipped(s.archive!.equipped, rare).deltas[a], 3);
    }
    expect(collectionState({ ...s, cleared: 1 }, epic)).toBe('past');
    const html = renderToStaticMarkup(<CollectionPanel reveal living state={s} ru={false} t={en} disabled={false}
      onEquip={noop} initialOpen initialView="set" initialPicked={rare}/>);
    expect(html).toContain('data-testid="wx-col-equip"');
    expect(html).toContain(`data-model="${rare}"`);
  });
});
