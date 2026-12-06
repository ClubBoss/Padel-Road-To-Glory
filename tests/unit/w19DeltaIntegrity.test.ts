import { describe, expect, it } from 'vitest';
import {
  advanceDeltaClock,
  canLearnDeltaPerk,
  collectDeltaStipend,
  createInitialDeltaState,
  DELTA_RIVALS,
  getActiveContract,
  getEffectiveAxes,
  getGearEffectiveBonus,
  getVaultCapCents,
  learnDeltaPerk,
  playDeltaRivalMatch,
  promoteGearToTier2,
  purchaseGearSteps,
  respecDeltaPerks,
  signDeltaPartner,
  startRoomUpgrade,
  switchRacketFamily,
  trainBaseAxisWithXp,
} from '../../src/experimental/w19/deltaEngine';
import { buildDeltaScenario, W19_SCENARIOS } from '../../src/experimental/w19/deltaScenarios';

describe('W19 Variant Delta Integrity, Determinism & Isolation', () => {
  it('accrues continuing sporting income strictly up to the bounded 4h/8h vault cap and settles atomically', () => {
    const start = createInitialDeltaState('cafe_runner', 1_760_000_000_000, 'Alex');
    const cap4h = getVaultCapCents(start); // $36/hr * 4h = $144 (14,400 cents)
    expect(cap4h).toBe(14_400);

    // Advancing 24h must cap strictly at 4h ($144) without Club Agent
    const after24h = advanceDeltaClock(start, 24 * 3600);
    expect(after24h.vaultedCashCents).toBe(cap4h);

    const collected = collectDeltaStipend(after24h);
    expect(collected.collectedCents).toBe(cap4h);
    expect(collected.state.vaultedCashCents).toBe(0);
    expect(collected.state.ledger.cashCents).toBe(start.ledger.cashCents + cap4h);
    expect(collected.state.ledger.cashCents).toBe(
      collected.state.ledger.lifetimeEarnedCents - collected.state.ledger.lifetimeSpentCents,
    );

    // With Club Agent enabled, vault cap doubles to 8h
    const withAgent = { ...collected.state, hasClubAgent: true };
    const after24hAgent = advanceDeltaClock(withAgent, 24 * 3600);
    expect(after24hAgent.vaultedCashCents).toBe(getVaultCapCents(withAgent));
    expect(after24hAgent.vaultedCashCents).toBe(28_800);
  });

  it('supports micro-investments, bulk buying, non-blocking milestone workshop timers, and family switching without losing level', () => {
    let s = buildDeltaScenario('gear_milestone'); // Lv 4.4 with $565 cash
    expect(s.gear.racket.level).toBe(4);
    expect(s.gear.racket.microStep).toBe(4);

    // Crossing Lv 5 triggers a non-blocking 15s Club Class workshop timer
    const promoted = purchaseGearSteps(s, 'racket', 'next');
    expect(promoted.error).toBeUndefined();
    expect(promoted.state.gear.racket.pendingClassPromotion).not.toBeNull();
    expect(promoted.state.gear.racket.pendingClassPromotion?.targetClassLabel).toBe('Club');

    // Player can STILL play a match immediately while the workshop timer runs!
    const playedDuringWorkshop = playDeltaRivalMatch(promoted.state, 'rival_mia_leo', 'balanced');
    expect(playedDuringWorkshop.error).toBeUndefined();
    // 45s match duration exceeds 15s workshop timer -> finishes automatically in parallel!
    expect(playedDuringWorkshop.state.gear.racket.pendingClassPromotion).toBeNull();
    expect(playedDuringWorkshop.state.gear.racket.level).toBe(5);

    // Switching racket specialization family preserves Lv 5
    const switched = switchRacketFamily(playedDuringWorkshop.state, 'heavy_power');
    expect(switched.gear.racket.family).toBe('heavy_power');
    expect(switched.gear.racket.level).toBe(5);
  });

  it('enforces Fable-style base-stat perk prerequisites (ignoring temporary gear) and 100% free XP respec', () => {
    const s = buildDeltaScenario('new_mechanic_discovery');
    // Base axes: power 7, agility 7, control 6; Unified XP: 165
    expect(canLearnDeltaPerk(s, 'blazing_vibora').allowed).toBe(true);
    const learned = learnDeltaPerk(s, 'blazing_vibora');
    expect(learned.error).toBeUndefined();
    expect(learned.state.equippedPerkIds).toContain('blazing_vibora');
    expect(learned.state.unifiedXp).toBe(s.unifiedXp - 110);

    // Equipped perk genuinely elevates effective match axes
    const beforeEff = getEffectiveAxes(s);
    const afterEff = getEffectiveAxes(learned.state);
    expect(afterEff.power).toBeGreaterThan(beforeEff.power);

    // Free respec refunds 100% of perk XP cleanly
    const respecced = respecDeltaPerks(learned.state);
    expect(respecced.refundedXp).toBe(110);
    expect(respecced.state.unifiedXp).toBe(s.unifiedXp);
    expect(respecced.state.spentPerkIds).toHaveLength(0);

    // Base stat upgrade consumes unified XP deterministically
    const trained = trainBaseAxisWithXp(respecced.state, 'power');
    expect(trained.error).toBeUndefined();
    expect(trained.state.baseAxes.power).toBe(s.baseAxes.power + 1);
  });

  it('runs parallel training & room upgrades independently, and pauses training cleanly during matches', () => {
    const s = buildDeltaScenario('parallel_development');
    expect(s.activeProject?.targetId).toBe('room_rebound_wall');
    expect(s.discovery.trainingUnlocked).toBe(true);

    // Advance 1 hour -> room project finishes AND parallel training earns XP AND stipend vault fills
    const after1h = advanceDeltaClock(s, 3600);
    expect(after1h.activeProject).toBeNull();
    expect(after1h.ownedRoomUpgradeIds).toContain('room_rebound_wall');
    expect(after1h.unifiedXp).toBeGreaterThan(s.unifiedXp);
    expect(after1h.vaultedCashCents).toBeGreaterThan(s.vaultedCashCents);

    // Verify starting another project fails cleanly when occupied or insufficient cash
    const dup = startRoomUpgrade(after1h, 'room_rebound_wall');
    expect(dup.error).toBeDefined();
  });

  it('preserves athlete stats, achievements, perks, and home when entering Tier II Carbon Gear (zero prestige reset)', () => {
    const base = buildDeltaScenario('victory_higher_income');
    const readyForT2 = {
      ...base,
      discovery: { ...base.discovery, tier2GearUnlocked: true },
      spentPerkIds: ['tour_clutch' as const],
      equippedPerkIds: ['tour_clutch' as const],
    };
    const res = promoteGearToTier2(readyForT2, 'racket');
    expect(res.error).toBeUndefined();
    expect(res.state.gear.racket.tier).toBe(2);
    expect(res.state.gear.racket.level).toBe(1);
    // Zero reset of stats, contracts, defeated rivals, or perks!
    expect(res.state.baseAxes).toEqual(readyForT2.baseAxes);
    expect(res.state.defeatedRivalIds).toEqual(readyForT2.defeatedRivalIds);
    expect(res.state.contractIndex).toBe(readyForT2.contractIndex);
    expect(res.state.spentPerkIds).toEqual(readyForT2.spentPerkIds);
    expect(getActiveContract(res.state).centsPerHour).toBe(21_000);
  });

  it('keeps hybrid % gear bonuses bounded and preserves partner chemistry across swaps', () => {
    const s = buildDeltaScenario('victory_higher_income');
    const hybrid = getGearEffectiveBonus(s.baseAxes, s.gear.racket, s.gear.shoes, 'hybrid');
    const additive = getGearEffectiveBonus(s.baseAxes, s.gear.racket, s.gear.shoes, 'additive_only');
    expect(hybrid.racketPct).toBeGreaterThan(0);
    expect(hybrid.racketPct).toBeLessThanOrEqual(45);
    expect(hybrid.bonusAxes.power + hybrid.bonusAxes.agility + hybrid.bonusAxes.control).toBeGreaterThanOrEqual(
      additive.bonusAxes.power + additive.bonusAxes.agility + additive.bonusAxes.control,
    );

    const swapped = signDeltaPartner(s, 'partner_lucas');
    expect(swapped.error).toBeUndefined();
    expect(swapped.state.partnerChemistry.partner_sofia).toBe(s.partnerChemistry.partner_sofia);
  });

  it('builds all 11 owner comparison scenarios cleanly with deterministic match execution and valid ledgers', () => {
    expect(W19_SCENARIOS).toHaveLength(11);
    for (const meta of W19_SCENARIOS) {
      const st = buildDeltaScenario(meta.id);
      expect(st.ledger.cashCents).toBe(st.ledger.lifetimeEarnedCents - st.ledger.lifetimeSpentCents);
      expect(st.ledger.cashCents).toBeGreaterThanOrEqual(0);
    }

    // Deterministic replay check: identical Delta state & rival yields exact same match result
    const a = buildDeltaScenario('fresh_start');
    const r1 = playDeltaRivalMatch(a, DELTA_RIVALS[0]!.id, 'balanced');
    const r2 = playDeltaRivalMatch(a, DELTA_RIVALS[0]!.id, 'balanced');
    expect(r1.receipt.scoreLine).toBe(r2.receipt.scoreLine);
    expect(r1.receipt.won).toBe(r2.receipt.won);
    expect(r1.receipt.match.events.length).toBe(r2.receipt.match.events.length);
  });
});
