import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { availableSp, freshRpg, type RpgState } from '../../lib/legacies/progression';
import { createArchiveCareer } from '../v10g/sportFirst';
import { prepareDeltaMatch } from '../w19/deltaEngine';
import { applyLiveSpecialization, liveSpecializationOption } from './liveSpecialization';
import { freshTalentBuildV1 } from './planner';
import { TalentWorkbench } from './TalentWorkbench';

const dual: RpgState = {
  ...freshRpg(), sets:16, xp:170, earnedSets:Array.from({length:16}, (_, i) => `qa:${i}`),
  ranks:{power:1, agility:3, control:3, endurance:0}, learnedAngle:true, learnedNetRush:true,
};
const state = createArchiveCareer(1000, 'sport-stable');
const initialPlan = freshTalentBuildV1();
const render = (current = dual, flags:{enabled?:boolean;earned?:boolean;inSet?:boolean;ru?:boolean} = {}) =>
  renderToStaticMarkup(<TalentWorkbench rpg={current} initialPlan={initialPlan} act={() => undefined}
    delta={flags.inSet ? prepareDeltaMatch(state, false, 'balanced') : state}
    disabled={false} ru={flags.ru ?? false} integratedRpg staminaCareer careerMastery={flags.enabled}
    specializationFluency={flags.earned ? {angle:true, rush:true} : {}}
    onApplySpecialization={() => undefined} />);

describe('equal-budget earned career specializations', () => {
  it('requires real permanent tier, learning, a completed set and certified career fluency', () => {
    const noTier = {...dual, ranks:{...dual.ranks, control:2}};
    expect(liveSpecializationOption(noTier, 'angle', true)).toMatchObject({status:'rank-required', rank:2});
    expect(applyLiveSpecialization(noTier, 'angle', true)).toBe(noTier);
    const noSet = {...dual, sets:0};
    expect(applyLiveSpecialization(noSet, 'rush', true)).toBe(noSet);
    const unknown = {...dual, learnedAngle:false};
    expect(liveSpecializationOption(unknown, 'angle', true).status).toBe('learning-required');
    expect(applyLiveSpecialization(unknown, 'angle', true)).toBe(unknown);
    expect(liveSpecializationOption(dual, 'angle', false).status).toBe('fluency-required');
    expect(applyLiveSpecialization(dual, 'angle', false)).toBe(dual);
    expect(applyLiveSpecialization(dual, 'bad' as 'angle', true)).toBe(dual);
  });

  it('switches two specialized arrangements with one reserved point and no respec', () => {
    expect(availableSp(dual)).toBe(1);
    const water = applyLiveSpecialization(dual, 'angle', true);
    expect(water).toEqual({...dual,activeAngle:true});
    expect(availableSp(water)).toBe(0);
    expect(applyLiveSpecialization(water, 'angle', true)).toBe(water);
    const air = applyLiveSpecialization(water, 'rush', true);
    expect(air).toEqual({...dual, activeNetRush:true});
    expect(availableSp(air)).toBe(0);
    expect(applyLiveSpecialization(air, 'angle', true)).toEqual(water);
    expect(applyLiveSpecialization(air, 'angle', false)).toBe(air);
    const allPermanent = {...dual, ranks:{...dual.ranks, power:2}};
    expect(liveSpecializationOption(allPermanent, 'angle', true).status).toBe('point-required');
    expect(applyLiveSpecialization(allPermanent, 'angle', true)).toBe(allPermanent);
  });

  it('requires explicit one-technique choice; selecting it from both equipped releases the extra SP', () => {
    const both: RpgState = {...dual, ranks:{...dual.ranks,power:0},activeAngle:true,activeNetRush:true};
    expect(availableSp(both)).toBe(0);
    expect(liveSpecializationOption(both, 'angle', true)).toMatchObject({status:'ready', releasesOther:true});
    const water = applyLiveSpecialization(both, 'angle', true);
    expect(availableSp(water)).toBe(1);
    expect(water).toMatchObject({activeAngle:true,learnedNetRush:true});
    expect(water.activeNetRush).toBeUndefined();
  });

  it('keeps the default separate and shows prior, available and frozen choices without changing Wave 1 manual tools', () => {
    expect(render(dual,{enabled:false,earned:true})).not.toContain('career-mastery-specializations');
    const unearned = render(dual,{enabled:true});
    expect(unearned).toContain('career-mastery-specializations');
    expect(unearned).toContain('Match proof still needed');
    expect(unearned).not.toContain('career-mastery-specialization-rush-apply');
    expect(unearned).toContain('career-mastery-technique-rush-action');
    const water = applyLiveSpecialization(dual, 'angle', true);
    const enabled = render(water,{enabled:true,earned:true,ru:true});
    expect(enabled).toMatch(/data-testid="career-mastery-specialization-angle" data-status="equipped"/);
    expect(enabled).toMatch(/data-testid="career-mastery-specialization-rush" data-status="ready"/);
    expect(enabled).toContain('career-mastery-specialization-rush-apply');
    expect(enabled).toContain('1 очко');
    expect(render(water,{enabled:true,earned:true,inSet:true})).toMatch(/data-testid="career-mastery-specialization-rush-apply"[^>]*disabled=""/);
  });
});
