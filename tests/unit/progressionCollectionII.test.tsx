import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { archiveBonus, settleArchiveMatch, type ArchiveCase } from '../../src/experimental/bplus/archive';
import { focusBlock, ppSetProgress, setOutcome } from '../../src/experimental/waveX2/economyCopy';
import { createArchiveCareer } from '../../src/experimental/v10g/sportFirst';
import type { DeltaState } from '../../src/experimental/w19/deltaEngine';
import { ReceiptDraws } from '../../src/experimental/waveX2/GearDecision';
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
    expect(html).toContain('Focus cases are off in this playtest.');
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
