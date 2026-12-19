import { expect, it } from 'vitest';
import { crownMasteryEnabled, suggestedCrownPlan } from './crownMastery';

it('requires one explicit loopback opt-in with the Unified Stamina sporting profile', () => {
  const flags = 'rpgLive1=1&rpgDepth1=1&staminaCareer1=1&careerMastery1=1';
  const enabled = (path: string, host: string, query: string) =>
    crownMasteryEnabled(path, host, new URLSearchParams(query));
  expect(enabled('/playtest', '127.0.0.1', flags)).toBe(true);
  expect(enabled('/practice/live', '127.0.0.1', flags)).toBe(false);
  expect(enabled('/playtest', '10.0.0.1', flags)).toBe(false);
  expect(enabled('/playtest', '127.0.0.1', flags + '&careerMastery1=1')).toBe(false);
  expect(enabled('/playtest', '127.0.0.1', flags + '&proof=1')).toBe(false);
  expect(enabled('/playtest', '127.0.0.1', 'careerMastery1=1')).toBe(false);
});

it('offers different editable opening plans for the two rivals and leaves both routes viable', () => {
  expect(suggestedCrownPlan('Bruno & Alba')).toBe('patient_defense');
  expect(suggestedCrownPlan('Santi & Clara')).toBe('net_pressure');
  expect(suggestedCrownPlan('Santi & Clara', 'net_pressure')).toBe('balanced');
  expect(suggestedCrownPlan('Bruno & Alba', 'patient_defense')).toBe('balanced');
});
