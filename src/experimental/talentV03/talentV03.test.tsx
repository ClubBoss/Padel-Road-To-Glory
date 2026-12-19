import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { allocate, applyRpg, creditSet, creditTraining, freshRpg, learnAngle, toggleAngle, type RpgState } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { equipArchiveModel } from '../bplus/archive';
import { lockDeltaTactic, prepareDeltaMatch } from '../w19/deltaEngine';
import { preparedLiveSetup } from '../liveSettlement/deltaAdapter';
import { WaveX2Athlete } from '../waveX2/WaveX2Athlete';
import { talent3Carry, talent3Enabled, talent3Query } from './flag';
import {
  allocatePreviewNode,
  buildIdentityOf,
  duetPointGuidanceOf,
  evaluateNode,
  freshTalentBuildV1,
  loadIsolatedTalentPreview,
  loadoutSummaryOf,
  parseTalentBuildState,
  permanentAxesOf,
  respecTalentBetweenMatches,
  saveIsolatedTalentPreview,
  talentBudgetOf,
  togglePreviewLoadout,
  validTalentBuildStateV1,
} from './planner';
import { ACTIVE_LOADOUT_CAP, FAMILY_SPECS, TALENT_GRAPH_V1, findTalentNode } from './schema';
import { TalentWorkbench } from './TalentWorkbench';

const CONV_QUERY = '?finish=1&beta=1&living=1&integrity=1&legacies=1&convergence=1';

function earnedRpg(sets: number, allocs: Array<'power' | 'agility' | 'control' | 'endurance'> = [], earthEffort = 0): RpgState {
  let rpg = freshRpg();
  for (let i = 1; i <= sets; i++) {
    rpg = creditSet(rpg, { id: `set-${i}`, won: true });
  }
  if (earthEffort > 0) {
    rpg = creditTraining(rpg, { id: 'earth-drill-1', axis: 'endurance', effort: earthEffort });
  }
  for (const axis of allocs) {
    rpg = allocate(rpg, axis);
  }
  return rpg;
}

describe('V0.3 Talent & Specialization Experience (isolated opt-in)', () => {
  it('stays strictly off by default and leaves WaveX2Athlete unchanged when omitted', () => {
    expect(talent3Query('')).toBe(false);
    expect(talent3Query('?talent3=1')).toBe(false);
    expect(talent3Query(CONV_QUERY)).toBe(false);
    expect(talent3Query(`${CONV_QUERY}&talent3=1`)).toBe(true);
    expect(talent3Enabled(`${CONV_QUERY}&talent3=1`, '/playtest')).toBe(true);
    expect(talent3Enabled(`${CONV_QUERY}&talent3=1`, '/')).toBe(false);
    expect(talent3Carry(CONV_QUERY)).toBe('');
    expect(talent3Carry(`${CONV_QUERY}&talent3=1`)).toBe('&talent3=1');

    const noOp = () => {};
    const state = createArchiveCareer(1000, 'sport-stable');
    const htmlOff = renderToStaticMarkup(
      <WaveX2Athlete
        playtest
        convergence
        state={state}
        ru={false}
        t={en => en}
        disabled={false}
        tab="training"
        onTab={noOp}
        onEquip={noOp}
        onBuyCase={noOp}
        onTrainAxis={noOp}
        onToggleHomeProgram={noOp}
        onCancelHomeProgram={noOp}
        onBuyHomeEquipment={noOp}
        onStartCoach={noOp}
        onImproveAxis={noOp}
        onSelectSide={noOp}
        onInviteTrial={noOp}
        onOpenTrial={noOp}
        onSwitchPartner={noOp}
        onChoosePerk={noOp}
      />,
    );
    expect(htmlOff).not.toContain('wx-subtab-talents');
    expect(htmlOff).not.toContain('v03-talent-workbench');
  });

  it('defines all four specialization families and strictly separates live Soft Angle from concept previews', () => {
    expect(FAMILY_SPECS.map(f => f.id)).toEqual(['power', 'agility', 'control', 'endurance']);
    const liveNodes = TALENT_GRAPH_V1.nodes.filter(n => n.effectKind === 'live_working');
    const conceptNodes = TALENT_GRAPH_V1.nodes.filter(n => n.effectKind === 'concept_preview');
    expect(liveNodes.map(n => n.id)).toEqual(['water_soft_angle']);
    expect(liveNodes[0]!.liveBinding).toBe('soft_angle');
    expect(conceptNodes.length).toBeGreaterThanOrEqual(12);
    expect(conceptNodes.every(n => n.liveBinding === undefined)).toBe(true);
  });

  it('enforces permanent attribute prerequisites and ignores temporary kit bonuses', () => {
    let delta = createArchiveCareer(1000, 'sport-stable');
    // Give and equip a real archive item that raises effective stats with kit bonuses.
    const owned = delta.archive!.owned;
    const sampleItem = owned[0];
    if (sampleItem) delta = equipArchiveModel(delta, sampleItem, delta.archive!.revision);

    // Base axes start at 5/5/5; permanent control = 5, endurance = 0.
    // Even with kit equipped, Water Tier 2 requires permanent control >= 6 and learned Soft Angle.
    const rpgLv2NoControl = earnedRpg(2); // 24 XP -> Lv.2, 2 live SP, 2 preview TP, control permanent = 5
    const perm = permanentAxesOf(rpgLv2NoControl, delta);
    expect(perm.power).toBe(delta.athlete.axes.power);
    expect(perm.endurance).toBe(0);

    const earthNode = findTalentNode('earth_steady_base')!;
    const evalEarthLocked = evaluateNode(earthNode, rpgLv2NoControl, delta, freshTalentBuildV1());
    expect(evalEarthLocked.statsMet).toBe(false);
    expect(evalEarthLocked.canActPrimary).toBe(false);

    // Real Earth drill effort (30 -> permanent endurance rank 1) unlocks Earth Tier 1.
    const rpgWithEarthDrill = earnedRpg(2, [], 30);
    const evalEarthReady = evaluateNode(earthNode, rpgWithEarthDrill, delta, freshTalentBuildV1());
    expect(evalEarthReady.statsMet).toBe(true);
    expect(evalEarthReady.canActPrimary).toBe(true);

    // Separate Talent Point budget is unaffected when live SP is spent on permanent attributes.
    const rpgSpentLiveSp = earnedRpg(2, ['power', 'control']); // 0 live SP left, but still Lv.2 -> 2 preview TP!
    const budget = talentBudgetOf(rpgSpentLiveSp, freshTalentBuildV1());
    expect(budget.liveFreeSp).toBe(0);
    expect(budget.earnedTp).toBe(2);
    expect(budget.freeTp).toBe(2);
  });

  it('enforces once-learned permanence, 3-slot loadout cap with live Soft Angle, hybrids, and between-match respec', () => {
    const base = createArchiveCareer(1000, 'sport-stable');
    // Raise base permanent stats cleanly via test fixture on a disposable career copy.
    const delta = {
      ...base,
      athlete: {
        ...base.athlete,
        axes: { power: 8, agility: 8, control: 8 },
      },
    };
    // 14 wins -> 168 XP -> Lv.8 (8 live SP, 8 preview TP), Earth effort 90 -> perm endurance 2.
    let rpg = earnedRpg(14, ['control'], 90);
    rpg = learnAngle(rpg);
    rpg = toggleAngle(rpg); // Live Soft Angle equipped on-court -> takes 1 of 3 active loadout slots!
    expect(rpg.activeAngle).toBe(true);

    let plan = freshTalentBuildV1();
    // Unlock Fire T1 -> Fire T2 technique (auto-equips into slot 2)
    plan = allocatePreviewNode(plan, 'fire_heavy_contact', rpg, delta);
    plan = allocatePreviewNode(plan, 'fire_bandeja_bite', rpg, delta);
    // Unlock Hybrid Fire x Water technique (requires fire_heavy_contact + live learned Soft Angle + perm P6/C6)
    plan = allocatePreviewNode(plan, 'hybrid_heavy_angle', rpg, delta);
    expect(plan.allocatedIds).toContain('hybrid_heavy_angle');
    expect(plan.learnedIds).toEqual(['fire_bandeja_bite', 'hybrid_heavy_angle']);

    // Loadout is now full: Live Soft Angle (1) + fire_bandeja_bite (1) + hybrid_heavy_angle (1) = 3/3!
    const fullLoadout = loadoutSummaryOf(rpg, plan);
    expect(fullLoadout.liveSoftAngleActive).toBe(true);
    expect(fullLoadout.usedSlots).toBe(ACTIVE_LOADOUT_CAP);
    expect(fullLoadout.remainingSlots).toBe(0);

    // Unlocking a 3rd preview technique (Air T1 -> Air T2) learns it permanently, but cannot exceed 3/3 active cap!
    plan = allocatePreviewNode(plan, 'air_split_step', rpg, delta);
    plan = allocatePreviewNode(plan, 'air_glass_counter', rpg, delta);
    expect(plan.learnedIds).toContain('air_glass_counter');
    expect(loadoutSummaryOf(rpg, plan).usedSlots).toBe(ACTIVE_LOADOUT_CAP);
    expect(plan.equippedIds).not.toContain('air_glass_counter');

    // Trying to equip air_glass_counter while full is rejected until a slot is freed.
    const blockedEquip = togglePreviewLoadout(plan, 'air_glass_counter', rpg, delta);
    expect(blockedEquip).toBe(plan);

    // Unequipping fire_bandeja_bite frees a slot while keeping it permanently learned (D19).
    plan = togglePreviewLoadout(plan, 'fire_bandeja_bite', rpg, delta);
    expect(plan.learnedIds).toContain('fire_bandeja_bite');
    expect(plan.equippedIds).not.toContain('fire_bandeja_bite');
    plan = togglePreviewLoadout(plan, 'air_glass_counter', rpg, delta);
    expect(plan.equippedIds).toContain('air_glass_counter');

    // Build identity reflects multi-school / hybrid investment.
    expect(buildIdentityOf(rpg, plan).kind).toBe('balanced');

    // During an active prepared match (delta.draft), respec and loadout edits are blocked.
    const inMatchDelta = prepareDeltaMatch(delta, false, 'balanced');
    expect(Boolean(inMatchDelta.draft)).toBe(true);
    expect(respecTalentBetweenMatches(plan, inMatchDelta)).toBe(plan);
    expect(togglePreviewLoadout(plan, 'air_glass_counter', rpg, inMatchDelta)).toBe(plan);

    // Between matches, respec refunds all preview TP & clears slots while preserving ALL once-learned techniques!
    const respecd = respecTalentBetweenMatches(plan, delta);
    expect(respecd.allocatedIds).toEqual([]);
    expect(respecd.equippedIds).toEqual([]);
    expect(respecd.learnedIds).toEqual(['fire_bandeja_bite', 'hybrid_heavy_angle', 'air_glass_counter']);
    expect(respecd.respecCount).toBe(1);
    expect(talentBudgetOf(rpg, respecd).freeTp).toBe(8);
  });

  it('validates versioned talent state, holds unknown future schemas safely, and survives throwing storage', () => {
    const valid = freshTalentBuildV1();
    expect(validTalentBuildStateV1(valid)).toBe(true);

    // Rejects live node smuggled into preview allocations or >3 equipped slots
    expect(validTalentBuildStateV1({ ...valid, allocatedIds: ['water_soft_angle'] })).toBe(false);
    expect(validTalentBuildStateV1({ ...valid, equippedIds: ['fire_bandeja_bite'] })).toBe(false);

    // Unknown future schema version is held safely without destructive rewrite
    const future = parseTalentBuildState(JSON.stringify({ version: 2, allocatedIds: [], learnedIds: [], equippedIds: [], respecCount: 0 }));
    expect(future.status).toBe('unknown_future_version');
    if (future.status === 'unknown_future_version') expect(future.version).toBe(2);

    // Corrupt JSON fails closed to invalid status without throwing
    expect(parseTalentBuildState('{not-json').status).toBe('invalid');

    // Throwing localStorage (F09 privacy mode) never throws
    const orig = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage disabled');
      },
    });
    try {
      expect(loadIsolatedTalentPreview('f09-ns').status).toBe('empty');
      expect(saveIsolatedTalentPreview('f09-ns', valid)).toBe(false);
    } finally {
      if (orig) Object.defineProperty(globalThis, 'localStorage', orig);
      else delete (globalThis as { localStorage?: unknown }).localStorage;
    }
  });

  it('reuses Duet progression near-cap guidance and renders compact EN/RU workbench with honest LIVE vs CONCEPT labels', () => {
    const delta = createArchiveCareer(1000, 'sport-stable');
    // Level 8 with 7 points placed and Soft Angle learned but unequipped -> lastPointBlocksAngle!
    let rpg = earnedRpg(14, ['power', 'power', 'power', 'agility', 'agility', 'control', 'control']);
    rpg = learnAngle(rpg);
    const duet = duetPointGuidanceOf(rpg, delta);
    expect(duet).not.toBeNull();
    expect(duet!.lastPointBlocksAngle).toBe(true);

    for (const ru of [false, true]) {
      const html = renderToStaticMarkup(
        <TalentWorkbench
          rpg={rpg}
          delta={delta}
          disabled={false}
          ru={ru}
          initialPlan={freshTalentBuildV1()}
          act={() => {}}
        />,
      );
      expect(html).toContain('data-testid="v03-talent-workbench"');
      expect(html).toContain('data-schema-version="1"');
      expect(html).toContain('data-testid="t3-live-sp"');
      expect(html).toContain('data-testid="t3-preview-tp"');
      expect(html).toContain('data-testid="t3-loadout-bar"');
      expect(html).toContain('data-testid="t3-tab-power"');
      expect(html).toContain('data-testid="t3-tab-agility"');
      expect(html).toContain('data-testid="t3-tab-control"');
      expect(html).toContain('data-testid="t3-tab-endurance"');
      expect(html).toContain('data-testid="t3-tab-hybrid"');
      expect(html).toContain('data-testid="t3-duet-last-point"');
      expect(html).toContain('data-testid="t3-live-soft-angle-btn"');
      expect(html).toContain(ru ? 'РАБОЧАЯ СПОСОБНОСТЬ' : 'LIVE WORKING ABILITY');
      expect(html).toContain(ru ? 'Концепт' : 'Concept');
      expect(html).toContain(ru ? 'Пересборка между матчами' : 'Between-match respec');
    }

    // Opt-in WaveX2Athlete renders the 4th Talents sub-tab when talentWorkbench is provided
    const noOp = () => {};
    const htmlOn = renderToStaticMarkup(
      <WaveX2Athlete
        playtest
        convergence
        state={delta}
        ru={false}
        t={en => en}
        disabled={false}
        tab="talents"
        talentWorkbench={<TalentWorkbench rpg={rpg} delta={delta} disabled={false} ru={false} initialPlan={freshTalentBuildV1()} act={noOp} />}
        onTab={noOp}
        onEquip={noOp}
        onBuyCase={noOp}
        onTrainAxis={noOp}
        onToggleHomeProgram={noOp}
        onCancelHomeProgram={noOp}
        onBuyHomeEquipment={noOp}
        onStartCoach={noOp}
        onImproveAxis={noOp}
        onSelectSide={noOp}
        onInviteTrial={noOp}
        onOpenTrial={noOp}
        onSwitchPartner={noOp}
        onChoosePerk={noOp}
      />,
    );
    expect(htmlOn).toContain('data-testid="wx-subtab-talents"');
    expect(htmlOn).toContain('data-testid="v03-talent-workbench"');
  });

  it('uses existing sporting effects only: live Soft Angle reaches SportingSetup while preview talents never alter physics', () => {
    const base = createArchiveCareer(1000, 'sport-stable');
    const prepared = lockDeltaTactic(prepareDeltaMatch(base, false, 'balanced'), 'balanced');
    let rpg = earnedRpg(2, ['control'], 30);
    rpg = learnAngle(rpg);

    // Without Soft Angle equipped, setup.progression.angle is false
    const setupOff = preparedLiveSetup(prepared, rpg);
    expect(setupOff).not.toBeNull();
    expect(setupOff!.progression?.angle).toBe(false);
    expect(setupOff!.progression?.endurance).toBe(1);

    // Equipping real Soft Angle enables setup.progression.angle = true via existing applyRpg
    const rpgOn = toggleAngle(rpg);
    const setupOn = preparedLiveSetup(prepared, rpgOn);
    expect(setupOn!.progression?.angle).toBe(true);

    // Allocating concept preview talents never mutates RpgState or SportingSetup
    const plan = allocatePreviewNode(freshTalentBuildV1(), 'fire_heavy_contact', rpgOn, base);
    expect(plan.allocatedIds).toContain('fire_heavy_contact');
    const setupAfterPreview = applyRpg(preparedLiveSetup(prepared, freshRpg())!, rpgOn);
    expect(setupAfterPreview).toEqual(setupOn);
  });
});

it('recommends the same missing earned rank shown on the live talent checklist', () => {
  const delta = createArchiveCareer(1000, 'sport-stable');
  const rpg = earnedRpg(1, ['endurance']);
  const html = renderToStaticMarkup(<TalentWorkbench rpg={rpg} delta={delta} disabled={false} ru={false}
    staminaCareer initialPlan={freshTalentBuildV1()} act={() => {}} />);
  expect(html).toContain('Closest unlock: Soft Angle · ranks needed 1');
  expect(html).not.toContain('Closest unlock: Soft Angle · ranks met');
  expect(html).toContain('Permanent Water / Control: 0/1');
});
