import { describe, expect, it } from 'vitest';
import { buildPointPlan } from './pointPlans';
import { angleAccess, applyRpg, availableSp, creditSet, freshRpg, learnAngle, toggleAngle } from './progression';
import { stageSetup } from '../../experimental/livePractice/careerSetup';

const withTwo = creditSet(creditSet(freshRpg(), {id:'one',won:true}), {id:'two',won:true});
const earned = creditSet(withTwo, {id:'three',won:true});

describe('equal-budget Live Control route', () => {
  it('opens a real entitlement versus another mixed route without spending the shared reserve', () => {
    const speed = buildPointPlan(earned,'mixed')!;
    const control = buildPointPlan(earned,'control-agility')!;
    expect(availableSp(speed)).toBe(1);
    expect(availableSp(control)).toBe(1);
    expect([angleAccess(speed),angleAccess(control)]).toEqual([false,true]);
    expect(control).toEqual({...earned,ranks:{...earned.ranks,control:1,agility:1}});
    const learned = learnAngle(control);
    expect(availableSp(learned)).toBe(1);
    expect(applyRpg(stageSetup('early').setup, learned).progression?.angle).toBe(false);
    const equipped = toggleAngle(learned);
    expect(availableSp(equipped)).toBe(0);
    expect(applyRpg(stageSetup('early').setup, equipped).progression?.angle).toBe(true);
  });
  it('does not authorize this plan without a reserve or when it cannot open a new entitlement', () => {
    expect(buildPointPlan(withTwo,'control-agility')).toBeNull();
    expect(buildPointPlan({...earned,effort:{...earned.effort,control:30}},'control-agility')).toBeNull();
  });
});
