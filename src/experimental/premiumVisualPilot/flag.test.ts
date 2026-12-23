import { expect, it } from 'vitest';
import { premiumVisualPilotEnabled as enabled } from './flag';

it('opts in only the isolated local Collection B presentation', () => {
  expect(enabled(2, '/playtest', '127.0.0.1', '?visualPilot1=1')).toBe(true);
  for (const query of ['', '?visualPilot1=0', '?visualPilot1=1&visualPilot1=1'])
    expect(enabled(2, '/playtest', '127.0.0.1', query)).toBe(false);
  expect(enabled(1, '/playtest', '127.0.0.1', '?visualPilot1=1')).toBe(false);
  expect(enabled(undefined, '/playtest', '127.0.0.1', '?visualPilot1=1')).toBe(false);
  expect(enabled(2, '/playtest', 'example.com', '?visualPilot1=1')).toBe(false);
  expect(enabled(2, '/arena', '127.0.0.1', '?visualPilot1=1')).toBe(false);
});
