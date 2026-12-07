import { describe, expect, it } from 'vitest';
import { suggestDevelopmentAxis } from './developmentResearch';

describe('optional development recommendation', () => {
  it('retains the chosen specialization until it reaches the cap', () => {
    expect(suggestDevelopmentAxis({power:4,agility:6,control:29},'control','cap',20)).toBe('control');
    expect(suggestDevelopmentAxis({power:4,agility:6,control:30},'control','cap',0)).toBe('power');
  });
  it('does not change guidance until both research conditions are met', () => {
    expect(suggestDevelopmentAxis({power:4,agility:6,control:10},'control','guided',2)).toBe('control');
    expect(suggestDevelopmentAxis({power:5,agility:6,control:10},'control','guided',3)).toBe('control');
    expect(suggestDevelopmentAxis({power:4,agility:6,control:10},'control','guided',3)).toBe('power');
  });
  it('offers no additional development when every axis is capped', () => {
    expect(suggestDevelopmentAxis({power:30,agility:30,control:30},'control','guided',10)).toBeNull();
  });
});
